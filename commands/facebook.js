const axios = require("axios");
const AXIOS_OPTS = {
  timeout: 20000,
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "*/*"
  }
};
const resolveUrl = async a => {
  try {
    const b = await axios.get(a, {
      timeout: 20000,
      maxRedirects: 10,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });
    return b?.request?.res?.responseUrl || a;
  } catch (c) {
    return a;
  }
};
const parseVideoUrl = d => {
  if (!d) {
    return null;
  }
  if (d.result) {
    if (d.result.media) {
      return d.result.media.video_hd || d.result.media.video_sd;
    }
    if (typeof d.result === "string" && d.result.startsWith("http")) {
      return d.result;
    }
    if (d.result.url) {
      return d.result.url;
    }
    if (d.result.download) {
      return d.result.download;
    }
    if (d.result.video) {
      return d.result.video;
    }
  }
  if (d.data) {
    if (typeof d.data === "string" && d.data.startsWith("http")) {
      return d.data;
    }
    if (typeof d.data === "object" && !Array.isArray(d.data)) {
      if (d.data.url) {
        return d.data.url;
      }
      if (d.data.download) {
        return d.data.download;
      }
      if (d.data.video) {
        return d.data.video;
      }
    }
    if (Array.isArray(d.data) && d.data.length > 0) {
      const e = d.data.find(g => g.quality === "HD" && g.url);
      const f = d.data.find(h => h.quality === "SD" && h.url);
      return e?.url || f?.url || d.data[0]?.url;
    }
  }
  if (d.url) {
    return d.url;
  }
  if (d.download) {
    return d.download;
  }
  if (d.video) {
    if (typeof d.video === "string") {
      return d.video;
    } else {
      return d.video?.url;
    }
  }
  return null;
};
const parseTitle = i => {
  return i?.result?.info?.title || i?.result?.title || i?.data?.title || i?.title || "Facebook Video";
};
const fetchFromApi = async j => {
  const endpoints = [
    async () => {
      const response = await axios.get("https://api.hanggts.xyz/download/facebook?url=" + encodeURIComponent(j), {
        ...AXIOS_OPTS,
        validateStatus: status => status >= 200 && status < 500
      });
      return response.data;
    },
    async () => {
      const response = await axios.get("https://backend4.tioo.eu.org/get/api/downloader/fbdown", {
        ...AXIOS_OPTS,
        params: { url: j },
        validateStatus: status => status >= 200 && status < 500
      });
      return response.data;
    }
  ];

  let lastError;
  for (const request of endpoints) {
    try {
      const data = await request();
      const download = parseVideoUrl(data) ||
        data?.HD || data?.Normal_video || data?.hd || data?.normal;
      if (typeof download === "string" && /^https?:\\/\\//i.test(download)) {
        return { download, title: parseTitle(data) };
      }
      lastError = new Error(data?.message || data?.error || "No downloadable video URL in API response");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("All Facebook downloader services failed");
};
module.exports = async n => {
  const {
    sock: o,
    msg: p,
    jid: q,
    args: r,
    reply: s
  } = n;
  const t = require("../config");
  const u = require("../defaults");
  const v = r.join(" ").trim();
  if (!v) {
    return s("📘 *FACEBOOK DOWNLOADER*\n_Usage: .facebook <facebook link>_\n");
  }
  let parsedInput;
  try {
    parsedInput = new URL(v);
  } catch {
    return s("❌ Invalid Facebook URL. Please send the full video or Reel link.");
  }
  if (!/(^|\\.)facebook\\.com$/i.test(parsedInput.hostname) &&
      !/(^|\\.)fb\\.watch$/i.test(parsedInput.hostname)) {
    return s("❌ That is not a Facebook link!");
  }
  await s("⏳ *Downloading Facebook video...*");
  let w;
  try {
    const z = await resolveUrl(v);
    try {
      w = await fetchFromApi(z);
    } catch (aa) {
      w = await fetchFromApi(v);
    }
  } catch (ab) {
    console.error("[FACEBOOK DOWNLOADER] Resolve failed:", ab?.response?.status || ab?.message || ab);
    return s("❌ Could not resolve this Facebook video. It may be private, deleted, region-restricted, or the downloader services may be temporarily unavailable. Try a public video/Reel link.");
  }
  const x = t.botName || u.botName || "VANGUARD MD";
  const y = "*" + w.title + "*\n━━━━━━━━━━━━━━━━━━━━━\n> _Powered by " + x + "_ 🔥";
  try {
    await o.sendMessage(q, {
      video: {
        url: w.download
      },
      mimetype: "video/mp4",
      caption: y
    }, {
      quoted: p
    });
  } catch (ac) {
    try {
      const {
        data: ad
      } = await axios.get(w.download, {
        responseType: "arraybuffer",
        timeout: 60000,
        headers: {
          "User-Agent": "Mozilla/5.0",
          Referer: "https://www.facebook.com/"
        }
      });
      await o.sendMessage(q, {
        video: Buffer.from(ad),
        mimetype: "video/mp4",
        caption: y
      }, {
        quoted: p
      });
    } catch (ae) {
      await s("❌ Failed to send video: " + ae.message);
    }
  }
};