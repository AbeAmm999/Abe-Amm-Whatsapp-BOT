let groupCache = null;
let groupCacheTime = 0;
const CACHE_TTL = 15000;
const getGroups = async a => {
  const b = Date.now();
  if (groupCache && b - groupCacheTime < CACHE_TTL) {
    return groupCache;
  }
  groupCache = await a.groupFetchAllParticipating();
  groupCacheTime = b;
  setTimeout(() => {
    groupCache = null;
    groupCacheTime = 0;
  }, CACHE_TTL);
  return groupCache;
};
const normalize = c => {
  if (!c) {
    return "";
  }
  return String(c).replace(/:[0-9]+@/, "@").replace(/@.+/, "").replace(/[^0-9]/g, "").trim();
};
const resolveTarget = (d, e, f, g) => {
  const h = normalize(g.user?.id);
  if (d[0]) {
    const j = normalize(d[0]);
    if (j && j.length >= 7 && j !== h) {
      return j;
    }
  }
  if (e?.sender) {
    const k = normalize(e.sender);
    if (k && k !== h) {
      return k;
    }
  }
  const i = f.message || {};
  for (const l of Object.keys(i)) {
    const m = i[l]?.contextInfo?.mentionedJid;
    if (!m) {
      continue;
    }
    for (const n of m) {
      const o = normalize(n);
      if (o && o !== h) {
        return o;
      }
    }
  }
  return null;
};
module.exports = async p => {
  const {
    sock: q,
    msg: r,
    jid: s,
    reply: t,
    args: u,
    quoted: v,
    command: w
  } = p;
  const x = w === "gcgc2";
  const y = resolveTarget(u, v, r, q);
  if (!y) {
    return t("👥 *GCGC*\n❌ No target provided\nUsage:\n.gcgc @user\n.gcgc 256xxxxxxxx");
  }
  await t("👥 *GCGC*\n⏳ Scanning +" + y + "...");
  let z;
  try {
    z = await Promise.race([getGroups(q), new Promise((ac, ad) => setTimeout(() => ad(new Error("timeout")),
      15000))]);
  } catch {
    return t("👥 *GCGC*\n❌ Failed to fetch groups");
  }
  const aa = [];
  for (const [, ae] of Object.entries(z)) {
    const af = ae.participants || [];
    const ag = af.find(ah => {
      const ai = normalize(ah.id);
      const aj = normalize(ah.lid);
      return ai === y || aj === y;
    });
    if (ag) {
      aa.push({
        name: ae.subject,
        admin: ag.admin === "admin" || ag.admin === "superadmin"
      });
    }
  }
  if (!aa.length) {
    return t("👥 *GCGC*\n😶 No common groups with +" + y);
  }
  const ab = aa.map(ak => (ak.admin ? "👑" : "👥") + " " + ak.name).join("\n");
  if (x) {
    return t("👥 *GCGC2 | +" + y + "*\n" + ("📊 " + aa.length + " common groups\n" + ab));
  }
  return t("👥 *GCGC | +" + y + "*\n" + ("📊 Found in *" + aa.length + "* groups\n") + ("*Common groups:*\n" + ab));
};