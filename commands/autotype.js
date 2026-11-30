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
    const f = config.autoType ?? defaults.autoType ?? "off";
    return b("⌨️ *AUTO TYPE*\n📍 *Current:* " + f +
      "\n*Usage:* .autotype <scope>\n• off    — disabled\n• all    — everywhere\n• groups — groups only\n• dms    — DMs only\n"
      );
  }
  if (e !== "off") {
    config.autoRecord = "off";
    config.autoRecordType = "off";
  }
  config.autoType = e;
  await b("⌨️ *AUTO TYPE*\n📍 *Current:* " + (e === "off" ? "❌ *OFF* — Typing indicator disabled\n" : "✅ *" + e
    .toUpperCase() + "* — Typing in " + e + "\n_Auto Record + RecordType disabled_\n") + "");
};