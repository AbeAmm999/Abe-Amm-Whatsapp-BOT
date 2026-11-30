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
    const i = g.find(l => l.admin === "superadmin");
    const j = f.creation ? new Date(f.creation * 1000).toLocaleString("en-GB", {
      timeZone: "Asia/Brunei"
    }) : "Unknown";
    await b("👥 *GROUP INFO*\n📛 *Name:* " + f.subject + "\n🆔 *JID:* " + d + "\n📝 *Description:*\n_" + (f.desc ||
        "No description set") + "_\n👑 *Owner:* +" + (i ? i.id.split("@")[0] : "Unknown") + "\n📅 *Created:* " +
      j + "\n👤 *Total Members:* " + g.length + "\n⭐ *Admins:* " + h.length + "\n🙋 *Regular:* " + (g.length - h
        .length) + "\n🔒 *Announce:* " + (f.announce ? "Yes (Admin only)" : "No") + "\n🔗 *Restrict:* " + (f
        .restrict ? "Yes" : "No") + "\n");
  } catch (m) {
    await b("❌ Failed to fetch group info: " + m.message);
  }
};