const fs = require("fs");
const path = require("path");
const moment = require("moment-timezone");
const config = require("../config");
const defaults = require("../defaults");
const { get } = require("../lib/configContext");

function getBaseDir() {
  const context = get();
  return context.baseDir || path.join(__dirname, "..");
}

module.exports = async ({ reply, args, isOwner, isSudo, isMaster }) => {
  if (!isOwner && !isSudo) {
    return reply("❌ Only the owner or sudo can change the bot timezone.");
  }

  if (isMaster === false) {
    return reply("❌ Set the timezone from the master bot.");
  }

  const timezone = args.join(" ").trim();
  if (!timezone) {
    const current = config.defaultTimezone || defaults.defaultTimezone || "UTC";
    return reply(
      "🌍 *BOT TIMEZONE*\n" +
      "Current: `" + current + "`\n\n" +
      "Usage: `.settimezone Asia/Brunei`\n" +
      "Use `.timezones <search>` to find an IANA timezone."
    );
  }

  if (!moment.tz.zone(timezone)) {
    return reply(
      "❌ Invalid timezone: `" + timezone + "`\n" +
      "Find a valid value with `.timezones " + timezone.split("/")[0] + "`."
    );
  }

  const file = path.join(getBaseDir(), "data", "config.json");
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (_) {}

  saved.defaultTimezone = timezone;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(saved, null, 2), "utf8");
  config.defaultTimezone = timezone;

  return reply(
    "✅ *Default timezone updated*\n" +
    "🌍 `" + timezone + "`\n" +
    "🕒 " + moment().tz(timezone).format("dddd, DD MMM YYYY • hh:mm:ss A z")
  );
};
