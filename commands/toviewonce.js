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
    sender: l,
    isSudo: m
  } = f;
  const n = o => g.sendMessage(h, {
    react: {
      text: o,
      key: i.key
    }
  });
  if (!j) {
    await n("❌");
    return g.sendMessage(h, {
      text: "❌ Reply to a view-once message (image/video/audio)!"
    }, {
      quoted: i
    });
  }
  try {
    const p = j.message;
    const q = p?.viewOnceMessage?.message || p?.viewOnceMessageV2?.message || p?.viewOnceMessageV2Extension
      ?.message || p;
    const r = q?.imageMessage;
    const s = q?.videoMessage;
    const t = q?.audioMessage;
    if (!r && !s && !t) {
      await n("❌");
      return g.sendMessage(h, {
        text: "❌ Reply to a view-once media message!"
      }, {
        quoted: i
      });
    }
    const u = j.key?.fromMe === true;
    let v = u;
    if (k && !u) {
      try {
        const x = await g.groupMetadata(h);
        const y = x.participants.find(aa => aa.id === l);
        const z = y?.admin === "admin" || y?.admin === "superadmin";
        v = z;
      } catch {
        v = false;
      }
    }
    let w = false;
    if (r) {
      const ab = await downloadVO(r, "image");
      await g.sendMessage(h, {
        image: ab,
        caption: r.caption || "",
        viewOnce: true
      }, {
        quoted: i
      });
      w = true;
    } else if (s) {
      const ac = await downloadVO(s, "video");
      await g.sendMessage(h, {
        video: ac,
        caption: s.caption || "",
        viewOnce: true
      }, {
        quoted: i
      });
      w = true;
    } else if (t) {
      const ad = await downloadVO(t, "audio");
      await g.sendMessage(h, {
        audio: ad,
        mimetype: t.mimetype || "audio/ogg; codecs=opus",
        ptt: t.ptt || false,
        viewOnce: true
      }, {
        quoted: i
      });
      w = true;
    }
    if (!w) {
      await n("❌");
      return g.sendMessage(h, {
        text: "❌ Could not extract media!"
      }, {
        quoted: i
      });
    }
    if (v) {
      try {
        await g.sendMessage(h, {
          delete: j.key
        });
        await n("✅");
      } catch (ae) {
        await n("✅");
      }
    } else {
      await n("❎");
    }
  } catch (af) {
    await n("❌");
    await g.sendMessage(h, {
      text: "❌ Failed: " + af.message
    }, {
      quoted: i
    });
  }
};