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
    return b("👁️ *AUTO VIEW STATUS*\n❌ Usage: *.autoviewstatus on/off*\n📍 *Current:* " + (config.autoViewStatus ?? defaults.autoViewStatus ?
      "ON" : "OFF") + "\n");
  }
  config.autoViewStatus = e === "on";
  if (config.status && typeof config.status === "object") config.status.view = config.autoViewStatus;
  await b("👁️ *AUTO VIEW STATUS*\n❌ Usage: *.autoviewstatus on/off*\n📍 *Current:* " + (config.autoViewStatus ?? defaults.autoViewStatus ?
      "✅ *ON* — Bot will automatically view all statuses\n" : "❌ *OFF* — Statuses will not be auto-viewed\n") +
    "");
};