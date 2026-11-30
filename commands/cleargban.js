const {
  clearGBan
} = require("../lib/authStore");
module.exports = async a => {
  const {
    reply: b,
    isOwner: c,
    isSudo: d
  } = a;
  if (!c && !d) {
    return b("❌ *owner and sudo!*");
  }
  clearGBan();
  await b("🔨 *GROUP BANS CLEARED*\n✅ All group bans lifted\n");
};