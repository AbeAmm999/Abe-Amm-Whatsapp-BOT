const axios = require("axios");
const supportedAnimes = ["akira", "akiyama", "anna", "asuna", "ayuzawa", "boruto", "chiho", "chitoge", "deidara",
  "erza", "elaina", "eba", "emilia", "hestia", "hinata", "inori", "isuzu", "itachi", "itori", "kaga", "kagura",
  "kaori", "keneki", "kotori", "kurumi", "madara", "mikasa", "miku", "minato", "naruto", "nezuko", "sagiri", "sasuke",
  "sakura"
];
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
  const i = f[0]?.toLowerCase();
  if (!i || !supportedAnimes.includes(i)) {
    let j = "\n";
    j += "🎀 *VANGUARD ANIME WALLS*\n";
    j += "\n";
    j += "*Available Characters:*\n";
    const k = [];
    for (let l = 0; l < supportedAnimes.length; l += 3) {
      k.push(supportedAnimes.slice(l, l + 3).join(" | "));
    }
    j += k.join("\n") + "\n";
    j += "\n";
    j += "📌 *Usage:* `" + g + h + " <name>`\n";
    j += "💡 *Example:* `" + g + h + " hinata`\n";
    j += "\n";
    j += "> _VANGUARD MD Reality_";
    return b(j);
  }
  await b("📡 *Fetching random " + i + " images...*");
  try {
    const m = "https://raw.githubusercontent.com/Guru322/api/Guru/BOT-JSON/anime-" + i + ".json";
    const n = await axios.get(m, {
      timeout: 15000
    });
    const o = n.data;
    if (!Array.isArray(o) || o.length === 0) {
      throw new Error("Database is empty for this character.");
    }
    const p = o.sort(() => 0.5 - Math.random());
    const q = p.slice(0, 3);
    for (const r of q) {
      try {
        const s = await axios.get(r, {
          responseType: "arraybuffer",
          timeout: 10000
        });
        await c.sendMessage(d, {
          image: Buffer.from(s.data),
          caption: "✨ *Character:* " + i.toUpperCase() + "\n> _VANGUARD MD_"
        }, {
          quoted: e
        });
      } catch (t) {
        console.error("Failed to load image: " + r);
      }
    }
  } catch (u) {
    console.error("Anime command error:", u);
    await b("❌ *Database Error:* " + u.message);
  }
};