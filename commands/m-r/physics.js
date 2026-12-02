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
    return c("❌ Usage: " + h + "physics <question>\nExample: " + h + "physics what is newton law of motion");
  }
  const j = config.botName || defaults.botName || "VANGUARD MD";
  await d("⚛️");
  try {
    const k = await fetchEduData("/physics", i);
    let l = k.replace(/\*\*/g, "*") + ("\n> _Powered by " + j + "_");
    if (l.length > 3500) {
      const m = Buffer.from(l, "utf8");
      await e.sendMessage(g, {
        document: m,
        fileName: "physics_answer.txt",
        mimetype: "text/plain",
        caption: "📄 Physics Answer"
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