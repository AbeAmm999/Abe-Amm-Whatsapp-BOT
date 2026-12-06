const axios = require("axios");

const isHttpUrl = value => typeof value === "string" && /^https?:\/\//i.test(value);

module.exports = async context => {
  const { reply, sock, jid, args, msg, command, prefix } = context;
  const query = args.join(" ").trim();
  if (!query) {
    return reply("🎵 *Spotify Downloader*\n\nUsage: " + prefix + command + " <song or Spotify URL>\nExample: " + prefix + command + " song title");
  }

  await reply("🔍 Searching Spotify...");
  try {
    const { data } = await axios.get("https://okatsu-rolezapiiz.vercel.app/search/spotify", {
      params: { q: query }, timeout: 30000,
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
    });
    const result = data?.result;
    const audio = result?.audio || result?.download || result?.download_url;
    if (!data?.status || !result || !isHttpUrl(audio)) {
      throw new Error(data?.message || "No valid audio download URL returned");
    }

    const title = String(result.title || result.name || "Unknown Title");
    const artist = result.artist || "";
    const details = "🎵 *" + title + "*\n" +
      (artist ? "🎤 " + artist + "\n" : "") +
      (result.duration ? "⏱️ " + result.duration + "\n" : "") +
      (result.url ? "🔗 " + result.url + "\n" : "");

    if (isHttpUrl(result.thumbnails)) {
      try {
        await sock.sendMessage(jid, { image: { url: result.thumbnails }, caption: details }, { quoted: msg });
      } catch {
        await reply(details);
      }
    } else {
      await reply(details);
    }

    try {
      await sock.sendMessage(jid, {
        audio: { url: audio },
        mimetype: "audio/mpeg",
        fileName: title.replace(/[\\/:*?"<>|]/g, "").trim() + ".mp3"
      }, { quoted: msg });
    } catch (sendError) {
      console.error("[SPOTIFY] Audio send failed:", sendError?.message || sendError);
      await reply("❌ Audio was found, but WhatsApp could not send it. Try again later.");
    }
  } catch (error) {
    console.error("[SPOTIFY] Search/download failed:", error?.response?.status || error?.message || error);
    await reply("❌ Spotify search or download failed. The track may be unavailable or the downloader service may be offline.");
  }
};
