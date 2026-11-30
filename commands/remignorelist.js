const {
  getIgnoreList,
  removeIgnore
} = require("../lib/ignoreStore");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    isSudo: d,
    args: e
  } = a;
  if (!d) {
    return b("❌ Owner/sudo only!");
  }
  const f = e[0] || c;
  if (!getIgnoreList().includes(f)) {
    return b("⚠️ _" + f + " is not in the ignore list!_");
  }
  const g = removeIgnore(f);
  if (!g) {
    return b("❌ Failed to remove from ignore list.");
  }
  await b("✅ *" + f + "* removed from ignore list\n 🤖 Bot is active here again!\n");
};