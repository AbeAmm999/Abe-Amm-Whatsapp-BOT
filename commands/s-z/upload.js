const fs = require("fs");
const path = require("path");
const {
  tmpdir
} = require("os");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  TelegraPh,
  UploadFileUgu
} = require("../lib/uploader");
const config = require("../config");
const defaults = require("../defaults");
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
      ext: h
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
    reply: o
  } = j;
  let p = await getMediaBuffer(l.message);
  if (!p && n?.message) {
    p = await getMediaBuffer(n.message);
  }
  if (!p) {
    return o("❌ Send or reply to a media file to get a URL!\n_Supports: image, video, audio, sticker, document_");
  }
  const q = config.botName || defaults.botName || "VANGUARD MD";
  const r = await k.sendMessage(m, {
    text: "⏳ *Uploading...*"
  }, {
    quoted: l
  });
  const s = Date.now();
  const t = path.join(tmpdir(), "vanguard_upload_" + s + p.ext);
  try {
    fs.writeFileSync(t, p.buffer);
    let u = "";
    const v = [".jpg", ".jpeg", ".png", ".webp"].includes(p.ext);
    if (v) {
      try {
        u = await TelegraPh(t);
      } catch (w) {
        const x = await UploadFileUgu(t);
        u = typeof x === "string" ? x : x.url || x.url_full || "";
      }
    } else {
      const y = await UploadFileUgu(t);
      u = typeof y === "string" ? y : y.url || y.url_full || "";
    }
    if (!u) {
      return o("❌ Upload failed — no URL returned.");
    }
    await k.sendMessage(m, {
      text: u,
      edit: r.key
    });
    await k.sendMessage(m, {
      text: "✅ *Uploaded Successfully*\n> *_" + q + " is on Fire 🔥_*"
    }, {
      quoted: r
    });
  } catch (z) {
    await o("❌ Upload failed: " + z.message);
  } finally {
    try {
      fs.unlinkSync(t);
    } catch (aa) {}
  }
};