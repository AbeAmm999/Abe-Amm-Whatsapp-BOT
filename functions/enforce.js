const VALID_ACTIONS = ["warn", "delete", "remove", "kick"];

function parseEnforcerArgs(a, b, c) {
  const d = c;
  const e = c + "Action";
  const f = (a[0] || "").toLowerCase();
  const g = (a[1] || "").toLowerCase();
  if (f === "off" || f === "false" || f === "0") {
    return {
      enabled: false,
      action: b[e] || "warn",
      replyText: "❌ *OFF*"
    };
  }
  if (VALID_ACTIONS.includes(f)) {
    return {
      enabled: true,
      action: f,
      replyText: "✅ *ON* — Action: *" + f.toUpperCase() + "*"
    };
  }
  if (VALID_ACTIONS.includes(f) && (g === "on" || g === "off")) {
    return {
      enabled: g === "on",
      action: f,
      replyText: g === "on" ? "✅ *ON* — Action: *" + f.toUpperCase() + "*" : "❌ *OFF*"
    };
  }
  return {
    error: true,
    replyText: "❌ Usage: ." + c + " <action> | off"
  };
}
module.exports = {
  parseEnforcerArgs: parseEnforcerArgs,
  VALID_ACTIONS: VALID_ACTIONS
};