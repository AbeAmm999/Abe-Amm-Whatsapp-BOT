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
    return b("❌Command Restricted Master owner only.");
  }
  const g = c[0]?.trim();
  if (!g) {
    return b("❌ Usage: .offload <botID>");
  }
  const h = await f.offloadBotMedia(g);
  if (h === null) {
    return b("❌ Error : Bot not found.");
  }
  return b("✅ Cleared " + h + " media items for " + g + ".");
};