const fs = require("fs");
const path = require("path");
const os = require("os");
const {
  get
} = require("../lib/configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
const SRC_DIR = path.join(getBaseDir(), "src");
const SESSION_DIR = getBaseDir();
const getFolderStats = b => {
  try {
    if (!fs.existsSync(b)) {
      return {
        count: 0,
        size: 0
      };
    }
    const c = fs.readdirSync(b);
    let d = 0;
    let e = 0;
    for (const f of c) {
      try {
        const g = path.join(b, f);
        const h = fs.statSync(g);
        if (h.isFile()) {
          d++;
          e += h.size;
        }
      } catch (i) {}
    }
    return {
      count: d,
      size: e
    };
  } catch {
    return {
      count: 0,
      size: 0
    };
  }
};
const formatSize = j => {
  if (j === 0) {
    return "0 B";
  }
  if (j < 1024) {
    return j + " B";
  }
  if (j < 1048576) {
    return (j / 1024).toFixed(1) + " KB";
  }
  return (j / 1048576).toFixed(2) + " MB";
};
const progressBar = (k, l, m = 10) => {
  const n = l > 0 ? Math.min(k / l, 1) : 0;
  const o = Math.round(n * m);
  const p = m - o;
  const q = "█".repeat(o) + "░".repeat(p);
  return "[" + q + "] " + Math.round(n * 100) + "%";
};
module.exports = async r => {
  const {
    reply: s,
    isSudo: t
  } = r;
  if (!t) {
    return s("❌ Only sudo/owner can use this command!");
  }
  const u = getBaseDir();
  const v = path.join(u, "src");
  const w = u;
  const x = getFolderStats(path.join(v, "session_media"));
  const y = getFolderStats(path.join(v, "session_msgs"));
  const z = getFolderStats(path.join(v, "session_statuses"));
  const aa = getFolderStats(path.join(v, "session_vo"));
  const ab = getFolderStats(w);
  const ac = x.count + y.count + z.count + aa.count + ab.count;
  const ad = x.size + y.size + z.size + aa.size + ab.size;
  const ae = os.totalmem();
  const af = os.freemem();
  const ag = ae - af;
  const ah = process.memoryUsage();
  const ai = ah.rss;
  const aj = ah.heapUsed;
  let ak = 0;
  let al = 0;
  try {
    const {
      execSync: am
    } = require("child_process");
    const an = am("df / --output=used,size -k | tail -1").toString().trim();
    const [ao, ap] = an.split(/\s+/).map(Number);
    ak = ao * 1024;
    al = ap * 1024;
  } catch (aq) {}
  await s("" + x.count + " files — " + formatSize(x.size) + "\n┃\n┃ 💬 *Message cache*\n" + y.count + " files — " +
    formatSize(y.size) + "\n┃\n┃ 📸 *Status cache*\n" + z.count + " files — " + formatSize(z.size) +
    "\n┃\n┃ 👁️ *View-once cache*\n" + aa.count + " files — " + formatSize(aa.size) +
    "\n┃\n┃ 🔑 *Session files*\n" + ab.count + " files — " + formatSize(ab.size) + "\n┃\n┃ 🗑️ *Total temp:* " +
    ac + " files — " + formatSize(ad) +
    "\n┃ 📁 *Temp Folders:*\n┃\n┃ 💾 *Media cache*\n┃    ┃ 🖥️ *System Resources:*\n┃\n┃ 🧠 *RAM Usage*\n" +
    formatSize(ag) + " / " + formatSize(ae) + "\n" + progressBar(ag, ae) + "\n┃\n┃ 🤖 *Bot RAM (RSS)*\n" +
    formatSize(ai) + "\n┃\n┃ 🔋 *Bot Heap*\n" + formatSize(aj) + "\n" + (al > 0 ? "┃\n┃ 💿 *Disk Usage*\n" +
      formatSize(ak) + " / " + formatSize(al) + "\n" + progressBar(ak, al) + "\n" : "") + "╰───────────────━⊷");
};