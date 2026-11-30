const fs = require("fs");
const path = require("path");
const {
  jidToNum
} = require("./utils");
const {
  get
} = require("./configContext");
const logger = require("./logger");
const getBaseDir = () => {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
};
const getCounterDir = () => {
  return path.join(getBaseDir(), "groupstore", "messagecount");
};
const pendingKicksMap = new Map();

function getPendingKicksMap() {
  const b = getBaseDir();
  if (!pendingKicksMap.has(b)) {
    pendingKicksMap.set(b, new Map());
  }
  return pendingKicksMap.get(b);
}
const ensureDir = () => {
  const c = getCounterDir();
  if (!fs.existsSync(c)) {
    fs.mkdirSync(c, {
      recursive: true
    });
  }
};
const getCounterFile = d => {
  ensureDir();
  return path.join(getCounterDir(), d + ".json");
};
const getSettingsFile = e => {
  ensureDir();
  return path.join(getCounterDir(), e + "_settings.json");
};
const cleanNum = f => {
  if (!f) {
    return "";
  }
  return String(f).replace(/[^0-9]/g, "");
};
const normalizeJid = g => {
  if (!g) {
    return "";
  }
  return String(g).replace(/:[0-9]+/, "").toLowerCase();
};
const ensureProperJid = h => {
  if (!h) {
    return null;
  }
  if (h.endsWith("@s.whatsapp.net")) {
    return h;
  }
  if (h.endsWith("@lid")) {
    return null;
  }
  if (h.includes("@")) {
    const i = h.split("@")[0].replace(/:/g, "");
    return i + "@s.whatsapp.net";
  }
  return h + "@s.whatsapp.net";
};
const isActive = j => {
  try {
    const k = getSettingsFile(j);
    if (!fs.existsSync(k)) {
      return false;
    }
    const l = JSON.parse(fs.readFileSync(k, "utf8"));
    return l.active === true;
  } catch {
    return false;
  }
};
const setActive = (m, n) => {
  try {
    const o = getSettingsFile(m);
    if (!n) {
      const p = getCounterFile(m);
      if (fs.existsSync(p)) {
        fs.unlinkSync(p);
      }
      if (fs.existsSync(o)) {
        fs.unlinkSync(o);
      }
      logger.info("Active counter cleared for " + m);
      return true;
    }
    fs.writeFileSync(o, JSON.stringify({
      active: true,
      startedAt: Date.now()
    }, null, 2));
    logger.info("Active counter enabled for " + m);
    return true;
  } catch (q) {
    logger.error("Active counter setActive error: " + q.message);
    return false;
  }
};
const incrementCount = (r, s) => {
  if (!isActive(r)) {
    return false;
  }
  try {
    const t = ensureProperJid(s);
    if (!t) {
      logger.debug("Skipping count for invalid JID: " + s);
      return false;
    }
    const u = getCounterFile(r);
    const v = cleanNum(jidToNum(t));
    if (!v) {
      return false;
    }
    let w = {};
    if (fs.existsSync(u)) {
      w = JSON.parse(fs.readFileSync(u, "utf8"));
    }
    if (!w[v]) {
      w[v] = {
        count: 0,
        firstSeen: Date.now(),
        jid: t
      };
    }
    w[v].count++;
    w[v].lastActive = Date.now();
    w[v].jid = t;
    fs.writeFileSync(u, JSON.stringify(w, null, 2));
    return true;
  } catch (x) {
    logger.error("Active counter increment error: " + x.message);
    return false;
  }
};
const getData = y => {
  try {
    const z = getCounterFile(y);
    if (!fs.existsSync(z)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(z, "utf8"));
  } catch {
    return {};
  }
};
const getSortedActive = aa => {
  const ab = getData(aa);
  return Object.entries(ab).map(([ac, ad]) => ({
    num: cleanNum(ac),
    jid: ad.jid || cleanNum(ac) + "@s.whatsapp.net",
    count: ad.count || 0,
    ...ad
  })).sort((ae, af) => af.count - ae.count);
};
const getInactiveUsers = async (ag, ah) => {
  try {
    const ai = getData(ah);
    const aj = new Set(Object.keys(ai).map(cleanNum));
    const ak = await ag.groupMetadata(ah);
    const al = cleanNum(jidToNum(ag.user.id));
    return ak.participants.filter(am => {
      const an = cleanNum(jidToNum(am.id));
      return !aj.has(an) && an !== al;
    }).map(ao => ({
      num: cleanNum(jidToNum(ao.id)),
      jid: ao.id,
      inactive: true
    }));
  } catch (ap) {
    logger.error("getInactiveUsers error: " + ap.message);
    return [];
  }
};
const getAllParticipantsRanked = async (aq, ar) => {
  try {
    const au = await aq.groupMetadata(ar);
    const av = cleanNum(jidToNum(aq.user.id));
    const aw = getSortedActive(ar);
    const ax = new Set(aw.map(az => az.num));
    const ay = au.participants.filter(ba => {
      const bb = cleanNum(jidToNum(ba.id));
      return !ax.has(bb) && bb !== av;
    }).map(bc => ({
      num: cleanNum(jidToNum(bc.id)),
      jid: bc.id,
      count: 0,
      inactive: true
    })).sort(() => Math.random() - 0.5);
    return [...aw, ...ay];
  } catch (bd) {
    logger.error("getAllParticipantsRanked error: " + bd.message);
    return [];
  }
};
const getTopActive = (be, bf = 5) => {
  return getSortedActive(be).slice(0, bf);
};
const pauseAndClear = bg => {
  try {
    const bh = getSettingsFile(bg);
    if (fs.existsSync(bh)) {
      const bi = JSON.parse(fs.readFileSync(bh, "utf8"));
      bi.active = false;
      bi.paused = true;
      bi.pausedAt = Date.now();
      fs.writeFileSync(bh, JSON.stringify(bi, null, 2));
    }
    logger.info("Active counter paused for " + bg);
    return true;
  } catch (bj) {
    logger.error("pauseAndClear error: " + bj.message);
    return false;
  }
};
const isPaused = bk => {
  try {
    const bl = getSettingsFile(bk);
    if (!fs.existsSync(bl)) {
      return false;
    }
    const bm = JSON.parse(fs.readFileSync(bl, "utf8"));
    return bm.paused === true;
  } catch {
    return false;
  }
};
const setPendingKick = (bn, bo) => getPendingKicksMap().set(bn, bo);
const getPendingKick = bp => getPendingKicksMap().get(bp);
const removePendingKick = bq => getPendingKicksMap().delete(bq);
const hasPendingKick = br => getPendingKicksMap().has(br);
module.exports = {
  isActive: isActive,
  setActive: setActive,
  incrementCount: incrementCount,
  getData: getData,
  getSortedActive: getSortedActive,
  getInactiveUsers: getInactiveUsers,
  getAllParticipantsRanked: getAllParticipantsRanked,
  getTopActive: getTopActive,
  pauseAndClear: pauseAndClear,
  isPaused: isPaused,
  setPendingKick: setPendingKick,
  getPendingKick: getPendingKick,
  removePendingKick: removePendingKick,
  hasPendingKick: hasPendingKick,
  cleanNum: cleanNum,
  normalizeJid: normalizeJid
};