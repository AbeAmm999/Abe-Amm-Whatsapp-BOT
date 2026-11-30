const {
  fetchEduData
} = require("../lib/eduHelper");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    args: b,
    reply: c,
    react: d,
    prefix: e
  } = a;
  const f = b.join(" ").trim();
  if (!f) {
    return c("❌ Usage: " + e + "grammar <sentence>\nExample: " + e + "grammar womens too many in here");
  }
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await d("📝");
  try {
    const h = await fetchEduData("/grammarcheck", f);
    const i = h.recommendations || [];
    let j = "📝 *Grammar Check*\n";
    i.forEach(k => {
      if (k.type === "spelling-fix" || k.type === "syntax-fix") {
        j += "\n🔧 *" + k.textToFix + "* → *" + k.fixedText + "*";
      } else {
        j += "\n💡 " + k.adviceText;
      }
    });
    j += "\n📊 Scores: " + ("Grammar: " + h.scores0_100.grammar + ", ") + ("Style: " + h.scores0_100.style + "\n") +
      ("> _Powered by " + g + "_");
    await c(j);
    await d("✅");
  } catch (l) {
    await d("❌");
    await c("❌ " + l.message);
  }
};