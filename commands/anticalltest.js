const {
  getMessage,
  formatMessage
} = require("../lib/anticallhelper");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c,
    sock: d,
    sender: e
  } = a;
  if (!c) {
    return b("❌ *ACCESS DENIED*\n🔒 Owner/Sudo only command.\n");
  }
  const f = a.args[0]?.toLowerCase() || "voice";
  if (!["voice", "video"].includes(f)) {
    return b("❌ *INVALID TYPE*\nUse: voice or video\nExample: .anticalltest video\n");
  }
  const g = getMessage();
  const h = d.user?.name || "VANGUARD MD";
  const i = formatMessage(g, {
    caller: e.split("@")[0],
    me: h,
    calltype: f,
    time: new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Brunei",
      hour12: true
    })
  });
  return b("🧪 *ANTI-CALL TEST*\n" + ("📞 *Test Type:* " + f.toUpperCase() + "\n") + ("👤 *Simulated Caller:* @" + e
    .split("@")[0] + "\n") + "💬 *Message Preview:*\n" + i + "\n");
};