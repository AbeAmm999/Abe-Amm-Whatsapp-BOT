const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  getContentType
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    fromGroup: e,
    isSudo: f,
    quoted: g
  } = a;
  if (!e) {
    return b.sendMessage(d, {
      text: "❌ This command can only be used in groups!"
    }, {
      quoted: c
    });
  }
  if (!f) {
    return b.sendMessage(d, {
      text: "❌ Only sudo/owner can use this command!"
    }, {
      quoted: c
    });
  }
  try {
    if (!g?.message) {
      return b.sendMessage(d, {
        text: "❌ Reply to media (image/video/audio/sticker/gif)"
      }, {
        quoted: c
      });
    }
    const h = getContentType(g.message);
    if (!h || !/image|video|audio|sticker/i.test(h)) {
      return b.sendMessage(d, {
        text: "❌ Only media messages allowed!"
      }, {
        quoted: c
      });
    }
    let i;
    if (h === "imageMessage") {
      i = "image";
    } else if (h === "videoMessage") {
      i = "video";
    } else if (h === "audioMessage") {
      i = "audio";
    } else if (h === "stickerMessage") {
      i = "sticker";
    } else {
      return b.sendMessage(d, {
        text: "❌ Unsupported media type!"
      }, {
        quoted: c
      });
    }
    const j = g.message[h];
    const k = await downloadContentFromMessage(j, i);
    const l = [];
    for await (const r of k) {
      l.push(r);
    }
    const m = Buffer.concat(l);
    const n = await b.groupMetadata(d);
    const o = n.participants.map(s => s.id);
    const p = j.caption || "";
    let q = {};
    if (i === "image") {
      q = {
        image: m,
        caption: p || "‎",
        mentions: o
      };
    } else if (i === "video") {
      q = {
        video: m,
        caption: p || "‎",
        mimetype: j.mimetype || "video/mp4",
        mentions: o
      };
    } else if (i === "audio") {
      q = {
        audio: m,
        mimetype: j.mimetype || "audio/ogg; codecs=opus",
        ptt: j.ptt || false,
        mentions: o
      };
    } else if (i === "sticker") {
      await b.sendMessage(d, {
        sticker: m
      });
      return b.sendMessage(d, {
        text: o.map(t => "@" + t.split("@")[0]).join(" "),
        mentions: o
      }, {
        quoted: c
      });
    }
    await b.sendMessage(d, q, {
      quoted: c
    });
  } catch (u) {
    await b.sendMessage(d, {
      text: "❌ Failed: " + u.message
    }, {
      quoted: c
    });
    console.error("[MTAG ERROR]", u);
  }
};