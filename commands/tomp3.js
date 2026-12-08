'use strict';

const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const ffmpeg = require("fluent-ffmpeg");
const fs = require("fs");
const path = require("path");
const os = require("os");
const TYPES = new Set(["videoMessage", "audioMessage", "documentMessage"]);
const DOC_MIMES = new Set(["video/mp4", "video/x-matroska", "video/x-msvideo", "video/quicktime", "video/webm",
  "video/3gpp", "video/3gpp2", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/aac", "audio/wav", "audio/x-wav",
  "audio/webm"
]);
const downloadBuffer = async (a, b) => {
  return downloadMediaMessage(b, "buffer", {}, {
    logger: console,
    reuploadRequest: a.updateMediaMessage
  });
};
const toTemp = (c, d) => {
  const e = path.join(os.tmpdir(), "vang_" + Date.now() + "." + d);
  fs.writeFileSync(e, c);
  return e;
};
const toMp3 = f => {
  return new Promise((g, h) => {
    const i = f.replace(/\.[^.]+$/, "") + ".mp3";
    ffmpeg(f).noVideo().audioCodec("libmp3lame").audioBitrate("128k").audioChannels(2).audioFrequency(44100)
      .format("mp3").on("end", () => {
        try {
          const j = fs.readFileSync(i);
          fs.unlinkSync(f);
          fs.unlinkSync(i);
          g(j);
        } catch (k) {
          h(k);
        }
      }).on("error", l => h(l)).save(i);
  });
};
const getExt = m => {
  const n = Object.keys(m.message || {})[0];
  if (n === "videoMessage") {
    return "mp4";
  }
  if (n === "audioMessage") {
    const o = m.message.audioMessage?.mimetype || "";
    if (o.includes("ogg")) {
      return "ogg";
    }
    if (o.includes("webm")) {
      return "webm";
    }
    return "mp3";
  }
  if (n === "documentMessage") {
    const p = m.message.documentMessage?.fileName || "";
    const q = path.extname(p).replace(".", "");
    if (q) {
      return q;
    }
    const r = m.message.documentMessage?.mimetype || "";
    return r.split("/")[1]?.split(";")[0] || "mp4";
  }
  return "mp4";
};
module.exports = async s => {
  const {
    sock: t,
    msg: u,
    jid: v
  } = s;
  const contextInfo = u.message?.extendedTextMessage?.contextInfo;
  const quotedMessage = contextInfo?.quotedMessage;
  let x = u;
  if (quotedMessage) {
    const quotedType = Object.keys(quotedMessage)[0];
    if (TYPES.has(quotedType)) {
      if (!contextInfo.stanzaId) {
        return t.sendMessage(v, {
          text: "Cannot identify the quoted media message. Please resend the media and try again."
        }, {
          quoted: u
        });
      }
      x = {
        key: {
          remoteJid: u.key.remoteJid,
          id: contextInfo.stanzaId,
          participant: contextInfo.participant,
          fromMe: false
        },
        message: quotedMessage
      };
    }
  }
  const y = Object.keys(x.message || {})[0];
  if (!TYPES.has(y)) {
    return t.sendMessage(v, {
      text: "Reply to a video or audio\nExample:\n.tomp3"
    }, {
      quoted: u
    });
  }
  if (y === "documentMessage") {
    const ae = x.message.documentMessage?.mimetype || "";
    if (!DOC_MIMES.has(ae.split(";")[0])) {
      return t.sendMessage(v, {
        text: "Unsupported file type"
      }, {
        quoted: u
      });
    }
  }
  let z;
  try {
    z = await downloadBuffer(t, x);
  } catch (af) {
    return t.sendMessage(v, {
      text: "Media expired, resend it"
    }, {
      quoted: u
    });
  }
  const aa = getExt(x);
  const ab = toTemp(z, aa);
  let ac;
  try {
    ac = await toMp3(ab);
  } catch (ag) {
    console.error("toMp3 Error:", ag);
    try {
      fs.unlinkSync(ab);
    } catch {}
    return t.sendMessage(v, {
      text: "Conversion failed: " + ag.message
    }, {
      quoted: u
    });
  }
  try {
    await t.sendMessage(v, {
      audio: ac,
      mimetype: "audio/mpeg"
    }, {
      quoted: u
    });
  } catch (ah) {
    return t.sendMessage(v, {
      text: "Failed to send audio"
    }, {
      quoted: u
    });
  }
};