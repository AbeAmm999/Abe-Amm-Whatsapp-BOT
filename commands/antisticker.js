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
    return b("🎭 *ANTI STICKER*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const i = getGroupSettings(c);
  const j = parseEnforcerArgs(e, i, "antisticker");
  if (j.error) {
    return b("🎭 *ANTI STICKER*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (i.antisticker ? "ON ✅" :
      "OFF ❌") + "\n⚙️ *Action:* " + (i.antistickerAction || "warn") +
      "\n_Example: .antisticker kick | .antisticker off_\n");
  }
  saveGroupSettings(c, {
    antisticker: j.enabled,
    antistickerAction: j.action
  });
  await b("🎭 *ANTI STICKER*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + j
    .replyText + "\n" + (j.enabled ? "_Stickers from non-admins will be " + (j.action === "warn" ?
      "warned (3 = kick)" : j.action === "delete" ? "silently deleted" : j.action === "kick" ?
      "silently kicked" : "deleted and sender kicked") + "_\n" : "_Stickers are now allowed_\n"));
};
module.exports.enforce = async (k, l, m, n) => {
  try {
    const o = await isBotAdmin(k, m);
    if (!o) {
      return;
    }
    const p = getGroupSettings(m);
    if (!p.antisticker) {
      return;
    }
    const q = l.message || {};
    const r = q.stickerMessage || q.viewOnceMessage?.message?.stickerMessage || q.viewOnceMessageV2?.message
      ?.stickerMessage || q.viewOnceMessageV2Extension?.message?.stickerMessage;
    if (!r) {
      return;
    }
    const s = await isSenderAdmin(k, m, n);
    if (s) {
      return;
    }
    const t = p.antistickerAction || "warn";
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
      const y = addWarn(m, u, "antisticker");
      if (y >= 3) {
        resetWarns(m, u);
        try {
          await k.groupParticipantsUpdate(m, [n], "remove");
          await k.sendMessage(m, {
            text: "🚨 @" + u + " removed after *3 warnings!*\nFor sending stickers",
            mentions: [n]
          });
        } catch (z) {}
      } else {
        await k.sendMessage(m, {
          text: "⚠️ *Warning " + y + "/3* — @" + u + "\n🎭 _Stickers are not allowed in this group!_\n" + (y ===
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
          text: "🚫 @" + u + " removed for sending a sticker!",
          mentions: [n]
        });
      } catch (aa) {}
      return;
    }
  } catch (ab) {}
};