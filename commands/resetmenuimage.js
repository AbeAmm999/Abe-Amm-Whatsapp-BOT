const fs = require("fs");
const path = require("path");
const IMAGE_PATH = path.join(__dirname, "..", "assets", "botimage.jpg");
const BACKUP_PATH = path.join(__dirname, "..", "assets", "backup", "botimage.jpg");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    isSudo: e
  } = a;
  if (!e) {
    return a.reply("❌ *Owner/Sudo only!*");
  }
  if (!fs.existsSync(BACKUP_PATH)) {
    return a.reply("❌ *BACKUP NOT FOUND*\n*Current Menu Image Mantained:*\n`Try again Later`");
  }
  let f;
  try {
    f = await b.sendMessage(d, {
      text: "Initialising ⏳…"
    }, {
      quoted: c
    });
  } catch (g) {}
  try {
    if (fs.existsSync(IMAGE_PATH)) {
      fs.unlinkSync(IMAGE_PATH);
    }
    fs.copyFileSync(BACKUP_PATH, IMAGE_PATH);
    if (!fs.existsSync(IMAGE_PATH)) {
      throw new Error("File copy failed — image not found after write");
    }
    if (f?.key) {
      try {
        await b.sendMessage(d, {
          text: "✅ *Operation successful!*\n_Menu image restored to default. Send_ `" + (a.prefix || ".") +
            "menu` _to preview._",
          edit: f.key
        });
      } catch (h) {
        await a.reply("✅ *Menu image restored to default!*");
      }
    } else {
      await a.reply("✅ *Menu image restored to default!*");
    }
  } catch (i) {
    if (f?.key) {
      try {
        await b.sendMessage(d, {
          text: "❌ *Failed:* *" + i.message + "*",
          edit: f.key
        });
      } catch (j) {
        await a.reply("❌ *Failed:* *" + i.message + "*");
      }
    } else {
      await a.reply("❌ *Failed:* *" + i.message + "*");
    }
  }
};