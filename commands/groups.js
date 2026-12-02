const config = require("../config");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Only sudo/owner can use this command!");
  }
  config.mode = "groups";
  await b("👥 *GROUPS MODE*\n✅ Bot will now respond to *groups only*\n⚠️ DMs/inbox are now blocked\n");
};