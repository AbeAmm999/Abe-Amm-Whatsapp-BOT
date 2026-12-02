module.exports = async a => {
  const {
    reply: b,
    isMaster: c,
    isOwner: d,
    manager: e
  } = a;
  if (!c) {
    return b("❌ Master bot only.");
  }
  if (!d) {
    return b("❌ Master owner only.");
  }
  let f = 0;
  for (const g of e.listBots()) {
    f += await e.offloadBotMedia(g);
  }
  return b("✅ Cleared " + f + " media items across all sub-bots.");
};