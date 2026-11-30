module.exports = async a => {
  const {
    reply: b,
    isMaster: c,
    isOwner: d,
    manager: e
  } = a;
  if (!c) {
    return b("❌ Command Restricted To Master bot only.");
  }
  if (!d) {
    return b("❌ Command Restricted To Master owner only.");
  }
  const f = e.listBots();
  if (!f.length) {
    return b("⚠️No sub-bots connected Yet😇.");
  }
  const g = await Promise.all(f.map(async h => {
    const i = e.bots.get(h);
    const j = i?.config?.ownerNumber || "?";
    return "• " + h + " — +" + j;
  }));
  return b(g.join("\n"));
};