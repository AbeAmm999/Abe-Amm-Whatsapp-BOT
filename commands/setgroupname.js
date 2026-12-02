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
    return b("❌ I need to be an admin to change the group name!");
  }
  const k = g.join(" ").trim();
  if (!k) {
    return b("❌ Provide a new group name!\n_Example: .setgroupname My Group_");
  }
  if (k.length > 100) {
    return b("❌ Group name too long! Maximum 100 characters.");
  }
  try {
    await c.groupUpdateSubject(d, k);
    await b("✅ _Mission Completed Successfully_");
  } catch (l) {
    await b("❌ Failed to change group name: " + l.message);
  }
};