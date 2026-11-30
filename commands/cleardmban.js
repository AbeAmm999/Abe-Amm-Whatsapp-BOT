const {
  clearDMBan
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
  clearDMBan();
  await b("🔨 *DM BANS CLEARED*\n✅ All DM bans lifted\n");
};