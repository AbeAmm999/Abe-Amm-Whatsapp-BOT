const config = require("../config");
const defaults = require("../defaults");
const tog = a => a ? "✅ ON" : "❌ OFF";
const scopeDisplay = b => {
  if (!b || b === "off" || b === false) {
    return "❌ OFF";
  }
  if (b === true || b === "all") {
    return "✅ ALL";
  }
  if (b === "groups") {
    return "👥 GROUPS";
  }
  if (b === "dms") {
    return "💬 DMS";
  }
  return String(b).toUpperCase();
};
const presenceMode = () => {
  const c = config.autoRecordType ?? defaults.autoRecordType ?? "off";
  const d = config.autoRecord ?? defaults.autoRecord ?? "off";
  const e = config.autoType ?? defaults.autoType ?? "off";
  if (c && c !== "off" && c !== false) {
    return "🔀 RecordType — " + scopeDisplay(c);
  }
  if (d && d !== "off" && d !== false) {
    return "🎙️ Record — " + scopeDisplay(d);
  }
  if (e && e !== "off" && e !== false) {
    return "⌨️ Type — " + scopeDisplay(e);
  }
  return "❌ OFF";
};
module.exports = async f => {
  const {
    reply: g
  } = f;
  const h = config.prefix || defaults.prefix;
  const i = config.botName || defaults.botName;
  const j = config.autoReactCustom ?? defaults.autoReactCustom ?? [];
  const k = config.autoSaveStatus ?? defaults.autoSaveStatus ?? "off";
  await g("⚙️ *BOT STATUS*\n🤖 *Name:* " + i + "\n📡 *Mode:* " + (config.mode || defaults.mode).toUpperCase() +
    "\n🔑 *Prefix:* " + h + "\n🌐 *Online:* " + (config.alwaysOnline ?? defaults.alwaysOnline ?
      "✅ Always Online" : "⏱️ Real Last Seen") + "\n📖 *Auto Read:*        " + scopeDisplay(config.autoRead ??
      defaults.autoRead) + "\n❤️ *Auto React:*       " + scopeDisplay(config.autoReact ?? defaults.autoReact) +
    "\n" + (j.length ? "🎨 *React Custom:*     " + j.join(" ") + "\n" : "") + "🎭 *Presence Flex:*    " +
    presenceMode() + "\n👁️ *View Status:*      " + tog(config.autoViewStatus ?? defaults.autoViewStatus) +
    "\n❤️ *React Status:*     " + tog(config.autoReactStatus ?? defaults.autoReactStatus) +
    "\n💾 *Save Status:*      " + (k === "off" ? "❌ OFF" : "✅ " + k.toUpperCase()) + "\n🤖 *Chatbot:*          " +
    tog(config.chatbot ?? defaults.chatbot) + "\n📵 *Anti Call:*        " + tog(config.anticall ?? defaults
      .anticall) + "\n🛡️ *Privacy*\n• Anti Delete:         " + tog(config.antidelete ?? defaults.antidelete) +
    "\n• Anti Delete Status:  " + tog(config.antideleteStatus ?? defaults.antideleteStatus) +
    "\n• Anti Edit:           " + tog(config.antiedit ?? defaults.antiedit) + "\n😀 *Status Emojis:* " + (config
      .statusEmojis || defaults.statusEmojis).join(" ") + "\n");
};