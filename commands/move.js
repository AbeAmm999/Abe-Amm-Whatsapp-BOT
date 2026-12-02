const {
  jidToNum
} = require("../lib/utils");
const {
  activeGames,
  renderBoard,
  checkWinner
} = require("./tictactoe");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    sender: d,
    args: e
  } = a;
  const f = activeGames.get(c);
  if (!f) {
    return b("❌ No active Tic Tac Toe game!\nStart one with *.tictactoe @user*");
  }
  const g = f.players.X === d || f.players.O === d;
  if (!g) {
    return b("❌ You are not part of this game!");
  }
  if (f.currentTurn !== d) {
    const p = jidToNum(f.currentTurn);
    return b({
      text: "⏳ It's not your turn!\n🎯 Waiting for @" + p + " to move.",
      mentions: [f.currentTurn]
    });
  }
  const h = parseInt(e[0]);
  if (isNaN(h) || h < 1 || h > 9) {
    return b("❌ Invalid position! Choose between *1-9*\n_Example: .move 5_");
  }
  const i = h - 1;
  if (f.board[i] !== null) {
    return b("❌ That position is already taken! Choose another.");
  }
  const j = f.symbol[d];
  f.board[i] = j;
  const k = checkWinner(f.board);
  const l = jidToNum(d);
  if (k === "draw") {
    activeGames.delete(c);
    return b("🤝 *IT'S A DRAW!*\n" + renderBoard(f.board).split("\n").join("\n") + "\nWell played both! 🎮\n");
  }
  if (k) {
    activeGames.delete(c);
    const q = f.players[k];
    const r = jidToNum(q);
    return b({
      text: "🏆 *WINNER!*\n" + renderBoard(f.board).split("\n").join("\n") + "\n🎉 @" + r + " wins as " + (k ===
        "X" ? "❌" : "⭕") + "!\nCongratulations! 🥳\n",
      mentions: [q]
    });
  }
  const m = f.currentTurn === f.players.X ? f.players.O : f.players.X;
  f.currentTurn = m;
  const n = jidToNum(m);
  const o = f.symbol[m];
  await b({
    text: "🎮 *TIC TAC TOE*\n" + renderBoard(f.board).split("\n").join("\n") + "\n@" + l + " played " + (j ===
        "X" ? "❌" : "⭕") + " at position *" + h + "*\n▶️ @" + n + "'s turn (" + (o === "X" ? "❌" : "⭕") +
      ")\n💬 Use *.move <1-9>* to play!\n",
    mentions: [d, m]
  });
};