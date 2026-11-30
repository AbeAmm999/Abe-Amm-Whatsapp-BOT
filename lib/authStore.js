const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");

function getBaseDir() {
  const a = get();
  if (!a || !a.baseDir) {
    throw new Error("authStore: baseDir not in context");
  }
  return a.baseDir;
}

function getFile(b) {
  const c = getBaseDir();
  const d = path.join(c, "data");
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d, {
      recursive: true
    });
  }
  return path.join(d, b);
}
const _num = e => e ? e.replace(/:[0-9]+/, "").replace(/@.+/, "") : "";
const _load = f => {
  try {
    if (!fs.existsSync(f)) {
      return [];
    }
    const g = JSON.parse(fs.readFileSync(f, "utf8"));
    if (!Array.isArray(g)) {
      return [];
    }
    return g.map(h => typeof h === "string" ? {
      num: h.trim(),
      aliases: [h.trim() + "@s.whatsapp.net"]
    } : h).filter(i => i.num.length >= 7);
  } catch {
    return [];
  }
};
const _save = (j, k) => {
  try {
    fs.mkdirSync(path.dirname(j), {
      recursive: true
    });
    fs.writeFileSync(j, JSON.stringify(k, null, 2));
    return true;
  } catch {
    return false;
  }
};
const _matches = (l, m) => {
  if (!m || !l.num) {
    return false;
  }
  const n = _num(m);
  return n === l.num;
};
const makeStore = o => ({
  getEntries: () => _load(getFile(o)),
  getList: () => _load(getFile(o)).map(p => p.num),
  match: q => _load(getFile(o)).some(r => _matches(r, q)),
  add: s => {
    const t = getFile(o);
    const u = _load(t);
    if (u.some(v => v.num === s)) {
      return false;
    }
    u.push({
      num: s,
      aliases: [s + "@s.whatsapp.net"]
    });
    return _save(t, u);
  },
  rem: w => {
    const x = getFile(o);
    const y = _load(x);
    const z = y.filter(aa => aa.num !== w);
    if (z.length === y.length) {
      return false;
    }
    return _save(x, z);
  },
  clear: () => _save(getFile(o), []),
  saveList: ab => _save(getFile(o), ab.map(ac => ({
    num: ac,
    aliases: [ac + "@s.whatsapp.net"]
  }))),
  addAlias: (ad, ae) => {
    const af = getFile(o);
    const ag = _load(af);
    const ah = ag.find(aj => aj.num === ad);
    if (!ah) {
      return false;
    }
    const ai = ae.replace(/:[0-9]+@/, "@");
    if (ah.aliases.includes(ai)) {
      return false;
    }
    ah.aliases.push(ai);
    return _save(af, ag);
  }
});
const sudo = makeStore("sudo.json");
const gsudo = makeStore("gsudo.json");
const dmsudo = makeStore("dmsudo.json");
const banned = makeStore("banned.json");
const gban = makeStore("gban.json");
const dmban = makeStore("dmban.json");
module.exports = {
  getSudoList: sudo.getList,
  getSudoEntries: sudo.getEntries,
  matchSudo: sudo.match,
  addSudo: sudo.add,
  remSudo: sudo.rem,
  clearSudo: sudo.clear,
  saveSudoList: sudo.saveList,
  addSudoAlias: sudo.addAlias,
  getGSudoList: gsudo.getList,
  getGSudoEntries: gsudo.getEntries,
  matchGSudo: gsudo.match,
  addGSudo: gsudo.add,
  remGSudo: gsudo.rem,
  clearGSudo: gsudo.clear,
  addGSudoAlias: gsudo.addAlias,
  getDMSudoList: dmsudo.getList,
  getDMSudoEntries: dmsudo.getEntries,
  matchDMSudo: dmsudo.match,
  addDMSudo: dmsudo.add,
  remDMSudo: dmsudo.rem,
  clearDMSudo: dmsudo.clear,
  addDMSudoAlias: dmsudo.addAlias,
  getBannedList: banned.getList,
  getBannedEntries: banned.getEntries,
  matchBanned: banned.match,
  addBan: banned.add,
  remBan: banned.rem,
  clearBan: banned.clear,
  saveBannedList: banned.saveList,
  addBanAlias: banned.addAlias,
  getGBanList: gban.getList,
  matchGBan: gban.match,
  addGBan: gban.add,
  remGBan: gban.rem,
  clearGBan: gban.clear,
  getDMBanList: dmban.getList,
  matchDMBan: dmban.match,
  addDMBan: dmban.add,
  remDMBan: dmban.rem,
  clearDMBan: dmban.clear
};