const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    mentions: g,
    quoted: h,
    isSudo: i,
    botNumber: j
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!i) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  const k = await isBotAdmin(c, d);
  if (!k) {
    return b("⬇️ *DEMOTE*\n❌ *I need to be an admin first!*\n");
  }
  let l = g?.[0] || null;
  if (!l && h?.sender) {
    l = h.sender;
  }
  if (!l) {
    return b("❌ Mention or reply to someone!\n_Example: .demote @user_");
  }
  const m = j || c.user?.id || "unknown";
  const n = jidToNum(l);
  if (l === m || n === jidToNum(m)) {
    return b({
      text: "😌 _I am not an Admin here_",
      mentions: [m]
    });
  }
  const o = await isSenderAdmin(c, d, l);
  if (!o) {
    return b({
      text: "😌 _@" + n + " is not even an admin!_",
      mentions: [l]
    });
  }
  try {
    await c.groupParticipantsUpdate(d, [l], "demote");
    return b({
      text: "⬇️ *DEMOTED*\n✅ @" + n + " has been demoted!\n",
      mentions: [l]
    });
  } catch (p) {
    return b("❌ Failed to demote: " + p.message);
  }
};