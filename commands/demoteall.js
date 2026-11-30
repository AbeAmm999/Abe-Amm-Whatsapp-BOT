const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    fromGroup: d,
    isSudo: e,
    reply: f,
    sender: g
  } = a;
  if (!d) {
    return f("❌ This command can only be used in groups!");
  }
  if (!e) {
    return f("❌ Only sudo/owner can use this command!");
  }
  const h = await isBotAdmin(b, c);
  if (!h) {
    return f("❌ I need to be an admin first!");
  }
  try {
    const i = await b.groupMetadata(c);
    const j = i.participants;
    let k = [];
    for (let l of j) {
      const m = l.admin === "admin" || l.admin === "superadmin";
      if (m && l.id !== b.user?.id && l.id !== g) {
        k.push(l.id);
      }
    }
    if (k.length === 0) {
      return f("✅ No other admins to demote.");
    }
    await b.groupParticipantsUpdate(c, k, "demote");
    await f("✅ Successfully demoted *" + k.length + "* admins.");
  } catch (n) {
    await f("❌ Failed to demote all: " + n.message);
  }
};