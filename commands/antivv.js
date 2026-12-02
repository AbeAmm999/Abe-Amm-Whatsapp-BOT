const config = require("../config");
const defaults = require("../defaults");
const fs = require("fs");
const path = require("path");
const VALID = ["off", "chat", "private"];
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Owner/sudo only!");
  }
  const e = c[0]?.toLowerCase();
  if (!e || !VALID.includes(e)) {
    const g = config.antiViewOnce ?? defaults.antiViewOnce ?? "off";
    return b("👁️ *ANTI VIEW-ONCE*\n📍 *Current:* " + g +
      "\n*Usage:* .antivv <mode>\n• off     — disabled\n• chat    — reveal in same chat\n• private — send to owner DM only\n"
      );
  }
  config.antiViewOnce = e;
  try {
    const h = path.join(__dirname, "..", "data", "config.json");
    const i = JSON.parse(fs.readFileSync(h, "utf8"));
    i.antiViewOnce = e;
    fs.writeFileSync(h, JSON.stringify(i, null, 2), "utf8");
  } catch (j) {
    console.error("[ANTIVV] Failed to persist:", j.message);
  }
  const f = e === "off" ? "❌" : e === "chat" ? "💬" : "🔒";
  await b("👁️ *ANTI VIEW-ONCE*\n📍 *Current:* " + (e === "off" ? "❌ *OFF* — View-once protection disabled\n" : f +
      " *" + e.toUpperCase() + "* — " + (e === "chat" ? "Revealing in same chat\n" : "Sending to owner DM\n")) +
    "");
};