const {
  jidToNum
} = require("../lib/utils");
const activeGames = new Map();
const renderBoard = a => {
  const b = {
    X: "❌",
    O: "⭕",
    null: "⬜"
  };
  return [b[a[0]] + b[a[1]] + b[a[2]], b[a[3]] + b[a[4]] + b[a[5]], b[a[6]] + b[a[7]] + b[a[8]]].join("\n");
};
const checkWinner = c => {
  const d = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];
  for (const [e, f, g] of d) {
    if (c[e] && c[e] === c[f] && c[e] === c[g]) {
      return c[e];
    }
  }
  if (c.every(h => h !== null)) {
    return "draw";
  }
  return null;
};
module.exports = async i => {
  const {
    reply: j,
    jid: k,
    sender: l,
    mentions: m,
    quoted: n
  } = i;
  let o = m?.[0] || null;
  if (!o && n?.sender) {
    o = n.sender;
  }
  if (!o) {
    return j("❌ Mention someone to challenge!\n_Example: .tictactoe @user_");
  }
  if (o === l) {
    return j("❌ You cannot play against yourself!");
  }
  if (activeGames.has(k)) {
    return j("❌ A game is already active in this chat!\nFinish it first or wait.");
  }
  const p = {
    board: Array(9).fill(null),
    players: {
      X: l,
      O: o
    },
    currentTurn: l,
    symbol: {
      [l]: "X",
      [o]: "O"
    }
  };
  activeGames.set(k, p);
  const q = jidToNum(l);
  const r = jidToNum(o);
  await j({
    text: "┃ ❌ @" + q + "\n┃    vs\n┃ ⭕ @" + r + "\n┃\n┃ " + renderBoard(p.board).split("\n").join("\n┃ ") +
      "\n┃\n┃ 🎯 *Positions:*\n┃ 1️⃣2️⃣3️⃣\n┃ 4️⃣5️⃣6️⃣\n┃ 7️⃣8️⃣9️⃣\n┃\n┃ ▶️ @" + q +
      "'s turn (❌)\n┃ 💬 Use *.move <1-9>* to play!\n╰───────────────━⊷",
    mentions: [l, o]
  });
};
module.exports.activeGames = activeGames;
module.exports.renderBoard = renderBoard;
module.exports.checkWinner = checkWinner;