const fs = require("fs");
const path = require("path");
const config = require("../config");
const CONFIG_FILE = path.join(__dirname, "..", "data", "config.json");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Command for Owner/sudo only!");
  }
  const e = c[0]?.toLowerCase();
  if (!e || !["on", "off"].includes(e)) {
    const g = config.antideleteStatus ? "ON" : "OFF";
    return b("🛡️ *Status Antidelete*\nUsage: .antideletestatus on/off\n" + ("📍 Current: " + g));
  }
  config.antideleteStatus = e === "on";
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  } catch (h) {
    return b("❌ Failed to save config: " + h.message);
  }
  const f = config.antideleteStatus ? "ON ✅" : "OFF ❌";
  return b("🛡️ *Status Antidelete* is now *" + f + "*");
};