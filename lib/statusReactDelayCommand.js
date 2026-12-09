const config = require("../config");

module.exports = delayMs => async ({ reply, isSudo }) => {
  if (!isSudo) return reply("❌ Only sudo/owner can use this command!");
  config.autoReactStatusDelayMs = delayMs;
  const label = delayMs >= 60000 ? (delayMs / 60000) + "m" : (delayMs / 1000) + "s";
  return reply("⏱️ *AUTO REACT STATUS DELAY*\n✅ Delay set to *" + label + "*.\n\nUse *.autoreactstatus on* to enable reactions, or *.autoreactstatus off* to disable.");
};
