const os = require("os");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    sock: c
  } = a;
  const d = c.user?.id || "Unknown";
  const e = c.user?.name || config.botName || defaults.botName;
  const f = os.platform();
  const g = os.arch();
  const h = process.version;
  const i = require("@whiskeysockets/baileys/package.json").version;
  await b("📱 *DEVICE INFO*\n🤖 *Bot Name:* " + e + "\n📞 *Bot JID:* " + d + "\n🖥️ *Runtime*\n• OS: " + f + " (" +
    g + ")\n• Node.js: " + h + "\n• Baileys: v" + i + "\n🌐 *Browser Tag:* VANGUARD MD — Chrome\n");
};