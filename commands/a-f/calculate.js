const {
  create,
  all
} = require("mathjs");
const math = create(all);
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  if (!c.length) {
    return b("❌ Provide a math expression!\n_Example: .calculate 25 * 4 + 10_");
  }
  const d = c.join(" ");
  try {
    const e = ["import", "require", "process", "eval", "Function", "__", "prototype"];
    if (e.some(g => d.includes(g))) {
      return b("❌ Invalid expression!");
    }
    const f = math.evaluate(d);
    await b("🧮 *CALCULATOR*\n📝 *Expression:* " + d + "\n✅ *Result:* " + f + "\n");
  } catch (h) {
    await b("❌ Invalid expression: _" + h.message + "_\n_Example: .calculate 25 * 4 + 10_");
  }
};