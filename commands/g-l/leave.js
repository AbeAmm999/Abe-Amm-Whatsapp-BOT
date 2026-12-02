module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    isSudo: e,
    fromGroup: f
  } = a;
  if (!e) {
    return d("❌ Command restricted to Owner/sudo only!");
  }
  if (!f) {
    return d("❌ Command Usage in a group!");
  }
  await d("👋 _Good byee ,It was nice being here ..._");
  await b.groupLeave(c);
};