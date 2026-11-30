const moment = require("moment-timezone");

module.exports = async ({ reply, args }) => {
  const query = args.join(" ").trim().toLowerCase();
  const all = moment.tz.names();
  const matches = query
    ? all.filter(zone => zone.toLowerCase().includes(query))
    : all.filter(zone => /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(zone));

  if (!matches.length) {
    return reply("❌ No timezone found for: `" + query + "`");
  }

  const pageSize = 35;
  const shown = matches.slice(0, pageSize);
  const lines = shown.map((zone, index) => {
    const offset = moment().tz(zone).format("Z");
    return (index + 1) + ". `" + zone + "` — UTC" + offset;
  });

  return reply(
    "🌍 *TIMEZONE LIST*\n" +
    (query ? "🔎 Search: `" + query + "`\n" : "Search by region or city, e.g. `.timezones Asia`.\n") +
    "Found: " + matches.length + " timezone(s)\n\n" +
    lines.join("\n") +
    (matches.length > pageSize
      ? "\n\nShowing first " + pageSize + ". Refine your search to see more."
      : "") +
    "\n\nSet default: `.settimezone Asia/Brunei`"
  );
};
