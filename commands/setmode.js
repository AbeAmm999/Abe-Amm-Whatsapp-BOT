const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isMaster: d,
    isOwner: e
  } = a;
  if (!d) {
    return b("❌ This command only works on the master bot.");
  }
  if (!e) {
    return b("❌ Only the master owner can change mode.");
  }
  const f = (c[0] || "").toLowerCase();
  if (!["self", "open"].includes(f)) {
    return b(
      "❌ Usage: .setmode <self|open>\n\n• `self` — only master owner can add bots (default)\n• `open` — anyone can add themselves"
      );
  }
  const g = a.manager;
  if (!g || typeof g.setMode !== "function") {
    return b("❌ BotManager is not available.");
  }
  g.setMode(f);
  return b("✅ Multi-session mode set to *" + f.toUpperCase() + "*");
};