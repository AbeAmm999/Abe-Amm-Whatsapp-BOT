const {
  randInt,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    mentions: c,
    sender: d
  } = a;
  let e = c?.[0] || null;
  let f = c?.[1] || null;
  if (e && !f) {
    f = e;
    e = d;
  }
  if (!e || !f) {
    return b("❌ Mention two users to ship!\n_Example: .ship @user1 @user2_");
  }
  const g = randInt(1, 100);
  const h = jidToNum(e);
  const i = jidToNum(f);
  const j = h.slice(0, Math.ceil(h.length / 2));
  const k = i.slice(Math.floor(i.length / 2));
  const l = j + k;
  const m = Math.round(g / 10);
  const n = 10 - m;
  const o = "❤️".repeat(m) + "🖤".repeat(n);
  let p = "";
  if (g >= 90) {
    p = "💍 Soulmates! Perfect match!";
  } else if (g >= 70) {
    p = "😍 Strong connection!";
  } else if (g >= 50) {
    p = "😊 Good potential!";
  } else if (g >= 30) {
    p = "🤔 It could work...";
  } else if (g >= 10) {
    p = "😬 Needs a lot of work...";
  } else {
    p = "💔 Not meant to be!";
  }
  await b({
    text: "┃ 👤 @" + h + "\n┃ 💕 +\n" + i + "\n┃\n┃ 💑 *Ship Name:* " + l + "\n┃ ❤️ *Compatibility:* " + g +
      "%\n┃ " + o + "\n┃\n┃ 💬 " + p + "\n╰───────────────━⊷",
    mentions: [e, f]
  });
};