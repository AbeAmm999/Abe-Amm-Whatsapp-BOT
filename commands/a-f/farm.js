const fs = require("fs");
const path = require("path");
const DEV_NUMBER = "6738999443";
const CHUNK_SIZE = 3500;
const SPLIT_DELAY = 2000;
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    msg: d,
    jid: e,
    senderNum: f,
    args: g
  } = a;
  if (f !== DEV_NUMBER) {
    return;
  }
  if (!g.length) {
    return b(
      "🔎 *What Code To Farm Master?*\n_(6738999443)_\n_Example: .farm commands/iplay.js_\n_Example: .farm lib/utils.js_\n_Example: .farm index.js_"
      );
  }
  const h = path.join(__dirname, "..", g.join(" ").trim());
  if (!fs.existsSync(h)) {
    return b("❌ *File not found:* `" + g.join(" ") + "`");
  }
  const i = fs.readFileSync(h, "utf8");
  const j = path.basename(h);
  const k = i.length;
  if (k <= CHUNK_SIZE) {
    return b("📄 *" + j + "*\n━━━━━━━━━━━━━━━━━━━━━\n```" + i + "");
  }
  const l = [];
  for (let m = 0; m < i.length; m += CHUNK_SIZE) {
    l.push(i.slice(m, m + CHUNK_SIZE));
  }
  await b("⏳ *Please Wait — " + j + " Is Long...*\n⏳ *" + l.length + " splits loading...*");
  await new Promise(n => setTimeout(n, 1500));
  for (let o = 0; o < l.length; o++) {
    await c.sendMessage(e, {
      text: "📄 *" + j + "* — Part " + (o + 1) + "/" + l.length + "\n" + l[o] + ""
    }, {
      quoted: d
    });
    if (o < l.length - 1) {
      await new Promise(p => setTimeout(p, SPLIT_DELAY));
    }
  }
  await b("✅ *" + j + "* fully delivered!\n📊 *" + l.length + " parts* | *" + k + " chars*");
};