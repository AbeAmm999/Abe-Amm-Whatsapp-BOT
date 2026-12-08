const fs = require("fs");
const path = require("path");
const NO_DP = path.join(__dirname, "..", "assets", "nodp.jpeg");
let groupCache = null;
let groupCacheTime = 0;
const CACHE_TTL = 15000;
const withTimeout = (promise, ms) => Promise.race([
  Promise.resolve(promise),
  new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
]);
const getGroups = async a => {
  const b = Date.now();
  if (groupCache && b - groupCacheTime < CACHE_TTL) {
    return groupCache;
  }
  groupCache = await a.groupFetchAllParticipating();
  groupCacheTime = Date.now();
  setTimeout(() => {
    groupCache = null;
    groupCacheTime = 0;
  }, CACHE_TTL);
  return groupCache;
};
const normalizeUserJid = value => {
  if (typeof value !== "string") return null;
  const jid = value.replace(/:[0-9]+@/, "@").trim();
  return jid.endsWith("@s.whatsapp.net") ? jid : null;
};
const resolveTarget = (args = [], quoted = null, msg = null) => {
  const input = String(args[0] || "").trim();
  if (input) {
    const number = input.replace(/[^0-9]/g, "");
    if (number.length >= 7) return number + "@s.whatsapp.net";
  }

  // Prefer the actual quoted participant. Group JIDs are not valid user targets.
  const quotedJid = normalizeUserJid(quoted?.participant) ||
    normalizeUserJid(quoted?.sender) ||
    normalizeUserJid(quoted?.remoteJid);
  if (quotedJid) return quotedJid;

  // Fallback to raw WhatsApp contextInfo if the dispatcher did not populate quoted.
  const message = msg?.message || {};
  for (const value of Object.values(message)) {
    const context = value?.contextInfo;
    const participant = normalizeUserJid(context?.participant);
    if (participant && context?.quotedMessage) return participant;
    for (const jid of context?.mentionedJid || []) {
      const userJid = normalizeUserJid(jid);
      if (userJid) return userJid;
    }
  }
  return null;
};
module.exports = async k => {
  const {
    sock: l,
    msg: m,
    jid: n,
    reply: o,
    args: p,
    quoted: q
  } = k;
  // In a one-to-one chat, WhatsApp may omit participant from quoted
  // contextInfo. The chat JID is the other person in that direct chat.
  const directChatTarget = !k.fromGroup && q &&
    typeof n === "string" && n.endsWith("@s.whatsapp.net")
      ? n.replace(/:[0-9]+@/, "@")
      : null;
  const r = resolveTarget(p, q, m) || directChatTarget;
  if (!r) {
    return o("┃ 📱 *Number:* +");
  }
  const s = r.replace("@s.whatsapp.net", "").replace(/:[0-9]+@/, "").trim();
  try {
    const ad = await withTimeout(l.onWhatsApp(r), 5000);
    if (!ad?.[0]?.exists) {
      return o("┃ 📱 *Number:* +" + s + "* is not on WhatsApp!\n");
    }
  } catch (ae) {
    // If WhatsApp's number lookup is slow or unavailable, continue with
    // profile/status/group checks instead of leaving the command at Number.
  }
  await o("┃ 📱 *Number:* +" + s + "_\n");
  // Bound each WhatsApp lookup so one stalled request cannot block the
  // final .stalk report indefinitely.
  const [t, u, v] = await Promise.allSettled([
    withTimeout(l.profilePictureUrl(r, "image"), 8000).catch(() => null),
    withTimeout(l.fetchStatus(r), 8000).catch(() => null),
    withTimeout(getGroups(l), 12000).catch(() => null)
  ]);
  const w = t.status === "fulfilled" ? t.value : null;
  const x = u.status === "fulfilled" ? u.value : null;
  const y = v.status === "fulfilled" ? v.value : null;
  const z = x?.status || x?.text || null;
  const aa = [];
  if (y) {
    for (const [ah, ai] of Object.entries(y)) {
      const aj = (ai.participants || []).some(ak => {
        const al = (ak.id || "").replace(/:[0-9]+@/, "@");
        return al === r || al.startsWith(s + "@");
      });
      if (aj) {
        const am = (ai.participants || []).find(ao => {
          const ap = (ao.id || "").replace(/:[0-9]+@/, "@");
          return ap === r || ap.startsWith(s + "@");
        });
        const an = am?.admin === "admin" || am?.admin === "superadmin";
        aa.push({
          name: ai.subject,
          isAdmin: an,
          members: ai.participants?.length || 0
        });
      }
    }
  }
  const ab = aa.length ? aa.map(aq => "┃ " + (aq.isAdmin ? "👑" : "👥") + " " + aq.name + " _(" + aq.members +
    " members)_").join("\n") : "┃ _No common groups_";
  const ac = "┃ 📱 *Number:* +" + s + "\n┃ 💬 *Bio:* " + (z || "_No bio set_") + "\n┃ 🖼️ *DP:* " + (w ? "Found ✅" :
    "None ❌") + "\n┃\n┃ 👥 *Common Groups:* " + aa.length + "\n" + ab + "\n";
  try {
    if (w) {
      await l.sendMessage(n, {
        image: {
          url: w
        },
        caption: ac,
        mentions: [r]
      }, {
        quoted: m
      });
    } else {
      const ar = fs.existsSync(NO_DP) ? fs.readFileSync(NO_DP) : null;
      if (ar) {
        await l.sendMessage(n, {
          image: ar,
          caption: ac,
          mentions: [r]
        }, {
          quoted: m
        });
      } else {
        await l.sendMessage(n, {
          text: ac,
          mentions: [r]
        }, {
          quoted: m
        });
      }
    }
  } catch (au) {
    await o(ac);
  }
};