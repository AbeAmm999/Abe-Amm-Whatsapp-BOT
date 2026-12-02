const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const STICKER_DIR = "./assets/stickers";
if (!fs.existsSync(STICKER_DIR)) {
  fs.mkdirSync(STICKER_DIR, {
    recursive: true
  });
}
const HASH_FILE = "./assets/sticker_hashes.json";
let savedHashes = new Set();
if (fs.existsSync(HASH_FILE)) {
  savedHashes = new Set(JSON.parse(fs.readFileSync(HASH_FILE)));
}
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    quoted: e,
    reply: f
  } = a;
  if (!e?.message?.stickerMessage) {
    return f("❌ Reply to a sticker to save it!\n_Usage: .ss (reply to sticker)_");
  }
  try {
    const g = e.message.stickerMessage;
    const h = await downloadSticker(g);
    const i = crypto.createHash("sha256").update(h).digest("hex");
    if (savedHashes.has(i)) {
      return f("⚠️ Duplicate!\nAlready saved this sticker.");
    }
    const j = "STK-" + Date.now() + ".webp";
    const k = path.join(STICKER_DIR, j);
    fs.writeFileSync(k, h);
    savedHashes.add(i);
    fs.writeFileSync(HASH_FILE, JSON.stringify([...savedHashes]));
    await f("✅ Saved to assets/stickers/\n📁 " + j + "\n📊 Total: " + savedHashes.size + " stickers");
  } catch (l) {
    await f("❌ Failed to save: " + l.message);
  }
};
async function downloadSticker(m) {
  const n = await downloadContentFromMessage(m, "sticker");
  let o = Buffer.from([]);
  for await (const p of n) {
    o = Buffer.concat([o, p]);
  }
  return o;
}