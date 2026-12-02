const {
  readData,
  randItem
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sender: c,
    msg: d,
    sock: e,
    jid: f
  } = a;
  const g = readData("dares.json");
  if (!g.length) {
    return b("❌ No dares found!");
  }
  const {
    dare: h
  } = randItem(g);
  const i = c.split("@")[0];
  await b({
    text: "🔥 *TRUTH OR DARE — DARE*\n@" + i + " you must:\n💪 _" + h + "_\n",
    mentions: [c]
  });
};