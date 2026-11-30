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
  const f = "https://api.princetechn.com/api/anime/konachan?apikey=prince";
  const g = path.join(__dirname, "..", "temp");
  if (!fs.existsSync(g)) {
    fs.mkdirSync(g, {
      recursive: true
    });
  }
  await b("⏳ *Fetching Konachan content...*");
  try {
    const h = await axios.get(f, {
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
    const i = h.data?.result;
    if (!i) {
      throw new Error("API returned an empty result.");
    }
    const j = await axios.get(i, {
      responseType: "arraybuffer",
      timeout: 20000
    });
    const k = Buffer.from(j.data);
    const l = "konachan_" + Date.now() + ".jpg";
    const m = path.join(g, l);
    fs.writeFileSync(m, k);
    await c.sendMessage(d, {
      image: fs.readFileSync(m),
      caption: "✨ *Konachan Anime Art*\n> _VANGUARD MD Reality_"
    }, {
      quoted: e
    });
    if (fs.existsSync(m)) {
      fs.unlinkSync(m);
    }
  } catch (n) {
    console.error("Konachan command error:", n);
    if (n.code === "ECONNABORTED") {
      return b("❌ Connection timed out. Try again.");
    }
    await b("❌ *Failed to fetch art:* " + n.message);
  }
};