const axios = require("axios");
const { igdl } = require("ruhend-scraper");

const isHttpUrl = value => typeof value === "string" && /^https?:\/\//i.test(value);

const normalizeInstagramMedia = response => {
  const candidates = Array.isArray(response) ? response :
    response?.data || response?.result?.data || response?.result || response?.media || [];
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const output = [];
  for (const item of list) {
    const url = typeof item === "string" ? item :
      item?.url || item?.download || item?.video || item?.video_url || item?.display_url;
    if (!isHttpUrl(url)) continue;
    const type = String(item?.type || item?.media_type || "").toLowerCase();
    output.push({
      url,
      type: type.includes("video") || /\.mp4(?:[?#]|$)/i.test(url) ? "video" : "image"
    });
  }
  return [...new Map(output.map(item => [item.url, item])).values()];
};

const fetchInstagram = async url => {
  let resolvedUrl = url;
  try {
    const response = await axios.get(url, {
      timeout: 20000,
      maxRedirects: 8,
      responseType: "text",
      headers: { "User-Agent": "Mozilla/5.0", Accept: "text/html,application/xhtml+xml" }
    });
    resolvedUrl = response?.request?.res?.responseUrl || url;
  } catch (error) {
    console.warn("[INSTAGRAM] Link redirect resolution skipped:", error?.message || error);
  }

  let lastError;
  for (const candidate of [...new Set([resolvedUrl, url])]) {
    try {
      const response = await igdl(candidate);
      const media = normalizeInstagramMedia(response);
      if (media.length) return media;
      lastError = new Error(response?.message || response?.msg || "No media URL in scraper response");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("Instagram scraper did not return downloadable media");
};

module.exports = async context => {
  const { sock, jid, msg, args, reply } = context;
  const input = args.join(" ").trim();
  if (!input) {
    return reply("❌ Please send an Instagram link!\nExample: .instagram https://instagram.com/reel/...");
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return reply("❌ Invalid Instagram URL. Send a full public post, Reel, or story link.");
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!["instagram.com", "instagr.am"].includes(host)) {
    return reply("❌ That is not an Instagram link!");
  }

  await sock.sendMessage(jid, { react: { text: "🔄", key: msg.key } });
  try {
    const media = await fetchInstagram(input);
    let sent = 0;
    for (let index = 0; index < media.length; index++) {
      const item = media[index];
      try {
        if (item.type === "video") {
          await sock.sendMessage(jid, {
            video: { url: item.url },
            mimetype: "video/mp4",
            caption: "_POWERED BY VANGUARD MD_"
          }, { quoted: msg });
        } else {
          await sock.sendMessage(jid, {
            image: { url: item.url },
            caption: "_POWERED BY VANGUARD MD_"
          }, { quoted: msg });
        }
        sent++;
      } catch (error) {
        console.error("[INSTAGRAM] Media send failed:", error?.message || error);
      }
      if (index < media.length - 1) await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (!sent) throw new Error("Media was found but WhatsApp could not send it");
    await sock.sendMessage(jid, { react: { text: "✅", key: msg.key } });
  } catch (error) {
    console.error("[INSTAGRAM] Download failed:", error?.response?.status || error?.message || error);
    await sock.sendMessage(jid, { react: { text: "❌", key: msg.key } });
    await reply("❌ Instagram download failed. The post may be private, deleted, restricted, or the downloader service is temporarily unavailable. Try a public post or Reel link.");
  }
};
