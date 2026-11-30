const {
  formatUptime
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d
  } = a;
  const e = config.botName || defaults.botName || "VANGUARD MD";
  const f = formatUptime(process.uptime());
  const g = Date.now();
  const h = await b.sendMessage(c, {
    text: "⏳ _Checking..._"
  }, {
    quoted: d
  });
  const i = Date.now() - g;
  await b.sendMessage(c, {
    text: "🔹 *Speed:* " + i + " ms 🔸\n🔸 *Running For:* " + f + " 🟢\n> _" + e + " is on Fire 🔥_",
    edit: h.key
  });
};