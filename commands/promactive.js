const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
const {
  isActive,
  getTopActive
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    isSudo: g
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const h = await isSenderAdmin(c, d, f);
  if (!g && !h) {
    return b("❌ Only admins can use this command!");
  }
  const i = await isBotAdmin(c, d);
  if (!i) {
    return b("❌ I need to be an admin to promote members!");
  }
  if (!isActive(d)) {
    return b("⏸️ *Active counter is OFF*\nUse `.active on` to enable tracking first.");
  }
  const j = getTopActive(d, 3).filter(q => q.count > 0);
  if (j.length === 0) {
    return b("📊 No active users to promote yet!");
  }
  const k = await c.groupMetadata(d);
  const l = new Set(k.participants.filter(r => r.admin === "admin" || r.admin === "superadmin").map(s => jidToNum(s
    .id)));
  const m = [];
  const n = [];
  const o = [];
  for (const t of j) {
    o.push(t.num + "@s.whatsapp.net");
    if (l.has(t.num)) {
      n.push(t);
    } else {
      m.push(t);
    }
  }
  let p = "╭───────────────━⊷\n┃ ⭐ *PROACTIVE RESULTS*\n╰───────────────━⊷\n";
  if (m.length > 0) {
    const u = m.map(v => v.num + "@s.whatsapp.net");
    try {
      await c.groupParticipantsUpdate(d, u, "promote");
      p += "✅ *Promoted (" + m.length + "):*\n";
      m.forEach((w, x) => {
        const y = ["🥇", "🥈", "🥉"];
        p += y[x] + " @" + w.num + " — 💬" + w.count + " msgs\n";
      });
    } catch (z) {
      p += "❌ Failed to promote: " + z.message + "\n";
    }
  }
  if (n.length > 0) {
    p += "\n😎 *Already Admin (" + n.length + "):*\n";
    n.forEach((aa, ab) => {
      p += "• @" + aa.num + " — 💬" + aa.count + " msgs\n";
    });
  }
  await b({
    text: p,
    mentions: o
  });
};