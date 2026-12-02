const config = require("../config");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const e = c.join(" ").trim();
  if (!e) {
    return b("❌ Provide a new bot name!\n_Example: .setbotname VANGUARD MD_");
  }
  if (e.length > 30) {
    return b("❌ Name too long! Maximum 30 characters.");
  }
  const f = config.botName;
  config.botName = e;
  await b("🤖 *BOT NAME UPDATED*\n📝 *Old:* " + f + "\n✅ *New:* " + e);
};