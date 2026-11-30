const {
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    mentions: d,
    quoted: e,
    isOwner: f,
    isSudo: g
  } = a;
  if (!f && !g) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  let h = d?.[0] || null;
  if (!h && e?.sender) {
    h = e.sender;
  }
  if (!h) {
    return b("❌ Mention or reply to someone to unblock!\n_Example: .unblock @user_");
  }
  const i = jidToNum(h);
  try {
    const j = await c.fetchBlocklist();
    const k = j.some(l => l.replace(/:[0-9]+@/, "@") === h.replace(/:[0-9]+@/, "@"));
    if (!k) {
      return b({
        text: "❎ _@" + i + " is already not blocked_",
        mentions: [h]
      });
    }
    await c.updateBlockStatus(h, "unblock");
    await b({
      text: " 👤 @" + i + " has been unblocked\n",
      mentions: [h]
    });
  } catch (m) {
    await b("❌ Failed to unblock: " + m.message);
  }
};