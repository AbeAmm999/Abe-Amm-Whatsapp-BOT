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
    return b("❌ Please mention or reply to someone to roast!\n_Example: .roast @user_");
  }
  const g = readData("roasts.json");
  if (!g.length) {
    return b("❌ No roasts found!");
  }
  const h = randItem(g);
  const i = jidToNum(f);
  const j = jidToNum(e);
  await b({
    text: "🔥 *ROAST*\n\n@" + j + " roasts @" + i + ":\n\n_" + h + "_",
    mentions: [f, e]
  });
};