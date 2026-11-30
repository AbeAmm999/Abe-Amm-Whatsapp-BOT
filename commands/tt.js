const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
const TIKTOK_REGEX = /https?:\/\/(?:(?:www|vm|vt|m)\.)?tiktok\.com\/[^\s]+/i;
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    args: e,
    reply: f,
    command: g
  } = a;
  const h = e.join(" ").trim();
  if (!h) {
    await b.sendMessage(d, {
      react: {
        text: "⬇️",
        key: c.key
      }
    });
    return;
  }
  if (!TIKTOK_REGEX.test(h)) {
    await b.sendMessage(d, {
      react: {
        text: "⬇️",
        key: c.key
      }
    });
    return;
  }
  await b.sendMessage(d, {
    react: {
      text: "⬇️",
      key: c.key
    }
  });
  const i = config.botName || defaults.botName || "VANGUARD MD";
  try {
    const {
      data: j
    } = await axios.get("https://discardapi.onrender.com/api/dl/tiktok?apikey=guru&url=" + encodeURIComponent(h), {
      timeout: 45000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });
    if (!j?.status || !j?.result) {
      throw new Error("Invalid API response");
    }
    const k = j.result;
    const l = k.data?.find(p => p.type === "nowatermark_hd");
    const m = k.data?.find(q => q.type === "nowatermark");
    const n = l?.url || m?.url;
    if (!n) {
      throw new Error("No downloadable video found");
    }
    const o = "🎵 *" + g.toUpperCase() + "*\n\n👤 *User:* " + (k.author?.nickname || "Unknown") +
      "\n🆔 *Username:* " + (k.author?.fullname || "Unknown") + "\n🌍 *Region:* " + (k.region || "Unknown") +
      "\n⏱️ *Duration:* " + (k.duration || "Unknown") + "\n\n❤️ *Likes:* " + (k.stats?.likes || "0") +
      "\n💬 *Comments:* " + (k.stats?.comment || "0") + "\n🔁 *Shares:* " + (k.stats?.share || "0") +
      "\n👀 *Views:* " + (k.stats?.views || "0") + "\n\n🎧 *Sound:* " + (k.music_info?.title || "Unknown") +
      "\n📅 *Posted:* " + (k.taken_at || "Unknown") + "\n\n📝 *Caption:*\n" + (k.title || "No caption") +
      "\n\n✨ *Quality:* " + (l ? "HD No Watermark" : "No Watermark") + "\n\n> _Powered by " + i + "_ 🔥";
    await b.sendMessage(d, {
      video: {
        url: n
      },
      mimetype: "video/mp4",
      caption: o
    }, {
      quoted: c
    });
  } catch (r) {
    const s = r.code === "ECONNABORTED" ? "⏱️ Request timed out. Please try again later." :
      "❌ Failed to download TikTok video.\n_" + r.message + "_";
    await f(s);
  }
};