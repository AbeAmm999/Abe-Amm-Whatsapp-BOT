const axios = require("axios");
const activeGames = new Map();
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    args: e,
    reply: f
  } = a;
  const g = e[0]?.toLowerCase();
  const h = e[1]?.toUpperCase();
  if (!g || g === "start") {
    if (activeGames.has(c)) {
      return f("❌ A trivia game is already running in this chat!");
    }
    try {
      const i = await axios.get("https://opentdb.com/api.php?amount=1&type=multiple");
      const j = i.data.results[0];
      const k = [...j.incorrect_answers, j.correct_answer];
      for (let o = k.length - 1; o > 0; o--) {
        const p = Math.floor(Math.random() * (o + 1));
        [k[o], k[p]] = [k[p], k[o]];
      }
      const l = {
        question: j.question,
        correctAnswer: j.correct_answer,
        options: k,
        answerMap: {},
        startTime: Date.now()
      };
      const m = ["A", "B", "C", "D"];
      k.forEach((q, r) => {
        l.answerMap[m[r]] = q;
      });
      activeGames.set(c, l);
      let n = "🧠 *TRIVIA TIME!*\n\n";
      n += "❓ " + l.question + "\n\n";
      m.forEach(s => {
        n += "*" + s + "* " + l.answerMap[s] + "\n";
      });
      n += "\n_You have 30 seconds to answer_\n";
      n += "Reply with: .trivia A / B / C / D";
      await b.sendMessage(c, {
        text: n
      }, {
        quoted: d
      });
      setTimeout(async () => {
        if (!activeGames.has(c)) {
          return;
        }
        const t = activeGames.get(c);
        await b.sendMessage(c, {
          text: "⏰ *TIME UP!*\n\nThe correct answer was:\n" + ("*" + t.correctAnswer + "*")
        });
        activeGames.delete(c);
      }, 30000);
    } catch (u) {
      console.error(u);
      await f("❌ Failed to fetch trivia question. Try again later.");
    }
    return;
  }
  if (["a", "b", "c", "d"].includes(g)) {
    const v = activeGames.get(c);
    if (!v) {
      return f("❌ No active trivia game in this chat!");
    }
    const w = g.toUpperCase();
    const x = Object.keys(v.answerMap).find(y => v.answerMap[y] === v.correctAnswer);
    if (w === x) {
      await f("✅ *Correct!* The answer is **" + v.correctAnswer + "**");
    } else {
      await f("❌ Wrong! The correct answer was **" + v.correctAnswer + "**");
    }
    activeGames.delete(c);
    return;
  }
  await f(
    "🧠 *TRIVIA*\n\n• .trivia → Start new trivia question\n• .trivia A / B / C / D → Answer the question\n\n_Answer within 30 seconds or it will auto-reveal_"
    );
};