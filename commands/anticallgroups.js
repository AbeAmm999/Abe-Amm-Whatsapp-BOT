const { setScopeMode, getAntiCallConfig, getScopeMode, VALID_MODES } = require("../lib/anticallhelper");
module.exports = async ctx => {
  const { args = [], reply, isSudo } = ctx;
  if (!isSudo) return reply("❌ Owner/Sudo only command.");
  const mode = String(args[0] || "").toLowerCase();
  const scope = "groups";
  if (!mode) {
    const config = getAntiCallConfig();
    const current = getScopeMode(config, scope);
    return reply("📵 *ANTI-CALL groups*\nScope: " + scope.toUpperCase() + "\nMode: " + current.toUpperCase() +
      "\n\nUse: .anticallgroups msg / decline / block / off");
  }
  if (!VALID_MODES.includes(mode)) return reply("❌ Invalid mode. Use: msg, decline, block, off.");
  if (!setScopeMode(scope, mode)) return reply("❌ Could not update " + scope + " anti-call mode.");
  return reply("✅ Anti-call " + scope.toUpperCase() + " mode: " + mode.toUpperCase());
};
