const QRCode = require("qrcode");
const path = require("path");
const fs = require("fs");
const {
  tmpdir
} = require("os");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e,
    args: f
  } = a;
  if (!f.length) {
    return b("❌ Provide text to generate QR code!\n_Example: .qrcode Hello World_");
  }
  const g = f.join(" ");
  if (g.length > 500) {
    return b("❌ Text too long! Maximum 500 characters.");
  }
  await b("⏳ *Generating QR code...*");
  try {
    const h = path.join(tmpdir(), "vanguard_qr_" + Date.now() + ".png");
    await QRCode.toFile(h, g, {
      width: 512,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff"
      }
    });
    const i = fs.readFileSync(h);
    await c.sendMessage(d, {
      image: i,
      caption: "✅ *QR Code Generated!*\n📝 Content: _" + (g.length > 50 ? g.slice(0, 50) + "..." : g) + "_",
      mimetype: "image/png"
    }, {
      quoted: e
    });
    fs.unlinkSync(h);
  } catch (j) {
    await b("❌ Failed to generate QR code: " + j.message);
  }
};