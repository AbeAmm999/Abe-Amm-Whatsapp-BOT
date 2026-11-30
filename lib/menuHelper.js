const fs = require("fs");
const path = require("path");
const os = require("os");
const config = require("../config");
const defaults = require("../defaults");
const {
  formatUptime
} = require("./utils");
const {
  get
} = require("./configContext");
const pkg = require("../package.json");
let categories = require("./menu/categories.json");
categories = categories.map(a => ({
  ...a,
  commands: [...a.commands].sort((b, c) => b.toLowerCase().localeCompare(c.toLowerCase()))
}));

function getBaseDir() {
  const d = get();
  return d.baseDir || path.join(__dirname, "..");
}
const getRandomQuote = () => {
  try {
    const e = path.join(__dirname, "..", "data", "quotes.json");
    if (fs.existsSync(e)) {
      const f = fs.readFileSync(e, "utf8");
      const g = JSON.parse(f);
      if (Array.isArray(g) && g.length) {
        const h = g[Math.floor(Math.random() * g.length)];
        return "_\"" + h.quote + "\"_";
      }
    }
  } catch (i) {}
  return "_\"The best way to predict the future is to create it.\"_";
};

function formatBytes(j) {
  if (!j || j <= 0) {
    return "0 MB";
  }
  const k = ["B", "KB", "MB", "GB", "TB"];
  const l = Math.floor(Math.log(j) / Math.log(1024));
  return (j / Math.pow(1024, l)).toFixed(1) + " " + k[l];
}

function getRealRam() {
  const m = os.totalmem();
  const n = os.freemem();
  const o = m - n;
  const q = m > 0 ? Math.round(o / m * 100) : 0;
  const r = "█".repeat(Math.floor(q / 10)) + "░".repeat(10 - Math.floor(q / 10));
  return {
    used: o,
    total: m,
    percent: q,
    bar: r,
    label: formatBytes(o) + " of " + formatBytes(m)
  };
}

function getMenuMediaPaths(s) {
  const t = path.join(s, "assets", "menuimage.jpg");
  const u = path.join(s, "assets", "menuvideo.mp4");
  const v = path.join(__dirname, "..", "assets", "backup", "botimage.jpg");
  const w = path.join(__dirname, "..", "assets", "backup", "menuvideo.mp4");
  return {
    menuImagePath: fs.existsSync(t) ? t : v,
    menuVideoPath: fs.existsSync(u) ? u : w
  };
}
const getFakePing = () => {
  const x = [
    [34, 100],
    [200, 299],
    [316, 466],
    [950, 1000]
  ];
  const [y, z] = x[Math.floor(Math.random() * x.length)];
  return Math.floor(Math.random() * (z - y + 1)) + y;
};

function buildBaseCtx(aa, ab = {}) {
  const {
    sock: ac,
    msg: ad,
    jid: ae,
    sender: af,
    senderNum: ag
  } = aa;
  const ah = config.prefix || defaults.prefix || ".";
  const ai = config.botName || defaults.botName || "VANGUARD MD";
  const aj = config.mode || defaults.mode || "public";
  const ak = config.ownerNumber || defaults.ownerNumber || "";
  const al = ak ? ak + "@s.whatsapp.net" : null;
  const am = formatUptime(process.uptime());
  const an = new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Brunei",
    hour12: true,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  const ao = getRealRam();
  const ap = ab.ping ? ab.ping + "ms" : getFakePing() + "ms";
  const aq = ah === "none" || ah === "" ? "" : ah;
  const ar = path.join(__dirname, "..", "commands");
  const au = fs.readdirSync(ar).filter(ax => ax.endsWith(".js")).length;
  const av = getRandomQuote();
  const aw = getMenuMediaPaths(getBaseDir());
  return {
    sock: ac,
    msg: ad,
    jid: ae,
    sender: af,
    senderNum: ag,
    prefix: ah,
    botName: ai,
    mode: aj,
    owner: ak,
    ownerJid: al,
    uptime: am,
    time: an,
    ping: ap,
    ramPercent: ao.percent,
    progressBar: ao.bar,
    ramLabel: ao.label,
    menuImagePath: aw.menuImagePath,
    menuVideoPath: aw.menuVideoPath,
    p: aq,
    cmdCount: au,
    quote: av,
    categories: categories,
    version: pkg.version || "2.1.8",
    mentions: [af, al].filter(Boolean)
  };
}

function buildMenuPayload(ay, az, ba = {}) {
  const bb = buildBaseCtx(az, ba);
  const bc = path.join(__dirname, "menu", "style" + ay + ".js");
  if (!fs.existsSync(bc)) {
    return require("./menu/style1")(bb);
  }
  try {
    const bd = require(bc);
    return bd(bb);
  } catch (be) {
    console.error("[MENU] Style load error:", be.message);
    return require("./menu/style1")(bb);
  }
}
module.exports = {
  buildMenuPayload: buildMenuPayload
};