module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  try {
    const f = await c.groupMetadata(d);
    const g = f.participants;
    const h = g.filter(k => k.admin === "admin" || k.admin === "superadmin");
    const i = g.filter(l => l.admin === "superadmin");
    const j = g.filter(m => !m.admin);
    await b("┃ 📛 *Group:* " + f.subject + "\n┃\n┃ 👤 *Total Members:* " + g.length + "\n┃ 👑 *Super Admins:* " + i
      .length + "\n┃ ⭐ *Admins:* " + h.length + "\n┃ 🙋 *Regular:* " + j.length + "\n╰───────────────━⊷");
  } catch (n) {
    await b("❌ Failed to fetch group info: " + n.message);
  }
};