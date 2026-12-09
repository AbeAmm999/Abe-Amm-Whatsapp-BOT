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
    const delayMs = Number(config.autoReactStatusDelayMs ?? defaults.autoReactStatusDelayMs ?? 0);
    const delayLabel = delayMs >= 60000
      ? (delayMs / 60000) + "m"
      : (delayMs / 1000) + "s";
    return b("😀 *AUTO REACT STATUS*\n📍 *Current:* " + (g ? "ON" : "OFF") +
      "\n⏱️ *Delay:* " + delayLabel +
      "\n😀 *Emojis:* " + h +
      "\n\n*Commands:*\n.autoreactstatus on/off\n.autoreactstatus10s, 20s, 30s, 40s, 50s\n.autoreactstatus1m to .autoreactstatus30m\n💡 Change emojis with *.statusemoji*");
  }
  config.autoReactStatus = e === "on";
  config.autoReactStatusEnabledAt = config.autoReactStatus ? Date.now() : 0;
  if (config.status && typeof config.status === "object") config.status.like = config.autoReactStatus;
  const f = (config.statusEmojis || defaults.statusEmojis).join(" ");
  await b("😀 *AUTO REACT STATUS*\n❌ Usage: *.autoreactstatus on/off*\n📍 *Current:* " + (config.autoReactStatus ?
      "✅ *ON* — Bot will react to statuses with: " + f + "\n" : "❌ *OFF* — Bot will not react to statuses\n") +
    "");
};