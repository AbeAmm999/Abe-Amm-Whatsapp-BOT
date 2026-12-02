const {
  getBalance,
  getEconomy,
  saveEconomy,
  jidToNum,
  randInt
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
const robCooldowns = new Map();
const ROB_COOLDOWN = 1800000;
module.exports = async a => {
  const {
    reply: b,
    sender: c,
    mentions: d,
    quoted: e
  } = a;
  const f = jidToNum(c);
  let g = d?.[0] || null;
  if (!g && e?.sender) {
    g = e.sender;
  }
  if (!g) {
    return b("❌ Mention or reply to someone to rob!\n_Example: .rob @user_");
  }
  if (g === c) {
    return b("❌ You cannot rob yourself!");
  }
  const h = jidToNum(g);
  const i = f + ":rob";
  const j = robCooldowns.get(i) || 0;
  const k = Date.now();
  if (k - j < ROB_COOLDOWN) {
    const q = ROB_COOLDOWN - (k - j);
    const r = Math.floor(q / 60000);
    const s = Math.floor(q % 60000 / 1000);
    return b("⏳ *Lay Low!*\nPolice are watching! Try again in *" + r + "m " + s + "s*");
  }
  const l = getBalance(f);
  const m = getBalance(h);
  if (m.balance < 100) {
    return b({
      text: "💸 @" + h + " is *broke!* Nothing to steal here 😂",
      mentions: [g]
    });
  }
  const n = config.robSuccessChance || defaults.robSuccessChance;
  const o = Math.random() < n;
  const p = getEconomy();
  robCooldowns.set(i, k);
  if (o) {
    const t = randInt(10, 40) / 100;
    const u = Math.floor(m.balance * t);
    const v = l.balance + u;
    const w = m.balance - u;
    p[f] = p[f] || {};
    p[h] = p[h] || {};
    p[f].balance = v;
    p[h].balance = w;
    saveEconomy(p);
    await b({
      text: "┃ 👮 @" + f + " robbed @" + h + "!\n┃\n┃ 💰 *Stolen:* $" + u.toLocaleString() +
        "\n┃ 💵 *Your Balance:* $" + v.toLocaleString() + "\n┃ 😢 *Victim Left:* $" + w.toLocaleString() +
        "\n┃\n┃ 🚨 Make a run for it!\n╰───────────────━⊷",
      mentions: [c, g]
    });
  } else {
    const x = Math.floor(l.balance * (randInt(10, 20) / 100));
    const y = Math.max(0, l.balance - x);
    p[f] = p[f] || {};
    p[f].balance = y;
    saveEconomy(p);
    await b({
      text: "┃ 👮 @" + f + " got caught trying to rob @" + h + "!\n┃\n┃ 💸 *Fine Paid:* -$" + x
      .toLocaleString() + "\n" + y.toLocaleString() + "\n┃\n┃ 😂 Better luck next time!\n",
      mentions: [c, g]
    });
  }
};