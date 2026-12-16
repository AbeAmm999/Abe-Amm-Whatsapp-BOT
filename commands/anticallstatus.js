const {
  getStatus,
  getMessage
} = require("../lib/anticallhelper");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ *ACCESS DENIED*\n🔒 Owner/Sudo only command.\n");
  }
  const d = getStatus();
  const e = getMessage();
  return b("📊 *ANTI-CALL STATUS*\n" + ("🔘 *Enabled:* " + (d.enabled ? "✅ Yes" : "❌ No") + "\n") + (
      "🎚️ *Default Mode:* " + d.mode.toUpperCase() + "\n") + ("📱 *DM Mode:* " + (d.dmsMode || d.mode).toUpperCase() + "\n") + ("👥 *Group Mode:* " + (d.groupsMode || d.mode).toUpperCase() + "\n") + ("🔔 *Notify Owner:* " + (d.notifyOwner ? "✅ Yes" :
      "❌ No") + "\n") + ("📝 *Custom Message:* " + (d.useCustomMessage ? "✅ Yes" : "❌ No") + "\n") +
    "💬 *Current Message:*\n" + ("_" + e + "_\n") +
    "🛠️ *COMMANDS:*\n• .anticallmode — Switch modes\n• .anticallmsg — Set message\n• .anticallreset — Reset defaults\n• .anticalltest — Test message\n"
    );
};