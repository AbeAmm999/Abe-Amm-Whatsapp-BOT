const {
  randInt
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  if (!c.length) {
    return b("❌ What should I rate?\n_Example: .rate pizza_");
  }
  const d = c.join(" ");
  const e = randInt(1, 10);
  let f = "";
  let g = "";
  if (e === 10) {
    f = "🏆";
    g = "Absolutely legendary!";
  } else if (e >= 8) {
    f = "🔥";
    g = "Really impressive!";
  } else if (e >= 6) {
    f = "😊";
    g = "Pretty good actually!";
  } else if (e >= 4) {
    f = "😐";
    g = "Could be better...";
  } else if (e >= 2) {
    f = "😬";
    g = "Not great honestly.";
  } else {
    f = "💀";
    g = "Absolutely terrible!";
  }
  const h = "█".repeat(e) + "░".repeat(10 - e);
  await b("┃ 📝 *Thing:* " + d + "\n┃\n┃ " + f + " *Score:* " + e + "/10\n┃ [" + h + "]\n┃\n┃ 💬 _" + g +
    "_\n╰───────────────━⊷");
};