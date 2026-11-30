const axios = require("axios");
module.exports = async (a, b) => {
  const {
    sock: c,
    jid: d,
    msg: e,
    reply: f
  } = a;
  const g = b.toLowerCase();
  await f("📡 *fetching images of *" + g.toUpperCase() + "*...");
  try {
    const h = "https://raw.githubusercontent.com/Guru322/api/Guru/BOT-JSON/anime-" + g + ".json";
    const i = await axios.get(h, {
      timeout: 15000
    });
    const j = i.data;
    if (!Array.isArray(j) || j.length === 0) {
      return f("❌ No images found for " + g + " in the database.");
    }
    const k = j.sort(() => 0.5 - Math.random()).slice(0, 3);
    for (const l of k) {
      try {
        const m = await axios.get(l, {
          responseType: "arraybuffer",
          timeout: 10000
        });
        await c.sendMessage(d, {
          image: Buffer.from(m.data),
          caption: "✨ *Character:* " + g.toUpperCase() + "\n> _VANGUARD MD_"
        }, {
          quoted: e
        });
      } catch (n) {
        continue;
      }
    }
  } catch (o) {
    f("❌ *Database Error:* Could not connect to the anime vault.");
  }
};