const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const STATUS_JID = "status@broadcast";
const DEFAULT_CAPTION = "_Vanguard MD is on Fire 🔥_";
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    msg: d,
    quoted: e,
    args: f,
    isSudo: g
  } = a;
  if (!g) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const h = f.join(" ").trim();
  try {
    const i = e || d;
    const j = Object.keys(i.message || {})[0] || "";
    await b("⏳ Posting to status...");
    if (!e || !j) {
      await c.sendMessage(STATUS_JID, {
        text: h || DEFAULT_CAPTION
      }, {
        statusJidList: []
      });
      return b("✅ Text status posted!");
    }
    const k = await downloadMediaMessage(i, "buffer");
    if (j === "imageMessage") {
      await c.sendMessage(STATUS_JID, {
        image: k,
        caption: h || i.message.imageMessage?.caption || DEFAULT_CAPTION
      }, {
        statusJidList: []
      });
      return b("✅ Image status posted!");
    }
    if (j === "videoMessage") {
      await c.sendMessage(STATUS_JID, {
        video: k,
        caption: h || i.message.videoMessage?.caption || DEFAULT_CAPTION,
        mimetype: "video/mp4"
      }, {
        statusJidList: []
      });
      return b("✅ Video status posted!");
    }
    if (j === "audioMessage") {
      await c.sendMessage(STATUS_JID, {
        audio: k,
        mimetype: "audio/ogg; codecs=opus",
        ptt: i.message.audioMessage?.ptt || false
      }, {
        statusJidList: []
      });
      return b("✅ Voice status posted!");
    }
    if (j === "stickerMessage") {
      await c.sendMessage(STATUS_JID, {
        image: k
      }, {
        statusJidList: []
      });
      return b("✅ Sticker status posted!");
    }
    return b("❌ Unsupported media type for status.");
  } catch (l) {
    console.error("tostatus rc9 error:", l);
    return b("❌ Failed: " + (l.output?.payload?.message || l.message));
  }
};