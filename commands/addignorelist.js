const {
  getIgnoreList,
  addIgnore
} = require("../lib/ignoreStore");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    isSudo: e,
    args: f
  } = a;
  if (!e) {
    return b("❌ Owner/sudo only!");
  }
  const g = f[0] || c;
  const h = getIgnoreList().includes(g);
  if (h) {
    return b("⚠️ _" + g + " is already in the ignore list!_");
  }
  const i = addIgnore(g);
  if (!i) {
    return b("❌ Failed to add to ignore list.");
  }
  const j = d && g === c ? "This group" : g;
  await b("✅ *" + j + "* added to ignore list\n Bot will go dark here\n_Use .remignorelist to restore_\n");
};