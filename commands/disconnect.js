module.exports = async a => {
  const {
    reply: b,
    args: c,
    isMaster: d,
    isOwner: e,
    manager: f
  } = a;
  if (!d) {
    return b("❌ Command Restricted To Master bot only.");
  }
  if (!e) {
    return b("❌ Commnad Restricted To Master owner only.");
  }
  const g = c[0]?.trim();
  if (!g) {
    return b("❌ Usage: .disconnect <botID>");
  }
  const h = await f.logoutBot(g);
  if (!h) {
    return b("❌ Error : BotID not found.");
  }
  return b("✅ Success : " + g + " disconnected & logged out.");
};