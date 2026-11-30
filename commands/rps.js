const {
  randItem,
  jidToNum
} = require("../lib/utils");
const choices = ["rock", "paper", "scissors"];
const emojis = {
  rock: "🪨",
  paper: "📄",
  scissors: "✂️"
};
const getResult = (a, b) => {
  if (a === b) {
    return "draw";
  }
  if (a === "rock" && b === "scissors" || a === "paper" && b === "rock" || a === "scissors" && b === "paper") {
    return "win";
  }
  return "lose";
};
module.exports = async c => {
  const {
    reply: d,
    args: e,
    sender: f
  } = c;
  const g = e[0]?.toLowerCase();
  if (!g || !choices.includes(g)) {
    return d("❌ Choose one: *rock*, *paper*, or *scissors*\n_Example: .rps rock_");
  }
  const h = randItem(choices);
  const i = getResult(g, h);
  const j = jidToNum(f);
  let k = "";
  let l = "";
  if (i === "win") {
    k = "🎉 *You Win!* Congrats @" + j + "!";
    l = "🏆";
  } else if (i === "lose") {
    k = "😈 *Bot Wins!* Better luck next time @" + j + "!";
    l = "🤖";
  } else {
    k = "🤝 *It's a Draw!* Try again @" + j + "!";
    l = "⚖️";
  }
  await d({
    text: "" + l + " *ROCK PAPER SCISSORS*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ ┃ 👤 *You:*  " + emojis[
      g] + " " + g.toUpperCase() + "\n┃ 🤖 *Bot:*  " + emojis[h] + " " + h.toUpperCase() + "\n┃\n┃ " + k +
      "\n╰───────────────━⊷",
    mentions: [f]
  });
};