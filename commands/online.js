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
  const g = ["all", "match_last_seen"];
  const h = (d[0] || "").toLowerCase().trim();
  try {
    const i = await b.fetchPrivacySettings(true);
    if (!h || !g.includes(h)) {
      const j = i?.online || i?.onlinePrivacy || "unknown";
      return c("Online privacy is currently set to: " + j + "\n\nValid options: all, match_last_seen");
    }
    await b.updateOnlinePrivacy(h);
    return c("Online privacy updated to: " + h);
  } catch (k) {
    return c("Error: " + k.message);
  }
};