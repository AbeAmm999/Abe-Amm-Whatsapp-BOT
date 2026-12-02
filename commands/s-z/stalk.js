const fs = require("fs");
const path = require("path");
const NO_DP = path.join(__dirname, "..", "assets", "nodp.jpeg");
let groupCache = null;
let groupCacheTime = 0;
const CACHE_TTL = 15000;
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
const resolveTarget = (c, d, e) => {
  if (c[0]) {
    const g = c[0].replace(/[^0-9]/g, "").trim();
    if (g.length >= 7) {
      return g + "@s.whatsapp.net";
    }
  }
  if (d?.sender) {
    const h = d.sender.replace(/:[0-9]+@/, "@");
    if (h.endsWith("@s.whatsapp.net")) {
      return h;
    }
  }
  const f = e.message;
  for (const i of Object.keys(f || {})) {
    const j = f[i]?.contextInfo?.mentionedJid;
    if (j?.length) {
      return j[0];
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
  const r = resolveTarget(p, q, m);
  if (!r) {
    return o("┃ 📱 *Number:* +");
  }
  const s = r.replace("@s.whatsapp.net", "").replace(/:[0-9]+@/, "").trim();
  try {
    const ad = await l.onWhatsApp(r);
    if (!ad?.[0]?.exists) {
      return o("┃ 📱 *Number:* +" + s + "* is not on WhatsApp!\n");
    }
  } catch (ae) {}
  await o("┃ 📱 *Number:* +" + s + "_\n");
  const [t, u, v] = await Promise.allSettled([l.profilePictureUrl(r, "image").catch(() => null), l.fetchStatus(r)
    .catch(() => null), Promise.race([getGroups(l), new Promise((af, ag) => setTimeout(() => ag(new Error(
      "timeout")), 15000))]).catch(() => null)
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