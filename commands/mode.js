const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c,
    args: d,
    prefix: e,
    command: f
  } = a;
  if (!c) {
    return b("❌ *Access Denied:* Only Sudo/Owner can change bot modes.");
  }
  const g = d[0]?.toLowerCase();
  if (!g || !["public", "private", "groups", "inbox"].includes(g)) {
    return b("⚙️ *MODE SWITCH*\n📥 *" + e + f + " inbox*\n👥 *" + e + f + " groups*\n🔓 *" + e + f +
      " public*\n🔒 *" + e + f + " private*\n> Current Mode: *" + (config.mode || defaults.mode || "public") + "*"
      );
  }
  config.mode = g;
  let h = "⚙️";
  let i = "";
  switch (g) {
    case "public":
      h = "🔓";
      i = "Bot is now *Global*. Everyone can use commands.";
      break;
    case "private":
      h = "🔒";
      i = "Bot is now *Personal*. Only Sudo/Owner can use commands.";
      break;
    case "groups":
      h = "👥";
      i = "Bot will now respond to *Groups only*.";
      break;
    case "inbox":
      h = "📥";
      i = "Bot will now respond to *DMs/Inbox only*.";
      break;
  }
  await b("" + h + " *MODE UPDATED*\n🏷️ *New Status:* " + g.toUpperCase() + "\n✨ " + i +
    "\n> *_VANGUARD MD is on fire 🔥_*");
};