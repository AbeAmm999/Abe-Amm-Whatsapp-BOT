module.exports = async a => {
  const {
    sock: b,
    reply: c,
    args: d,
    isSudo: e
  } = a;
  if (!e) {
    return c("❌Command Restricted to Owner/sudo only!");
  }
  const f = d[0];
  if (!f) {
    return c("❌ _Usage: .channeljid <channel link>_");
  }
  try {
    const g = f.split("whatsapp.com/channel/")[1]?.trim();
    if (!g) {
      return c("❌ Invalid channel link!");
    }
    const h = await b.newsletterMetadata("invite", g);
    await c("📢 *Channel JID*\n`" + h.id + "`\n_" + (h.name || "Unknown") + "_");
  } catch (i) {
    await c("❌ Failed to fetch : " + i.message);
  }
};