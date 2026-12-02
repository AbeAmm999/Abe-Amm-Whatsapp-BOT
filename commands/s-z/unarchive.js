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
  await b("📂 *Processing unarchive request...*");
  try {
    await c.chatModify({
      archive: false,
      lastMessages: [{
        key: e.key,
        messageTimestamp: e.messageTimestamp
      }]
    }, d);
    const h =
      "╭───────────────━⊷\n┃ 📂 *CHAT UNARCHIVED*\n╰───────────────━⊷\n┃ The current chat has been\n┃ restored to the main inbox.\n╰───────────────━⊷\n> _VANGUARD MD Security_";
    await b(h);
  } catch (i) {
    console.error("[UNARCHIVE] Error:", i.message);
    await b("❌ *System Error:* Failed to unarchive chat. (" + i.message + ")");
  }
};