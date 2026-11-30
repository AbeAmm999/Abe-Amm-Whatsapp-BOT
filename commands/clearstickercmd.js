const fs = require("fs");
const path = require("path");
const STICKER_DIR = path.join(__dirname, "..", "src", "stickers");
const DB_FILE = path.join(STICKER_DIR, "stickers.json");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Only sudo/owner can clear sticker commands.");
  }
  try {
    fs.writeFileSync(DB_FILE, "{}");
    if (fs.existsSync(STICKER_DIR)) {
      for (const d of fs.readdirSync(STICKER_DIR)) {
        if (d.endsWith(".webp")) {
          fs.unlinkSync(path.join(STICKER_DIR, d));
        }
      }
    }
    return b("🧹 All sticker commands have been cleared.");
  } catch (e) {
    return b("❌ Failed to clear sticker commands: " + e.message);
  }
};