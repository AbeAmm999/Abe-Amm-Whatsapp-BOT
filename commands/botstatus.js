const config = require("../config");
const defaults = require("../defaults");

module.exports = async ({ reply }) => {
  const owner = String(config.ownerNumber || defaults.ownerNumber || "Not set")
    .replace(/@s\.whatsapp\.net$/i, "");
  const mode = String(config.mode || defaults.mode || "private").toUpperCase();
  const prefix = config.prefix || defaults.prefix || ".";
  const time = new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Brunei",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).replace(",", ",");

  const message =
    "🔸 ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿ 🔹\n" +
    "━━━━━━━━━━━━━━━\n" +
    "》Owner : " + owner + "\n" +
    "》Mode : " + mode + "\n" +
    "》Prefix : [" + prefix + "]\n" +
    "》Time : " + time + "\n" +
    "━━━━━━━━━━━━━━━";

  await reply(message);
};
