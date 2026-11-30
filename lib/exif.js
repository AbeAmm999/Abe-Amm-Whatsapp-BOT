const fs = require("fs");
const {
  tmpdir
} = require("os");
const crypto = require("crypto");
const ff = require("fluent-ffmpeg");
const webp = require("node-webpmux");
const path = require("path");
ff.setFfmpegPath("/usr/bin/ffmpeg");
ff.setFfprobePath("/usr/bin/ffprobe");
async function imageToWebp(a) {
  const b = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".webp");
  const c = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".jpg");
  fs.writeFileSync(c, a);
  await new Promise((e, f) => {
    ff(c).on("error", f).on("end", () => e(true)).addOutputOptions(["-vcodec", "libwebp", "-vf",
      "scale='min(512,iw)':min(512,ih):force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=white@0.0,split[a][b];[a]palettegen=reserve_transparent=on:transparency_color=ffffff[p];[b][p]paletteuse"
    ]).toFormat("webp").save(b);
  });
  const d = fs.readFileSync(b);
  fs.unlinkSync(b);
  fs.unlinkSync(c);
  return d;
}
async function videoToWebp(g) {
  const h = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".webp");
  const i = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".mp4");
  fs.writeFileSync(i, g);
  await new Promise((k, l) => {
    ff(i).on("error", l).on("end", () => k(true)).addOutputOptions(["-vcodec", "libwebp", "-vf",
      "scale='min(512,iw)':min(512,ih):force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=white@0.0,split[a][b];[a]palettegen=reserve_transparent=on:transparency_color=ffffff[p];[b][p]paletteuse",
      "-loop", "0", "-ss", "00:00:00", "-t", "00:00:08", "-preset", "default", "-an", "-vsync", "0"
    ]).toFormat("webp").save(h);
  });
  const j = fs.readFileSync(h);
  fs.unlinkSync(h);
  fs.unlinkSync(i);
  return j;
}
async function writeExif(m, n, o) {
  let p = n ? await videoToWebp(m) : await imageToWebp(m);
  const q = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".webp");
  const r = path.join(tmpdir(), crypto.randomBytes(6).readUIntLE(0, 6).toString(36) + ".webp");
  fs.writeFileSync(q, p);
  if (o.packname || o.author) {
    const s = new webp.Image();
    const t = {
      "sticker-pack-id": "VANGUARD-MD-" + crypto.randomBytes(4).toString("hex"),
      "sticker-pack-name": o.packname || "Vanguard MD",
      "sticker-pack-publisher": o.author || "ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿",
      emojis: o.categories ? o.categories : ["🤖", "🗿"]
    };
    const u = Buffer.from([73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 65, 87, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
    const v = Buffer.from(JSON.stringify(t), "utf-8");
    const w = Buffer.concat([u, v]);
    w.writeUIntLE(v.length, 14, 4);
    await s.load(q);
    fs.unlinkSync(q);
    s.exif = w;
    await s.save(r);
    const x = fs.readFileSync(r);
    fs.unlinkSync(r);
    return x;
  }
  return p;
}
module.exports = {
  writeExif: writeExif
};