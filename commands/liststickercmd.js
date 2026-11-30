const fs = require("fs");
const path = require("path");
const {
  listMappings
} = require("../lib/stickerCmdHelper");
const STICKER_DIR = path.join(__dirname, "..", "src", "stickers");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e
  } = a;
  const f = listMappings();
  if (!f.length) {
    return e("📋 No sticker commands registered.");
  }
  for (const g of f) {
    const h = path.join(STICKER_DIR, g.file);
    if (!fs.existsSync(h)) {
      continue;
    }
    const i = fs.readFileSync(h);
    await b.sendMessage(c, {
      sticker: i,
      caption: "🧷 Command: *." + g.command + "*"
    }, {
      quoted: d
    });
  }
};