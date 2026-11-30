const config = require("../config");
const defaults = require("../defaults");
const VALID = ["off", "all", "groups", "dms"];
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Owner/sudo only!");
  }
  const e = c[0]?.toLowerCase();
  if (!e || !VALID.includes(e)) {
    const f = config.autoRead ?? defaults.autoRead ?? "off";
    return b("👁️ *AUTO READ*\n📍 *Current:* " + f +
      "\n*Usage:* .autoread <scope>\n• off    — disabled\n• all    — everywhere\n• groups — groups only\n• dms    — DMs only\n"
      );
  }
  config.autoRead = e;
  await b("👁️ *AUTO READ*\n📍 *Current:* " + (e === "off" ? "❌ *OFF* — Auto read disabled\n" : "✅ *" + e
    .toUpperCase() + "* — Reading in " + e + "\n") + "");
};