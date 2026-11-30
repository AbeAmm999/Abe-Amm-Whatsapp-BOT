const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    args: e,
    msg: f,
    command: g,
    prefix: h
  } = a;
  const i = e.join(" ").trim();
  if (!i) {
    return b("🎵 SPOTIFY\n\nUsage: " + h + g + " <song/artist>\nExample: " + h + g + " con calma");
  }
  await b("🔍 Searching Spotify...");
  let j;
  try {
    const {
      data: p
    } = await axios.get("https://okatsu-rolezapiiz.vercel.app/search/spotify?q=" + encodeURIComponent(i), {
      timeout: 20000,
      headers: {
        "user-agent": "Mozilla/5.0"
      }
    });
    if (!p?.status || !p?.result) {
      throw new Error("No result from API");
    }
    j = p.result;
  } catch (q) {
    return b("❌ Failed to search Spotify!\n" + (q.message || "Try again later"));
  }
  if (!j.audio) {
    return b("❌ No downloadable audio found for: " + i);
  }
  const k = j.title || j.name || "Unknown Title";
  const l = j.artist || "";
  const m = j.duration || "";
  const n = j.url || "";
  const o = "🎵 " + k + "\n" + (l ? "🎤 " + l + "\n" : "") + (m ? "⏱️ " + m + "\n" : "") + (n ? "🔗 " + n + "\n" :
    "");
  try {
    if (j.thumbnails) {
      await c.sendMessage(d, {
        image: {
          url: j.thumbnails
        },
        caption: o
      }, {
        quoted: f
      });
    } else {
      await b(o);
    }
  } catch (r) {
    await b(o);
  }
  try {
    await c.sendMessage(d, {
      audio: {
        url: j.audio
      },
      mimetype: "audio/mpeg",
      fileName: k.replace(/[\/:*?"<>|]/g, "") + ".mp3"
    }, {
      quoted: f
    });
  } catch (s) {
    await b("❌ Failed to send audio!\n" + s.message);
  }
};