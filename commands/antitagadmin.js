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
  extractMentions: getMentions
} = require("../lib/antitagHelper");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
const normalizeJid = a => {
  if (!a || typeof a !== "string") {
    return "";
  }
  return a.replace(/:[0-9]+@/, "@").trim();
};
const getParticipants = async (b, c) => {
  try {
    const d = await b.groupMetadata(c);
    return d?.participants || [];
  } catch (e) {
    return [];
  }
};
const getAdminSet = f => {
  return new Set((f || []).filter(g => g?.admin).map(h => normalizeJid(h.id || h.jid)).filter(Boolean));
};
const warnOrKick = async (i, j, k, l, m) => {
  if (m === "delete") {
    return;
  }
  if (m === "kick") {
    try {
      await i.groupParticipantsUpdate(j, [k], "remove");
    } catch (n) {}
    return;
  }
  if (m === "remove") {
    try {
      await i.groupParticipantsUpdate(j, [k], "remove");
      await i.sendMessage(j, {
        text: "🚫 @" + l + " removed for tagging an admin.",
        mentions: [k]
      });
    } catch (o) {}
    return;
  }
  if (m === "warn") {
    const p = addWarn(j, l, "antitagadmin");
    if (p >= 3) {
      resetWarns(j, l);
      try {
        await i.groupParticipantsUpdate(j, [k], "remove");
        await i.sendMessage(j, {
          text: "🚨 @" + l + " removed after *3 warnings!*",
          mentions: [k]
        });
      } catch (q) {}
    } else {
      try {
        await i.sendMessage(j, {
          text: "⚠️ *Warning " + p + "/3* — @" + l + "\nDo not tag admins in this group.",
          mentions: [k]
        });
      } catch (r) {}
    }
  }
};
module.exports = async s => {
  const {
    reply: t,
    sock: u,
    jid: v,
    fromGroup: w,
    args: x,
    isSudo: y
  } = s;
  if (!w) {
    return t("❌ This command can only be used in groups!");
  }
  if (!y) {
    return t("❌ Only sudo/owner can use this command!");
  }
  const z = await isBotAdmin(u, v);
  if (!z) {
    return t("❌ *I need to be an admin first!*");
  }
  const aa = getGroupSettings(v);
  const ab = parseEnforcerArgs(x, aa, "antitagadmin");
  if (ab.error) {
    return t("📣 *ANTI TAG ADMIN*\n" + ab.replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (
        aa.antitagadmin ? "ON ✅" : "OFF ❌") + "\n⚙️ *Action:* " + (aa.antitagadminAction || "warn") +
      "\n_Example: .antitagadmin kick | .antitagadmin off_");
  }
  saveGroupSettings(v, {
    antitagadmin: ab.enabled,
    antitagadminAction: ab.action
  });
  await t("📣 *ANTI TAG ADMIN*\n" + ab.replyText + "\n" + (ab.enabled ? "_Tagging admins by non-admins will be " + (
    ab.action === "warn" ? "warned (3 = kick)" : ab.action === "delete" ? "silently deleted" : ab.action ===
    "kick" ? "silently kicked" : "deleted and user kicked") + "_\n" : "_Admins can now be tagged freely_\n"));
};
module.exports.enforce = async (ac, ad, ae, af, ag = {}) => {
  try {
    const ah = await isBotAdmin(ac, ae);
    if (!ah) {
      return;
    }
    const ai = getGroupSettings(ae);
    if (!ai.antitagadmin) {
      return;
    }
    const aj = await getParticipants(ac, ae);
    if (!aj.length) {
      return;
    }
    const ak = aj.map(ar => normalizeJid(ar.id || ar.jid)).filter(Boolean);
    const al = getMentions(ad, ag.mentions || [], ak);
    if (!al.length) {
      return;
    }
    const am = getAdminSet(aj);
    const an = al.filter(au => am.has(normalizeJid(au)));
    if (!an.length) {
      return;
    }
    const ao = await isSenderAdmin(ac, ae, af);
    if (ao) {
      return;
    }
    try {
      await ac.sendMessage(ae, {
        delete: ad.key
      });
    } catch (av) {
      return;
    }
    const ap = ai.antitagadminAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(ap)) {
      return;
    }
    const aq = jidToNum(af);
    await warnOrKick(ac, ae, af, aq, ap);
  } catch (aw) {}
};