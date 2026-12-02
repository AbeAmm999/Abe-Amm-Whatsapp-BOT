const {
  isActive,
  getInactiveUsers,
  cleanNum
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!isActive(d)) {
    return b("⏸️ *Active counter is OFF*\nUse `.active on` to enable tracking first.");
  }
  const f = await getInactiveUsers(c, d);
  if (f.length === 0) {
    return b("✅ Everyone has sent at least one message!\n🎉 No inactive users found.");
  }
  let g = "\n😴 *INACTIVE USERS*\n(No messages recorded)\n\n";
  const h = [];
  f.forEach((i, j) => {
    const k = cleanNum(i.num);
    h.push(i.jid);
    g += j + 1 + ". ⚪ @" + k + " 💬0 msgs\n";
  });
  g += "\n_Total: " + f.length + " inactive members_";
  await b({
    text: g,
    mentions: h
  });
};