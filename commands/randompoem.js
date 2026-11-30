const {
  fetchEduData
} = require("../lib/eduHelper");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    react: c,
    sock: d,
    msg: e,
    jid: f
  } = a;
  const g = config.botName || defaults.botName || "VANGUARD MD";
  await c("📜");
  try {
    const h = await fetchEduData("/randompoem");
    const i = "📖 *" + h.title + "*\n" + ("✍️ " + h.author + "\n\n") + h.lines.join("\n") + ("\n\n> _Powered by " +
      g + "_");
    if (i.length > 3500) {
      const j = Buffer.from(i, "utf8");
      await d.sendMessage(f, {
        document: j,
        fileName: "poem.txt",
        mimetype: "text/plain",
        caption: "📖 " + h.title + " by " + h.author
      }, {
        quoted: e
      });
    } else {
      await b(i);
    }
    await c("✅");
  } catch (k) {
    await c("❌");
    await b("❌ " + k.message);
  }
};