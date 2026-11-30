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
    return c("❌ Usage: " + e + "dictionary <word>\nExample: " + e + "dictionary cat");
  }
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await d("📖");
  try {
    const h = await fetchEduData("/dictionary", f);
    const i = h.meanings || [];
    let j = "📚 *" + h.word + "*\n";
    i.forEach(k => {
      j += "\n*" + k.partOfSpeech + "*";
      k.definitions.slice(0, 3).forEach(l => {
        j += "\n- " + l.definition;
        if (l.example) {
          j += "\n  Example: " + l.example;
        }
      });
    });
    if (h.phonetics?.length) {
      j += "\n🔊 Pronunciation: " + (h.phonetics[0].text || "");
    }
    j += "\n> _Powered by " + g + "_";
    if (j.length > 3500) {
      j = j.substring(0, 3400) + "...";
    }
    await c(j);
    await d("✅");
  } catch (m) {
    await d("❌");
    await c("❌ " + m.message);
  }
};