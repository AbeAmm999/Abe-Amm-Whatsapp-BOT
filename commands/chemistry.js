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
  const i = b.join(" ").trim();
  if (!i) {
    return c("❌ Usage: " + h + "chemistry <question>\nExample: " + h +
      "chemistry what is the mass number of sodium");
  }
  const j = config.botName || defaults.botName || "VANGUARD MD";
  await d("🧪");
  try {
    const k = await fetchEduData("/chemistry", i);
    let l = k.replace(/\*\*/g, "*") + ("\n> _Powered by " + j + "_");
    if (l.length > 3500) {
      const m = Buffer.from(l, "utf8");
      await e.sendMessage(g, {
        document: m,
        fileName: "chemistry_answer.txt",
        mimetype: "text/plain",
        caption: "📄 Chemistry Answer"
      }, {
        quoted: f
      });
    } else {
      await c(l);
    }
    await d("✅");
  } catch (n) {
    await d("❌");
    await c("❌ " + n.message);
  }
};