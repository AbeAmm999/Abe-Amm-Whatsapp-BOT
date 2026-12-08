const path = require("path");

const CACHE_TTL = 15000;
let groupCache = null;
let groupCacheTime = 0;

const withTimeout = (task, ms, fallback = null) => {
  let timer;
  return Promise.race([
    Promise.resolve().then(task).catch(() => fallback),
    new Promise(resolve => {
      timer = setTimeout(() => resolve(fallback), ms);
    })
  ]).finally(() => clearTimeout(timer));
};

const normalizeUserJid = value => {
  if (typeof value !== "string") return null;
  const jid = value.replace(/:[0-9]+@/, "@").trim();
  return jid.endsWith("@s.whatsapp.net") ? jid : null;
};

const resolveTarget = (args = [], quoted = null, msg = null, jid = null, fromGroup = false) => {
  const input = String(args[0] || "").trim();
  if (input) {
    const number = input.replace(/[^0-9]/g, "");
    if (number.length >= 7) return number + "@s.whatsapp.net";
  }

  const quotedJid =
    normalizeUserJid(quoted?.participant) ||
    normalizeUserJid(quoted?.sender) ||
    normalizeUserJid(quoted?.remoteJid) ||
    normalizeUserJid(quoted?.contextInfo?.participant);

  if (quotedJid) return quotedJid;

  const message = msg?.message || {};
  for (const value of Object.values(message)) {
    const context = value?.contextInfo;
    if (!context) continue;
    const participant = normalizeUserJid(context.participant);
    if (participant && context.quotedMessage) return participant;
    for (const mentioned of context.mentionedJid || []) {
      const userJid = normalizeUserJid(mentioned);
      if (userJid) return userJid;
    }
  }

  // In a private chat, the chat JID identifies the other participant.
  if (!fromGroup) return normalizeUserJid(jid);
  return null;
};

const getGroups = async sock => {
  if (groupCache && Date.now() - groupCacheTime < CACHE_TTL) return groupCache;
  const groups = await sock.groupFetchAllParticipating();
  groupCache = groups || {};
  groupCacheTime = Date.now();
  return groupCache;
};

module.exports = async ctx => {
  const {
    sock,
    msg,
    jid,
    reply,
    args = [],
    quoted,
    fromGroup = false
  } = ctx;

  const target = resolveTarget(args, quoted, msg, jid, fromGroup);
  if (!target) {
    return reply("❌ *Stalk:* Sila masukkan nombor, reply mesej pengguna, atau mention pengguna.\nContoh: *.stalk +6738399443*");
  }

  const number = target.split("@")[0].replace(/:[0-9]+$/, "");
  const numberCheck = await withTimeout(() => sock.onWhatsApp(target), 5000, null);
  if (Array.isArray(numberCheck) && numberCheck[0] && numberCheck[0].exists === false) {
    return reply("📱 *Number:* +" + number + "\n❌ Nombor ini tidak berdaftar di WhatsApp.");
  }

  // Each lookup is isolated. A failed or stalled endpoint must not stop the report.
  const [picture, status, groups] = await Promise.all([
    withTimeout(() => sock.profilePictureUrl(target, "image"), 7000, null),
    withTimeout(() => sock.fetchStatus(target), 7000, null),
    withTimeout(() => getGroups(sock), 9000, null)
  ]);

  const bio = typeof status === "string"
    ? status
    : status?.status || status?.text || null;

  const commonGroups = [];
  if (groups && typeof groups === "object") {
    for (const group of Object.values(groups)) {
      const participants = Array.isArray(group?.participants) ? group.participants : [];
      const member = participants.find(item => {
        const participantJid = normalizeUserJid(item?.id || item?.jid);
        return participantJid === target;
      });
      if (member) {
        commonGroups.push({
          name: group.subject || "Unnamed group",
          members: participants.length,
          admin: member.admin === "admin" || member.admin === "superadmin"
        });
      }
    }
  }

  const lines = [
    "📱 *Number:* +" + number,
    "💬 *Bio:* " + (bio ? String(bio).replace(/[\r\n]+/g, " ").slice(0, 300) : "_No bio available_"),
    "🖼️ *DP:* " + (picture ? "Found ✅" : "Not available ❌"),
    "",
    "👥 *Common Groups:* " + commonGroups.length,
    commonGroups.length
      ? commonGroups.map((group, index) =>
          (index + 1) + ". " + (group.admin ? "👑 " : "👥 ") +
          group.name + " _(" + group.members + " members)_"
        ).join("\n")
      : "_No common groups found or group lookup unavailable_"
  ];

  // Send a text report only. Avoid image upload/send failures hiding all results.
  return reply(lines.join("\n"));
};
