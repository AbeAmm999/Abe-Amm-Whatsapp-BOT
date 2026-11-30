const config = require("../config");
const defaults = require("../defaults");
const {
  getGroupSettings,
  isBotAdmin
} = require("../lib/utils");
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
    reply: g,
    sock: h,
    jid: i,
    fromGroup: j,
    isSudo: k
  } = f;
  if (!k) {
    return g("❌ Only sudo/owner can use this command!");
  }
  const l = config.prefix || defaults.prefix;
  const m = config.botName || defaults.botName;
  const n = config.ownerNumber || defaults.ownerNumber || "unknown";
  const o = config.autoReactCustom ?? defaults.autoReactCustom ?? [];
  const p = config.autoSaveStatus ?? defaults.autoSaveStatus ?? "off";
  let q = "Not a group";
  if (j) {
    try {
      q = (await isBotAdmin(h, i)) ? "✅ Admin" : "❌ Not Admin";
    } catch (s) {
      q = "❌ Not Admin";
    }
  }
  let r = "_Use inside a group to see group settings_";
  if (j) {
    const t = getGroupSettings(i) || {};
    const u = ["• Anti Link:          " + tog(t.antilink) + (t.antilinkAction ? " — " + t.antilinkAction
        .toUpperCase() : ""), "• Anti Media:         " + tog(t.antimedia) + (t.antimediaAction ? " — " + t
        .antimediaAction.toUpperCase() : ""), "• Anti Sticker:       " + tog(t.antisticker) + (t
        .antistickerAction ? " — " + t.antistickerAction.toUpperCase() : ""), "• Anti Badword:       " + tog(t
        .antibadword) + (t.antibadwordAction ? " — " + t.antibadwordAction.toUpperCase() : ""),
      "• Anti Group Mention: " + tog(t.antigroupmention) + (t.antigroupmentionAction ? " — " + t
        .antigroupmentionAction.toUpperCase() : ""), "• Welcome:            " + tog(t.welcome),
      "• Goodbye:            " + tog(t.goodbye)
    ];
    r = u.join("\n");
  }
  await g("⚙️ *GET SETTINGS*\n🤖 *Bot:* " + m + "\n🔑 *Prefix:* " + l + "\n👑 *Owner:* +" + n + "\n📡 *Mode:* " + (
      config.mode || defaults.mode).toUpperCase() + "\n🌐 *Online:* " + (config.alwaysOnline ?? defaults
      .alwaysOnline ? "✅ Always Online" : "⏱️ Real Last Seen") + "\n📖 *Auto Read:*       " + scopeDisplay(config
      .autoRead ?? defaults.autoRead) + "\n❤️ *Auto React:*      " + scopeDisplay(config.autoReact ?? defaults
      .autoReact) + "\n" + (o.length ? "🎨 *React Custom:*    " + o.join(" ") + "\n" : "") +
    "🎭 *Presence Flex:*   " + presenceMode() + "\n👁️ *View Status:*     " + tog(config.autoViewStatus ??
      defaults.autoViewStatus) + "\n❤️ *React Status:*    " + tog(config.autoReactStatus ?? defaults
      .autoReactStatus) + "\n💾 *Save Status:*     " + (p === "off" ? "❌ OFF" : "✅ " + p.toUpperCase()) +
    "\n🤖 *Chatbot:*         " + tog(config.chatbot ?? defaults.chatbot) + "\n📵 *Anti Call:*       " + tog(config
      .anticall ?? defaults.anticall) + "\n🛡️ *Privacy*\n• Anti Delete:        " + tog(config.antidelete ??
      defaults.antidelete) + "\n• Anti Delete Status: " + tog(config.antideleteStatus ?? defaults
      .antideleteStatus) + "\n• Anti Edit:          " + tog(config.antiedit ?? defaults.antiedit) +
    "\n🛡️ *Bot Admin (this chat):* " + q + "\n🏘️ *Group Settings:*\n" + r.replace(/\n/g, "\n") + "\n");
};