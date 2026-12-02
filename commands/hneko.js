const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e
  } = a;
  const f = "https://api.princetechn.com/api/anime/hneko?apikey=prince";
  await b("⏳ *Fetching hneko content...*");
  try {
    const g = await axios.get(f, {
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
    const h = g.data?.result;
    if (!h) {
      throw new Error("API returned an empty result.");
    }
    const i = await axios.get(h, {
      responseType: "arraybuffer",
      timeout: 20000,
      headers: {
        Accept: "image/*"
      }
    });
    const j = Buffer.from(i.data);
    await c.sendMessage(d, {
      image: j,
      caption: "🔥 *Hneko Content Generated*\n> _VANGUARD MD Reality_"
    }, {
      quoted: e
    });
  } catch (k) {
    console.error("Hneko command error:", k);
    if (k.response?.status === 404) {
      return b("❌ Content not found at the source.");
    }
    if (k.code === "ECONNABORTED") {
      return b("❌ Connection timed out. Try again.");
    }
    await b("❌ *Failed to fetch:* " + k.message);
  }
};