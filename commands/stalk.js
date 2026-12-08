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

const normalizeJid = value => {
  if (typeof value !== "string") return null;
  const jid = value.replace(/:[0-9]+@/, "@").trim();
  return jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid") ? jid : null;
};

const extractQuotedTarget = quoted => {
  if (!quoted || typeof quoted !== "object") return null;
  const candidates = [
    quoted.participant,
    quoted.sender,
    quoted.key?.participant,
    quoted.message?.key?.participant,
    quoted.contextInfo?.participant,
    quoted.contextInfo?.remoteJid
  ];
  for (const candidate of candidates) {
    const jid = normalizeJid(candidate);
    if (jid) return jid;
  }
  return null;
};

const resolveTarget = (ctx) => {
  const { args = [], quoted, mentions = [], jid, fromGroup = false } = ctx;
  const input = String(args[0] || "").trim();
  if (input) {
    const number = input.replace(/[^0-9]/g, "");
    if (number.length >= 7) return number + "@s.whatsapp.net";
  }

  for (const mention of mentions) {
    const mentionedJid = normalizeJid(mention);
    if (mentionedJid) return mentionedJid;
  }

  const quotedJid = extractQuotedTarget(quoted);
  if (quotedJid) return quotedJid;

  if (!fromGroup) return normalizeJid(jid);
  return null;
};

const resolvePhoneJid = async (sock, jid) => {
  if (!jid || jid.endsWith("@s.whatsapp.net")) return jid;
  if (!jid.endsWith("@lid")) return jid;

  const converters = [
    () => typeof sock.getPNForLID === "function" ? sock.getPNForLID(jid) : null,
    () => typeof sock.getJidFromLid === "function" ? sock.getJidFromLid(jid) : null,
    () => sock.signalRepository?.lidMapping?.getPNForLID?.(jid)
  ];
  for (const convert of converters) {
    const result = await withTimeout(convert, 2500, null);
    const phoneJid = normalizeJid(result);
    if (phoneJid?.endsWith("@s.whatsapp.net")) return phoneJid;
  }
  return jid;
};

const getGroups = async sock => {
  if (groupCache && Date.now() - groupCacheTime < CACHE_TTL) return groupCache;
  const groups = await sock.groupFetchAllParticipating();
  groupCache = groups || {};
  groupCacheTime = Date.now();
  return groupCache;
};

const participantMatches = (participant, target, targetLid) => {
  const ids = [
    participant?.id,
    participant?.jid,
    participant?.phoneNumber,
    participant?.pn,
    participant?.lid
  ].map(normalizeJid).filter(Boolean);
  return ids.includes(target) || (targetLid && ids.includes(targetLid));
};

module.exports = async ctx => {
  const { sock, msg, reply, args = [] } = ctx;
  let target = resolveTarget(ctx);

  if (!target) {
    return reply("❌ *Stalk:* Sila masukkan nombor, reply mesej pengguna, atau mention pengguna.\nContoh: *.stalk +6738399443*");
  }

  const originalTarget = target;
  target = await resolvePhoneJid(sock, target);
  const number = target.split("@")[0].replace(/:[0-9]+$/, "");
  const numberCheck = await withTimeout(() => sock.onWhatsApp(target), 5000, null);

  if (Array.isArray(numberCheck) && numberCheck[0]?.exists === false) {
    return reply("📱 *Number:* +" + number + "\n❌ Nombor ini tidak berdaftar di WhatsApp.");
  }

  const [picture, status, groups] = await Promise.all([
    withTimeout(() => sock.profilePictureUrl(target, "image"), 7000, null),
    withTimeout(() => sock.fetchStatus(target), 7000, null),
    withTimeout(() => getGroups(sock), 9000, null)
  ]);

  const statusValue = Array.isArray(status) ? status[0] : status;
  const bio = typeof statusValue === "string"
    ? statusValue
    : statusValue?.status || statusValue?.text || statusValue?.statusMessage || null;

  const commonGroups = [];
  if (groups && typeof groups === "object") {
    for (const group of Object.values(groups)) {
      const participants = Array.isArray(group?.participants) ? group.participants : [];
      const member = participants.find(item =>
        participantMatches(item, target, originalTarget.endsWith("@lid") ? originalTarget : null)
      );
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
    "💬 *Bio:* " + (bio ? String(bio).replace(/[\r\n]+/g, " ").slice(0, 300) : "_No bio available or not visible_"),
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

  return reply(lines.join("\n"));
};
