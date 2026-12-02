const config = require("../config");
const {
  loadDb
} = require("../lib/emojiCommand");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const e = c[0]?.trim();
  if (!e) {
    return b("❌ Provide a new prefix!\nExample: .setprefix !\nNo prefix: .setprefix none");
  }
  if (e === ">" || e === "~") {
    return b(
      "❌ Invalid prefix!\n> is reserved for terminal executor\n~ is reserved for prefix reveal\nTry another prefix"
      );
  }
  const f = loadDb();
  if (f[e]) {
    return b("❌ Prefix collision!\n" + (e + " is already mapped to *" + f[e] + "* via .emojicmd\n") + (
      "Remove it first: .emojicmd del " + e));
  }
  if (e.length > 10) {
    return b("❌ Prefix too long! Max 10 characters.");
  }
  const g = config.prefix;
  const h = e.toLowerCase() === "none";
  config.prefix = h ? "none" : e;
  let i = "Old: " + (g === "none" ? "none (no prefix)" : g) + "\nNew: " + (h ? "none (no prefix)" : e) + "\n";
  if (h) {
    i += "Sigma Mode ON\nCommands work without prefix\nExample: menu, ping, help";
  } else {
    i += "Commands now use prefix: " + e + "\nExample: " + e + "menu";
  }
  await b(i);
};