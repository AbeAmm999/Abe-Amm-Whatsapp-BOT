'use strict';

const {
  getGroupSettings,
  saveGroupSettings,
  addWarn,
  resetWarns,
  jidToNum,
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
const processedMessages = new Set();
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    args: f,
    isSudo: g
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!g) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const h = await isBotAdmin(c, d);
  if (!h) {
    return b("❌ *I need to be an admin first!*");
  }
  const i = getGroupSettings(d);
  const j = parseEnforcerArgs(f, i, "antigroupstatus");
  if (j.error) {
    return b("📢 *ANTI GROUP STATUS*\n\n" + j.replyText +
      "\n\n*Actions:*\n• `warn`   — Warn user (3 warnings = kick)\n• `remove` — Kick + send message\n• `kick`   — Kick silently (no message) 🗿\n• `delete` — Just delete message\n\n━━━━━━━━━━━━━━━━━━━━\n📍 *Status:* " +
      (i.antigroupstatus ? "✅ ON" : "❌ OFF") + "\n⚙️ *Action:* `" + (i.antigroupstatusAction || "warn") +
      "`\n\n_Example: .antigroupstatus kick | .antigroupstatus off_");
  }
  saveGroupSettings(d, {
    antigroupstatus: j.enabled,
    antigroupstatusAction: j.action
  });
  await b("📢 *ANTI GROUP STATUS*\n\n" + (j.enabled ? "✅ *ENABLED*\n⚙️ Action: *" + j.action.toUpperCase() + "*" :
    "❌ *DISABLED*"));
};
module.exports.enforce = async (k, l, m) => {
  try {
    if (!m?.endsWith("@g.us")) {
      return;
    }
    const n = getGroupSettings(m);
    if (!n.antigroupstatus) {
      return;
    }
    const o = l.key?.id;
    if (!o || processedMessages.has(o)) {
      return;
    }
    processedMessages.add(o);
    setTimeout(() => processedMessages.delete(o), 60000);
    if (!l.message?.groupStatusMessageV2?.message) {
      return;
    }
    let p = l.key.participant || l.key.remoteJid;
    if (!p) {
      return;
    }
    const q = await isBotAdmin(k, m);
    if (!q) {
      return;
    }
    const r = await isSenderAdmin(k, m, p);
    if (r) {
      return;
    }
    try {
      await k.sendMessage(m, {
        delete: l.key
      });
    } catch (v) {}
    const s = n.antigroupstatusAction || "warn";
    const t = jidToNum(p);
    const u = p.endsWith("@lid") ? p : t + "@s.whatsapp.net";
    if (s === "delete") {
      return;
    }
    if (s === "kick") {
      await k.groupParticipantsUpdate(m, [u], "remove");
      return;
    }
    if (s === "remove") {
      await k.groupParticipantsUpdate(m, [u], "remove");
      await k.sendMessage(m, {
        text: "🚫 @" + t + " has been removed!\nReason: Posted a status in this group.",
        mentions: [u]
      });
      return;
    }
    if (s === "warn") {
      const w = addWarn(m, t, "antigroupstatus");
      if (w >= 3) {
        resetWarns(m, t);
        await k.groupParticipantsUpdate(m, [u], "remove");
        await k.sendMessage(m, {
          text: "🚨 @" + t + " removed after 3 warnings!\nDo not post statuses in this group.",
          mentions: [u]
        });
      } else {
        await k.sendMessage(m, {
          text: "⚠️ *Warning " + w + "/3* — @" + t + "\nPosting statuses here is not allowed!" + (w === 2 ?
            "\n\n🚨 One more = removal!" : ""),
          mentions: [u]
        });
      }
    }
  } catch (x) {}
};