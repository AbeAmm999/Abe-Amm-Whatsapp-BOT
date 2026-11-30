const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d
  } = a;
  const e = config.botName || defaults.botName || "VANGUARD MD";
  const f = Date.now();
  const g = await b.sendMessage(c, {
    text: "🔸 Calculating !🔹"
  }, {
    quoted: d
  });
  const h = Date.now() - f;
  await b.sendMessage(c, {
    text: "🔸 *" + e + "* 🔹\n⚡️ *Result Speed:* " + h + " ms",
    edit: g.key
  });
};