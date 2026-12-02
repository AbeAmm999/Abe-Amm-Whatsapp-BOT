module.exports = async a => {
  const {
    sock: b,
    reply: c,
    args: d,
    isSudo: e
  } = a;
  if (!e) {
    return c("❌ Command Restricted to Owner/sudo only!");
  }
  const f = d[0];
  if (!f) {
    return c("❌ _Usage: .join <invite link>_");
  }
  const g = f.includes("chat.whatsapp.com/") ? f.split("chat.whatsapp.com/")[1]?.trim() : f.trim();
  if (!g) {
    return c("❌This link is Invalid or was reset ,try again with a new one instead!");
  }
  try {
    await b.groupAcceptInvite(g);
    await c("✅ _Group joined  successfully!_");
  } catch (h) {
    await c("❌ Join Failed: " + h.message);
  }
};