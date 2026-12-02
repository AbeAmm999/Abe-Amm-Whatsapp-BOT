const {
  clearIgnore
} = require("../lib/ignoreStore");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Owner/sudo only!");
  }
  clearIgnore();
  await b("\n🔊 *IGNORE LIST CLEARED*\n\n\n✅ All chats restored\n🤖 Bot is fully active everywhere\n");
};