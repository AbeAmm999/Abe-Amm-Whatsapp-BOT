const fs = require("fs");
const path = require("path");
const CONFIG_FILE = path.join(__dirname, "..", "data", "config.json");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c,
    fromMe: d
  } = a;
  if (!c && !d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  try {
    const e = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
    e.antiedit = !e.antiedit;
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(e, null, 2));
    await b("✅ Anti‑edit is now *" + (e.antiedit ? "ON" : "OFF") + "*");
  } catch (f) {
    await b("❌ Failed to toggle anti‑edit: " + f.message);
  }
};