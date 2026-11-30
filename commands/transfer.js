const {
  getBalance,
  getEconomy,
  saveEconomy,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sender: c,
    mentions: d,
    quoted: e,
    args: f
  } = a;
  const g = jidToNum(c);
  let h = d?.[0] || null;
  if (!h && e?.sender) {
    h = e.sender;
  }
  if (!h) {
    return b("❌ Mention someone to transfer to!\n_Example: .transfer @user 500_");
  }
  if (h === c) {
    return b("❌ You cannot transfer to yourself!");
  }
  const i = parseInt(f[f.length - 1]);
  if (isNaN(i) || i <= 0) {
    return b("❌ Provide a valid amount!\n_Example: .transfer @user 500_");
  }
  if (i < 10) {
    return b("❌ Minimum transfer amount is *$10*");
  }
  const j = jidToNum(h);
  const k = getBalance(g);
  const l = getBalance(j);
  if (k.balance < i) {
    return b("❌ Insufficient balance!\n💵 Your balance: *$" + k.balance.toLocaleString() + "*\n💸 Needed: *$" + i
      .toLocaleString() + "*");
  }
  const m = getEconomy();
  m[g] = m[g] || {};
  m[j] = m[j] || {};
  m[g].balance = k.balance - i;
  m[j].balance = l.balance + i;
  saveEconomy(m);
  await b({
    text: "┃ 📤 *From:* @" + g + "\n┃ 📥 *To:* @" + j + "\n┃\n┃ 💵 *Amount:* $" + i.toLocaleString() +
      "\n┃ 🏦 *Your New Balance:* $" + (k.balance - i).toLocaleString() +
      "\n┃\n┃ ✅ Transfer completed!\n╰───────────────━⊷",
    mentions: [c, h]
  });
};