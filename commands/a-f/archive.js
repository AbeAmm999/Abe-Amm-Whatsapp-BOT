module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e,
    isOwner: f,
    isSudo: g
  } = a;
  if (!f && !g) {
    return b("❌ *Access Denied:* This command is restricted to the VANGUARD MD owner.");
  }
  await b("📦 *Processing archive request...*");
  try {
    await c.chatModify({
      archive: true,
      lastMessages: [{
        key: e.key,
        messageTimestamp: e.messageTimestamp
      }]
    }, d);
    const h =
      "\n📦 *CHAT ARCHIVED*\n\nThe current chat has been\nmoved to your archives.\n\n> _VANGUARD MD Security_";
    await b(h);
  } catch (i) {
    console.error("[ARCHIVE] Error:", i.message);
    await b("❌ *System Error:* Failed to archive chat. (" + i.message + ")");
  }
};