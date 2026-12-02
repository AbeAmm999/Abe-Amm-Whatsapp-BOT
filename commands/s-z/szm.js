const fs = require("fs");
const path = require("path");
const {
  tmpdir
} = require("os");
const axios = require("axios");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  TelegraPh,
  UploadFileUgu
} = require("../lib/uploader");
const getMediaBuffer = async a => {
  if (!a) {
    return null;
  }
  const b = [{
    key: "imageMessage",
    type: "image",
    ext: ".jpg"
  }, {
    key: "videoMessage",
    type: "video",
    ext: ".mp4"
  }, {
    key: "audioMessage",
    type: "audio",
    ext: ".mp3"
  }, {
    key: "stickerMessage",
    type: "sticker",
    ext: ".webp"
  }, {
    key: "documentMessage",
    type: "document",
    ext: null
  }];
  for (const {
      key: c,
      type: d,
      ext: e
    }
    of b) {
    if (!a[c]) {
      continue;
    }
    const f = await downloadContentFromMessage(a[c], d);
    const g = [];
    for await (const i of f) {
      g.push(i);
    }
    const h = e || path.extname(a[c]?.fileName || "") || ".bin";
    return {
      buffer: Buffer.concat(g),
      ext: h,
      type: c
    };
  }
  return null;
};
module.exports = async j => {
  const {
    sock: k,
    msg: l,
    jid: m,
    quoted: n,
    reply: o,
    command: p
  } = j;
  let q = await getMediaBuffer(l.message);
  if (!q && n?.message) {
    q = await getMediaBuffer(n.message);
  }
  if (!q) {
    return o("❌ Reply to media Video /audio /voicenote to " + p + " It");
  }
  const r = ["audioMessage", "videoMessage", "imageMessage"];
  if (!r.includes(q.type)) {
    return o("❌ Reply to media Video /audio /voicenote to " + p + " It");
  }
  const s = await k.sendMessage(m, {
    text: "⏳ Please wait..."
  }, {
    quoted: l
  });
  const t = Date.now();
  const u = path.join(tmpdir(), "vanguard_" + p + "_" + t + q.ext);
  try {
    fs.writeFileSync(u, q.buffer);
    let v = "";
    const w = [".jpg", ".jpeg", ".png", ".webp"].includes(q.ext);
    if (w) {
      try {
        v = await TelegraPh(u);
      } catch (z) {
        const aa = await UploadFileUgu(u);
        v = typeof aa === "string" ? aa : aa.url || aa.url_full || "";
      }
    } else {
      const ab = await UploadFileUgu(u);
      v = typeof ab === "string" ? ab : ab.url || ab.url_full || "";
    }
    if (!v) {
      await k.sendMessage(m, {
        text: "❌ Upload failed — no URL returned.",
        edit: s.key
      });
      return;
    }
    await k.sendMessage(m, {
      text: "🔎 Scanning...",
      edit: s.key
    });
    const {
      data: x
    } = await axios.post("https://apis.xwolf.space/api/shazam/recognize", {
      url: v
    }, {
      timeout: 30000,
      headers: {
        "Content-Type": "application/json"
      }
    });
    if (!x.success || !x.title) {
      await k.sendMessage(m, {
        text: "❌ Could not identify the song. Try a clearer audio clip.",
        edit: s.key
      });
      return;
    }
    const y = ["🎵 *" + x.title + "*", "🎤 Artist: " + (x.artist || "Unknown"), "💿 Album: " + (x.album ||
      "Unknown"), "🎼 Genre: " + (x.genre || "Unknown"), "📅 Year: " + (x.year || "Unknown")];
    if (x.spotify) {
      y.push("🎧 Spotify: " + x.spotify);
    }
    await k.sendMessage(m, {
      text: y.join("\n"),
      edit: s.key
    });
  } catch (ac) {
    await k.sendMessage(m, {
      text: "❌ Error: " + (ac.response?.data?.message || ac.message),
      edit: s.key
    });
  } finally {
    try {
      fs.unlinkSync(u);
    } catch (ad) {}
  }
};