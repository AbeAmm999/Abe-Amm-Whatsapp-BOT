const {
  readData,
  randItem
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = readData("facts.json");
  if (!c.length) {
    return b("❌ No facts found!");
  }
  const {
    fact: d
  } = randItem(c);
  await b("🧠 *Random Fact*\n\n" + d);
};