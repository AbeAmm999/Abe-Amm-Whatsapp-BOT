const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const config = require("../config");
const defaults = require("../defaults");
const downloadMedia = async (a, b) => {
  const c = await downloadContentFromMessage(a, b);
  let d = Buffer.from([]);
  for await (const e of c) {
    d = Buffer.concat([d, e]);
  }
  return d;
};
module.exports = async f => {
  const {
    reply: g,
    sock: h,
    jid: i,
    quoted: j,
    command: k,
    isSudo: l
  } = f;
  if (!l) {
    return g("❌ Only owner/sudo can use this command!");
  }
  if (!j) {
    return g(k === "fetch2" ? "❌ Reply to a status to fetch it to inbox!\n_Usage: .fetch2 (reply to status)_" :
      "❌ Reply to a status to fetch it!\n_Usage: .fetch (reply to status)_");
  }
  const m = j.message;
  if (!m) {
    return g("❌ Could not read the replied message!");
  }
  const n = m.imageMessage;
  const o = m.videoMessage;
  const p = m.audioMessage;
  const q = m.conversation || m.extendedTextMessage?.text;
  const r = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
  const s = k === "fetch2" ? r : i;
  const t = config.botName || defaults.botName || "VANGUARD MD";
  try {
    if (n) {
      const u = await downloadMedia(n, "image");
      await h.sendMessage(s, {
        image: u,
        caption: n.caption || "> *" + t + " is on Fire* 🔥",
        mimetype: "image/jpeg"
      });
    } else if (o) {
      const v = await downloadMedia(o, "video");
      await h.sendMessage(s, {
        video: v,
        caption: o.caption || "> *" + t + " is on Fire* 🔥",
        mimetype: "video/mp4"
      });
    } else if (p) {
      const w = await downloadMedia(p, "audio");
      await h.sendMessage(s, {
        audio: w,
        mimetype: p.mimetype || "audio/ogg; codecs=opus",
        ptt: p.ptt || false
      });
    } else if (q) {
      await h.sendMessage(s, {
        text: q || "> *" + t + " is on Fire* 🔥"
      });
    } else {
      await g("❌ Unsupported status type!");
    }
  } catch (x) {
    await g("❌ Failed to fetch status: " + x.message);
  }
};