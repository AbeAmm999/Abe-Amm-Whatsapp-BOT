const fs = require("fs");
const path = require("path");
const config = require("../config");
const defaults = require("../defaults");
const CONFIG_FILE = path.join(__dirname, "..", "data", "config.json");

function loadConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    return {
      ...defaults
    };
  }
  return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
}

function saveConfig(a) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(a, null, 2));
}
module.exports = async b => {
  const {
    reply: c,
    isSudo: d,
    args: e
  } = b;
  if (!d) {
    return c("❌ Only owner/sudo can use this command!");
  }
  const f = parseInt(e[0]);
  if (!f || f < 1 || f > 7) {
    return c(
      "❌ Please provide a style number between 1 and 7.\nExample:.setmenustyle 3 \n*Available Styles💡*\n1-Photo Menu (native) 🌠\n2-Text Only Menu 💬\n3-Payment Menu 🪪\n4-Parchment Scroll 📜 \n5-Faded Menu 🫥 \n6-Zip Menu 📂\n7-Video Menu 📺"
      );
  }
  const g = config.menuStyle;
  config.menuStyle = f;
  const h = loadConfig();
  h.menuStyle = f;
  saveConfig(h);
  return c("✅ Menu style updated\n*From:* " + g + " → *To:* " + f);
};