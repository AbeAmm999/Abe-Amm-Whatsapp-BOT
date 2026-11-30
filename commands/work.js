const {
  getBalance,
  getEconomy,
  saveEconomy,
  jidToNum,
  randInt,
  randItem
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
const jobs = ["delivered packages 📦", "fixed computers 💻", "drove a taxi 🚕", "cooked at a restaurant 🍳",
  "taught students 📚", "sold vegetables at the market 🥦", "worked as a security guard 🛡️", "washed cars 🚗",
  "designed a website 🌐", "repaired phones 📱", "did graphic design 🎨", "wrote articles for a blog ✍️",
  "worked as a DJ 🎧", "cut hair at a barbershop 💈", "fixed motorbikes 🏍️"
];
module.exports = async a => {
  const {
    reply: b,
    sender: c
  } = a;
  const d = jidToNum(c);
  const e = getEconomy();
  const f = getBalance(d);
  const g = Date.now();
  const h = 3600000;
  if (f.lastWork) {
    const n = g - f.lastWork;
    if (n < h) {
      const o = h - n;
      const p = Math.floor(o / 60000);
      const q = Math.floor(o % 60000 / 1000);
      return b("┃ 👤 @" + p + "m " + q + "s*\n╰───────────────━⊷");
    }
  }
  const i = config.workMinReward || defaults.workMinReward;
  const j = config.workMaxReward || defaults.workMaxReward;
  const k = randInt(i, j);
  const l = randItem(jobs);
  const m = f.balance + k;
  if (!e[d]) {
    e[d] = {};
  }
  e[d].balance = m;
  e[d].lastWork = g;
  saveEconomy(e);
  await b({
    text: "┃ 👤 @" + d + " " + l + "\n┃\n┃ 💵 *Earned:* +$" + k.toLocaleString() + "\n┃ 🏦 *Balance:* $" + m
      .toLocaleString() + "\n┃\n┃ ⏰ Work again in *1 hour*\n",
    mentions: [c]
  });
};