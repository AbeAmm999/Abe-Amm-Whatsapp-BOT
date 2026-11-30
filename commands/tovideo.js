const fs = require("fs");
const path = require("path");
const {
  exec
} = require("child_process");
const {
  tmpdir
} = require("os");
const sharp = require("sharp");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: c,
    msg: d,
    jid: e,
    quoted: f,
    reply: h
  } = a;
  const i = f || d;
  const j = Object.keys(i.message || {})[0];
  if (j !== "stickerMessage") {
    return h("❌ Please reply to a *sticker* to convert!\n_Usage: .tovideo (reply to animated sticker)_");
  }
  const k = i.message.stickerMessage?.isAnimated;
  if (!k) {
    return h("❌ This is a *static sticker*!\n_Use *.toimage* to convert static stickers._");
  }
  await h("⏳ *Converting animated sticker to video...*");
  const l = Date.now();
  const m = path.join(tmpdir(), "vanguard_sticker_" + l + ".webp");
  const n = path.join(tmpdir(), "vanguard_frames_" + l);
  const o = path.join(tmpdir(), "vanguard_video_" + l + ".mp4");
  try {
    const p = await downloadContentFromMessage(i.message.stickerMessage, "sticker");
    let q = Buffer.from([]);
    for await (const x of p) {
      q = Buffer.concat([q, x]);
    }
    fs.writeFileSync(m, q);
    fs.mkdirSync(n, {
      recursive: true
    });
    const s = await sharp(m, {
      animated: true
    }).metadata();
    const t = s.pages || 1;
    const u = s.delay?.[0] || 100;
    const v = Math.round(1000 / u) || 10;
    for (let y = 0; y < t; y++) {
      const z = path.join(n, "frame_" + String(y).padStart(4, "0") + ".jpg");
      await sharp(m, {
        animated: false,
        page: y
      }).resize(512, 512, {
        fit: "contain",
        background: {
          r: 0,
          g: 0,
          b: 0
        }
      }).jpeg({
        quality: 90
      }).toFile(z);
    }
    await new Promise((aa, ab) => {
      exec("ffmpeg -y -framerate " + v + " -i \"" + n +
        "/frame_%04d.jpg\" -c:v libx264 -pix_fmt yuv420p -movflags +faststart -preset fast -crf 28 \"" + o +
        "\"", ac => ac ? ab(ac) : aa());
    });
    const w = fs.readFileSync(o);
    await c.sendMessage(e, {
      video: w,
      mimetype: "video/mp4",
      caption: "🎬 *Animated sticker converted to video*"
    }, {
      quoted: d
    });
  } catch (ad) {
    await h("❌ Failed to convert sticker: " + ad.message);
  } finally {
    try {
      fs.unlinkSync(m);
    } catch (ae) {}
    try {
      fs.unlinkSync(o);
    } catch (af) {}
    try {
      if (fs.existsSync(n)) {
        fs.readdirSync(n).forEach(ag => {
          try {
            fs.unlinkSync(path.join(n, ag));
          } catch (ah) {}
        });
        fs.rmdirSync(n);
      }
    } catch (ai) {}
  }
};