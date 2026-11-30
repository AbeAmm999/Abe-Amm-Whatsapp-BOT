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
  UploadFileUgu
} = require("../lib/uploader");
const config = require("../config");
const defaults = require("../defaults");
const getMediaBuffer = async a => {
  if (!a) {
    return null;
  }
  if (a.imageMessage) {
    const b = await downloadContentFromMessage(a.imageMessage, "image");
    const c = [];
    for await (const d of b) {
      c.push(d);
    }
    return {
      buffer: Buffer.concat(c),
      ext: ".jpg",
      type: "imageMessage"
    };
  }
  return null;
};
module.exports = async e => {
  const {
    sock: f,
    msg: g,
    jid: h,
    args: i,
    reply: j,
    quoted: k,
    prefix: l
  } = e;
  const m = config.botName || defaults.botName || "VANGUARD MD";
  let n = i[0]?.trim();
  if (!n) {
    let q = await getMediaBuffer(g.message);
    if (!q && k?.message) {
      q = await getMediaBuffer(k.message);
    }
    if (!q) {
      return j("🖼️ *AI Vision*\n\nUsage:\n" + l + "analyze <image url>\n" + l +
        "analyze (reply to an image)\n\n_Example: " + l + "analyze https://i.imgur.com/..._");
    }
    if (q.type !== "imageMessage") {
      return j("❌ Only images are supported. Please reply to an image.");
    }
    const r = Date.now();
    const s = path.join(tmpdir(), "vanguard_analyze_" + r + ".jpg");
    try {
      fs.writeFileSync(s, q.buffer);
      const t = await UploadFileUgu(s);
      n = typeof t === "string" ? t : t?.url || t?.url_full || "";
      if (!n) {
        throw new Error("Upload failed");
      }
    } finally {
      try {
        fs.unlinkSync(s);
      } catch (u) {}
    }
  }
  if (!n) {
    return j("❌ Could not obtain image URL.");
  }
  const o = "What's in this image";
  const p = "https://apiskeith2-production-3020.up.railway.app/ai/vision?image=" + encodeURIComponent(n) + "&q=" +
    encodeURIComponent(o);
  try {
    const {
      data: v
    } = await axios.get(p, {
      timeout: 30000
    });
    if (!v.status || !v.result) {
      throw new Error("No result from vision API");
    }
    const w = "🖼️ *Image Analysis*\n\n" + v.result + "\n\n> Vision Powered By *" + m + "*";
    await j(w);
  } catch (x) {
    console.error("[analyze]", x);
    await j("❌ Failed to analyze the image. It might be too large or the service is unavailable.");
  }
};