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

  const invalidLinkMessage = "❌ This link is invalid or was reset. Try again with a new invite link.";
  let g = String(f).trim();

  // Accept either a direct invite code or a genuine HTTPS WhatsApp invite URL.
  // Never extract a code merely because an arbitrary URL contains this text.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(g) || g.includes("/") || g.includes("chat.whatsapp.com")) {
    try {
      const inviteUrl = new URL(g);
      if (
        inviteUrl.protocol !== "https:" ||
        inviteUrl.hostname.toLowerCase() !== "chat.whatsapp.com" ||
        inviteUrl.port ||
        inviteUrl.username ||
        inviteUrl.password ||
        inviteUrl.search ||
        inviteUrl.hash
      ) {
        return c(invalidLinkMessage);
      }

      const pathParts = inviteUrl.pathname.split("/").filter(Boolean);
      if (pathParts.length !== 1) {
        return c(invalidLinkMessage);
      }
      g = decodeURIComponent(pathParts[0]);
    } catch {
      return c(invalidLinkMessage);
    }
  }

  // WhatsApp invite codes are URL-safe; reject separators and arbitrary input.
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(g)) {
    return c(invalidLinkMessage);
  }

  try {
    await b.groupAcceptInvite(g);
    await c("✅ _Group joined successfully!_");
  } catch (h) {
    await c("❌ Join Failed: " + h.message);
  }
};
