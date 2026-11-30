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
    mentions: f,
    quoted: g,
    isSudo: h,
    botNumber: i
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!h) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  const j = await isBotAdmin(c, d);
  if (!j) {
    return b("❌ I need to be an admin first!");
  }
  let k = f?.[0] || null;
  if (!k && g?.sender) {
    k = g.sender;
  }
  if (!k) {
    return b("❌ Mention or reply to someone!\n_Example: .promote @user_");
  }
  const l = i || c.user?.id || "unknown";
  const m = jidToNum(k);
  if (k === l || m === jidToNum(l)) {
    return b({
      text: "😌 _I am already an Admin 😎_",
      mentions: [l]
    });
  }
  const n = await isSenderAdmin(c, d, k);
  if (n) {
    return b({
      text: "😌 _@" + m + " is already an Admin 😎_",
      mentions: [k]
    });
  }
  try {
    await c.groupParticipantsUpdate(d, [k], "promote");
    return b({
      text: "✅ @" + m + " has been promoted successfully!",
      mentions: [k]
    });
  } catch (o) {
    return b("❌ Failed to promote: " + o.message);
  }
};