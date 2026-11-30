const {
  getBalance,
  setBalance,
  getEconomy,
  saveEconomy,
  jidToNum
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    sender: c
  } = a;
  const d = jidToNum(c);
  const e = getEconomy();
  const f = getBalance(d);
  const g = Date.now();
  const h = 86400000;
  if (f.lastDaily) {
    const k = g - f.lastDaily;
    if (k < h) {
      const l = h - k;
      const m = Math.floor(l / 3600000);
      const n = Math.floor(l % 3600000 / 60000);
      const o = Math.floor(l % 60000 / 1000);
      return b("🎁 *DAILY REWARD*\n⏳ *Already Claimed!*\n⏰ Come back in: *👤 @" + m + "h " + n + "m " + o + "s*\n");
    }
  }
  const i = config.dailyReward || defaults.dailyReward;
  const j = f.balance + i;
  if (!e[d]) {
    e[d] = {};
  }
  e[d].balance = j;
  e[d].lastDaily = g;
  saveEconomy(e);
  await b({
    text: "🎁 *DAILY REWARD*\n⏳ *Already Claimed!*\n⏰ Come back in: *👤 @" + d + "\n✅ *Claimed:* +$" + i
      .toLocaleString() + "\n💵 *New Balance:* $" + j.toLocaleString() +
      "\n⏰ Come back in *24 hours* for more!\n",
    mentions: [c]
  });
};