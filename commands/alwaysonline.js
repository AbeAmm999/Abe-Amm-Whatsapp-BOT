const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌This command is restricted to Owner/sudo only!");
  }
  const e = c[0]?.toLowerCase();
  if (!e || !["on", "off"].includes(e)) {
    const f = config.alwaysOnline ?? defaults.alwaysOnline ?? false;
    return b("🟢 *ALWAYS ONLINE*\n📍 *Current:* " + (f ? "ON ✅" : "OFF ❌") +
      "\n*Usage:* .alwaysonline on/off\n_ON  = always shows online_\n_OFF = real last seen restored_\n");
  }
  config.alwaysOnline = e === "on";
  await b("🟢 *ALWAYS ONLINE*\n📍 *Current:* " + (config.alwaysOnline ? "✅ *ON* — Always showing online\n" :
    "❌ *OFF* — Real last seen restored\n_Restart to fully apply last seen_\n") + "");
};