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
      const j = i?.groupAdd || i?.groupAddPrivacy || "unknown";
      return c("Group add privacy is currently set to: " + j +
        "\n\nValid options: all, contacts, contacts_blacklist, none");
    }
    await b.updateGroupsAddPrivacy(h);
    return c("Group add privacy updated to: " + h);
  } catch (k) {
    return c("Error: " + k.message);
  }
};