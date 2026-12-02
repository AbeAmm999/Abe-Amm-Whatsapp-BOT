const {
  randItem
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
const responses = [{
  text: "It is certain! 🎯",
  type: "✅"
}, {
  text: "Without a doubt! 💯",
  type: "✅"
}, {
  text: "Yes, definitely! 🔥",
  type: "✅"
}, {
  text: "You may rely on it! 👍",
  type: "✅"
}, {
  text: "As I see it, yes! 👁️",
  type: "✅"
}, {
  text: "Most likely! 😊",
  type: "✅"
}, {
  text: "Outlook good! 🌟",
  type: "✅"
}, {
  text: "Signs point to yes! ➡️",
  type: "✅"
}, {
  text: "Reply hazy, try again! 🌫️",
  type: "⚠️"
}, {
  text: "Ask again later... ⏳",
  type: "⚠️"
}, {
  text: "Better not tell you now! 🤫",
  type: "⚠️"
}, {
  text: "Cannot predict now! 🔮",
  type: "⚠️"
}, {
  text: "Concentrate and ask again! 🧘",
  type: "⚠️"
}, {
  text: "Don't count on it! ❌",
  type: "❌"
}, {
  text: "My reply is no! 🚫",
  type: "❌"
}, {
  text: "My sources say no! 📉",
  type: "❌"
}, {
  text: "Outlook not so good! 😬",
  type: "❌"
}, {
  text: "Very doubtful! 🤔",
  type: "❌"
}];
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  if (!c.length) {
    return b("❌ Ask me a question!\n_Example: .8ball Will I be rich?_");
  }
  const d = config.botName || defaults.botName || "VANGUARD MD";
  const e = c.join(" ");
  const f = randItem(responses);
  await b("🎱 *MAGIC 8 BALL*\n❓ *Question:*\n_" + e + "_\n" + f.type + " *Answer:*\n" + f.text + "\n\n");
};