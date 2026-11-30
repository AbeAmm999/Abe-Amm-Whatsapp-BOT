const {
  getStatus,
  VALID_MODES
} = require("../lib/anticallhelper");
const modeCommand = require("./anticallmode");
const msgCommand = require("./anticallmsg");
const resetCommand = require("./anticallreset");
const statusCommand = require("./anticallstatus");
const testCommand = require("./anticalltest");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ *ACCESS DENIED*\n🔒 Only *owner* or *sudo* users can\n   configure anti-call settings.\n");
  }
  const e = c[0]?.toLowerCase();
  if (!e) {
    const f = getStatus();
    return b("📵 *ANTI-CALL SYSTEM*\n" + ("📍 *Current Mode:* " + f.mode.toUpperCase() + "\n") + ("🔔 *Status:* " +
        (f.enabled ? "✅ ON" : "❌ OFF") + "\n") + ("📝 *Custom Msg:* " + (f.useCustomMessage ? "✅ Yes" : "❌ No") +
        "\n") +
      "🛠️ *QUICK COMMANDS:*\n*.anticall msg* — Decline + message\n*.anticall decline* — Decline only\n*.anticall block* — Decline + block\n*.anticall off* — Disable\n🛠️ *ADVANCED COMMANDS:*\n• .anticallmode — Switch modes\n• .anticallmsg — Set custom msg\n• .anticallreset — Reset defaults\n• .anticallstatus — Full status\n• .anticalltest — Test message\n> *Variables:* {caller}, {me}, {calltype}, {time}"
      );
  }
  if (VALID_MODES.includes(e)) {
    return modeCommand(a);
  }
  if (e === "msgset" || e === "setmsg" || e === "msg") {
    a.args = c.slice(1);
    return msgCommand(a);
  }
  if (e === "reset" || e === "msgreset") {
    a.args = c.slice(1);
    return resetCommand(a);
  }
  if (e === "status") {
    return statusCommand(a);
  }
  if (e === "test") {
    a.args = c.slice(1);
    return testCommand(a);
  }
  return b("❌ *UNKNOWN COMMAND*\nUse *.anticall* for help.\n");
};