const fs = require("fs");
const path = require("path");
const {
  tmpdir
} = require("os");
const sharp = require("sharp");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    quoted: e,
    reply: f
  } = a;
  const g = e || c;
  const h = Object.keys(g.message || {})[0];
  if (h !== "stickerMessage") {
    return f("❌ Please reply to a *sticker* to convert!\n_Usage: .toimage (reply to static sticker)_");
  }
  const i = g.message.stickerMessage?.isAnimated;
  if (i) {
    return f("❌ This is an *animated sticker*!\n_Use *.tovideo* to convert animated stickers._");
  }
  await f("⏳ *Converting sticker to image...*");
  const j = Date.now();
  const k = path.join(tmpdir(), "vanguard_sticker_" + j + ".webp");
  const l = path.join(tmpdir(), "vanguard_image_" + j + ".jpg");
  try {
    const m = await downloadContentFromMessage(g.message.stickerMessage, "sticker");
    let n = Buffer.from([]);
    for await (const p of m) {
      n = Buffer.concat([n, p]);
    }
    fs.writeFileSync(k, n);
    await sharp(k).toFormat("jpeg").jpeg({
      quality: 90
    }).toFile(l);
    const o = fs.readFileSync(l);
    await b.sendMessage(d, {
      image: o,
      mimetype: "image/jpeg",
      caption: "🖼️ *Sticker converted to image*"
    }, {
      quoted: c
    });
  } catch (q) {
    await f("❌ Failed to convert sticker: " + q.message);
  } finally {
    for (const r of [k, l]) {
      try {
        fs.unlinkSync(r);
      } catch (s) {}
    }
  }
};