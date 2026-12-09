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
    const delayMs = Number(config.autoViewStatusDelayMs ?? defaults.autoViewStatusDelayMs ?? 0);
    const delayLabel = delayMs >= 60000 ? (delayMs / 60000) + "m" : (delayMs / 1000) + "s";
    return b("👁️ *AUTO VIEW STATUS*\n📍 *Current:* " + (config.autoViewStatus ?? defaults.autoViewStatus ? "ON" : "OFF") +
      "\n⏱️ *Delay:* " + delayLabel +
      "\n\n.autoviewstatus on/off\n.autoviewstatus10s–50s\n.autoviewstatus1m–30m");
  }
  config.autoViewStatus = e === "on";
  if (config.status && typeof config.status === "object") config.status.view = config.autoViewStatus;
  await b("👁️ *AUTO VIEW STATUS*\n📍 *Current:* " + (config.autoViewStatus ?? defaults.autoViewStatus ?
      "✅ *ON* — Bot will automatically view all statuses\n" : "❌ *OFF* — Statuses will not be auto-viewed\n") +
    "");
};