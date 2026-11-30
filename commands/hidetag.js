module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    fromGroup: e,
    args: f,
    isSudo: g,
    quoted: h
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
  if (!g) {
    return async function() {
      await b.sendMessage(d, {
        text: "❌ Only sudo/owner can use this command!"
      }, {
        quoted: c
      });
    }();
  }
  try {
    const i = await b.groupMetadata(d);
    const j = i.participants.map(l => l.id);
    const k = f.join(" ").trim();
    if (k) {
      await b.sendMessage(d, {
        text: k,
        mentions: j
      }, {
        quoted: c
      });
      return;
    }
    if (h?.message) {
      const m = h.message.conversation || h.message.extendedTextMessage?.text || null;
      if (m) {
        await b.sendMessage(d, {
          text: m,
          mentions: j
        }, {
          quoted: c
        });
        return;
      }
    }
    await b.sendMessage(d, {
      text: "No provided Text",
      mentions: j
    }, {
      quoted: c
    });
  } catch (n) {
    await b.sendMessage(d, {
      text: "❌ Failed to send hidetag: " + n.message
    }, {
      quoted: c
    });
  }
};