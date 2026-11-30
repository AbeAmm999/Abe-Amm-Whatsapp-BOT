const config = require("../config");
const defaults = require("../defaults");
const fs = require("fs");
const path = require("path");
const MEDIA_DIR = path.join(__dirname, "..", "src", "session_media");
const clearMediaDir = () => {
  try {
    if (!fs.existsSync(MEDIA_DIR)) {
      return 0;
    }
    const a = fs.readdirSync(MEDIA_DIR);
    let b = 0;
    for (const c of a) {
      try {
        fs.unlinkSync(path.join(MEDIA_DIR, c));
        b++;
      } catch (d) {}
    }
    return b;
  } catch {
    return 0;
  }
};
module.exports = async e => {
  const {
    reply: f,
    args: g,
    isSudo: h
  } = e;
  if (!h) {
    return f("❌ Only sudo/owner can use this command!");
  }
  const i = g[0]?.toLowerCase();
  if (!i || !["on", "off"].includes(i)) {
    return f("🗑️ *ANTI DELETE*\n❌ Usage: *.antidelete on/off*\n📍 *Current:* " + (config.antidelete ? "ON ✅" :
      "OFF ❌") + "\n");
  }
  config.antidelete = i === "on";
  let j = 0;
  if (!config.antidelete) {
    j = clearMediaDir();
  }
  await f("🗑️ *ANTI DELETE*\n❌ Usage: *.antidelete on/off*\n📍 *Current:* " + (config.antidelete ?
    "✅ *ON* — Deleted messages forwarded to owner\n💾 _Media will be saved for recovery_\n" :
    "❌ *OFF* — Deleted messages ignored\n🧹 _Cleared " + j + " media files from disk_\n") + "");
};