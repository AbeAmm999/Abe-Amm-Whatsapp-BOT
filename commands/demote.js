const { isBotAdmin, jidToNum } = require("../lib/utils");

const normalizeJid = value => {
  if (typeof value !== "string") return "";
  return value.trim().replace(/:[0-9]+@/, "@");
};

const isUserJid = value =>
  value.endsWith("@s.whatsapp.net") || value.endsWith("@lid");

const getQuotedParticipant = quoted => {
  if (!quoted || typeof quoted !== "object") return "";
  const candidates = [
    quoted.sender,
    quoted.participant,
    quoted.key?.participant,
    quoted.message?.key?.participant,
    quoted.contextInfo?.participant
  ];
  return candidates.map(normalizeJid).find(isUserJid) || "";
};

const resolvePhoneJid = async (sock, jid) => {
  if (!jid || jid.endsWith("@s.whatsapp.net")) return jid;
  if (!jid.endsWith("@lid")) return jid;

  const lookups = [
    () => sock.signalRepository?.lidMapping?.getPNForLID?.(jid),
    () => sock.getPNForLID?.(jid),
    () => sock.getJidFromLid?.(jid)
  ];

  for (const lookup of lookups) {
    try {
      const result = normalizeJid(await lookup());
      if (result.endsWith("@s.whatsapp.net")) return result;
    } catch {}
  }
  return jid;
};

const participantMatches = (participant, target) => {
  const ids = [
    participant?.id,
    participant?.jid,
    participant?.lid,
    participant?.phoneNumber,
    participant?.pn
  ].map(normalizeJid).filter(Boolean);
  return ids.includes(target);
};

module.exports = async ctx => {
  const {
    reply,
    sock,
    jid,
    fromGroup,
    mentions = [],
    quoted,
    isSudo,
    botNumber
  } = ctx;

  if (!fromGroup) return reply("❌ This command can only be used in groups!");
  if (!isSudo) return reply("❌ Only owner and sudo users can use this command!");

  try {
    if (!(await isBotAdmin(sock, jid))) {
      return reply("⬇️ *DEMOTE*\n❌ I need to be an admin first!");
    }

    const mentioned = mentions.map(normalizeJid).find(isUserJid) || "";
    const quotedJid = getQuotedParticipant(quoted);
    let target = mentioned || quotedJid;

    if (!target) {
      return reply("❌ Mention one admin or reply to their message.\nFor all admins, use *.demoteall*.");
    }

    const phoneTarget = await resolvePhoneJid(sock, target);
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata?.participants || [];
    const member = participants.find(item =>
      participantMatches(item, target) || participantMatches(item, phoneTarget)
    );

    if (!member) {
      return reply("❌ Target user was not found in this group. Please mention or reply to the correct member.");
    }

    if (member.admin !== "admin" && member.admin !== "superadmin") {
      const number = jidToNum(member.phoneNumber || member.id || phoneTarget);
      return reply("😌 _@" + number + " is not an admin!_");
    }

    const botIds = [
      botNumber,
      sock.user?.id,
      sock.user?.lid
    ].map(normalizeJid).filter(Boolean);
    if ([member.id, member.lid, member.phoneNumber].map(normalizeJid).some(id => botIds.includes(id))) {
      return reply("😌 _I cannot demote myself._");
    }

    // Use the exact participant ID returned by fresh group metadata.
    const participantJid = normalizeJid(member.id || member.jid || member.lid);
    if (!isUserJid(participantJid)) {
      return reply("❌ Could not resolve this member's WhatsApp ID. No change was made.");
    }

    const result = await sock.groupParticipantsUpdate(jid, [participantJid], "demote");
    const status = Array.isArray(result) ? result[0]?.status : null;
    if (status && Number(status) >= 400) {
      return reply("❌ WhatsApp rejected the demotion (status " + status + "). Check that the bot has permission to change group admins.");
    }

    const number = jidToNum(member.phoneNumber || phoneTarget || participantJid);
    return reply({
      text: "⬇️ *DEMOTED*\n✅ @" + number + " has been demoted!",
      mentions: [member.phoneNumber || participantJid].filter(Boolean)
    });
  } catch (error) {
    return reply("❌ Failed to demote: " + (error?.message || String(error)));
  }
};
