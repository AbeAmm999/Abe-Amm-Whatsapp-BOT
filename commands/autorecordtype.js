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
    const f = config.autoRecordType ?? defaults.autoRecordType ?? "off";
    return b("🎭 *AUTO RECORD TYPE*\n📍 *Current:* " + f +
      "\n*Usage:* .autorecordtype <scope>\n• off    — disabled\n• all    — everywhere\n• groups — groups only\n• dms    — DMs only\n_Alternates record + type randomly_\n"
      );
  }
  if (e !== "off") {
    config.autoType = "off";
    config.autoRecord = "off";
  }
  config.autoRecordType = e;
  await b("🎭 *AUTO RECORD TYPE*\n📍 *Current:* " + (e === "off" ? "❌ *OFF* — Record+Type flex disabled\n" : "✅ *" +
    e.toUpperCase() + "* — Flex in " + e + "\n_Auto Type + Auto Record disabled_\n") + "");
};