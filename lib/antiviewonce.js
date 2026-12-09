"use strict";

const { downloadContentFromMessage, downloadMediaMessage } = require("@whiskeysockets/baileys");
const fs = require("fs");
const path = require("path");
const { getViewOnce } = require("./messageStore");
const defaults = require("../defaults");

const SETTINGS_FILE = path.join(__dirname, "..", "data", "antiviewonce.json");

const emptySettings = () => ({
  all: false,
  private: false,
  groups: false,
  privatePhoneNumbers: [],
  groupIds: []
});

const loadSettings = () => {
  try {
    const saved = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
    return {
      ...emptySettings(),
      all: saved.all === true,
      private: saved.private === true,
      groups: saved.groups === true,
      privatePhoneNumbers: Array.isArray(saved.privatePhoneNumbers) ? [...new Set(saved.privatePhoneNumbers.map(value => normalizeNumber(value)).filter(Boolean))] : (saved.privatePhoneNumber ? [normalizeNumber(saved.privatePhoneNumber)] : []),
      groupIds: Array.isArray(saved.groupIds) ? [...new Set(saved.groupIds.map(value => String(value).trim()).filter(Boolean))] : (saved.groupId ? [String(saved.groupId)] : [])
    };
  } catch (_) {
    return emptySettings();
  }
};

const saveSettings = settings => {
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf8");
};

const getViewOnceMedia = message => {
  const visited = new Set();

  const find = (node, inheritedViewOnce = false, depth = 0) => {
    if (!node || typeof node !== "object" || depth > 12 || visited.has(node)) return null;
    visited.add(node);

    for (const [key, value] of Object.entries(node)) {
      const wrapperViewOnce = inheritedViewOnce || /^viewOnceMessage(?:V2|V2Extension)?$/.test(key);
      if ((key === "imageMessage" || key === "videoMessage") && value && typeof value === "object") {
        const markedViewOnce = wrapperViewOnce || value.viewOnce === true || value.isViewOnce === true;
        if (markedViewOnce) {
          return { media: value, type: key === "imageMessage" ? "image" : "video" };
        }
      }

      if (value && typeof value === "object") {
        const found = find(value, wrapperViewOnce, depth + 1);
        if (found) return found;
      }
    }
    return null;
  };

  return find(message || {});
};

const resolveChatName = async (sock, chatJid) => {
  if (!chatJid.endsWith("@g.us")) return "DM";
  try {
    const metadata = await sock.groupMetadata(chatJid);
    return metadata.subject || chatJid;
  } catch (_) {
    return chatJid;
  }
};

const normalizeNumber = value => String(value || "").replace(/\D/g, "");

const getSenderNumber = msg => {
  const key = msg?.key || {};
  const candidates = [
    key.participant,
    key.participantAlt,
    key.remoteJid,
    key.remoteJidAlt
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.endsWith("@s.whatsapp.net")) {
      return normalizeNumber(candidate.split("@")[0].split(":")[0]);
    }
  }
  return "";
};

const enforce = async (sock, msg, settings) => {
  if (!msg?.message || msg.key?.fromMe) return;

  const chatJid = msg.key?.remoteJid;
  if (!chatJid) return;

  const state = loadSettings();
  const isGroup = chatJid.endsWith("@g.us");
  const senderNumber = getSenderNumber(msg);
  if (isGroup && (state.all || state.groups || state.groupIds.includes(chatJid))) {
    console.log("[AntiViewOnce] Group message received:", chatJid);
  }
  const phoneMatch = !isGroup &&
    state.privatePhoneNumbers.includes(senderNumber);
  const groupMatch = isGroup &&
    state.groupIds.includes(chatJid);
  const shouldCapture = state.all ||
    (state.private && !isGroup) ||
    (state.groups && isGroup) ||
    phoneMatch ||
    groupMatch;

  if (!shouldCapture) {
    if (isGroup && state.groupIds.includes(chatJid)) {
      console.log("[AntiViewOnce] Group ID matched, but capture mode was not enabled.");
    }
    return;
  }

  if (isGroup && state.groupIds.includes(chatJid)) {
    console.log("[AntiViewOnce] Group ID matched. Checking message for View Once media.");
  }
  const found = getViewOnceMedia(msg.message);
  if (!found) {
    // Ordinary group messages (including reactions and sender-key distribution
    // stanzas) are not View Once media. Keep the diagnostic for actual wrapper
    // payloads only, so normal traffic does not look like an AntiViewOnce error.
    const messageKeys = Object.keys(msg.message || {});
    const hasViewOnceWrapper = messageKeys.some(key =>
      /^viewOnceMessage(?:V2|V2Extension)?$/.test(key) ||
      ["ephemeralMessage", "deviceSentMessage", "documentWithCaptionMessage", "editedMessage"].includes(key)
    );
    if (isGroup && state.groupIds.includes(chatJid) && hasViewOnceWrapper) {
      console.log("[AntiViewOnce] View Once wrapper received, but no supported image/video media was found. Message keys:", messageKeys);
    }
    return;
  }
  console.log("[AntiViewOnce] View Once media detected:", found.type, "chat:", chatJid);

  const configuredOwner = String(
    settings?.ownerJid || settings?.ownerNumber || defaults.ownerNumber || sock.user?.id || ""
  ).trim().replace(/:\d+@/, "@");
  const targetJid = configuredOwner.includes("@")
    ? configuredOwner
    : normalizeNumber(configuredOwner) + "@s.whatsapp.net";

  if (!targetJid || targetJid === "@s.whatsapp.net") {
    console.error("[AntiViewOnce] Owner destination is not configured. Set ownerNumber or ownerJid.", {
      ownerJid: settings?.ownerJid || defaults.ownerJid || "",
      ownerNumber: settings?.ownerNumber || defaults.ownerNumber || "",
      socketUser: sock.user?.id || ""
    });
    return;
  }
  console.log("[AntiViewOnce] Sending captured media to owner:", targetJid);

  const { media, type } = found;
  try {
    let buffer;
    let downloadSource = msg;
    let downloadMedia = media;
    const messageId = msg.key?.id;

    if (messageId) {
      try {
        const cached = getViewOnce(messageId);
        if (cached?.media_path && fs.existsSync(cached.media_path)) {
          buffer = fs.readFileSync(cached.media_path);
          if (buffer.length) {
            console.log("[AntiViewOnce] Using cached View Once media:", messageId);
          }
        }
      } catch (cacheError) {
        console.warn("[AntiViewOnce] Cached media lookup failed:", cacheError.message);
      }
    }

    // A missing URL/directPath is not an expired URL: ask the paired device
    // to re-upload the original message before attempting a media download.
    if (!buffer?.length && !downloadMedia.url && !downloadMedia.directPath &&
        typeof sock.updateMediaMessage === "function") {
      try {
        const refreshed = await sock.updateMediaMessage(msg);
        if (refreshed?.message) {
          downloadSource = refreshed;
          const refreshedFound = getViewOnceMedia(refreshed.message);
          if (refreshedFound) downloadMedia = refreshedFound.media;
        }
      } catch (refreshError) {
        console.warn("[AntiViewOnce] Explicit media re-upload failed:", refreshError.message);
      }
    }

    if (!buffer?.length && (downloadMedia.url || downloadMedia.directPath)) {
      try {
        const stream = await downloadContentFromMessage(downloadMedia, type);
        const chunks = [];
        for await (const chunk of stream) chunks.push(Buffer.from(chunk));
        buffer = Buffer.concat(chunks);
      } catch (error) {
        console.warn("[AntiViewOnce] Direct download failed; trying message download:", error.message);
      }
    }
    if (!buffer?.length) {
      buffer = await downloadMediaMessage(
        downloadSource,
        "buffer",
        {},
        { reuploadRequest: message => sock.updateMediaMessage(message) }
      );
    }
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Downloaded media is empty.");

    const chatName = await resolveChatName(sock, chatJid);
    const senderJid = msg.key?.participant || msg.key?.remoteJidAlt || msg.key?.remoteJid;
    const senderLabel = senderNumber || String(senderJid || "Unknown").split("@")[0];
    const header = "👁️ *VIEW ONCE CAPTURED*\n" +
      "👤 *Sender:* " + senderLabel + "\n" +
      "💬 *Chat:* " + chatName;
    const notice = await sock.sendMessage(targetJid, {
      text: header,
      mentions: senderJid?.endsWith("@s.whatsapp.net") ? [senderJid] : []
    });
    const payload = type === "image"
      ? { image: buffer, caption: media.caption || undefined, mimetype: media.mimetype || "image/jpeg" }
      : { video: buffer, caption: media.caption || undefined, mimetype: media.mimetype || "video/mp4" };
    await sock.sendMessage(targetJid, payload, { quoted: notice });
  } catch (error) {
    console.error("[AntiViewOnce] Download/send failed:", error.message);
  }
};

const handleCommand = async context => {
  const reply = context?.reply || (async () => {});
  if (!context?.isSudo) {
    return reply("❌ Only owner/sudo can use this command!");
  }

  const raw = Array.isArray(context.args)
    ? context.args.join(" ").trim()
    : String(context.args || "").trim();
  const input = raw.replace(/\s+/g, " ").trim();
  const lower = input.toLowerCase();

  if (!input || lower === "settings") {
    const state = loadSettings();
    const status = enabled => enabled ? "( Active ✅ )" : "( OFF )";
    return reply(
      "Anti View Once Settings ⚙️ 👀 :\n\n" +
      "• Anti View Once All\n   " + status(state.all) + "\n" +
      "• Anti View Once Private\n   " + status(state.private) + "\n" +
      "• Anti View Once Groups\n   " + status(state.groups) + "\n" +
      "• Anti View Once Private Phone Number\n   " +
      (state.privatePhoneNumbers.length ? state.privatePhoneNumbers.map((number, index) => (index + 1) + ". +" + number).join("\n   ") : "( Empty )") + "\n" +
      "• Anti View Once Group ID\n   " +
      (state.groupIds.length ? state.groupIds.map((id, index) => (index + 1) + ". " + id).join("\n   ") : "( Empty )")
    );
  }

  const valueMatch = input.match(/\(([^()]*)\)\s*$/);
  let value = valueMatch ? valueMatch[1].trim() : "";
  let command = input.replace(/\s*\([^()]*\)\s*$/, "").trim().toLowerCase();

  // Short commands: .antiviewonce group <id> and .antiviewonce phone +673...
  if (!value && command.startsWith("group ")) {
    value = command.slice("group ".length).trim();
    command = "group";
  }
  if (!value && command.startsWith("phone ")) {
    value = command.slice("phone ".length).trim();
    command = "phone";
  }

  const state = loadSettings();

  if (command === "all" || command === "private" || command === "groups") {
    const key = command;
    state[key] = !state[key];
    try {
      saveSettings(state);
    } catch (error) {
      console.error("[AntiViewOnce] Failed to save settings:", error.message);
      return reply("❌ Anti View Once settings could not be saved.");
    }
    return reply("👁️ Anti View Once " + command[0].toUpperCase() + command.slice(1) +
      (state[key] ? " is now Active ✅" : " is now OFF"));
  }

  if (command === "phone" || command === "private phone number") {
    if (!value) {
      return reply("❌ Masukkan nombor telefon.\nContoh: .antiviewonce phone +673XXXXXXXX");
    }
    const number = normalizeNumber(value);
    if (!/^673\d{7,8}$/.test(number)) {
      return reply("❌ Format nombor tidak sah. Gunakan nombor Brunei seperti +673XXXXXXXX.");
    }
    const phoneIndex = state.privatePhoneNumbers.indexOf(number);
    if (phoneIndex >= 0) state.privatePhoneNumbers.splice(phoneIndex, 1);
    else state.privatePhoneNumbers.push(number);
    try {
      saveSettings(state);
    } catch (error) {
      console.error("[AntiViewOnce] Failed to save settings:", error.message);
      return reply("❌ Anti View Once settings could not be saved.");
    }
    return reply(phoneIndex >= 0
      ? "👁️ Private Phone Number removed: +" + number
      : "👁️ Private Phone Number added: +" + number + " ✅");
  }

  if (command === "group" || command === "group id") {
    if (!value || !/^\d+(?:-\d+)?@g\.us$/.test(value)) {
      return reply("❌ Format Group ID tidak sah.\nContoh: .antiviewonce Group ID (123456789@g.us)");
    }
    const groupIndex = state.groupIds.indexOf(value);
    if (groupIndex >= 0) state.groupIds.splice(groupIndex, 1);
    else state.groupIds.push(value);
    try {
      saveSettings(state);
    } catch (error) {
      console.error("[AntiViewOnce] Failed to save settings:", error.message);
      return reply("❌ Anti View Once settings could not be saved.");
    }
    return reply(groupIndex >= 0
      ? "👁️ Group removed: " + value
      : "👁️ Group added: " + value + " ✅");
  }

  return reply(
    "❌ Command tidak sah.\n\n" +
    ".antiviewonce All\n" +
    ".antiviewonce Private\n" +
    ".antiviewonce Groups\n" +
    ".antiviewonce phone +673XXXXXXXX\n" +
    ".antiviewonce group 123456789@g.us\n" +
    ".antiviewonce Settings"
  );
};

module.exports = {
  enforce,
  handleCommand
};
