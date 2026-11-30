const fs = require("fs");
const path = require("path");
const config = require("../config");
const defaults = require("../defaults");
const QUOTES_FILE = path.join(__dirname, "..", "data", "quotes.json");
const INTERVAL_MS = 30000;
const bioIntervals = new Map();
const loadQuotes = () => {
  try {
    if (fs.existsSync(QUOTES_FILE)) {
      return JSON.parse(fs.readFileSync(QUOTES_FILE, "utf8"));
    }
  } catch (a) {}
  return [];
};
const getTimestamp = () => {
  const b = new Date();
  const c = b.getHours();
  const d = b.getMinutes().toString().padStart(2, "0");
  const e = c >= 12 ? "pm" : "am";
  const f = c % 12 || 12;
  const g = b.getDate().toString().padStart(2, "0");
  const h = (b.getMonth() + 1).toString().padStart(2, "0");
  const i = b.getFullYear().toString().slice(2);
  return f + ":" + d + e + " " + g + "/" + h + "/" + i;
};
const updateBio = async j => {
  try {
    const k = loadQuotes();
    if (!k.length) {
      return;
    }
    const l = k[Math.floor(Math.random() * k.length)];
    const m = config.botName || defaults.botName || "VANGUARD MD";
    const n = m + " 🤖 " + getTimestamp() + " : \"" + l.quote + "\"";
    const o = n.length > 139 ? n.slice(0, 136) + "..." : n;
    await j.updateProfileStatus(o);
  } catch (p) {}
};
const startAutoBio = q => {
  if (!q) {
    return;
  }
  if (bioIntervals.has(q)) {
    clearInterval(bioIntervals.get(q));
    bioIntervals.delete(q);
  }
  updateBio(q);
  const r = setInterval(() => updateBio(q), INTERVAL_MS);
  bioIntervals.set(q, r);
};
const stopAutoBio = s => {
  if (!s) {
    for (const t of bioIntervals.values()) {
      clearInterval(t);
    }
    bioIntervals.clear();
    return;
  }
  if (bioIntervals.has(s)) {
    clearInterval(bioIntervals.get(s));
    bioIntervals.delete(s);
  }
};
module.exports = async u => {
  const {
    reply: v,
    args: w,
    isSudo: x,
    sock: y
  } = u;
  if (!x) {
    return v("❌ Owner/sudo only!");
  }
  const z = w[0]?.toLowerCase();
  if (!z || !["on", "off"].includes(z)) {
    const aa = config.autoBio ?? false;
    return v(
      "📝 *AUTO BIO*\n📍 *Current:* ✅ *ON* — Bio updating every 30s!\n_Random quotes with timestamp_\n❌ *OFF* — Bio updates stopped\n" +
      (aa ? "ON ✅" : "OFF ❌") +
      "\n*Usage:* .autobio on/off\n_Updates bio every 30s with_\n_a random quote + timestamp_\n*Format:*\n_BotName 🤖 12:14am 19/03/26 : \"quote\"_\n"
      );
  }
  if (z === "on") {
    config.autoBio = true;
    startAutoBio(y);
    return v(
      "📝 *AUTO BIO*\n📍 *Current:* ✅ *ON* — Bio updating every 30s!\n_Random quotes with timestamp_\n❌ *OFF* — Bio updates stopped\n"
      );
  }
  config.autoBio = false;
  stopAutoBio(y);
  return v(
    "📝 *AUTO BIO*\n📍 *Current:* ✅ *ON* — Bio updating every 30s!\n_Random quotes with timestamp_\n❌ *OFF* — Bio updates stopped\n"
    );
};
module.exports.startAutoBio = startAutoBio;
module.exports.stopAutoBio = stopAutoBio;