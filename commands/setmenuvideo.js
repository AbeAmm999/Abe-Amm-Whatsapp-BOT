const fs = require("fs");
const path = require("path");
const {
  downloadMediaMessage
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
    isSudo: f
  } = b;
  if (!f) {
    return b.reply("❌ Only owner/sudo can use this command!");
  }
  const g = d.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (!g) {
    return b.reply("❌ Reply to a video message to set it as the menu video.");
  }
  const h = g.videoMessage;
  if (!h) {
    return b.reply("❌ The replied message is not a video.");
  }
  if (h.seconds && h.seconds > 30) {
    return b.reply("❌ Video is too long (" + h.seconds + "s). Maximum duration is 30 seconds.");
  }
  const i = h.fileLength;
  if (i && i > 20971520) {
    return b.reply("❌ Video is too large (" + (i / 1024 / 1024).toFixed(1) + " MB). Maximum size is 20 MB.");
  }
  const j = getBaseDir();
  const k = path.join(j, "assets");
  const l = path.join(k, "menuvideo.mp4");
  try {
    const m = await downloadMediaMessage({
      key: d.key,
      message: {
        videoMessage: h
      }
    }, "buffer", {}, {
      logger: {
        info: () => {},
        debug: () => {},
        warn: () => {}
      }
    });
    if (!m || m.length === 0) {
      throw new Error("Downloaded buffer is empty");
    }
    if (m.length > 20971520) {
      return b.reply("❌ Downloaded video is too large (" + (m.length / 1024 / 1024).toFixed(1) + " MB).");
    }
    if (!fs.existsSync(k)) {
      fs.mkdirSync(k, {
        recursive: true
      });
    }
    fs.writeFileSync(l, m);
    await b.reply("✅ Menu video updated for this bot. It will now appear in menu style 7.");
  } catch (n) {
    console.error("[SETMENUVIDEO]", n);
    await b.reply("❌ Failed to download/save the video: " + n.message);
  }
};