const axios = require("axios");
const fs = require("fs");
const path = require("path");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e
  } = a;
  const f = "https://api.princetechn.com/api/anime/random?apikey=prince";
  const g = path.join(__dirname, "..", "temp");
  if (!fs.existsSync(g)) {
    fs.mkdirSync(g, {
      recursive: true
    });
  }
  await b("🔍 *Scanning database for random anime...*");
  try {
    const h = await axios.get(f, {
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
    const i = h.data?.result;
    if (!i) {
      throw new Error("Could not find any anime data.");
    }
    let j = "╭───────────────━⊷\n";
    j += "┃ 📺 *" + (i.title || "Unknown Anime") + "*\n";
    j += "╰───────────────━⊷\n";
    if (i.episodes) {
      j += "┃ 🎞️ *Episodes:* " + i.episodes + "\n";
    }
    if (i.status) {
      j += "┃ 📊 *Status:* " + i.status + "\n";
    }
    if (i.link) {
      j += "┃ 🔗 *Link:* " + i.link + "\n";
    }
    j += "╰───────────────━⊷\n";
    if (i.synopsis) {
      const k = i.synopsis.length > 400 ? i.synopsis.substring(0, 397) + "..." : i.synopsis;
      j += "📝 *Synopsis:*\n_" + k + "_\n";
      j += "╰───────────────━⊷\n";
    }
    j += "> _VANGUARD MD Discovery_";
    if (i.thumbnail) {
      try {
        const l = await axios.get(i.thumbnail, {
          responseType: "arraybuffer",
          timeout: 15000
        });
        const m = Buffer.from(l.data);
        const n = path.join(g, "random_" + Date.now() + ".jpg");
        fs.writeFileSync(n, m);
        await c.sendMessage(d, {
          image: fs.readFileSync(n),
          caption: j
        }, {
          quoted: e
        });
        if (fs.existsSync(n)) {
          fs.unlinkSync(n);
        }
        return;
      } catch (o) {
        console.error("Thumbnail download failed:", o.message);
      }
    }
    await b(j);
  } catch (p) {
    console.error("Random anime command error:", p);
    await b("❌ *Database Error:* " + p.message);
  }
};