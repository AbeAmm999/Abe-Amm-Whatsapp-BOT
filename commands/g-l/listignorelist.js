const {
  getIgnoreList
} = require("../lib/ignoreStore");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Owner/sudo only!");
  }
  const d = getIgnoreList();
  if (!d.length) {
    return b("\n🔊 *IGNORE LIST*\n\n\n✅ No chats are ignored\n🤖 Bot is active everywhere\n");
  }
  const e = d.map((f, g) => g + 1 + ". `" + f + "`").join("\n");
  await b("\n" + ("🔇 *IGNORE LIST (" + d.length + ")*\n") + "\n\n" + (e + "\n") +
    "\n_Use .remignorelist <jid> or .clearignorelist_");
};