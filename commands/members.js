module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    msg: f
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  try {
    const g = await c.groupMetadata(d);
    const h = g.participants;
    const i = h.map(l => l.id);
    const j = h.map((m, n) => {
      const o = m.id.split("@")[0];
      const p = m.admin === "superadmin" ? "👑" : m.admin === "admin" ? "⭐" : "👤";
      return "" + p + " " + (n + 1) + ". @" + o;
    }).join("\n");
    const k = "👥 *MEMBERS LIST*\n📛 *Group:* " + g.subject + "\n👤 *Total:* " + h.length + "\n" + j +
      "\n👑 Owner ⭐ Admin 👤 Member\n";
    await c.sendMessage(d, {
      text: k,
      mentions: i
    }, {
      quoted: f
    });
  } catch (q) {
    await b("❌ Failed to fetch members: " + q.message);
  }
};