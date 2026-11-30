const {
  saveGroupSettings,
  getGroupSettings
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    args: e,
    isSudo: f
  } = a;
  if (!d) {
    return b("❌ This command can only be used in groups!");
  }
  if (!f) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const g = e[0]?.toLowerCase().trim();
  if (!g) {
    return b("❌ Provide a word to add!\n_Example: .addbadword badword_");
  }
  if (g.length < 2) {
    return b("❌ Word too short! Minimum 2 characters.");
  }
  if (g.length > 30) {
    return b("❌ Word too long! Maximum 30 characters.");
  }
  const h = getGroupSettings(c);
  const i = h.customBadWords || [];
  if (i.includes(g)) {
    return b("🤬 *BAD WORD LIST*\n⚠️ *\"" + g + "\"* is already listed!\n📋 *Total words:* " + i.length + "\n> *_" +
      (config.botName || defaults.botName || "VANGUARD MD") + "_*");
  }
  i.push(g);
  saveGroupSettings(c, {
    customBadWords: i
  });
  await b("🤬 *BAD WORD ADDED*\n✅ *Added:* \"" + g + "\"\n" + i.length +
    "\n💡 Enable with *.antibadword warn on*\n\n");
};