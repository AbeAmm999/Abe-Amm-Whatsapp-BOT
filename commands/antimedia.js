'use strict';

const {
  saveGroupSettings,
  getGroupSettings,
  isBotAdmin,
  isSenderAdmin,
  addWarn,
  resetWarns,
  jidToNum
} = require("../lib/utils");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
const MEDIA_TYPES = ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"];
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    args: e,
    isSudo: f,
    sock: g
  } = a;
  if (!d) {
    return b("❌ This command can only be used in groups!");
  }
  if (!f) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const h = await isBotAdmin(g, c);
  if (!h) {
    return b("🎥 *ANTI MEDIA*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const i = getGroupSettings(c);
  const j = parseEnforcerArgs(e, i, "antimedia");
  if (j.error) {
    return b("🎥 *ANTI MEDIA*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (i.antimedia ? "ON ✅" : "OFF ❌") +
      "\n⚙️ *Action:* " + (i.antimediaAction || "warn") +
      "\nℹ️ _View-once messages are exempt_\n_Example: .antimedia kick | .antimedia off_\n");
  }
  saveGroupSettings(c, {
    antimedia: j.enabled,
    antimediaAction: j.action
  });
  await b("🎥 *ANTI MEDIA*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j.replyText +
    "\n" + (j.enabled ? "_Media from non-admins will be " + (j.action === "warn" ? "warned (3 = kick)" : j
      .action === "delete" ? "silently deleted" : j.action === "kick" ? "silently kicked" :
      "deleted and sender kicked") + "_\n_View-once is exempt_\n" : "_Media is now allowed_\n"));
};
module.exports.enforce = async (k, l, m, n) => {
  try {
    const o = await isBotAdmin(k, m);
    if (!o) {
      return;
    }
    const p = getGroupSettings(m);
    if (!p.antimedia) {
      return;
    }
    const q = Object.keys(l.message || {})[0];
    if (!q) {
      return;
    }
    if (q === "viewOnceMessage" || q === "viewOnceMessageV2" || q === "viewOnceMessageV2Extension") {
      return;
    }
    const r = l.message?.[q]?.message ? Object.keys(l.message[q].message)[0] : q;
    if (!MEDIA_TYPES.includes(r) && !MEDIA_TYPES.includes(q)) {
      return;
    }
    const s = await isSenderAdmin(k, m, n);
    if (s) {
      return;
    }
    const t = p.antimediaAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(t)) {
      return;
    }
    const u = jidToNum(n);
    await new Promise(v => setTimeout(v, 1000));
    try {
      await k.sendMessage(m, {
        delete: l.key
      });
    } catch (w) {
      return;
    }
    if (t === "delete") {
      return;
    }
    if (t === "kick") {
      try {
        await k.groupParticipantsUpdate(m, [n], "remove");
      } catch (x) {}
      return;
    }
    if (t === "warn") {
      const y = addWarn(m, u, "antimedia");
      if (y >= 3) {
        resetWarns(m, u);
        try {
          await k.groupParticipantsUpdate(m, [n], "remove");
          await k.sendMessage(m, {
            text: "🚨 @" + u + " removed after *3 warnings!*\nFor sending media",
            mentions: [n]
          });
        } catch (z) {}
      } else {
        await k.sendMessage(m, {
          text: "⚠️ *Warning " + y + "/3* — @" + u + "\n🖼️ _Media is not allowed in this group!_\n" + (y ===
            2 ? "🚨 _One more = removal!_\n" : ""),
          mentions: [n]
        });
      }
      return;
    }
    if (t === "remove") {
      try {
        await k.groupParticipantsUpdate(m, [n], "remove");
        await k.sendMessage(m, {
          text: "🚫 @" + u + " removed for sending media!",
          mentions: [n]
        });
      } catch (aa) {}
      return;
    }
  } catch (ab) {}
};