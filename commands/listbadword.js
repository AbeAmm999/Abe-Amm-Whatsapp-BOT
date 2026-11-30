const {
  getGroupSettings
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d
  } = a;
  if (!d) {
    return b("❌ Command restricted to groups only");
  }
  const e = getGroupSettings(c);
  const f = e.customBadWords || [];
  if (!f.length) {
    return b("❌ There are No bad words set");
  }
  await b("✅ Bad words (" + f.length + "):\n" + f.map((g, h) => h + 1 + ". " + g).join("\n"));
};