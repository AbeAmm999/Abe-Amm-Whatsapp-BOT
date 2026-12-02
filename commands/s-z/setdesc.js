const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    args: g,
    isSudo: h
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const i = await isSenderAdmin(c, d, f);
  if (!h && !i) {
    return b("❌ Only admins can use this command!");
  }
  const j = await isBotAdmin(c, d);
  if (!j) {
    return b("❌ I need to be an admin to change the group description!");
  }
  const k = g.join(" ").trim();
  if (!k) {
    return b("❌ Provide a new description!\n_Example: .setdesc Welcome to our group!_");
  }
  if (k.length > 500) {
    return b("❌ Description too long! Maximum 500 characters.");
  }
  try {
    await c.groupUpdateDescription(d, k);
    await b("✅ _Mission Completed Successfully_");
  } catch (l) {
    await b("❌ Failed to update description: " + l.message);
  }
};