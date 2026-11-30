const {
  getBalance,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sender: c,
    mentions: d,
    quoted: e
  } = a;
  let f = c;
  let g = jidToNum(c);
  let h = true;
  if (d?.[0]) {
    f = d[0];
    g = jidToNum(f);
    h = false;
  } else if (e?.sender) {
    f = e.sender;
    g = jidToNum(f);
    h = false;
  }
  const i = getBalance(g);
  await b({
    text: "💰 *BALANCE*\n👤 *User:* @" + g + "\n💵 *Balance:* $" + i.balance.toLocaleString() + "\n" + (h ?
      "💡 Earn more with *.daily* and *.work*\n" : "") + "",
    mentions: [f]
  });
};