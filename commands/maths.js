const {
  fetchEduData
} = require("../lib/eduHelper");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    args: b,
    reply: c,
    react: d,
    prefix: e
  } = a;
  const f = b.join(" ").trim();
  if (!f) {
    return c("❌ Usage: " + e + "maths <problem>\nExample: " + e + "maths 1+1");
  }
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await d("🧮");
  try {
    const h = await fetchEduData("/maths", f);
    let i = h.replace(/\*\*/g, "*") + ("\n> _Powered by " + g + "_");
    await c(i);
    await d("✅");
  } catch (j) {
    await d("❌");
    await c("❌ " + j.message);
  }
};