'use strict';

const {
  isBotAdmin,
  isSenderAdmin,
  saveGroupSettings,
  getGroupSettings,
  addWarn,
  resetWarns,
  jidToNum
} = require("../lib/utils");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
const PROTOCOL_REGEX = /https?:\/\/[^\s]+|ftp:\/\/[^\s]+/i;
const WWW_REGEX = /www\.[a-z0-9-]+\.[a-z]{2,}[^\s]*/i;
const WA_REGEX = /chat\.whatsapp\.com\/[^\s]+/i;
const SHORTENER_REGEX =
  /\b(?:bit\.ly|t\.me|tinyurl\.com|goo\.gl|ow\.ly|buff\.ly|rb\.gy|is\.gd|short\.io|tiny\.cc|cutt\.ly|youtu\.be|vm\.tiktok\.com|instagram\.com|facebook\.com|fb\.com|twitter\.com|x\.com|telegram\.me|discord\.gg|discord\.com\/invite|linktr\.ee|wa\.me)\/[^\s]*/i;
const BARE_DOMAIN_REGEX =
  /\b[a-z0-9-]{2,}\.(com|net|org|io|co|app|dev|xyz|info|biz|gg|tv|me|ly|link|site|web|online|store|shop|live|news|media|tech|ai|cloud)(?:\/[^\s]*)?\b/i;
const containsLink = a => {
  if (!a || typeof a !== "string") {
    return false;
  }
  return PROTOCOL_REGEX.test(a) || WWW_REGEX.test(a) || WA_REGEX.test(a) || SHORTENER_REGEX.test(a) ||
    BARE_DOMAIN_REGEX.test(a);
};
module.exports = async b => {
  const {
    reply: c,
    jid: d,
    fromGroup: e,
    args: f,
    isSudo: g,
    sock: h
  } = b;
  if (!e) {
    return c("❌ This command can only be used in groups!");
  }
  if (!g) {
    return c("❌ Only sudo/owner can use this command!");
  }
  const i = await isBotAdmin(h, d);
  if (!i) {
    return c("🔗 *ANTI LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const j = getGroupSettings(d);
  const k = parseEnforcerArgs(f, j, "antilink");
  if (k.error) {
    return c("🔗 *ANTI LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + k
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (j.antilink ? "ON ✅" : "OFF ❌") +
      "\n⚙️ *Action:* " + (j.antilinkAction || "warn") + "\n_Example: .antilink kick | .antilink off_\n");
  }
  saveGroupSettings(d, {
    antilink: k.enabled,
    antilinkAction: k.action
  });
  await c("🔗 *ANTI LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + k.replyText +
    "\n" + (k.enabled ? "_Links sent by non-admins will be " + (k.action === "warn" ? "warned (3 = kick)" : k
      .action === "delete" ? "silently deleted" : k.action === "kick" ? "silently kicked" :
      "deleted + user kicked") + "_\n" : "_Links are now allowed_\n"));
};
module.exports.enforce = async (l, m, n, o) => {
  try {
    const p = await isBotAdmin(l, n);
    if (!p) {
      return;
    }
    const q = getGroupSettings(n);
    if (!q.antilink) {
      return;
    }
    const r = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption ||
      m.message?.videoMessage?.caption || m.message?.documentMessage?.caption || m.message?.buttonsResponseMessage
      ?.selectedButtonId || "";
    if (!containsLink(r)) {
      return;
    }
    const s = await isSenderAdmin(l, n, o);
    if (s) {
      return;
    }
    const t = q.antilinkAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(t)) {
      return;
    }
    const u = jidToNum(o);
    await new Promise(v => setTimeout(v, 1000));
    try {
      await l.sendMessage(n, {
        delete: m.key
      });
    } catch (w) {
      return;
    }
    if (t === "delete") {
      return;
    }
    if (t === "kick") {
      try {
        await l.groupParticipantsUpdate(n, [o], "remove");
      } catch (x) {}
      return;
    }
    if (t === "warn") {
      const y = addWarn(n, u, "antilink");
      if (y >= 3) {
        resetWarns(n, u);
        try {
          await l.groupParticipantsUpdate(n, [o], "remove");
          await l.sendMessage(n, {
            text: "🚨 @" + u + " removed after *3 warnings!*\nFor sending links here",
            mentions: [o]
          });
        } catch (z) {}
      } else {
        await l.sendMessage(n, {
          text: "⚠️ *Warning " + y + "/3* — @" + u + "\n🔗 _Links are not allowed in this group!_\n" + (y ===
            2 ? "🚨 _One more = removal!_\n" : ""),
          mentions: [o]
        });
      }
      return;
    }
    if (t === "remove") {
      try {
        await l.groupParticipantsUpdate(n, [o], "remove");
        await l.sendMessage(n, {
          text: "🚫 @" + u + " removed for sending a link!",
          mentions: [o]
        });
      } catch (aa) {}
      return;
    }
  } catch (ab) {}
};