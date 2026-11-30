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
  const f = "https://api.princetechn.com/api/anime/hwaifu?apikey=prince";
  const g = path.join(__dirname, "..", "temp");
  if (!fs.existsSync(g)) {
    fs.mkdirSync(g, {
      recursive: true
    });
  }
  await b("⏳ *Fetching hwaifu content...*");
  try {
    const h = await axios.get(f, {
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
    const i = h.data?.result;
    if (!i || typeof i !== "string") {
      throw new Error("API returned an invalid image URL.");
    }
    const j = await axios.get(i, {
      responseType: "arraybuffer",
      timeout: 20000,
      headers: {
        Accept: "image/*"
      }
    });
    const k = Buffer.from(j.data);
    await c.sendMessage(d, {
      image: k,
      caption: "🔥 *Hwaifu Content Generated*\n> _VANGUARD MD Reality_"
    }, {
      quoted: e
    });
  } catch (l) {
    console.error("Hwaifu command error:", l);
    if (l.response?.status === 404) {
      return b("❌ Source image not found. The API might be updating.");
    }
    if (l.code === "ECONNABORTED") {
      return b("❌ Connection timed out. The server is taking too long.");
    }
    await b("❌ *Failed to fetch:* " + l.message);
  }
};