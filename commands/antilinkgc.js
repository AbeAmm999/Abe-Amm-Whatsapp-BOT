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
const WA_GROUP_LINK_REGEX = /chat\.whatsapp\.com\/[A-Za-z0-9]+/i;
const WA_ME_GROUP_REGEX = /wa\.me\/[A-Za-z0-9]+/i;
const containsGroupLink = a => {
  if (!a || typeof a !== "string") {
    return false;
  }
  return WA_GROUP_LINK_REGEX.test(a) || WA_ME_GROUP_REGEX.test(a);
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
    return c("🚫 *ANTI GROUP LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n");
  }
  const j = getGroupSettings(d);
  const k = parseEnforcerArgs(f, j, "antilinkgc");
  if (k.error) {
    return c("🚫 *ANTI GROUP LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + k
      .replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (j.antilinkgc ? "ON ✅" : "OFF ❌") +
      "\n⚙️ *Action:* " + (j.antilinkgcAction || "warn") + "\n_Example: .antilinkgc kick | .antilinkgc off_\n");
  }
  saveGroupSettings(d, {
    antilinkgc: k.enabled,
    antilinkgcAction: k.action
  });
  await c("🚫 *ANTI GROUP LINK*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n" + k
    .replyText + "\n" + (k.enabled ? "_WhatsApp group links sent by non-admins will be " + (k.action === "warn" ?
      "warned (3 = kick)" : k.action === "delete" ? "silently deleted" : k.action === "kick" ?
      "silently kicked" : "deleted + user kicked") + "_\n" : "_WhatsApp group links are now allowed_\n"));
};
module.exports.enforce = async (l, m, n, o) => {
  try {
    const p = await isBotAdmin(l, n);
    if (!p) {
      return;
    }
    const q = getGroupSettings(n);
    if (!q.antilinkgc) {
      return;
    }
    const r = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption ||
      m.message?.videoMessage?.caption || m.message?.documentMessage?.caption || m.message?.buttonsResponseMessage
      ?.selectedButtonId || "";
    if (!containsGroupLink(r)) {
      return;
    }
    const s = await isSenderAdmin(l, n, o);
    if (s) {
      return;
    }
    const t = q.antilinkgcAction || "warn";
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
      const y = addWarn(n, u, "antilinkgc");
      if (y >= 3) {
        resetWarns(n, u);
        try {
          await l.groupParticipantsUpdate(n, [o], "remove");
          await l.sendMessage(n, {
            text: "🚨 @" + u + " removed after *3 warnings!*\nFor sending WhatsApp group links here",
            mentions: [o]
          });
        } catch (z) {}
      } else {
        await l.sendMessage(n, {
          text: "⚠️ *Warning " + y + "/3* — @" + u +
            "\n🚫 _WhatsApp group links are not allowed in this group!_\n" + (y === 2 ?
              "🚨 _One more = removal!_\n" : ""),
          mentions: [o]
        });
      }
      return;
    }
    if (t === "remove") {
      try {
        await l.groupParticipantsUpdate(n, [o], "remove");
        await l.sendMessage(n, {
          text: "🚫 @" + u + " removed for sending a WhatsApp group link!",
          mentions: [o]
        });
      } catch (aa) {}
      return;
    }
  } catch (ab) {}
};