const os = require("os");
const {
  formatUptime,
  formatBytes
} = require("../../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e
  } = a;
  const f = Date.now();
  await c.sendMessage(d, {
    text: "📡 Fetching detailed info..."
  }, {
    quoted: e
  });
  const g = Date.now() - f;
  const h = os.totalmem();
  const i = os.freemem();
  const j = h - i;
  const k = formatUptime(process.uptime());
  const l = os.cpus();
  const m = l[0]?.model || "Unknown";
  const n = l.length;
  await b("┃ 🏓 *Ping:* " + g + "ms\n┃ ⏱️ *Uptime:* " + k + "\n┃\n┃ 💾 *Memory*\n┃ • Total: " + formatBytes(h) +
    "\n┃ • Used:  " + formatBytes(j) + "\n┃ • Free:  " + formatBytes(i) + "\n┃\n┃ 🖥️ *CPU*\n┃ • Model: " + m +
    "\n┃ • Cores: " + n + "\n┃\n┃ 🟢 Bot is running smoothly!\n╰───────────────━⊷");
};