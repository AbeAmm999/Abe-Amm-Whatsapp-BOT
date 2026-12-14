"use strict";
const protection = require("../lib/protection");
module.exports = async ({ reply, args, isOwner, sender, botName }) => {
  if (!isOwner) return reply("❌ Owner only.");
  const action = String(args?.[0] || "status").toLowerCase();
  const id = botName || "default";
  if (action === "stop" || action === "on") {
    protection.stop(id, sender);
    return reply("🛑 *Emergency Stop ACTIVE*\nAutomasi yang disokong dihentikan untuk bot ini. Command biasa masih boleh digunakan.");
  }
  if (action === "resume" || action === "start" || action === "off") {
    protection.resume(id, sender);
    return reply("✅ *Emergency Stop RELEASED*\nAutomasi kembali mengikut tetapan setiap fungsi.");
  }
  if (action === "status") {
    const state = protection.getStatus(id);
    return reply(state.stopped ? "🛑 Emergency Stop: ACTIVE" : "✅ Emergency Stop: INACTIVE");
  }
  return reply("Penggunaan: .emergency stop | resume | status");
};
