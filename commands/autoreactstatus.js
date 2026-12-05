const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const e = c[0]?.toLowerCase();
  if (!e || !["on", "off"].includes(e)) {
    const g = config.autoReactStatus ?? defaults.autoReactStatus;
    const h = (config.statusEmojis || defaults.statusEmojis).join(" ");
    return b("😀 *AUTO REACT STATUS*\n❌ Usage: *.autoreactstatus on/off*\n📍 *Current:* " + (g ? "ON" : "OFF") +
      "\n😀 *Emojis:* " + h + "\n💡 Change emojis with *.statusemoji*\n");
  }
  config.autoReactStatus = e === "on";
  if (config.status && typeof config.status === "object") config.status.like = config.autoReactStatus;
  const f = (config.statusEmojis || defaults.statusEmojis).join(" ");
  await b("😀 *AUTO REACT STATUS*\n❌ Usage: *.autoreactstatus on/off*\n📍 *Current:* " + (config.autoReactStatus ?
      "✅ *ON* — Bot will react to statuses with: " + f + "\n" : "❌ *OFF* — Bot will not react to statuses\n") +
    "");
};