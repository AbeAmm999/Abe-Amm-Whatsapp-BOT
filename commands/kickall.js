const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    fromGroup: e,
    isSudo: f,
    sender: g
  } = a;
  if (!e) {
    return d("❌ Groups only!");
  }
  const h = await isBotAdmin(b, c);
  if (!h) {
    return d("❌ _Bot must be admin!_");
  }
  const i = await isSenderAdmin(b, c, g);
  if (!f && !i) {
    return d("❌ _Admins only!_");
  }
  try {
    const j = await b.groupMetadata(c);
    const k = jidToNum(b.user?.id || "");
    const l = j.participants.filter(p => {
      const q = jidToNum(p.id || "");
      const r = p.admin === "superadmin";
      const s = q === k;
      return !r && !s;
    }).map(t => t.id);
    if (!l.length) {
      return d("ℹ️ _No members to kick!_");
    }
    await d("🚫 *KICK ALL*\n⏳ _Kicking " + l.length + " members..._\n");
    let m = 0;
    let n = 0;
    const o = 5;
    for (let u = 0; u < l.length; u += o) {
      const v = l.slice(u, u + o);
      try {
        await b.groupParticipantsUpdate(c, v, "remove");
        m += v.length;
      } catch (w) {
        n += v.length;
      }
      if (u + o < l.length) {
        await new Promise(x => setTimeout(x, 1500));
      }
    }
    await d("🚫 *KICK ALL — DONE*\n✅ *Kicked:* " + m + "\n" + (n > 0 ? "❌ *Failed:* " + n + "\n" : "") +
      "🛡️ _Creators + bot preserved_\n");
  } catch (y) {
    await d("❌ _Failed: " + y.message + "_");
  }
};