const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const path = require("path");
const fs = require("fs");
const config = require("../config");
const defaults = require("../defaults");
const getQuoted = a => {
  const b = a.message;
  if (!b) {
    return null;
  }
  const c = b.extendedTextMessage;
  if (c?.contextInfo?.quotedMessage) {
    return {
      message: c.contextInfo.quotedMessage,
      sender: c.contextInfo.participant || c.contextInfo.remoteJid,
      stanzaId: c.contextInfo.stanzaId
    };
  }
  for (const d of Object.keys(b)) {
    const e = b[d];
    if (e?.contextInfo?.quotedMessage) {
      return {
        message: e.contextInfo.quotedMessage,
        sender: e.contextInfo.participant || e.contextInfo.remoteJid,
        stanzaId: e.contextInfo.stanzaId
      };
    }
  }
  return null;
};
const isQuotedViewOnce = f => {
  if (!f) {
    return false;
  }
  if (f.viewOnceMessage || f.viewOnceMessageV2 || f.viewOnceMessageV2Extension) {
    return true;
  }
  if (f.imageMessage?.viewOnce) {
    return true;
  }
  if (f.videoMessage?.viewOnce) {
    return true;
  }
  return false;
};
const resolveChatName = async (g, h) => {
  if (h.endsWith("@g.us")) {
    try {
      const i = await g.groupMetadata(h);
      return i.subject || h;
    } catch (j) {
      return h;
    }
  }
  return "DM";
};
const enforce = async (k, l, m) => {
  if (m.antiViewOnce !== "on") {
    return;
  }
  const n = getQuoted(l);
  if (!n?.message) {
    return;
  }
  if (!isQuotedViewOnce(n.message)) {
    return;
  }
  const o = m.ownerNumber + "@s.whatsapp.net";
  const p = l.key.remoteJid;
  const q = n.message;
  const r = q.viewOnceMessage?.message || q.viewOnceMessageV2?.message || q.viewOnceMessageV2Extension?.message ||
  q;
  const s = r.imageMessage;
  const t = r.videoMessage;
  if (!s && !t) {
    return;
  }
  const u = s ? "image" : "video";
  const v = s || t;
  try {
    const w = await downloadContentFromMessage(v, u);
    let x = Buffer.from([]);
    for await (const ad of w) {
      x = Buffer.concat([x, ad]);
    }
    if (!x.length) {
      return;
    }
    const y = (n.sender || "").replace(/@s\.whatsapp\.net/, "").replace(/@lid/, "");
    const z = v.caption || "";
    const aa = await resolveChatName(k, p);
    const ab = "👁️ *VIEW ONCE CAPTURED*\n" + ("👤 *Sender:* @" + y + "\n") + ("💬 *Chat:* " + aa);
    const ac = await k.sendMessage(o, {
      text: ab,
      mentions: [n.sender].filter(Boolean)
    });
    if (u === "image") {
      await k.sendMessage(o, {
        image: x,
        caption: z || undefined,
        mimetype: v.mimetype || "image/jpeg"
      }, {
        quoted: ac
      });
    } else {
      await k.sendMessage(o, {
        video: x,
        caption: z || undefined,
        mimetype: v.mimetype || "video/mp4"
      }, {
        quoted: ac
      });
    }
  } catch (ae) {
    console.error("[AntiViewOnce] Download failed:", ae.message);
  }
};
const handleCommand = async af => {
  const {
    reply: ag,
    isSudo: ah,
    args: ai
  } = af;
  if (!ah) {
    return ag("❌ Only owner/sudo can use this command!");
  }
  const aj = ai[0]?.toLowerCase();
  const ak = ["on", "off"];
  if (!aj) {
    const am = config.antiViewOnce || defaults.antiViewOnce || "off";
    return ag("👁️ *Anti-ViewOnce* is currently *" + am.toUpperCase() + "*.\nUsage: .antiviewonce on / off");
  }
  if (!ak.includes(aj)) {
    return ag("❌ Invalid argument! Use *on* or *off*.\nExample: .antiviewonce on");
  }
  const al = config.antiViewOnce || defaults.antiViewOnce || "off";
  if (al === aj) {
    return ag("✅ Anti-ViewOnce is already *" + aj.toUpperCase() + "*");
  }
  config.antiViewOnce = aj;
  return ag("✅ Anti-ViewOnce turned *" + aj.toUpperCase() + "*");
};
module.exports = {
  enforce: enforce,
  handleCommand: handleCommand
};