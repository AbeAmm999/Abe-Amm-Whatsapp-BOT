const {
  randInt,
  jidToNum
} = require("../lib/utils");
const activeGames = new Map();
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    sender: d,
    args: e
  } = a;
  const f = jidToNum(d);
  const g = parseInt(e[0]);
  if (!isNaN(g)) {
    const i = activeGames.get(c);
    if (!i) {
      return b("❌ No active game! Start one with *.guess*");
    }
    i.attempts++;
    const {
      number: j,
      attempts: k,
      maxAttempts: l
    } = i;
    const m = l - k;
    if (g === j) {
      activeGames.delete(c);
      return b({
        text: "🎉 *Correct!* @" + f + " got it in *" + k + "* attempt" + (k > 1 ? "s" : "") +
          "!\n🔢 The number was *" + j + "*",
        mentions: [d]
      });
    }
    if (k >= l) {
      activeGames.delete(c);
      return b("💀 *Game Over!*\nThe number was *" + j + "*\nBetter luck next time! Try *.guess* again.");
    }
    const n = g < j ? "📈 Too LOW! Go higher!" : "📉 Too HIGH! Go lower!";
    return b(n + "\n🎯 Attempts left: *" + m + "*");
  }
  if (activeGames.has(c)) {
    const o = activeGames.get(c);
    return b("🎮 A game is already active!\n🔢 Guess a number between *1–100*\n🎯 Attempts left: *" + (o
      .maxAttempts - o.attempts) + "*");
  }
  const h = randInt(1, 100);
  activeGames.set(c, {
    number: h,
    attempts: 0,
    maxAttempts: 7,
    startedBy: d
  });
  await b({
    text: "🎮 *GUESS THE NUMBER*\n@" + f +
      " started a game!\n🔢 Guess a number between *1 and 100*\n🎯 You have *7 attempts*\n💬 Type *.guess <number>* to guess!\n_Example: .guess 50_\n",
    mentions: [d]
  });
};