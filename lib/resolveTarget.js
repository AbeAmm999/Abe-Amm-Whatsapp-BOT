const {
  jidToNum
} = require("./utils");
const stripDevice = a => a ? a.replace(/:[0-9]+@/, "@") : null;
const getLidNumber = b => {
  const c = stripDevice(b);
  if (!c) {
    return null;
  }
  return c.split("@")[0];
};
const resolveRealJid = async (d, e, f) => {
  const g = stripDevice(e);
  if (!g) {
    return null;
  }
  if (g.endsWith("@s.whatsapp.net")) {
    return g;
  }
  if (g.endsWith("@lid")) {
    if (typeof d.getJidFromLid === "function") {
      try {
        const h = await d.getJidFromLid(g);
        if (h && h !== g) {
          return stripDevice(h);
        }
      } catch (i) {}
    }
    if (f && f.endsWith("@g.us")) {
      try {
        const j = await d.groupMetadata(f);
        const k = getLidNumber(g);
        const l = (j.participants || []).find(m => {
          const n = m.lid ? getLidNumber(m.lid) : null;
          return n === k;
        });
        if (l?.id) {
          return stripDevice(l.id);
        }
      } catch (o) {}
    }
  }
  return null;
};
const resolveTarget = async (p, q, r, s, t) => {
  const u = jidToNum(s.user?.id || "");
  let v = null;
  const w = r.message || {};
  for (const ab of Object.keys(w)) {
    const ac = w[ab]?.contextInfo?.mentionedJid || [];
    for (const ad of ac) {
      const ae = jidToNum(ad);
      if (ae && ae !== u) {
        v = ad;
        break;
      }
    }
    if (v) {
      break;
    }
  }
  if (!v && q?.sender) {
    v = q.sender;
  }
  if (!v && p?.[0]) {
    const af = p[0].replace(/[^0-9]/g, "").trim();
    if (af.length >= 7 && af !== u) {
      v = af + "@s.whatsapp.net";
    }
  }
  if (!v) {
    return {
      num: null
    };
  }
  const x = stripDevice(v);
  const y = jidToNum(x);
  const z = await resolveRealJid(s, x, t);
  const aa = z || x;
  return {
    num: y,
    jid: x,
    realJid: z,
    displayJid: aa
  };
};
module.exports = {
  resolveTarget: resolveTarget,
  resolveLid: resolveRealJid
};