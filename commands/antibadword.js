'use strict';

const {
  saveGroupSettings,
  getGroupSettings,
  isBotAdmin,
  isSenderAdmin,
  getWarnCount,
  setWarnCount,
  jidToNum,
  readData
} = require("../lib/utils");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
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
    return b("🤬 *ANTI BAD WORD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const i = getGroupSettings(c);
  const j = parseEnforcerArgs(e, i, "antibadword");
  if (j.error) {
    return b("🤬 *ANTI BAD WORD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (i.antibadword ? "ON ✅" :
      "OFF ❌") + "\n⚙️ *Action:* " + (i.antibadwordAction || "warn") +
      "\n💡 Add words with *.addbadword <word>*\n_Example: .antibadword kick | .antibadword off_\n");
  }
  saveGroupSettings(c, {
    antibadword: j.enabled,
    antibadwordAction: j.action
  });
  await b("🤬 *ANTI BAD WORD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j
    .replyText + "\n" + (j.enabled ? "_Bad words from non-admins will be " + (j.action === "warn" ?
      "deleted and warned" : j.action === "delete" ? "deleted silently" : j.action === "kick" ?
      "silently kicked" : "deleted and user removed") + "_\n" : "_Bad word filter disabled_\n"));
};
module.exports.enforce = async (k, l, m, n) => {
  try {
    const o = await isBotAdmin(k, m);
    if (!o) {
      return;
    }
    const p = getGroupSettings(m);
    if (!p.antibadword) {
      return;
    }
    const q = (l.message?.conversation || l.message?.extendedTextMessage?.text || l.message?.imageMessage
      ?.caption || l.message?.videoMessage?.caption || "").toLowerCase();
    if (!q) {
      return;
    }
    const r = readData("badwords.json") || [];
    const s = getGroupSettings(m);
    const t = s.customBadWords || [];
    const u = [...new Set([...r, ...t])];
    const v = u.find(z => typeof z === "string" && z.trim() && q.includes(z.toLowerCase()));
    if (!v) {
      return;
    }
    const w = await isSenderAdmin(k, m, n);
    if (w) {
      return;
    }
    const x = p.antibadwordAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(x)) {
      return;
    }
    const y = jidToNum(n);
    try {
      await k.sendMessage(m, {
        delete: l.key
      });
    } catch (aa) {}
    if (x === "delete") {
      return;
    }
    if (x === "kick") {
      try {
        await k.groupParticipantsUpdate(m, [n], "remove");
      } catch (ab) {}
      return;
    }
    if (x === "warn") {
      const ac = getWarnCount(m, y);
      const ad = ac + 1;
      setWarnCount(m, y, ad);
      if (ad >= 3) {
        try {
          await k.groupParticipantsUpdate(m, [n], "remove");
          await k.sendMessage(m, {
            text: "🚨 @" + y + " removed after *3 warnings!*\nFor using bad language",
            mentions: [n]
          });
        } catch (ae) {}
      } else {
        await k.sendMessage(m, {
          text: "⚠️ @" + y + " watch your language!\n🔢 *Warning " + ad + "/3*",
          mentions: [n]
        });
      }
      return;
    }
    if (x === "remove") {
      try {
        await k.groupParticipantsUpdate(m, [n], "remove");
        await k.sendMessage(m, {
          text: "🚫 @" + y + " was removed for using bad language.",
          mentions: [n]
        });
      } catch (af) {}
      return;
    }
  } catch (ag) {}
};