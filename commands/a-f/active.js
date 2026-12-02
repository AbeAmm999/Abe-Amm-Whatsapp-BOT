const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
const {
  isActive,
  setActive
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    args: g,
    isSudo: h
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const i = await isSenderAdmin(c, d, f);
  const j = h || i;
  const k = (g[0] || "").toLowerCase();
  if (!k || k === "status") {
    const l = isActive(d);
    const m = l ? "✅ *Active counter is ON*\n📊 Counting messages..." :
      "⏸️ *Active counter is OFF*\n💤 Not saving message data";
    return b(m);
  }
  if (k === "on") {
    if (!j) {
      return b("❌ Only admins can enable this!");
    }
    const n = await isBotAdmin(c, d);
    if (!n) {
      return b("❌ I need to be an admin to track activity!");
    }
    setActive(d, true);
    return b("✅ *Active counter enabled!*\n📊 I will now track message activity in this group.");
  }
  if (k === "off") {
    if (!h && !i) {
      return b("❌ Only admins can disable this!");
    }
    setActive(d, false);
    return b("⏸️ *Active counter disabled!*\n🗑️ All message data has been cleared.");
  }
  return b("❓ Usage: `.active on` | `.active off` | `.active status`");
};