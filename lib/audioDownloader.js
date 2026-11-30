const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
const {
  toAudio
} = require("./convert");
const KEITH_API_BASE = "https://apiskeith2-production-3020.up.railway.app";
const sanitizeFileName = a => {
  return String(a || "media").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim() || "media";
};
async function searchVideo(b) {
  const c = KEITH_API_BASE + "/search/yts?query=" + encodeURIComponent(b);
  const {
    data: d
  } = await axios.get(c, {
    timeout: 15000
  });
  if (!d?.status || !d?.result?.length) {
    throw new Error(d?.message || "No results found on YouTube.");
  }
  const e = d.result[0];
  return {
    videoUrl: "https://youtube.com/watch?v=" + e.id,
    title: e.title || "audio",
    duration: e.duration,
    views: e.views,
    published: e.published,
    thumbnail: e.thumbnail,
    id: e.id
  };
}
async function getDownloadInfo(f) {
  const g = KEITH_API_BASE + "/download/audio?url=" + encodeURIComponent(f);
  const {
    data: h
  } = await axios.get(g, {
    timeout: 15000
  });
  if (!h?.status || !h?.result) {
    throw new Error(h?.message || "Failed to get download link");
  }
  return {
    downloadUrl: h.result
  };
}
async function downloadBuffer(i) {
  const j = await axios.get(i, {
    responseType: "arraybuffer",
    timeout: 60000,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });
  return Buffer.from(j.data);
}
module.exports = async (k, l = "audio") => {
  const {
    sock: m,
    msg: n,
    jid: o,
    args: p,
    reply: q,
    react: r
  } = k;
  const s = p.join(" ").trim();
  if (!s) {
    return q("❌ Usage: ." + k.command + " <song name or YouTube link>");
  }
  const t = config.botName || defaults.botName || "VANGUARD MD";
  let u;
  let v;
  let w;
  let x;
  let y;
  try {
    await r("🔍");
    if (/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(s)) {
      u = s;
      v = "audio";
    } else {
      const ae = await searchVideo(s);
      u = ae.videoUrl;
      v = ae.title;
      w = ae.duration;
      x = ae.views;
      y = ae.published;
    }
    await r("⏳");
    const {
      downloadUrl: z
    } = await getDownloadInfo(u);
    let aa = await downloadBuffer(z);
    if (!aa.length) {
      await r("❌");
      return q("❌ Downloaded audio buffer is empty.");
    }
    try {
      aa = await toAudio(aa, "mp3");
    } catch (af) {
      console.error("MP3 conversion failed:", af.message);
    }
    const ab = v || "audio";
    const ac = sanitizeFileName(ab) + ".mp3";
    let ad = "*" + ab + "*";
    if (w) {
      ad += "\n*Duration:* " + w;
    }
    if (x) {
      ad += "\n*Views:* " + x;
    }
    if (y) {
      ad += "\n*Published:* " + y;
    }
    ad += "\n\n> _Powered by " + t + "_";
    if (l === "document") {
      await m.sendMessage(o, {
        document: aa,
        mimetype: "audio/mpeg",
        fileName: ac,
        caption: ad
      }, {
        quoted: n
      });
    } else {
      await m.sendMessage(o, {
        audio: aa,
        mimetype: "audio/mpeg",
        ptt: false,
        fileName: ac,
        caption: ad
      }, {
        quoted: n
      });
    }
    await r("✅");
    setTimeout(() => {
      m.sendMessage(o, {
        react: {
          text: "",
          key: n.key
        }
      }).catch(() => {});
    }, 3000);
  } catch (ag) {
    console.error("Song command error:", ag);
    await r("❌");
    await q("❌ Failed to download song. " + (ag.message || "Please try again later."));
  }
};