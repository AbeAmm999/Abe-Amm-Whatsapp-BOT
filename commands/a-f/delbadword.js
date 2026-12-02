const {
  saveGroupSettings,
  getGroupSettings
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    args: e,
    isSudo: f
  } = a;
  if (!d) {
    return b("❌ This works in groups only");
  }
  if (!f) {
    return b("❌ Only sudo/owner can use this command");
  }
  const g = e[0]?.toLowerCase().trim();
  if (!g) {
    return b("❌ Give a word to delete\nExample: .delbadword f***");
  }
  const h = getGroupSettings(c);
  let i = h.customBadWords || [];
  if (!i.includes(g)) {
    return b("❌ The Word provided was not found");
  }
  i = i.filter(j => j !== g);
  saveGroupSettings(c, {
    customBadWords: i
  });
  await b("✅ Removed: \"" + g + "\"\n📋 Remaining: " + i.length);
};