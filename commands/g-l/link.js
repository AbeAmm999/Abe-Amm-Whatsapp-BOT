const {
  isBotAdmin,
  isSenderAdmin
} = require("../../lib/utils");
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
    return b("❌ I need to be an admin to get the invite link!");
  }
  try {
    const j = await c.groupInviteCode(d);
    const k = "https://chat.whatsapp.com/" + j;
    const l = await c.groupMetadata(d);
    await b("🔗 *GROUP INVITE LINK*\n📛 *Group:* " + l.subject + "\n🔗 " + k +
      "\n⚠️ _Share carefully — anyone with this link can join!_\n");
  } catch (m) {
    await b("❌ Failed to get invite link: " + m.message);
  }
};