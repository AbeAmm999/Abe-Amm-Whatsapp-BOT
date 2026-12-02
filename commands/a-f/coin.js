const {
  randInt
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = randInt(0, 1);
  const d = c === 0 ? "HEADS" : "TAILS";
  const e = c === 0 ? "🪙" : "💿";
  await b("🪙 *COIN FLIP*\n" + e + " *Result:* " + d + "\n_Flip again with .coin_\n");
};