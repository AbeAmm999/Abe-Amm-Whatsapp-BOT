const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    fromGroup: d,
    isSudo: e,
    reply: f
  } = a;
  if (!d) {
    return f("❌ This command can only be used in groups!");
  }
  if (!e) {
    return f("❌ Only sudo/owner can use this command!");
  }
  const g = await isBotAdmin(b, c);
  if (!g) {
    return f("❌ I need to be an admin first!");
  }
  try {
    const h = await b.groupMetadata(c);
    const i = h.participants;
    let j = [];
    for (let k of i) {
      const l = k.admin === "admin" || k.admin === "superadmin";
      if (!l) {
        j.push(k.id);
      }
    }
    if (j.length === 0) {
      return f("✅ Everyone is already an admin.");
    }
    await b.groupParticipantsUpdate(c, j, "promote");
    await f("✅ Successfully promoted *" + j.length + "* members.");
  } catch (m) {
    await f("❌ Failed to promote all: " + m.message);
  }
};