"use strict";
module.exports = async ({ reply, quoted, jid, sock }) => {
  if (!quoted || !quoted.stanzaId) {
    return reply("Reply to the Sticker React sticker you want to remove, then send .USR.");
  }
  const sender = quoted.sender || quoted.participant || "";
  const bot = sock.user?.id || "";
  const number = value => String(value).split(":")[0].split("@")[0];
  if (!bot || number(sender) !== number(bot)) {
    return reply("❌ .USR can remove only a sticker sent by this bot. It cannot remove another person's sticker.");
  }
  try {
    await sock.sendMessage(jid, { delete: { remoteJid: jid, fromMe: true, id: quoted.stanzaId, participant: quoted.participant || undefined } });
    return reply("✅ Sticker React sticker removed from the chat.");
  } catch (error) {
    return reply("❌ Could not remove the sticker: " + error.message);
  }
};
