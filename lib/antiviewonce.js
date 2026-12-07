const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const path = require("path");
const fs = require("fs");
const config = require("../config");
const defaults = require("../defaults");
const unwrapMessage = message => {
  let current = message || {};
  for (let i = 0; i < 8; i++) {
    const nested = current.deviceSentMessage?.message ||
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!nested) break;
    current = nested;
  }
  return current;
};
const getViewOnceMedia = message => {
  let current = message || {};
  let isViewOnce = false;
  for (let i = 0; i < 8; i++) {
    if (current.viewOnceMessage?.message) {
      isViewOnce = true;
      current = current.viewOnceMessage.message;
      continue;
    }
    if (current.viewOnceMessageV2?.message) {
      isViewOnce = true;
      current = current.viewOnceMessageV2.message;
      continue;
    }
    if (current.viewOnceMessageV2Extension?.message) {
      isViewOnce = true;
      current = current.viewOnceMessageV2Extension.message;
      continue;
    }
    const nested = current.deviceSentMessage?.message ||
      current.ephemeralMessage?.message ||
      current.documentWithCaptionMessage?.message;
    if (!nested) break;
    current = nested;
  }
  const image = current?.imageMessage;
  const video = current?.videoMessage;
  if (image && (isViewOnce || image.viewOnce)) return { media: image, type: "image" };
  if (video && (isViewOnce || video.viewOnce)) return { media: video, type: "video" };
  return null;
};
const resolveChatName = async (g, h) => {
  if (h.endsWith("@g.us")) {
    try {
      const i = await g.groupMetadata(h);
      return i.subject || h;
    } catch (j) {
      return h;
    }
  }
  return "DM";
};
const enforce = async (sock, msg, settings) => {
  const mode = String(settings?.antiViewOnce ?? defaults.antiViewOnce ?? "off").toLowerCase();
  if (!mode || mode === "off" || mode === "false") return;
  if (!msg?.message || msg.key?.fromMe) return;

  // Anti-ViewOnce must inspect the incoming message itself, not only a
  // quoted message. WhatsApp wraps view-once media in several message layers.
  const found = getViewOnceMedia(msg.message);
  if (!found) return;

  const chatJid = msg.key?.remoteJid;
  if (!chatJid) return;
  const senderJid = msg.key?.participant || chatJid;
  const configuredOwner = String(
    settings?.ownerJid || settings?.ownerNumber || defaults.ownerNumber || sock.user?.id || ""
  ).trim().replace(/:\\d+@/, "@");
  const targetJid = mode === "chat"
    ? chatJid
    : configuredOwner.includes("@")
      ? configuredOwner
      : configuredOwner.replace(/[^0-9]/g, "") + "@s.whatsapp.net";

  if (mode !== "chat" && (!targetJid || targetJid === "@s.whatsapp.net")) {
    console.error("[AntiViewOnce] Owner destination is not configured. Set ownerNumber or ownerJid.");
    return;
  }

  const { media, type } = found;
  try {
    const stream = await downloadContentFromMessage(media, type);
    const chunks = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const buffer = Buffer.concat(chunks);
    if (!buffer.length) throw new Error("Downloaded media is empty.");

    const senderNumber = String(senderJid || "").replace(/@s\.whatsapp\.net|@lid/g, "");
    const chatName = await resolveChatName(sock, chatJid);
    const header = "👁️ *VIEW ONCE CAPTURED*\\n" +
      "👤 *Sender:* @" + senderNumber + "\\n" +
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
const handleCommand = async af => {
  const {
    reply: ag,
    isSudo: ah,
    args: ai
  } = af;
  if (!ah) {
    return ag("❌ Only owner/sudo can use this command!");
  }
  const aj = ai[0]?.toLowerCase();
  const ak = ["all", "off"];
  if (!aj) {
    const am = config.antiViewOnce || defaults.antiViewOnce || "off";
    return ag("👁️ *Anti-ViewOnce* is currently *" + am.toUpperCase() + "*.\nUsage: .antiviewonce all / off");
  }
  if (!ak.includes(aj)) {
    return ag("❌ Invalid argument! Use *all* or *off*.\nExample: .antiviewonce all");
  }
  const al = config.antiViewOnce || defaults.antiViewOnce || "off";
  if (al === aj) {
    return ag("✅ Anti-ViewOnce is already *" + aj.toUpperCase() + "*");
  }
  config.antiViewOnce = aj;
  try {
    const fs = require("fs");
    const path = require("path");
    const file = path.join(__dirname, "..", "data", "config.json");
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    saved.antiViewOnce = aj;
    fs.writeFileSync(file, JSON.stringify(saved, null, 2), "utf8");
  } catch (error) {
    console.error("[AntiViewOnce] Failed to persist setting:", error.message);
  }
  return ag("✅ Anti-ViewOnce turned *" + aj.toUpperCase() + "*");
};
module.exports = {
  enforce: enforce,
  handleCommand: handleCommand
};