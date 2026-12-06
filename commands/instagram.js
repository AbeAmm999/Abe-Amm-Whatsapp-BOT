const axios = require("axios");
const { igdl } = require("ruhend-scraper");

const isHttpUrl = value => {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    if (!host.includes(".") || /[^a-z0-9.-]/i.test(host)) return false;
    if (host === "snapsave.app" || host.endsWith(".snapsave.app")) return false;
    return true;
  } catch {
    return false;
  }
};

const normalizeInstagramMedia = response => {
  const root = response?.data || response?.result || response;
  const mediaRoot = root?.media || root?.data?.media || root;
  const candidates = [
    ...(Array.isArray(response) ? response : []),
    ...(Array.isArray(root) ? root : []),
    ...(Array.isArray(mediaRoot?.videos) ? mediaRoot.videos.map(item => ({ ...item, type: "video" })) : []),
    ...(Array.isArray(mediaRoot?.images) ? mediaRoot.images.map(item => ({ ...item, type: "image" })) : []),
    ...(Array.isArray(mediaRoot?.items) ? mediaRoot.items : []),
    ...(Array.isArray(mediaRoot?.medias) ? mediaRoot.medias : []),
    ...(Array.isArray(mediaRoot?.carousel_media) ? mediaRoot.carousel_media : []),
    ...(Array.isArray(root?.data) ? root.data : []),
    ...(Array.isArray(root?.result?.data) ? root.result.data : [])
  ];
  if (!candidates.length && mediaRoot && typeof mediaRoot === "object") {
    const single = mediaRoot.url || mediaRoot.video_url || mediaRoot.display_url || mediaRoot.link;
    if (single) candidates.push(mediaRoot);
  }

  const output = [];
  for (const item of candidates) {
    const urlFields = typeof item === "string" ? [{ value: item, type: "" }] : [
      { value: item?.video_url, type: "video" },
      { value: item?.video, type: "video" },
      { value: item?.download_url, type: "" },
      { value: item?.download, type: "" },
      { value: item?.display_url, type: "image" },
      { value: item?.url, type: "" },
      { value: item?.link, type: "" }
    ];
    const selected = urlFields.find(entry => isHttpUrl(entry.value));
    if (!selected) continue;
    const declaredType = String(item?.type || item?.media_type || item?.mimeType || "").toLowerCase();
    const type = selected.type === "video" || declaredType.includes("video") ||
      /\.(mp4|mov|m4v)(?:[?#]|$)/i.test(selected.value) ? "video" : "image";
    output.push({
      url: selected.value,
      type,
      headers: item?.headers && typeof item.headers === "object" ? item.headers : {}
    });
  }
  return [...new Map(output.map(item => [item.url, item])).values()];
};

const fetchInstagram = async url => {
  let lastError;
  const resolvers = [
    async () => {
      const response = await igdl(url);
      const media = normalizeInstagramMedia(response);
      if (!media.length) throw new Error("ruhend-scraper returned no valid direct media URLs; downloader landing-page URLs are rejected; response keys: " + Object.keys(response || {}).join(","));
      return media;
    },
    async () => {
      const token = process.env.EASYDOWN_API_TOKEN;
      if (!token) throw new Error("EASYDOWN_API_TOKEN is not configured; EasyDown fallback skipped");
      const { data } = await axios.post(
        "https://api.easydown.org/api/v1/platforms/instagram/parse",
        { url },
        {
          timeout: 60000,
          maxContentLength: 20 * 1024 * 1024,
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0"
          }
        }
      );
      const media = normalizeInstagramMedia(data);
      if (!media.length) throw new Error(data?.msg || data?.message || "EasyDown returned no media URLs");
      return media;
    }
  ];

  for (const resolve of resolvers) {
    try { return await resolve(); }
    catch (error) {
      lastError = error;
      console.error("[INSTAGRAM] Resolver failed:", error?.response?.status || "", error?.response?.data || error?.message || error);
    }
  }
  throw lastError || new Error("All Instagram resolvers failed");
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
        // Download the media first; passing a remote URL directly to Baileys
        // can fail when the host requires headers or blocks WhatsApp's fetch.
        const response = await axios.get(item.url, {
          responseType: "arraybuffer",
          timeout: 60000,
          maxContentLength: 100 * 1024 * 1024,
          maxBodyLength: 100 * 1024 * 1024,
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
            ...(item.headers || {})
          }
        });
        const buffer = Buffer.from(response.data);
        if (!buffer.length) throw new Error("Instagram media download returned an empty file");
        const contentType = String(response.headers?.["content-type"] || "").toLowerCase();
        const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const isPng = buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        const isWebp = buffer.length > 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
        const isMp4 = buffer.length > 12 && buffer.toString("ascii", 4, 8) === "ftyp";
        if (contentType.includes("text/html") || buffer.toString("utf8", 0, 32).trimStart().startsWith("<")) {
          throw new Error("Instagram returned a downloader webpage instead of a media file");
        }
        if (isMp4 || item.type === "video" && contentType.startsWith("video/")) {
          await sock.sendMessage(jid, {
            video: buffer,
            mimetype: "video/mp4",
            caption: "_POWERED BY VANGUARD MD_"
          }, { quoted: msg });
        } else if (isJpeg || isPng || isWebp) {
          const mimetype = isJpeg ? "image/jpeg" : isPng ? "image/png" : "image/webp";
          await sock.sendMessage(jid, {
            image: buffer,
            mimetype,
            caption: "_POWERED BY VANGUARD MD_"
          }, { quoted: msg });
        } else {
          throw new Error("Downloaded response is not a valid JPEG, PNG, WebP or MP4 media file (content-type: " + (contentType || "unknown") + ")");
        }
        sent++;
      } catch (error) {
        console.error("[INSTAGRAM] Media send failed:", error?.response?.status || "", error?.message || error);
      }
      if (index < media.length - 1) await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (!sent) throw new Error("Media was found but WhatsApp could not send it");
    await sock.sendMessage(jid, { react: { text: "✅", key: msg.key } });
  } catch (error) {
    console.error("[INSTAGRAM] Download failed:", error?.response?.status || "", error?.response?.data || error?.stack || error?.message || error);
    await sock.sendMessage(jid, { react: { text: "❌", key: msg.key } });
    await reply("❌ Instagram download failed. The post may be private, deleted, restricted, or the downloader service is temporarily unavailable. Try a public post or Reel link.");
  }
};
