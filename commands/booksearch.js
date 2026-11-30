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
    return c("❌ Usage: " + e + "booksearch <title or author>\nExample: " + e + "booksearch a doll's house");
  }
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await d("📚");
  try {
    const h = await fetchEduData("/booksearch", f);
    if (!Array.isArray(h) || h.length === 0) {
      return c("📚 No books found.");
    }
    let i = "📚 *Book Search Results*\n";
    h.slice(0, 3).forEach(j => {
      i += "\n📖 *" + j.title + "* by " + (j.authors?.map(k => k.name).join(", ") || "Unknown") + "\n" + (
        "   ID: " + j.id + " | Downloads: " + j.downloadCount + "\n") + ("   Summary: " + (j.summary || "")
        .replace(/&#39;/g, "'").substring(0, 200) + "...\n");
    });
    i += "\n> _Use " + e + "bookid <id> to get the full text._\n> _Powered by " + g + "_";
    if (i.length > 3500) {
      i = i.substring(0, 3400) + "...";
    }
    await c(i);
    await d("✅");
  } catch (l) {
    await d("❌");
    await c("❌ " + l.message);
  }
};