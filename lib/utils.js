const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");
const defaults = require("../defaults");
const {
  getBotAdminFromStore,
  getSenderAdminFromStore,
  saveGroupStore
} = require("../functions/baileysStore");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
const groupCacheMap = new Map();
const CACHE_TTL_MS = 180000;

function getGroupCache() {
  const b = getBaseDir();
  if (!groupCacheMap.has(b)) {
    groupCacheMap.set(b, new Map());
  }
  return groupCacheMap.get(b);
}
const getGroupMetaCached = async (c, d) => {
  const e = getGroupCache();
  const f = e.get(d);
  const g = Date.now();
  if (f && g - f.ts < CACHE_TTL_MS) {
    return f.meta;
  }
  try {
    const h = await c.groupMetadata(d);
    e.set(d, {
      meta: h,
      ts: g
    });
    return h;
  } catch (i) {
    if (f) {
      return f.meta;
    }
    return null;
  }
};
const updateGroupCache = (j, k) => {
  getGroupCache().set(j, {
    meta: k,
    ts: Date.now()
  });
};
const invalidateGroupCache = l => {
  getGroupCache().delete(l);
};
const patchGroupCacheParticipants = (m, n) => {
  const o = getGroupCache().get(m);
  if (!o) {
    return;
  }
  const p = o.meta;
  if (!p || !Array.isArray(p.participants)) {
    return;
  }
  n(p.participants);
  o.ts = Date.now();
};
const formatUptime = q => {
  const r = Math.floor(q / 86400);
  const s = Math.floor(q % 86400 / 3600);
  const t = Math.floor(q % 3600 / 60);
  const u = Math.floor(q % 60);
  const v = [];
  if (r) {
    v.push(r + "d");
  }
  if (s) {
    v.push(s + "h");
  }
  if (t) {
    v.push(t + "m");
  }
  v.push(u + "s");
  return v.join(" ");
};
const formatBytes = w => {
  if (w === 0) {
    return "0 B";
  }
  const x = 1024;
  const y = ["B", "KB", "MB", "GB"];
  const z = Math.floor(Math.log(w) / Math.log(x));
  return parseFloat((w / Math.pow(x, z)).toFixed(2)) + " " + y[z];
};
const getNairobiTime = () => {
  return new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Brunei",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
};
const sleep = aa => new Promise(ab => setTimeout(ab, aa));
const randInt = (ac, ad) => Math.floor(Math.random() * (ad - ac + 1)) + ac;
const randItem = ae => ae[Math.floor(Math.random() * ae.length)];
const isValidJid = af => /^\d+@(s\.whatsapp\.net|g\.us)$/.test(af);
const jidToNum = ag => {
  if (!ag) {
    return "";
  }
  return ag.replace(/:[0-9]+/, "").replace(/@.+/, "");
};
const numToJid = ah => {
  const ai = ah.replace(/[^0-9]/g, "");
  return ai + "@s.whatsapp.net";
};
const extractJidForms = aj => {
  if (!aj) {
    return {
      full: "",
      base: "",
      numeric: ""
    };
  }
  const ak = aj;
  const al = aj.includes("@") ? aj.split("@")[0] : aj;
  const am = al.includes(":") ? al.split(":")[0] : al;
  return {
    full: ak,
    base: al,
    numeric: am
  };
};

function isAdminInParticipants(an, ao, ap) {
  if (!Array.isArray(an)) {
    return false;
  }
  const aq = extractJidForms(ao);
  const ar = extractJidForms(ap);
  return an.some(au => {
    const av = extractJidForms(au.id || "");
    const aw = extractJidForms(au.lid || "");
    const ax = aq.full && aq.full === av.full || aq.full && aq.full === aw.full || ar.full && ar.full === aw.full ||
      ar.numeric && ar.numeric === aw.numeric || ar.base && ar.base === aw.numeric || aq.numeric && aq.numeric ===
      av.numeric || aq.numeric && aq.numeric === aw.numeric || aq.numeric && aq.numeric === (au.phoneNumber ? au
        .phoneNumber.split("@")[0] : "");
    return ax && (au.admin === "admin" || au.admin === "superadmin");
  });
}
const isBotAdmin = async (ay, az, ba = false) => {
  const bb = getBaseDir();
  const bc = ay.user?.id || "";
  const bd = ay.user?.lid || "";
  if (ba) {
    try {
      const bh = await ay.groupMetadata(az);
      const bi = bh.participants || [];
      updateGroupCache(az, bh);
      saveGroupStore(bb, az, bi);
      return isAdminInParticipants(bi, bc, bd);
    } catch (bj) {
      return false;
    }
  }
  const be = getBotAdminFromStore(bb, az, bc, bd);
  if (be !== null) {
    return be;
  }
  const bf = await getGroupMetaCached(ay, az);
  if (!bf) {
    return false;
  }
  const bg = bf.participants || [];
  saveGroupStore(bb, az, bg);
  return isAdminInParticipants(bg, bc, bd);
};
const isSenderAdmin = async (bk, bl, bm) => {
  const bn = getBaseDir();
  const bo = getSenderAdminFromStore(bn, bl, bm);
  if (bo !== null) {
    return bo;
  }
  const bp = await getGroupMetaCached(bk, bl);
  if (!bp) {
    return false;
  }
  const bq = bp.participants || [];
  saveGroupStore(bn, bl, bq);
  const br = extractJidForms(bm);
  return bq.some(bs => {
    const bt = extractJidForms(bs.id || "");
    const bu = extractJidForms(bs.lid || "");
    const bv = br.full === bt.full || br.full === bu.full || br.numeric === bt.numeric || br.numeric === bu
      .numeric || br.base === bt.numeric || br.numeric === (bs.phoneNumber ? bs.phoneNumber.split("@")[0] : "");
    return bv && (bs.admin === "admin" || bs.admin === "superadmin");
  });
};
const getGroupSettings = bw => {
  try {
    const bx = getBaseDir();
    const by = path.join(bx, "groupstore", bw);
    const bz = path.join(by, "groupsettings.json");
    if (!fs.existsSync(bz)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(bz, "utf8"));
  } catch {
    return {};
  }
};
const saveGroupSettings = (ca, cb) => {
  try {
    const cc = getBaseDir();
    const cd = path.join(cc, "groupstore", ca);
    if (!fs.existsSync(cd)) {
      fs.mkdirSync(cd, {
        recursive: true
      });
    }
    const ce = path.join(cd, "groupsettings.json");
    const cf = getGroupSettings(ca);
    fs.writeFileSync(ce, JSON.stringify({
      ...cf,
      ...cb
    }, null, 2));
    return true;
  } catch {
    return false;
  }
};
const getWarns = cg => {
  try {
    const ch = getBaseDir();
    const ci = path.join(ch, "groupstore", cg, "warns.json");
    if (!fs.existsSync(ci)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(ci, "utf8"));
  } catch {
    return {};
  }
};
const saveWarns = (cj, ck) => {
  try {
    const cl = getBaseDir();
    const cm = path.join(cl, "groupstore", cj);
    if (!fs.existsSync(cm)) {
      fs.mkdirSync(cm, {
        recursive: true
      });
    }
    fs.writeFileSync(path.join(cm, "warns.json"), JSON.stringify(ck, null, 2));
    return true;
  } catch {
    return false;
  }
};
const addWarn = (cn, co, cp = "violation") => {
  const cq = getWarns(cn);
  if (!cq[co]) {
    cq[co] = {};
  }
  if (!cq[co][cp]) {
    cq[co][cp] = {
      count: 0
    };
  }
  cq[co][cp].count++;
  saveWarns(cn, cq);
  return cq[co][cp].count;
};
const getWarnCount = (cr, cs, ct = null) => {
  const cu = getWarns(cr);
  if (!cu[cs]) {
    return 0;
  }
  if (ct) {
    return cu[cs][ct]?.count || 0;
  }
  return Object.values(cu[cs]).reduce((cv, cw) => cv + (cw.count || 0), 0);
};
const resetWarns = (cx, cy, cz = null) => {
  const da = getWarns(cx);
  if (!da[cy]) {
    return;
  }
  if (cz) {
    delete da[cy][cz];
    if (Object.keys(da[cy]).length === 0) {
      delete da[cy];
    }
  } else {
    delete da[cy];
  }
  saveWarns(cx, da);
};
const setWarnCount = (db, dc, dd) => {
  const de = getWarns(db);
  if (dd <= 0) {
    delete de[dc];
  } else {
    if (!de[dc]) {
      de[dc] = {};
    }
    if (!de[dc].violation) {
      de[dc].violation = {
        count: 0
      };
    }
    de[dc].violation.count = dd;
  }
  saveWarns(db, de);
  return true;
};
const getEconomy = () => {
  try {
    const df = getBaseDir();
    const dg = path.join(df, "data", "economy.json");
    if (!fs.existsSync(dg)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(dg, "utf8"));
  } catch {
    return {};
  }
};
const saveEconomy = dh => {
  try {
    const di = getBaseDir();
    const dj = path.join(di, "data", "economy.json");
    fs.writeFileSync(dj, JSON.stringify(dh, null, 2));
    return true;
  } catch {
    return false;
  }
};
const getBalance = dk => {
  const dl = get();
  const dm = dl.config || {};
  const dn = dm.startingBalance ?? defaults.startingBalance;
  const dp = getEconomy();
  if (!dp[dk]) {
    dp[dk] = {
      balance: dn,
      lastDaily: null,
      lastWork: null
    };
    saveEconomy(dp);
  }
  return dp[dk];
};
const setBalance = (dq, dr) => {
  const ds = get();
  const dt = ds.config || {};
  const du = dt.startingBalance ?? defaults.startingBalance;
  const dv = getEconomy();
  if (!dv[dq]) {
    dv[dq] = {
      balance: du,
      lastDaily: null,
      lastWork: null
    };
  }
  dv[dq].balance = dr;
  saveEconomy(dv);
};
const readData = dw => {
  try {
    const dx = getBaseDir();
    const dy = path.join(dx, "data", dw);
    if (!fs.existsSync(dy)) {
      return [];
    }
    return JSON.parse(fs.readFileSync(dy, "utf8"));
  } catch {
    return [];
  }
};
const isSingleEmoji = dz => {
  const ea = ["❤️‍🩹", "❤️‍🔥", "👋🏾", "🤲🏾"];
  if (ea.some(ec => dz.includes(ec))) {
    return false;
  }
  const eb = [...new Intl.Segmenter().segment(dz)];
  return eb.length === 1;
};
const mentionUser = ed => "@" + jidToNum(ed);
module.exports = {
  formatUptime: formatUptime,
  formatBytes: formatBytes,
  getNairobiTime: getNairobiTime,
  sleep: sleep,
  randInt: randInt,
  randItem: randItem,
  isValidJid: isValidJid,
  jidToNum: jidToNum,
  numToJid: numToJid,
  extractJidForms: extractJidForms,
  isBotAdmin: isBotAdmin,
  isSenderAdmin: isSenderAdmin,
  getGroupSettings: getGroupSettings,
  saveGroupSettings: saveGroupSettings,
  getWarns: getWarns,
  saveWarns: saveWarns,
  addWarn: addWarn,
  getWarnCount: getWarnCount,
  resetWarns: resetWarns,
  setWarnCount: setWarnCount,
  getEconomy: getEconomy,
  saveEconomy: saveEconomy,
  getBalance: getBalance,
  setBalance: setBalance,
  readData: readData,
  isSingleEmoji: isSingleEmoji,
  mentionUser: mentionUser,
  getGroupMetaCached: getGroupMetaCached,
  updateGroupCache: updateGroupCache,
  invalidateGroupCache: invalidateGroupCache,
  patchGroupCacheParticipants: patchGroupCacheParticipants
};