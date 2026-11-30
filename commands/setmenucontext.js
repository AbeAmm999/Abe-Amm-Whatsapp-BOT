const fs = require("fs");
const path = require("path");
const config = require("../config");
const defaults = require("../defaults");
const CONFIG_FILE = path.join(__dirname, "..", "data", "config.json");

function saveConfig(a) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(a, null, 2));
  } catch (b) {
    console.error("[SETMENUCONTEXT] save error:", b.message);
  }
}
module.exports = async c => {
  const {
    reply: d,
    isSudo: e,
    args: f
  } = c;
  if (!e) {
    return d("❌ Only owner/sudo can use this command!");
  }
  const g = f[0]?.trim();
  if (!g) {
    return d("❌ Please provide a URL.\nExample: .setmenucontext https://your-link.com");
  }
  let h;
  try {
    h = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
  } catch (i) {
    h = {};
  }
  if (!h.menuContext) {
    h.menuContext = {};
  }
  h.menuContext.url = g;
  config.menuContext = h.menuContext;
  saveConfig(h);
  return d("✅ *Menu ad link updated!*\n\n🔗 " + g);
};