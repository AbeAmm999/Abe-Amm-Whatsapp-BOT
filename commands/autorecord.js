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
    const f = config.autoRecord ?? defaults.autoRecord ?? "off";
    return b("🎙️ *AUTO RECORD*\n📍 *Current:* " + f +
      "\n*Usage:* .autorecord <scope>\n• off    — disabled\n• all    — everywhere\n• groups — groups only\n• dms    — DMs only\n"
      );
  }
  if (e !== "off") {
    config.autoType = "off";
    config.autoRecordType = "off";
  }
  config.autoRecord = e;
  await b("🎙️ *AUTO RECORD*\n📍 *Current:* " + (e === "off" ? "❌ *OFF* — Recording indicator disabled\n" : "✅ *" +
    e.toUpperCase() + "* — Recording in " + e + "\n_Auto Type + RecordType disabled_\n") + "");
};