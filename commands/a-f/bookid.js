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
    sock: e,
    msg: f,
    jid: g,
    prefix: h
  } = a;
  const i = b[0]?.trim();
  if (!i) {
    return c("❌ Usage: " + h + "bookid <book id>\nExample: " + h + "bookid 2542");
  }
  const j = config.botName || defaults.botName || "VANGUARD MD";
  await d("📖");
  try {
    const k = await fetchEduData("/bookid", i);
    const l = k.content?.replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    if (!l) {
      throw new Error("No content found");
    }
    const m = Buffer.from(l, "utf8");
    await e.sendMessage(g, {
      document: m,
      fileName: "book_" + i + ".txt",
      mimetype: "text/plain",
      caption: "📖 Full text of book ID " + i + "\n> _Powered by " + j + "_"
    }, {
      quoted: f
    });
    await d("✅");
  } catch (n) {
    await d("❌");
    await c("❌ " + n.message);
  }
};