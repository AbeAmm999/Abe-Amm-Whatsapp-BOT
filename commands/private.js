const config = require("../config");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Only sudo/owner can use this command!");
  }
  config.mode = "private";
  await b(" ✅ Bot will now respond to *owner/sudo only*\n");
};