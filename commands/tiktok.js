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
    command: g,
    prefix: h
  } = a;
  const i = e.join(" ").trim();
  if (!i) {
    return f("🎵 *TikTok Downloader*\n\n" + ("Usage: " + h + g + " <tiktok_url>\n\n") + ("Example:\n" + h + g +
      " https://vt.tiktok.com/ZSVdvDuGn/"));
  }
  if (!TIKTOK_REGEX.test(i)) {
    return f(
      "❌ That doesn't look like a valid TikTok URL.\n\nPlease send a link like:\n`https://vt.tiktok.com/ZSVdvDuGn/`"
      );
  }
  const j = config.botName || defaults.botName || "VANGUARD MD";
  try {
    const {
      data: k
    } = await axios.get("https://api-faa.my.id/faa/tiktok?url=" + encodeURIComponent(i), {
      timeout: 45000
    });
    if (!k?.status || !k?.result) {
      throw new Error("Invalid API response");
    }
    const l = k.result;
    const m = l.alternatives?.hd || l.alternatives?.selected || l.data || l.alternatives?.sd;
    if (!m) {
      throw new Error("No downloadable video found");
    }
    const n = "🎵 *TikTok Video*\n\n👤 *Nickname:* " + (l.author?.nickname || "Unknown") + "\n🆔 *Username:* " + (l
        .author?.username || "Unknown") + "\n🌍 *Region:* " + (l.region || "Unknown") + "\n⏱️ *Duration:* " + (l
        .duration || "Unknown") + "\n\n❤️ *Likes:* " + (l.stats?.likes || "0") + "\n💬 *Comments:* " + (l.stats
        ?.comment || "0") + "\n🔁 *Shares:* " + (l.stats?.share || "0") + "\n👀 *Views:* " + (l.stats?.views ||
      "0") + "\n\n🎧 *Sound:* " + (l.music_info?.title || "Unknown") + "\n📅 *Posted:* " + (l.taken_at ||
      "Unknown") + "\n\n📝 *Caption:*\n" + (l.title || "No caption") + "\n\n✨ *Quality:* " + (l.alternatives?.hd ?
        "HD" : "Standard") + "\n\n> _Powered by " + j + "_ 🔥";
    await b.sendMessage(d, {
      video: {
        url: m
      },
      mimetype: "video/mp4",
      caption: n
    }, {
      quoted: c
    });
  } catch (o) {
    const p = o.code === "ECONNABORTED" ? "⏱️ Request timed out. Please try again later." :
      "❌ Failed to download TikTok video.\n_" + o.message + "_";
    await f(p);
  }
};