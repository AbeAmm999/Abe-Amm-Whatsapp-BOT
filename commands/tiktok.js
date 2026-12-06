const axios = require("axios");
const { ttdl } = require("ruhend-scraper");
const config = require("../config");
const defaults = require("../defaults");

const isHttpUrl = value => typeof value === "string" && /^https?:\/\//i.test(value);

const extractTikTokUrl = response => {
  const result = response?.result || response?.data || response?.res_data || response;
  const alternatives = result?.alternatives || {};
  const candidates = [
    alternatives.hd, alternatives.selected, alternatives.sd,
    result?.video, result?.video_hd, result?.video_url,
    result?.download, result?.url,
    Array.isArray(result?.video) ? result.video[0] : null
  ];
  if (Array.isArray(result?.video)) candidates.unshift(...result.video);
  if (Array.isArray(result?.videos)) candidates.unshift(...result.videos);
  for (const candidate of candidates) {
    const url = typeof candidate === "string" ? candidate :
      candidate?.url || candidate?.download || candidate?.play;
    if (isHttpUrl(url)) return url;
  }
  return null;
};

const fetchTikTok = async url => {
  const resolvers = [
    async () => {
      const { data } = await axios.get("https://api-faa.my.id/faa/tiktok", {
        params: { url }, timeout: 35000,
        headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
      });
      if (data?.status === false) throw new Error(data?.message || "Primary API rejected the link");
      const video = extractTikTokUrl(data);
      if (!video) throw new Error(data?.message || "No video URL in primary API response");
      return { video, info: data?.result || data?.data || data };
    },
    async () => {
      const { data } = await axios.get("https://backend4.tioo.eu.org/api/downloader/ttdl", {
        params: { url }, timeout: 35000,
        headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
      });
      const video = extractTikTokUrl(data);
      if (!video) throw new Error(data?.message || "No video URL in fallback API response");
      return { video, info: data };
    },
    async () => {
      const data = await ttdl(url);
      const video = extractTikTokUrl(data);
      if (!video) throw new Error("No video URL in ruhend-scraper response");
      return { video, info: data };
    }
  ];

  let lastError;
  for (const resolve of resolvers) {
    try { return await resolve(); }
    catch (error) { lastError = error; }
  }
  throw lastError || new Error("All TikTok resolvers failed");
};

module.exports = async context => {
  const { sock, msg, jid, args, reply, command, prefix } = context;
  const input = args.join(" ").trim();
  if (!input) {
    return reply("🎵 *TikTok Downloader*\n\nUsage: " + prefix + command + " <tiktok_url>\n\nExample:\n" + prefix + command + " https://vt.tiktok.com/...");
  }

  let parsed;
  try { parsed = new URL(input); }
  catch { return reply("❌ Invalid TikTok URL. Send a full TikTok video link."); }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!["tiktok.com", "vm.tiktok.com", "vt.tiktok.com", "m.tiktok.com"].includes(host)) {
    return reply("❌ That is not a TikTok link!");
  }

  const botName = config.botName || defaults.botName || "VANGUARD MD";
  await sock.sendMessage(jid, { react: { text: "🔄", key: msg.key } });
  try {
    const { video, info } = await fetchTikTok(input);
    const author = info?.author || {};
    const caption = "🎵 *TikTok Video*\n\n" +
      "👤 *Creator:* " + (author.nickname || info?.author || info?.creator || info?.username || "Unknown") + "\n" +
      "📝 *Caption:* " + (info?.title || info?.desc || "TikTok video") + "\n\n" +
      "> _Powered by " + botName + "_";
    await sock.sendMessage(jid, {
      video: { url: video },
      mimetype: "video/mp4",
      caption
    }, { quoted: msg });
    await sock.sendMessage(jid, { react: { text: "✅", key: msg.key } });
  } catch (error) {
    console.error("[TIKTOK] Download failed:", error?.response?.status || error?.message || error);
    await sock.sendMessage(jid, { react: { text: "❌", key: msg.key } });
    await reply("❌ TikTok download failed. The video may be private, deleted, restricted, or downloader services may be temporarily unavailable. Try a public video link.");
  }
};
