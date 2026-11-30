const fs = require("fs");
const path = require("path");
const {
  randItem
} = require("../lib/utils");
const {
  get
} = require("../lib/configContext");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = (() => {
    try {
      return get().baseDir;
    } catch (h) {
      return null;
    }
  })();
  const d = [c ? path.join(c, "data", "quotes.json") : null, path.join(__dirname, "..", "data", "quotes.json")]
    .filter(Boolean);
  let e = [];
  for (const i of d) {
    try {
      if (fs.existsSync(i)) {
        const j = JSON.parse(fs.readFileSync(i, "utf8"));
        if (Array.isArray(j) && j.length) {
          e = j;
          break;
        }
      }
    } catch (k) {}
  }
  if (!e.length) {
    return b("❌ No quotes found!");
  }
  const {
    quote: f,
    author: g
  } = randItem(e);
  await b("💬 *Quote*\n\n_\"" + f + "\"_\n\n— *" + g + "*");
};