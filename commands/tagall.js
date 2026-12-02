const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    fromGroup: e,
    sender: f,
    senderNum: g,
    args: h,
    quoted: i,
    isSudo: j
  } = a;
  if (!e) {
    return async function() {
      await b.sendMessage(d, {
        text: "❌ This command can only be used in groups!"
      }, {
        quoted: c
      });
    }();
  }
  try {
    const k = await b.groupMetadata(d);
    const l = k.participants;
    const m = l.map(r => r.id);
    let n = null;
    const o = h.join(" ").trim();
    if (o) {
      n = o;
    } else if (i?.message) {
      const s = i.message;
      const t = s.conversation || s.extendedTextMessage?.text || null;
      if (t) {
        n = t;
      } else {
        const u = s.imageMessage?.caption || s.videoMessage?.caption || s.documentMessage?.caption || null;
        n = u || null;
      }
    }
    const p = l.map((v, w) => {
      const x = v.id.split("@")[0];
      return w + 1 + ". 🔹 @" + x;
    }).join("\n");
    const q = "" + g + "\n┃ 🧑‍💻 *Tagged By:* @┃ 💬 *MESSAGE:* " + (n || "No Message Provided") + "\n" + p +
      "\n╰───────────────━⊷";
    await b.sendMessage(d, {
      text: q,
      mentions: m
    }, {
      quoted: c
    });
  } catch (y) {
    await b.sendMessage(d, {
      text: "❌ Failed to tag all: " + y.message
    }, {
      quoted: c
    });
  }
};