const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    quoted: e,
    reply: f
  } = a;
  if (!e?.message?.stickerMessage) {
    return f("❌ Reply to a sticker to steal it!\n_Usage: .steal (reply to sticker)_");
  }
  try {
    const g = await downloadContentFromMessage(e.message.stickerMessage, "sticker");
    let h = Buffer.from([]);
    for await (const i of g) {
      h = Buffer.concat([h, i]);
    }
    await b.sendMessage(d, {
      sticker: h
    }, {
      quoted: c
    });
  } catch (j) {
    await f("❌ Failed to steal sticker: " + j.message);
  }
};