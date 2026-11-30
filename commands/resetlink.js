const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    sender: e,
    fromGroup: f,
    isSudo: g
  } = a;
  if (!f) {
    return b("❌ This command can only be used in groups!");
  }
  const h = await isSenderAdmin(c, d, e);
  if (!g && !h) {
    return b("❌ Only admins can use this command!");
  }
  const i = await isBotAdmin(c, d);
  if (!i) {
    return b("❌ I need to be an admin to reset the group link!");
  }
  try {
    const j = await c.groupRevokeInvite(d);
    await b("🔗 *LINK RESET*\n✅ Group link successfully reset!\n\n📌 *New Link:*\nhttps://chat.whatsapp.com/" + j);
  } catch (k) {
    await b("❌ Failed to reset group link!\n_" + k.message + "_");
  }
};