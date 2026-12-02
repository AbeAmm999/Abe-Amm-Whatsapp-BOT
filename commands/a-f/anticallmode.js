const {
  setMode,
  getStatus,
  VALID_MODES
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
    const h = getStatus();
    return b("📵 *ANTI-CALL MODE*\n" + ("🎚️ *Current:* " + h.mode.toUpperCase() + "\n") + ("🔘 *Status:* " + (h
        .enabled ? "✅ ON" : "❌ OFF") + "\n") +
      "🛠️ *MODES:*\n• msg — Decline + message\n• decline — Decline only\n• block — Decline + block + notify\n• off — Disable anti-call\n"
      );
  }
  if (!VALID_MODES.includes(e)) {
    return b("❌ *INVALID MODE*\nValid modes: msg, decline, block, off\n");
  }
  const f = setMode(e);
  if (!f) {
    return b("❌ *FAILED*\nCould not update mode.\n");
  }
  const g = {
    msg: "Decline calls and send rejection message",
    decline: "Silently decline calls only",
    block: "Decline, BLOCK caller, and notify owner",
    off: "Anti-call system DISABLED"
  };
  return b("✅ *MODE UPDATED*\n" + ("🎚️ *Mode:* " + e.toUpperCase() + "\n") + ("📝 " + g[e] + "\n") + "");
};