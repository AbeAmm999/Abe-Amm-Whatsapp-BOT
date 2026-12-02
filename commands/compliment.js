const {
  readData,
  randItem,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    mentions: c,
    quoted: d,
    sender: e
  } = a;
  let f = c?.[0] || null;
  if (!f && d?.sender) {
    f = d.sender;
  }
  if (!f) {
    return b("❌ Please mention or reply to someone to compliment!\n_Example: .compliment @user_");
  }
  const g = readData("compliments.json");
  if (!g.length) {
    return b("❌ No compliments found!");
  }
  const h = randItem(g);
  const i = jidToNum(f);
  const j = jidToNum(e);
  await b({
    text: "💙 *COMPLIMENT*\n@" + j + " says to @" + i + ":\n_" + h + "_\n",
    mentions: [f, e]
  });
};