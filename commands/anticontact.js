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
const isContactMessage = a => {
  if (!a?.message) {
    return false;
  }
  const b = a.message;
  return Boolean(b.contactMessage || b.contactsArrayMessage);
};
module.exports = async c => {
  const {
    reply: d,
    jid: e,
    fromGroup: f,
    args: g,
    isSudo: h,
    sock: i
  } = c;
  if (!f) {
    return d("❌ This command can only be used in groups!");
  }
  if (!h) {
    return d("❌ Only sudo/owner can use this command!");
  }
  const j = await isBotAdmin(i, e);
  if (!j) {
    return d("👤 *ANTI CONTACT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const k = getGroupSettings(e);
  const l = parseEnforcerArgs(g, k, "anticontact");
  if (l.error) {
    return d("👤 *ANTI CONTACT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + l
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (k.anticontact ? "ON ✅" :
      "OFF ❌") + "\n⚙️ *Action:* " + (k.anticontactAction || "warn") +
      "\n_Example: .anticontact kick | .anticontact off_\n");
  }
  saveGroupSettings(e, {
    anticontact: l.enabled,
    anticontactAction: l.action
  });
  await d("👤 *ANTI CONTACT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + l
    .replyText + "\n" + (l.enabled ? "_Contact cards sent by non-admins will be " + (l.action === "warn" ?
      "warned (3 = kick)" : l.action === "delete" ? "silently deleted" : l.action === "kick" ?
      "silently kicked" : "deleted + user kicked") + "_\n" : "_Contacts are now allowed_\n"));
};
module.exports.enforce = async (m, n, o, p) => {
  try {
    const q = await isBotAdmin(m, o);
    if (!q) {
      return;
    }
    const r = getGroupSettings(o);
    if (!r.anticontact) {
      return;
    }
    if (!isContactMessage(n)) {
      return;
    }
    const s = await isSenderAdmin(m, o, p);
    if (s) {
      return;
    }
    const t = r.anticontactAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(t)) {
      return;
    }
    const u = jidToNum(p);
    await new Promise(v => setTimeout(v, 1000));
    try {
      await m.sendMessage(o, {
        delete: n.key
      });
    } catch (w) {
      return;
    }
    if (t === "delete") {
      return;
    }
    if (t === "kick") {
      try {
        await m.groupParticipantsUpdate(o, [p], "remove");
      } catch (x) {}
      return;
    }
    if (t === "warn") {
      const y = addWarn(o, u, "anticontact");
      if (y >= 3) {
        resetWarns(o, u);
        try {
          await m.groupParticipantsUpdate(o, [p], "remove");
          await m.sendMessage(o, {
            text: "🚨 @" + u + " removed after *3 warnings!*\nFor sending contact cards here",
            mentions: [p]
          });
        } catch (z) {}
      } else {
        await m.sendMessage(o, {
          text: "⚠️ *Warning " + y + "/3* — @" + u + "\n👤 _Contact cards are not allowed in this group!_\n" + (
            y === 2 ? "🚨 _One more = removal!_\n" : ""),
          mentions: [p]
        });
      }
      return;
    }
    if (t === "remove") {
      try {
        await m.groupParticipantsUpdate(o, [p], "remove");
        await m.sendMessage(o, {
          text: "🚫 @" + u + " removed for sending a contact card!",
          mentions: [p]
        });
      } catch (aa) {}
      return;
    }
  } catch (ab) {}
};