module.exports = async a => {
  const {
    sock: b,
    jid: c,
    sender: d
  } = a;
  try {
    await b.chatModify({
      clear: {
        messages: []
      }
    }, c);
    await b.sendMessage(c, {
      text: "🗑️ *Chat Cleared*\n\nHistory wiped on bot device.\nFresh start ✨",
      mentions: [d]
    });
  } catch (e) {
    await b.sendMessage(c, {
      text: "❌ Failed to clear chat\n" + e.message,
      mentions: [d]
    });
  }
};