const config = require("../config");

module.exports = async ctx => {
  const { reply, args = [], isSudo } = ctx;

  if (!isSudo) {
    return reply("❌ Command for Owner/sudo only!");
  }

  const action = String(args[0] || "").toLowerCase();
  if (action && !["on", "off"].includes(action)) {
    return reply("Usage: .antideletestatus on/off");
  }

  if (!action) {
    return reply(
      "🛡️ *Status Antidelete*\nUsage: .antideletestatus on/off\n" +
      "📍 Current: " + (config.antideleteStatus ? "ON" : "OFF")
    );
  }

  // config is a context-aware proxy to the live bot configuration.
  // Do not JSON.stringify(proxy): it serializes as an empty object and can
  // overwrite the separate config file with {}.
  config.antideleteStatus = action === "on";

  return reply(
    "🛡️ *Status Antidelete* is now *" +
    (config.antideleteStatus ? "ON ✅" : "OFF ❌") + "*"
  );
};
