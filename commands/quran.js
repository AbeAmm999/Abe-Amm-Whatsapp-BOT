const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e,
    args: f,
    prefix: g,
    command: h
  } = a;
  const i = f[0];
  if (!i) {
    return b("╭───────────────━⊷\n┃ 🕋 *VANGUARD QURAN*\n╰───────────────━⊷\n" + ("*Usage:* `" + g + h +
        " <surah_number/name>`\n") + ("*Example:* `" + g + h + " 1` or `" + g + h + " Al-Fatiha`\n") +
      "╰───────────────━⊷");
  }
  await b("🕋 *Searching for Surah...*");
  try {
    const j = await axios.get("https://quran-endpoint.vercel.app/quran");
    const k = j.data.data.find(o => o.number === Number(i) || o.asma.en.short.toLowerCase() === i.toLowerCase());
    if (!k) {
      throw new Error("Surah not found.");
    }
    const l = await axios.get("https://quran-endpoint.vercel.app/quran/" + k.number);
    const m = l.data.data;
    const n = "╭───────────────━⊷\n┃ 🕋 *QURAN: THE HOLY BOOK*\n╰───────────────━⊷\n" + ("┃ 📖 *Surah " + m.number +
        ":* " + m.asma.ar.long + "\n") + ("┃ 🌐 *English:* " + m.asma.en.long + "\n") + ("┃ 📑 *Verses:* " + m
        .ayahCount + "\n") + ("┃ 🌍 *Type:* " + m.type.en + "\n") +
      "╰───────────────━⊷\n┃\n┃ 📝 *Tafsir (Summary):*\n" + ("┃ _" + m.tafsir.id.substring(0, 500) + "..._\n") +
      "┃\n╰───────────────━⊷\n> _VANGUARD MD Spiritual Core_";
    await b(n);
    if (m.recitation.full) {
      await c.sendMessage(d, {
        audio: {
          url: m.recitation.full
        },
        mimetype: "audio/mp4",
        ptt: true
      }, {
        quoted: e
      });
    }
  } catch (p) {
    console.error("Quran command error:", p);
    await b("❌ *Error:* " + p.message);
  }
};