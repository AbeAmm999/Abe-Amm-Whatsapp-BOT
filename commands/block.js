const {
  jidToNum
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    mentions: e,
    quoted: f,
    isOwner: g,
    isSudo: h,
    fromGroup: i
  } = a;
  if (!g && !h) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  let j = e?.[0] || null;
  if (!j && f?.sender) {
    j = f.sender;
  }
  if (!j) {
    return b("❌ Mention or reply to someone to block!\n_Example: .block @user_");
  }
  const k = jidToNum(j);
  try {
    await c.updateBlockStatus(j, "block");
    const l = "🚫 *USER BLOCKED*\n👤 @" + k + " has been blocked\n";
    if (!i) {
      const m = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
      await c.sendMessage(m, {
        text: l,
        mentions: [j]
      });
    } else {
      await b({
        text: l,
        mentions: [j]
      });
    }
  } catch (n) {
    await b("❌ Failed to block: " + n.message);
  }
};