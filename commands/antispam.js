'use strict';

const {
  getGroupSettings,
  saveGroupSettings,
  isBotAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    args: f,
    isSudo: g
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!g) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const h = await isBotAdmin(c, d);
  if (!h) {
    return b("❌ *I need to be an admin first!*");
  }
  const i = f[0]?.toLowerCase();
  if (!["on", "off"].includes(i)) {
    const k = getGroupSettings(d);
    return b(
      "🛡️ *ANTI SPAM*\n\n*Usage:* .antispam on/off\n\n*Detects:*\n• Text velocity spam\n• Media spam (images, videos, docs)\n• Sticker spam\n\n*Logic:*\n• 3+ messages in 10s window\n• Average gap < 3 seconds = nuke\n• Instant kick, message sent after 4s\n\n━━━━━━━━━━━━━━━━━━━━\n📍 *Status:* " +
      (k.antispam ? "✅ ON" : "❌ OFF"));
  }
  saveGroupSettings(d, {
    antispam: i === "on"
  });
  const j = i === "on" ? "✅" : "❌";
  await b(j + " *ANTI SPAM* " + i.toUpperCase() + "\n_Instant nuke on detection. Message deferred 4s._");
};