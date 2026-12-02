const {
  readData,
  randItem
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sender: c
  } = a;
  const d = readData("truths.json");
  if (!d.length) {
    return b("❌ No truths found!");
  }
  const {
    truth: e
  } = randItem(d);
  await b("🎯 *Truth or Dare — TRUTH*\n\n@" + c.split("@")[0] + ", answer honestly:\n\n❓ _" + e + "_");
};