const {
  saveGroupSettings,
  getGroupSettings
} = require("../lib/utils");
const fs = require("fs");
const path = require("path");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    isSudo: e,
    sock: f
  } = a;
  if (!d) {
    return b("❌ Groups only!");
  }
  if (!e) {
    return b("❌ Owner/sudo only!");
  }
  const g = getGroupSettings(c);
  const h = [];
  if (g.antilink) {
    h.push("🔗 Anti Link");
  }
  if (g.antimedia) {
    h.push("🖼️ Anti Media");
  }
  if (g.antisticker) {
    h.push("🎭 Anti Sticker");
  }
  if (g.antibadword) {
    h.push("🤬 Anti Badword");
  }
  if (g.antigroupmention) {
    h.push("📢 Anti Group Mention");
  }
  if (g.welcome) {
    h.push("👋 Welcome");
  }
  if (g.goodbye) {
    h.push("👋 Goodbye");
  }
  saveGroupSettings(c, {
    antilink: false,
    antilinkAction: "warn",
    antimedia: false,
    antimediaAction: "warn",
    antisticker: false,
    antistickerAction: "warn",
    antibadword: false,
    antibadwordAction: "warn",
    antigroupmention: false,
    antigroupmentionAction: "warn",
    welcome: false,
    welcomeMsg: null,
    goodbye: false,
    goodbyeMsg: null
  });
  try {
    const i = path.join(__dirname, "..", "groupstore", c, "warns.json");
    if (fs.existsSync(i)) {
      fs.unlinkSync(i);
    }
  } catch (j) {}
  if (!h.length) {
    return b(
      "🔄 *GROUP RESET*\nℹ️ _Nothing was ON — already clean!_\n✅ *All settings reset!*\n🗑️ *Warns cleared!*\n*Was ON:*\n"
      );
  }
  await b(
    "🔄 *GROUP RESET*\nℹ️ _Nothing was ON — already clean!_\n✅ *All settings reset!*\n🗑️ *Warns cleared!*\n*Was ON:*\n" +
    h.map(k => "• " + k).join("\n") + "\n");
};