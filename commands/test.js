module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d
  } = a;
  await b.sendMessage(c, {
    text: "testing bro"
  }, {
    quoted: d
  });
  try {
    if (!d?.key) {
      throw new Error("msg.key is undefined");
    }
    await b.sendMessage(c, {
      react: {
        text: "💀",
        key: {
          remoteJid: d.key.remoteJid,
          fromMe: d.key.fromMe,
          id: d.key.id,
          participant: d.key.participant || undefined
        }
      }
    });
  } catch (e) {
    await b.sendMessage(c, {
      text: "react failed with error: " + e.message
    }, {
      quoted: d
    });
  }
};