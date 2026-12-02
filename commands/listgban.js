const {
  getGBanList
} = require("../lib/authStore");
const DEV = "123721465471064";
module.exports = async a => {
  const {
    reply: b,
    isOwner: c,
    isSudo: d
  } = a;
  if (!c && !d) {
    return b("❌ *owner and sudo!*");
  }
  const e = getGBanList().filter(g => g !== DEV);
  if (!e.length) {
    return b("🔨 *GROUP BAN LIST*\n✅ No users group banned\n");
  }
  const f = e.map((h, i) => "" + (i + 1) + ". +" + h).join("\n");
  await b("🔨 *GROUP BANS (" + e.length + ")*\n" + f + "\n");
};