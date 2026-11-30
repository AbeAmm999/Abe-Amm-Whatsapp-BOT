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
const getMemberSets = f => {
  const g = new Set();
  const h = new Set();
  for (const i of f || []) {
    const j = normalizeJid(i.id || i.jid);
    if (!j) {
      continue;
    }
    g.add(j);
    if (i.admin) {
      h.add(j);
    }
  }
  return {
    memberSet: g,
    adminSet: h
  };
};
const punish = async (k, l, m, n, o) => {
  if (o === "delete") {
    return;
  }
  if (o === "kick") {
    try {
      await k.groupParticipantsUpdate(l, [m], "remove");
    } catch (p) {}
    return;
  }
  if (o === "remove") {
    try {
      await k.groupParticipantsUpdate(l, [m], "remove");
      await k.sendMessage(l, {
        text: "🚫 @" + n + " removed for tagging a member.",
        mentions: [m]
      });
    } catch (q) {}
    return;
  }
  if (o === "warn") {
    const r = addWarn(l, n, "antitagmem");
    if (r >= 3) {
      resetWarns(l, n);
      try {
        await k.groupParticipantsUpdate(l, [m], "remove");
        await k.sendMessage(l, {
          text: "🚨 @" + n + " removed after *3 warnings!*",
          mentions: [m]
        });
      } catch (s) {}
    } else {
      try {
        await k.sendMessage(l, {
          text: "⚠️ *Warning " + r + "/3* — @" + n + "\nDo not tag members in this group.",
          mentions: [m]
        });
      } catch (t) {}
    }
  }
};
module.exports = async u => {
  const {
    reply: v,
    sock: w,
    jid: x,
    fromGroup: y,
    args: z,
    isSudo: aa
  } = u;
  if (!y) {
    return v("❌ This command can only be used in groups!");
  }
  if (!aa) {
    return v("❌ Only sudo/owner can use this command!");
  }
  const ab = await isBotAdmin(w, x);
  if (!ab) {
    return v("❌ *I need to be an admin first!*");
  }
  const ac = getGroupSettings(x);
  const ad = parseEnforcerArgs(z, ac, "antitagmem");
  if (ad.error) {
    return v("📣 *ANTI TAG MEMBER*\n" + ad.replyText + "\n*Actions:* warn, delete, remove, kick\n📍 *Current:* " + (
        ac.antitagmem ? "ON ✅" : "OFF ❌") + "\n⚙️ *Action:* " + (ac.antitagmemAction || "warn") +
      "\n_Example: .antitagmem kick | .antitagmem off_");
  }
  saveGroupSettings(x, {
    antitagmem: ad.enabled,
    antitagmemAction: ad.action
  });
  await v("📣 *ANTI TAG MEMBER*\n" + ad.replyText + "\n" + (ad.enabled ? "_Tagging members by non-admins will be " +
      (ad.action === "warn" ? "warned (3 = kick)" : ad.action === "delete" ? "silently deleted" : ad.action ===
        "kick" ? "silently kicked" : "deleted and user kicked") + "_\n" : "_Members are now free to be tagged_\n"
      ));
};
module.exports.enforce = async (ae, af, ag, ah, ai = {}) => {
  try {
    const aj = await isBotAdmin(ae, ag);
    if (!aj) {
      return;
    }
    const ak = getGroupSettings(ag);
    if (!ak.antitagmem) {
      return;
    }
    const al = await getParticipants(ae, ag);
    if (!al.length) {
      return;
    }
    const am = al.map(aw => normalizeJid(aw.id || aw.jid)).filter(Boolean);
    const an = getMentions(af, ai.mentions || [], am);
    if (!an.length) {
      return;
    }
    const {
      memberSet: ao,
      adminSet: ap
    } = getMemberSets(al);
    const aq = an.filter(ax => {
      const ay = normalizeJid(ax);
      return ao.has(ay) && !ap.has(ay);
    });
    if (!aq.length) {
      return;
    }
    const ar = await isSenderAdmin(ae, ag, ah);
    if (ar) {
      return;
    }
    try {
      await ae.sendMessage(ag, {
        delete: af.key
      });
    } catch (az) {
      return;
    }
    const au = ak.antitagmemAction || "warn";
    if (!["warn", "delete", "remove", "kick"].includes(au)) {
      return;
    }
    const av = jidToNum(ah);
    await punish(ae, ag, ah, av, au);
  } catch (ba) {}
};