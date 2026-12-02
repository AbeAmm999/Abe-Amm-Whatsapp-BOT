const os = require("os");
const {
  formatBytes,
  formatUptime
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = os.platform();
  const d = os.release();
  const e = os.arch();
  const f = os.hostname();
  const g = os.totalmem();
  const h = os.freemem();
  const i = g - h;
  const j = (i / g * 100).toFixed(1);
  const k = formatUptime(os.uptime());
  const l = formatUptime(process.uptime());
  const m = process.version;
  const n = os.cpus();
  const o = n[0]?.model || "Unknown";
  await b("┃ 🖥️ *OS Info*\n┃ • Platform: " + c + "\n┃ • Release: " + d + "\n┃ • Arch: " + e + "\n┃ • Hostname: " +
    f + "\n┃\n┃ 💾 *Memory*\n┃ • Total: " + formatBytes(g) + "\n┃ • Used:  " + formatBytes(i) + " (" + j +
    "%)\n┃ • Free:  " + formatBytes(h) + "\n┃\n┃ 🖥️ *CPU*\n┃ • " + o + "\n┃ • Cores: " + n.length +
    "\n┃\n┃ ⏱️ *Uptime*\n┃ • System: " + k + "\n┃ • Bot: " + l + "\n┃\n┃ 🟢 *Node.js:* " + m +
    "\n╰───────────────━⊷");
};