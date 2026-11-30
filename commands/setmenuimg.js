const fs = require("fs");
const path = require("path");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  get
} = require("../lib/configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
module.exports = async b => {
  const {
    sock: c,
    msg: d,
    jid: e,
    quoted: f,
    isSudo: g
  } = b;
  if (!g) {
    return b.reply("❌ Owner/Sudo only!");
  }
  if (!f || !f.message) {
    return b.reply("📸 *Reply to an image to set it as this bot's menu image.*");
  }
  const h = f.message;
  const i = h.imageMessage || h.viewOnceMessage?.message?.imageMessage;
  if (!i) {
    return b.reply("❌ *Only image files are accepted.*\n_Videos, stickers, documents — not allowed._");
  }
  const j = getBaseDir();
  const k = path.join(j, "assets");
  const l = path.join(k, "menuimage.jpg");
  try {
    let m;
    try {
      m = await c.sendMessage(e, {
        text: "⏳ _Saving menu image..._"
      }, {
        quoted: d
      });
    } catch (q) {}
    if (!fs.existsSync(k)) {
      fs.mkdirSync(k, {
        recursive: true
      });
    }
    const n = await downloadContentFromMessage(i, "image");
    const o = [];
    for await (const r of n) {
      o.push(r);
    }
    const p = Buffer.concat(o);
    if (!p || p.length === 0) {
      throw new Error("Downloaded buffer is empty");
    }
    fs.writeFileSync(l, p);
    if (m?.key) {
      await c.sendMessage(e, {
        text: "✅ Menu image updated for this bot.",
        edit: m.key
      });
    } else {
      await b.reply("✅ Menu image updated for this bot.");
    }
  } catch (s) {
    console.error("[SETMENUIMAGE]", s);
    await b.reply("❌ Failed: " + s.message);
  }
};