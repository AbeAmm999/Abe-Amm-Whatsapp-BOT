module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    isSudo: e,
    reply: f,
    config: g,
    defaults: h,
    prefix: i
  } = a;
  if (!e) {
    return f("❌ Only owner/sudo can use this command!");
  }
  const j = m => {
    const n = m.message;
    if (!n) {
      return null;
    }
    const o = n.extendedTextMessage;
    if (o?.contextInfo?.quotedMessage) {
      return {
        message: o.contextInfo.quotedMessage,
        sender: o.contextInfo.participant || o.contextInfo.remoteJid,
        stanzaId: o.contextInfo.stanzaId
      };
    }
    for (const p of Object.keys(n)) {
      const q = n[p];
      if (q?.contextInfo?.quotedMessage) {
        return {
          message: q.contextInfo.quotedMessage,
          sender: q.contextInfo.participant || q.contextInfo.remoteJid,
          stanzaId: q.contextInfo.stanzaId
        };
      }
    }
    return null;
  };
  const k = j(c);
  if (!k?.message) {
    return f("📌 *Usage:* Reply to a message with `" + i +
      "dump`\n_The full JSON of that message (and its quoted chain) will be shown._");
  }
  const l = (r, s = 0) => {
    if (!r || s > 5) {
      return null;
    }
    const t = {
      ...r
    };
    const u = t.extendedTextMessage?.contextInfo || t.imageMessage?.contextInfo || t.videoMessage?.contextInfo ||
      t.audioMessage?.contextInfo || t.documentMessage?.contextInfo || t.stickerMessage?.contextInfo;
    if (u?.quotedMessage) {
      t.__quotedMessage = l(u.quotedMessage, s + 1);
    }
    return t;
  };
  try {
    const v = {
      _meta: {
        quotedSender: k.sender || null,
        quotedStanzaId: k.stanzaId || null,
        chatJid: d,
        originalMessageKey: c.key
      },
      message: l(k.message)
    };
    const w = JSON.stringify(v, null, 2);
    const x = Buffer.byteLength(w, "utf8");
    if (x > 3000) {
      const y = Buffer.from(w, "utf8");
      await b.sendMessage(d, {
        document: y,
        fileName: "message_dump.json",
        mimetype: "application/json",
        caption: "📄 *Deep Message Dump*"
      }, {
        quoted: c
      });
    } else {
      await f("```json\n" + w + "\n```");
    }
  } catch (z) {
    console.error("[dump] error:", z);
    await f("❌ Failed to stringify the message. It may contain non‑JSON data.");
  }
};