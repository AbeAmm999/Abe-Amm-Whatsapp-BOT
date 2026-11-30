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
const isForwardedMessage = a => {
  if (!a?.message) {
    return false;
  }
  const b = a.message;
  for (const c of Object.keys(b)) {
    const d = b[c];
    if (d && typeof d === "object") {
      if (d.contextInfo?.isForwarded) {
        return true;
      }
      if (d.contextInfo?.forwardingScore > 0) {
        return true;
      }
    }
  }
  return false;
};
module.exports = async e => {
  const {
    reply: f,
    jid: g,
    fromGroup: h,
    args: i,
    isSudo: j,
    sock: k
  } = e;
  if (!h) {
    return f("❌ This command can only be used in groups!");
  }
  if (!j) {
    return f("❌ Only sudo/owner can use this command!");
  }
  const l = await isBotAdmin(k, g);
  if (!l) {
    return f("🔁 *ANTI FORWARD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const m = getGroupSettings(g);
  const n = parseEnforcerArgs(i, m, "antiforward");
  if (n.error) {
    return f("🔁 *ANTI FORWARD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + n
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (m.antiforward ? "ON ✅" :
      "OFF ❌") + "\n⚙️ *Action:* " + (m.antiforwardAction || "warn") +
      "\n_Example: .antiforward kick | .antiforward off_\n");
  }
  saveGroupSettings(g, {
    antiforward: n.enabled,
    antiforwardAction: n.action
  });
  await f("🔁 *ANTI FORWARD*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + n
    .replyText + "\n" + (n.enabled ? "_Forwarded messages by non-admins will be " + (n.action === "warn" ?
      "warned (3 = kick)" : n.action === "delete" ? "silently deleted" : n.action === "kick" ?
      "silently kicked" : "deleted + user kicked") + "_\n" : "_Forwarded messages are now allowed_\n"));
};
module.exports.enforce = async (o, p, q, r) => {
  try {
    const s = await isBotAdmin(o, q);
    if (!s) {
      return;
    }
    const t = getGroupSettings(q);
    if (!t.antiforward) {
      return;
    }
    if (!isForwardedMessage(p)) {
      return;
    }
    const u = await isSenderAdmin(o, q, r);
    if (u) {
      return;
    }
    const v = t.antiforwardAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(v)) {
      return;
    }
    const w = jidToNum(r);
    await new Promise(x => setTimeout(x, 1000));
    try {
      await o.sendMessage(q, {
        delete: p.key
      });
    } catch (y) {
      return;
    }
    if (v === "delete") {
      return;
    }
    if (v === "kick") {
      try {
        await o.groupParticipantsUpdate(q, [r], "remove");
      } catch (z) {}
      return;
    }
    if (v === "warn") {
      const aa = addWarn(q, w, "antiforward");
      if (aa >= 3) {
        resetWarns(q, w);
        try {
          await o.groupParticipantsUpdate(q, [r], "remove");
          await o.sendMessage(q, {
            text: "🚨 @" + w + " removed after *3 warnings!*\nFor sending forwarded messages here",
            mentions: [r]
          });
        } catch (ab) {}
      } else {
        await o.sendMessage(q, {
          text: "⚠️ *Warning " + aa + "/3* — @" + w +
            "\n🔁 _Forwarded messages are not allowed in this group!_\n" + (aa === 2 ?
              "🚨 _One more = removal!_\n" : ""),
          mentions: [r]
        });
      }
      return;
    }
    if (v === "remove") {
      try {
        await o.groupParticipantsUpdate(q, [r], "remove");
        await o.sendMessage(q, {
          text: "🚫 @" + w + " removed for sending a forwarded message!",
          mentions: [r]
        });
      } catch (ac) {}
      return;
    }
  } catch (ad) {}
};