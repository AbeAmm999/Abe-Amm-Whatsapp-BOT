const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const downloadVO = async (a, b) => {
  const c = await downloadContentFromMessage(a, b);
  let d = Buffer.from([]);
  for await (const e of c) {
    d = Buffer.concat([d, e]);
  }
  return d;
};
module.exports = async f => {
  const {
    sock: g,
    jid: h,
    msg: i,
    quoted: j,
    fromGroup: k,
    sender: l
  } = f;
  const m = () => g.sendMessage(h, {
    react: {
      text: "✅",
      key: i.key
    }
  });
  const n = () => g.sendMessage(h, {
    react: {
      text: "❌",
      key: i.key
    }
  });
  if (!j) {
    await n();
    return g.sendMessage(h, {
      text: "❌ Reply to a view-once message (image/video/audio)!"
    }, {
      quoted: i
    });
  }
  try {
    const o = j.message;
    const p = o?.viewOnceMessage?.message || o?.viewOnceMessageV2?.message || o?.viewOnceMessageV2Extension
      ?.message || o;
    const q = p?.imageMessage;
    const r = p?.videoMessage;
    const s = p?.audioMessage;
    if (!q && !r && !s) {
      await n();
      return g.sendMessage(h, {
        text: "❌ Reply to a view-once media message!"
      }, {
        quoted: i
      });
    }
    const t = j.key?.fromMe === true;
    let u = t;
    if (k && !t) {
      try {
        const w = await g.groupMetadata(h);
        const x = w.participants.find(z => z.id === l);
        const y = x?.admin === "admin" || x?.admin === "superadmin";
        u = y;
      } catch {
        u = false;
      }
    }
    let v = false;
    if (q) {
      const aa = await downloadVO(q, "image");
      await g.sendMessage(h, {
        image: aa,
        caption: q.caption || "",
        viewOnce: true
      }, {
        quoted: i
      });
      v = true;
    } else if (r) {
      const ab = await downloadVO(r, "video");
      await g.sendMessage(h, {
        video: ab,
        caption: r.caption || "",
        viewOnce: true
      }, {
        quoted: i
      });
      v = true;
    } else if (s) {
      const ac = await downloadVO(s, "audio");
      await g.sendMessage(h, {
        audio: ac,
        mimetype: s.mimetype || "audio/ogg; codecs=opus",
        ptt: s.ptt || false,
        viewOnce: true
      }, {
        quoted: i
      });
      v = true;
    }
    if (!v) {
      await n();
      return g.sendMessage(h, {
        text: "❌ Could not extract media!"
      }, {
        quoted: i
      });
    }
    if (u) {
      try {
        await g.sendMessage(h, {
          delete: j.key
        });
      } catch (ad) {}
    }
    await m();
  } catch (ae) {
    await n();
    await g.sendMessage(h, {
      text: "❌ Failed: " + ae.message
    }, {
      quoted: i
    });
  }
};