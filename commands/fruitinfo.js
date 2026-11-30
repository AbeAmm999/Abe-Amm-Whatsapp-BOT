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
    return c("❌ Usage: " + e + "fruitinfo <fruit name>\nExample: " + e + "fruitinfo lemon");
  }
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await d("🔍");
  try {
    const h = await fetchEduData("/fruit", f);
    const i = "🍋 *" + h.name + "*\n" + ("📚 Family: " + h.family + "\n") + ("🧬 Genus: " + h.genus + "\n") + (
      "📋 Order: " + h.order + "\n") + ("🔥 Calories: " + h.nutritions.calories + " kcal\n") + ("🧈 Fat: " + h
      .nutritions.fat + "g\n") + ("🍬 Sugar: " + h.nutritions.sugar + "g\n") + ("🍞 Carbs: " + h.nutritions
      .carbohydrates + "g\n") + ("💪 Protein: " + h.nutritions.protein + "g\n\n") + ("> _Powered by " + g + "_");
    await c(i);
    await d("✅");
  } catch (j) {
    await d("❌");
    await c("❌ " + j.message);
  }
};