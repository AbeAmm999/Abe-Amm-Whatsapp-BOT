const {
  resetMessage,
  setMode,
  DEFAULT_CONFIG
} = require("../lib/anticallhelper");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ *ACCESS DENIED*\n🔒 Owner/Sudo only command.\n");
  }
  const e = c[0]?.toLowerCase();
  if (!e) {
    const f = resetMessage();
    const g = setMode("msg");
    if (f && g) {
      return b("🔄 *FULL RESET*\n✅ Mode: MSG\n✅ Message: Default\n✅ Custom: Disabled\n");
    } else {
      return b("❌ *RESET FAILED*\nSome settings could not be reset.\n");
    }
  }
  if (e === "msg" || e === "message") {
    const h = resetMessage();
    return b(h ? "\n✅ *MESSAGE RESET*\n\nRestored to default.\n" : "\n❌ *FAILED*\n\nCould not reset.\n");
  }
  if (e === "mode") {
    const i = setMode("msg");
    return b(i ? "\n✅ *MODE RESET*\n\nMode set to MSG.\n" : "\n❌ *FAILED*\n\nCould not reset mode.\n");
  }
  return b("❌ *UNKNOWN OPTION*\nUsage: .anticallreset [msg|mode]\n(no args = reset everything)\n");
};