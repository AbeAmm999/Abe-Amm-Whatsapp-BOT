const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    quoted: d,
    prefix: e,
    command: f
  } = a;
  let g = "";
  let h = "";
  if (d) {
    g = d.message?.conversation || d.message?.extendedTextMessage?.text || d.message?.imageMessage?.caption || "";
    h = c[0]?.toLowerCase();
  } else {
    if (c.length < 2) {
      return b("╭───────────────━⊷\n┃ 🌐 *VANGUARD TRANSLATOR*\n╰───────────────━⊷\n*Usage:*\n" + (
          "1. Reply to text: `" + e + f + " <lang>`\n") + ("2. Direct text: `" + e + f + " <text> <lang>`\n\n") +
        ("*Example:* `" + e + f + " hello es`\n") + "╰───────────────━⊷");
    }
    h = c.pop().toLowerCase();
    g = c.join(" ");
  }
  if (!g || !h) {
    return b("❌ *Error:* Provide text and a valid language code (e.g., en, fr, es).");
  }
  await b("⏳ *Translating...*");
  let i = null;
  try {
    const j = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + h + "&dt=t&q=" +
      encodeURIComponent(g);
    const k = await axios.get(j);
    if (k.data?.[0]?.[0]?.[0]) {
      i = k.data[0][0][0];
    }
    if (!i) {
      const m = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(g) + "&langpair=auto|" + h;
      const n = await axios.get(m);
      if (n.data?.responseData?.translatedText) {
        i = n.data.responseData.translatedText;
      }
    }
    if (!i) {
      const o = "https://api.dreaded.site/api/translate?text=" + encodeURIComponent(g) + "&lang=" + h;
      const p = await axios.get(o);
      if (p.data?.translated) {
        i = p.data.translated;
      }
    }
    if (!i) {
      throw new Error("All translation engines failed.");
    }
    const l = "╭───────────────━⊷\n┃ 🌐 *VANGUARD TRANSLATION*\n╰───────────────━⊷\n" + ("┃ 🎯 *To:* " + h
        .toUpperCase() + "\n") + "┃\n┃ 📝 *Result:*\n" + ("┃ " + i + "\n") +
      "╰───────────────━⊷\n> _Powered by Vanguard Multi-Engine_";
    await b(l);
  } catch (q) {
    console.error("Translation error:", q);
    await b("❌ *Translation Failed:* " + q.message);
  }
};