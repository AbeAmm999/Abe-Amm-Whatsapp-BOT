module.exports = async a => {
  const {
    sock: b,
    reply: c,
    isOwner: d,
    isSudo: e
  } = a;
  if (!d && !e) {
    return c("❌ Command restricted to owner and sudos only !");
  }
  try {
    const f = await b.fetchPrivacySettings(true);
    const g = f?.lastSeenPrivacy || f?.lastSeen || "unknown";
    const h = f?.profilePicturePrivacy || f?.profilePicture || "unknown";
    const i = f?.onlinePrivacy || f?.online || "unknown";
    const j = f?.groupAddPrivacy || f?.groupAdd || "unknown";
    const k = "*Privacy Settings*\n\n" + ("Last Seen: " + g + "\n") + ("Profile Picture: " + h + "\n") + (
      "Online: " + i + "\n") + ("Group Add: " + j);
    return c(k);
  } catch (l) {
    return c("❌ Failed to fetch privacy settings: " + l.message);
  }
};