const config = require("../config");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Only sudo/owner can use this command!");
  }
  config.mode = "inbox";
  await b("📥 *INBOX MODE*\n✅ Bot will now respond to *DMs/inbox only*\n⚠️ Groups are now blocked\n");
};