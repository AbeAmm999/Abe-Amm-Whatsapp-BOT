const fs = require("fs");
const path = require("path");
const QUOTES_FILE = path.join(__dirname, "..", "data", "quotes.json");
module.exports = async a => {
  const {
    reply: b
  } = a;
  let c = [];
  try {
    if (fs.existsSync(QUOTES_FILE)) {
      const g = JSON.parse(fs.readFileSync(QUOTES_FILE, "utf8"));
      if (Array.isArray(g)) {
        c = g;
      }
    }
  } catch (h) {}
  if (!c.length) {
    return b("❌ No quotes found!");
  }
  const d = Math.floor(Math.random() * c.length);
  const {
    quote: e,
    author: f
  } = c[d];
  await b("💬 *Quote*\n\n_\"" + e + "\"_\n\n— *" + f + "*");
};