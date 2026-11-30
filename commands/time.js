const moment = require("moment-timezone");
const config = require("../config");
const defaults = require("../defaults");

module.exports = async ({ reply, args }) => {
  const configured = config.defaultTimezone || defaults.defaultTimezone || "UTC";
  const requested = args.join(" ").trim();
  const timezone = requested || configured;

  if (!moment.tz.zone(timezone)) {
    return reply(
      "❌ Invalid timezone: `" + timezone + "`\n" +
      "Use `.timezones " + timezone.split("/")[0] + "` to search valid timezones."
    );
  }

  const label = requested ? "Requested timezone" : "Bot default timezone";
  return reply(
    "🌍 *" + label + "*\n" +
    "📍 `" + timezone + "`\n" +
    "🕒 " + moment().tz(timezone).format("dddd, DD MMM YYYY • hh:mm:ss A z") + "\n\n" +
    "Change default: `.settimezone Asia/Brunei`\n" +
    "Search zones: `.timezones <region or city>`"
  );
};
