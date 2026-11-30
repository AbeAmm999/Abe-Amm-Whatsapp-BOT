const {
  getEconomy
} = require("../lib/utils");
const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = getEconomy();
  if (!c || Object.keys(c).length === 0) {
    return b("❌ No economy data yet! Start with *.daily* or *.work*");
  }
  const d = Object.entries(c).map(([f, g]) => ({
    num: f,
    balance: g.balance || 0
  })).sort((h, i) => i.balance - h.balance).slice(0, 10);
  const e = d.map((j, k) => "" + medals[k] + " *+" + j.num + "* — 💵 $" + j.balance.toLocaleString()).join("\n");
  await b("🏆 *ECONOMY LEADERBOARD*\n" + e + "\n💡 Earn more with *.daily* and *.work*\n");
};