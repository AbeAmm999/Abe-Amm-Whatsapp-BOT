const axios = require("axios");
const yts = require("yt-search");
const config = require("../config");
const defaults = require("../defaults");
const AXIOS_OPTS = {
  timeout: 60000,
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "application/json, text/plain, */*"
  }
};
const tryRequest = async (a, b = 3) => {
  let c;
  for (let d = 1; d <= b; d++) {
    try {
      return await a();
    } catch (e) {
      c = e;
      if (d < b) {
        await new Promise(f => setTimeout(f, d * 1000));
      }
    }
  }
  throw c;
};
const apis = [async g => {
  const h = await tryRequest(() => axios.get("https://eliteprotech-apis.zone.id/ytdown?url=" + encodeURIComponent(
    g) + "&format=mp4", AXIOS_OPTS));
  if (h?.data?.success && h?.data?.downloadURL) {
    return {
      download: h.data.downloadURL,
      title: h.data.title
    };
  }
  throw new Error("no download");
}, async i => {
  const j = await tryRequest(() => axios.get("https://api.yupra.my.id/api/downloader/ytmp4?url=" +
    encodeURIComponent(i), AXIOS_OPTS));
  if (j?.data?.success && j?.data?.data?.download_url) {
    return {
      download: j.data.data.download_url,
      title: j.data.data.title,
      thumbnail: j.data.data.thumbnail
    };
  }
  throw new Error("no download");
}, async k => {
  const l = await tryRequest(() => axios.get("https://okatsu-rolezapiiz.vercel.app/downloader/ytmp4?url=" +
    encodeURIComponent(k), AXIOS_OPTS));
  if (l?.data?.result?.mp4) {
    return {
      download: l.data.result.mp4,
      title: l.data.result.title
    };
  }
  throw new Error("no download");
}];
const getVideoData = async m => {
  for (const n of apis) {
    try {
      const o = await n(m);
      if (o?.download) {
        return o;
      }
    } catch (p) {}
  }
  throw new Error("All download sources failed");
};
const getYtId = q => (q.match(/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/) || [])[1];
const isYtUrl = r =>
  /(?:https?:\/\/)?(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|v\/|embed\/|shorts\/|playlist\?list=)?)([a-zA-Z0-9_-]{11})/i
  .test(r);
module.exports = async s => {
  const {
    sock: t,
    msg: u,
    jid: v,
    args: w,
    reply: x
  } = s;
  const y = w.join(" ").trim();
  if (!y) {
    return x("┃ _Usage: .video <url or search>_\n╰───────────────━⊷");
  }
  const z = config.botName || defaults.botName || "VANGUARD MD";
  let aa = "";
  let ab = "";
  let ac = "";
  if (y.startsWith("http://") || y.startsWith("https://")) {
    aa = y;
  } else {
    await x("🔍 *Searching YouTube...*");
    const {
      videos: ag
    } = await yts(y);
    if (!ag?.length) {
      return x("❌ No videos found!");
    }
    aa = ag[0].url;
    ab = ag[0].title;
    ac = ag[0].thumbnail;
  }
  if (!isYtUrl(aa)) {
    return x("❌ Invalid YouTube link!");
  }
  try {
    const ah = getYtId(aa);
    const ai = ac || (ah ? "https://i.ytimg.com/vi/" + ah + "/sddefault.jpg" : null);
    if (ai) {
      await t.sendMessage(v, {
        image: {
          url: ai
        },
        caption: "*" + (ab || y) + "*\n⏳ _Please wait..._"
      }, {
        quoted: u
      });
    } else {
      await x("⏳ *Please wait...*");
    }
  } catch (aj) {
    await x("⏳ *Please wait...*");
  }
  let ad;
  try {
    ad = await getVideoData(aa);
  } catch (ak) {
    return x("❌ Download failed: " + ak.message);
  }
  const ae = ad.title || ab || y;
  const af = ae.replace(/[^\w\s-]/g, "").trim();
  await t.sendMessage(v, {
    video: {
      url: ad.download
    },
    mimetype: "video/mp4",
    fileName: af + ".mp4",
    caption: "*" + ae + "*\n\n━━━━━━━━━━━━━━━━━━━━━\n> _Powered by " + z + "_ 🔥"
  }, {
    quoted: u
  });
};