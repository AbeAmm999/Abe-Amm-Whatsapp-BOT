const {
  hasPendingKick,
  getPendingKick,
  removePendingKick,
  normalizeJid
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d
  } = a;
  if (!d) {
    return b("❌ This command can only be used in groups!");
  }
  const e = normalizeJid(c);
  if (!hasPendingKick(e)) {
    return b("✅ No pending kick operation to cancel.");
  }
  const f = getPendingKick(e);
  clearTimeout(f.timeout);
  removePendingKick(e);
  await b("✅ *Kick operation cancelled!*\n😮‍💨 Those inactive users are safe... for now.\n*Note:* " + f.count +
    " users were spared.");
};