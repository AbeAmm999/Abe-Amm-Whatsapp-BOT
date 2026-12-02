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
  const f = e.listBots();
  const g = [];
  for (const h of f) {
    const i = await e.getBotStorageUsage(h);
    g.push("• " + h + ": " + i.mb + " MB (" + i.files + " files)");
  }
  return b(g.join("\n") || "No sub-bots.");
};