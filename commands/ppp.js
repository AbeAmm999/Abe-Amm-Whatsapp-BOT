const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    reply: c,
    args: d,
    isOwner: e,
    isSudo: f
  } = a;
  if (!e && !f) {
    return c("❌ Command restricted to owner and sudos only !");
  }
  const g = ["all", "contacts", "contacts_blacklist", "none"];
  const h = (d[0] || "").toLowerCase().trim();
  try {
    const i = await b.fetchPrivacySettings(true);
    if (!h || !g.includes(h)) {
      const j = i?.profilePicture || i?.profilePicturePrivacy || "unknown";
      return c("Profile picture privacy is currently set to: " + j +
        "\n\nValid options: all, contacts, contacts_blacklist, none");
    }
    await b.updateProfilePicturePrivacy(h);
    return c("Profile picture privacy updated to: " + h);
  } catch (k) {
    return c("Error: " + k.message);
  }
};