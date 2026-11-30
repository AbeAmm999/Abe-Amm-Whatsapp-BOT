const {
  randInt
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = randInt(1, 6);
  const d = {
    1: "⚀",
    2: "⚁",
    3: "⚂",
    4: "⚃",
    5: "⚄",
    6: "⚅"
  };
  const e = c === 6 ? "🎉 Maximum roll! Lucky you!" : c === 1 ? "😬 Minimum roll! Better luck next time!" :
    "🎲 Roll again with .dice";
  await b("🎲 *DICE ROLL*\n" + d[c] + " *You rolled:* " + c + "\n" + e + "\n");
};