const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    prefix: d,
    command: e
  } = a;
  const f = c.join(" ");
  const g = "4902c0f2550f58298ad4146a92b65e10";
  if (!f) {
    return b("╭───────────────━⊷\n┃ ☁️ *VANGUARD WEATHER*\n╰───────────────━⊷\n" + ("*Usage:* `" + d + e +
      " <city_name>`\n") + ("*Example:* `" + d + e + " Kampala`\n") + "╰───────────────━⊷");
  }
  await b("📡 *Requesting satellite data for " + f + "...*");
  try {
    const h = "https://api.openweathermap.org/data/2.5/weather?q=" + encodeURIComponent(f) + "&appid=" + g +
      "&units=metric";
    const i = await axios.get(h);
    const j = i.data;
    const k = "╭───────────────━⊷\n" + ("┃ 🛰️ *WEATHER REPORT: " + j.name + "*\n") + "╰───────────────━⊷\n" + (
        "┃ 🌦️ *Condition:* " + j.weather[0].description + "\n") + ("┃ 🌡️ *Temp:* " + j.main.temp + "°C\n") + (
        "┃ 🌡️ *Feels Like:* " + j.main.feels_like + "°C\n") + ("┃ 💧 *Humidity:* " + j.main.humidity + "%\n") + (
        "┃ 🌬️ *Wind Speed:* " + j.wind.speed + " m/s\n") + ("┃ 🌍 *Country:* " + j.sys.country + "\n") +
      "╰───────────────━⊷\n> _VANGUARD MD Environmental Scan_";
    await b(k);
  } catch (l) {
    console.error("Weather command error:", l);
    if (l.response?.status === 404) {
      return b("❌ *Error:* City not found. Please check the spelling.");
    }
    await b("❌ *System Error:* " + l.message);
  }
};