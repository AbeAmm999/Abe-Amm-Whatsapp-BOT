module.exports = async a => {
  const {
    reply: b,
    isMaster: c,
    isOwner: d,
    manager: e
  } = a;
  if (!c) {
    return b("❌Command Restricted To Master bot only.");
  }
  if (!d) {
    return b("❌ Command Restricted To Master owner only.");
  }
  await e.logoutAllBots();
  return b("✅ All sub-bots Obliterated... Logged Out Successfully.");
};