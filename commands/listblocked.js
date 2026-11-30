const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  await b("⏳ *Fetching block list...*");
  try {
    const e = await c.fetchBlocklist();
    if (!e || e.length === 0) {
      return b("🚫 *BLOCKED NUMBERS*\n✅ No blocked numbers!\n📊 *Total:* ");
    }
    const f = e.map((g, h) => {
      const i = g.replace("@s.whatsapp.net", "");
      return "" + (h + 1) + ". +" + i;
    }).join("\n");
    await b("🚫 *BLOCKED NUMBERS*\n✅ No blocked numbers!\n📊 *Total:* " + e.length + " blocked\n" + f + "\n");
  } catch (j) {
    await b("❌ Failed to fetch block list: " + j.message);
  }
};