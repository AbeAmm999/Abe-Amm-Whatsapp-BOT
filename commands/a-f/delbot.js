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
    return b("❌ Command Restricted To Master owner only.");
  }
  const g = c[0]?.trim();
  if (!g) {
    return b("❌ Usage: .delbot <botID>");
  }
  const h = await f.deleteBot(g);
  if (!h) {
    return b("❌ Error : BotID not found.");
  }
  return b("✅Success " + g + " Terminated 🚮.");
};