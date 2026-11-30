const {
  readData,
  randItem
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = readData("memes.json");
  if (!c.length) {
    return b("❌ No memes found!");
  }
  const {
    meme: d
  } = randItem(c);
  await b("😂 *Meme*\n\n" + d);
};