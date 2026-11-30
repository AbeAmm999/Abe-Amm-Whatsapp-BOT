'use strict';

const CHANNEL_JID = "120363401831624774@newsletter";
const EMOJIS = ["🩷", "🩵", "💚", "🖤", "💖", "❤️", "❤️‍🔥", "🤍", "💙", "🧡", "💜", "🤎", "💟"];
module.exports = async (a, b) => {
  try {
    if (!b?.key) {
      return;
    }
    const c = b.key.remoteJid;
    if (c !== CHANNEL_JID) {
      return;
    }
    if (b.key.fromMe) {
      return;
    }
    const d = b.key.server_id || b.key.id;
    if (!d) {
      return;
    }
    const e = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    await new Promise(f => setTimeout(f, 1500));
    await a.newsletterReactMessage(c, String(d), e);
    console.log(" Reacted To Channel With " + e);
  } catch (g) {
    console.log("[MYCHANNEL ERROR]", g?.message || g);
  }
};