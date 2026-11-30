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
  const j = parseEnforcerArgs(f, i, "antigroupmention");
  if (j.error) {
    return b("📢 *ANTI GROUP MENTION*\n\n" + j.replyText +
      "\n\n*Actions:*\n• `warn`   — Warn user (3 warnings = kick)\n• `remove` — Kick + send message\n• `kick`   — Kick silently (no message) 🗿\n• `delete` — Just delete message\n\n━━━━━━━━━━━━━━━━━━━━\n📍 *Status:* " +
      (i.antigroupmention ? "✅ ON" : "❌ OFF") + "\n⚙️ *Action:* `" + (i.antigroupmentionAction || "warn") +
      "`\n\n_Example: .antigroupmention kick | .antigroupmention off_");
  }
  saveGroupSettings(d, {
    antigroupmention: j.enabled,
    antigroupmentionAction: j.action
  });
  await b("📢 *ANTI GROUP MENTION*\n\n" + (j.enabled ? "✅ *ENABLED*\n⚙️ Action: *" + j.action.toUpperCase() + "*" :
    "❌ *DISABLED*"));
};
const resolveSender = async (k, l, m) => {
  if (!l?.endsWith("@lid")) {
    return l;
  }
  try {
    const n = await k.groupMetadata(m);
    const o = n.participants.find(p => p.lid === l || p.id === l);
    return o?.id || l;
  } catch (q) {
    return l;
  }
};
const detectGroupMention = r => {
  try {
    const s = r?.message;
    if (!s) {
      return false;
    }
    if (s.statusMentionMessage) {
      return true;
    }
    const t = s.extendedTextMessage?.contextInfo || s.imageMessage?.contextInfo || s.videoMessage?.contextInfo || s
      .documentMessage?.contextInfo || s.audioMessage?.contextInfo || s.stickerMessage?.contextInfo || s
      .reactionMessage?.contextInfo || s.buttonsMessage?.contextInfo || s.listMessage?.contextInfo;
    if (t?.statusJidList?.length > 0) {
      return true;
    }
    const u = s.viewOnceMessage?.message || s.viewOnceMessageV2?.message || s.viewOnceMessageV2Extension?.message;
    if (u) {
      const x = u.imageMessage?.contextInfo || u.videoMessage?.contextInfo || u.extendedTextMessage?.contextInfo;
      if (x?.statusJidList?.length > 0) {
        return true;
      }
      if (x?.statusMentionMessage) {
        return true;
      }
      if (u.statusMentionMessage) {
        return true;
      }
    }
    const v = s.extendedTextMessage?.contextInfo;
    if (v?.remoteJid === "status@broadcast") {
      return true;
    }
    if (t?.forwardedNewsletterMessageInfo?.newsletterJid || v?.forwardedNewsletterMessageInfo?.newsletterJid) {
      return true;
    }
    const w = JSON.stringify(s).toLowerCase();
    if (w.includes("statusjidlist") || w.includes("statusmentionmessage") || w.includes("status@broadcast")) {
      return true;
    }
    return false;
  } catch (y) {
    return false;
  }
};
const isForwardedOrReplied = z => {
  try {
    const aa = z?.message;
    if (!aa) {
      return false;
    }
    const ab = aa.extendedTextMessage?.contextInfo || aa.imageMessage?.contextInfo || aa.videoMessage?.contextInfo ||
      aa.documentMessage?.contextInfo || aa.audioMessage?.contextInfo;
    if (ab?.stanzaId && ab?.participant) {
      return true;
    }
    if (ab?.isForwarded && ab?.forwardingScore > 0) {
      return true;
    }
    return false;
  } catch (ac) {
    return false;
  }
};
const deleteMessage = async (ad, ae, af, ag) => {
  try {
    if (!af?.key?.id || !ae) {
      return false;
    }
    await ad.sendMessage(ae, {
      delete: {
        remoteJid: ae,
        fromMe: false,
        id: af.key.id,
        participant: ag
      }
    });
    return true;
  } catch (ah) {
    return false;
  }
};
const kickUser = async (ai, aj, ak) => {
  try {
    if (!ak || !aj) {
      return false;
    }
    await ai.groupParticipantsUpdate(aj, [ak], "remove");
    return true;
  } catch (al) {
    return false;
  }
};
const sendPunishmentMessage = async (am, an, ao, ap) => {
  try {
    if (!ao || typeof ao !== "string" || ao.trim() === "") {
      return false;
    }
    if (!an || !ap) {
      return false;
    }
    await am.sendMessage(an, {
      text: ao,
      mentions: [ap]
    });
    return true;
  } catch (aq) {
    return false;
  }
};
module.exports.enforceCard = async (ar, au, av) => {
  try {
    const aw = getGroupSettings(av);
    if (!aw.antigroupmention) {
      return;
    }
    if (!detectGroupMention(au)) {
      return;
    }
    if (isForwardedOrReplied(au)) {
      return;
    }
    const ax = au.key?.id;
    if (!ax || processedMessages.has(ax)) {
      return;
    }
    processedMessages.add(ax);
    setTimeout(() => processedMessages.delete(ax), 60000);
    const ay = au.key.participant || au.key.remoteJid;
    if (!ay) {
      return;
    }
    const az = await resolveSender(ar, ay, av);
    const ba = await isBotAdmin(ar, av);
    if (!ba) {
      return;
    }
    const bb = await isSenderAdmin(ar, av, az);
    if (bb) {
      return;
    }
    const bc = await deleteMessage(ar, av, au, ay);
    if (!bc) {
      return;
    }
    await new Promise(bg => setTimeout(bg, 600));
    const bd = aw.antigroupmentionAction || "warn";
    const be = jidToNum(az);
    const bf = az.endsWith("@lid") ? az : be + "@s.whatsapp.net";
    if (bd === "delete") {
      return;
    }
    if (bd === "kick") {
      await kickUser(ar, av, bf);
      return;
    }
    if (bd === "remove") {
      const bh = await kickUser(ar, av, bf);
      if (bh) {
        const bi = "🚫 @" + be + " has been removed!\nReason: Mentioned this group in status.";
        await sendPunishmentMessage(ar, av, bi, bf);
      }
      return;
    }
    if (bd === "warn") {
      const bj = addWarn(av, be, "antigroupmention");
      if (bj >= 3) {
        resetWarns(av, be);
        const bk = await kickUser(ar, av, bf);
        if (bk) {
          const bl = "🚨 @" + be + " removed after 3 warnings!\nGroup status mentions are not allowed.";
          await sendPunishmentMessage(ar, av, bl, bf);
        }
      } else {
        const bm = "⚠️ *Warning " + bj + "/3* — @" + be + "\nDo not mention this group in your status!" + (bj ===
          2 ? "\n\n🚨 One more = removal!" : "");
        await sendPunishmentMessage(ar, av, bm, bf);
      }
    }
  } catch (bn) {}
};