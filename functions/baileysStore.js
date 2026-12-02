const fs = require("fs");
const path = require("path");
const STORE_DIR_NAME = "baileysstore";

function getStoreDir(a) {
  return path.join(a, STORE_DIR_NAME);
}

function getGroupDir(b, c) {
  return path.join(getStoreDir(b), c);
}

function ensureGroupDir(d, e) {
  const f = getGroupDir(d, e);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(f, {
      recursive: true
    });
  }
  return f;
}

function getMembersFile(g, h) {
  return path.join(getGroupDir(g, h), "members.json");
}

function getAdminsFile(i, j) {
  return path.join(getGroupDir(i, j), "admins.json");
}

function saveGroupStore(k, l, m) {
  ensureGroupDir(k, l);
  const n = m.map(p => ({
    id: p.id || p.lid || null,
    lid: p.lid || null,
    admin: p.admin || null
  }));
  const o = n.filter(q => q.admin === "admin" || q.admin === "superadmin").map(r => r.id || r.lid);
  fs.writeFileSync(getMembersFile(k, l), JSON.stringify(n, null, 2));
  fs.writeFileSync(getAdminsFile(k, l), JSON.stringify(o, null, 2));
}

function loadGroupStore(s, t) {
  const u = getMembersFile(s, t);
  const v = getAdminsFile(s, t);
  if (!fs.existsSync(u) || !fs.existsSync(v)) {
    return null;
  }
  try {
    const w = JSON.parse(fs.readFileSync(u, "utf8"));
    const x = JSON.parse(fs.readFileSync(v, "utf8"));
    return {
      members: w,
      admins: x
    };
  } catch (y) {
    return null;
  }
}

function normalizeJid(z) {
  if (!z) {
    return null;
  }
  return z.replace(/:[0-9]+@/, "@");
}

function extractParticipantJid(aa) {
  if (typeof aa === "string") {
    return {
      id: aa,
      lid: null
    };
  }
  if (aa && typeof aa === "object") {
    return {
      id: aa.id || null,
      lid: aa.lid || null
    };
  }
  return {
    id: null,
    lid: null
  };
}

function matchParticipant(ab, ac, ad) {
  const ae = normalizeJid(ac);
  const af = normalizeJid(ad);
  const ag = normalizeJid(ab.id);
  const ah = normalizeJid(ab.lid);
  return ae && ag && ae === ag || af && ah && af === ah || ae && ah && ae === ah || af && ag && af === ag;
}

function findParticipant(ai, aj, ak) {
  return ai.find(al => matchParticipant(al, aj, ak)) || null;
}

function getBotAdminFromStore(am, an, ao, ap) {
  const aq = loadGroupStore(am, an);
  if (!aq) {
    return null;
  }
  const ar = findParticipant(aq.members, ao, ap);
  if (!ar) {
    return null;
  }
  return ar.admin === "admin" || ar.admin === "superadmin";
}

function getSenderAdminFromStore(au, av, aw) {
  const ax = loadGroupStore(au, av);
  if (!ax) {
    return null;
  }
  const ay = findParticipant(ax.members, aw, null);
  if (!ay) {
    return null;
  }
  return ay.admin === "admin" || ay.admin === "superadmin";
}

function updateStore(az, ba, bb, bc) {
  let bd = loadGroupStore(az, ba);
  if (!bd) {
    bd = {
      members: [],
      admins: []
    };
  }
  const be = bd.members;
  for (const bg of bb) {
    const {
      id: bh,
      lid: bi
    } = extractParticipantJid(bg);
    if (!bh && !bi) {
      continue;
    }
    const bj = be.findIndex(bk => matchParticipant(bk, bh, bi));
    if (bc === "add") {
      if (bj === -1) {
        be.push({
          id: bh,
          lid: bi,
          admin: null
        });
      }
    } else if (bc === "remove") {
      if (bj !== -1) {
        be.splice(bj, 1);
      }
    } else if (bc === "promote") {
      if (bj !== -1) {
        be[bj].admin = "admin";
      } else {
        be.push({
          id: bh,
          lid: bi,
          admin: "admin"
        });
      }
    } else if (bc === "demote") {
      if (bj !== -1) {
        be[bj].admin = null;
      }
    }
  }
  const bf = be.filter(bl => bl.admin === "admin" || bl.admin === "superadmin").map(bm => bm.id || bm.lid);
  ensureGroupDir(az, ba);
  fs.writeFileSync(getMembersFile(az, ba), JSON.stringify(be, null, 2));
  fs.writeFileSync(getAdminsFile(az, ba), JSON.stringify(bf, null, 2));
}
async function buildAllStores(bn, bo) {
  const storeRoot = getStoreDir(bo);
  const syncStateFile = path.join(storeRoot, ".full-sync-state.json");
  const now = Date.now();
  let state = {};
  try {
    state = JSON.parse(fs.readFileSync(syncStateFile, "utf8")) || {};
  } catch (_) {}

  // A full group snapshot is expensive and can be rate-limited by WhatsApp.
  // Persist the cooldown so rapid socket/process restarts cannot repeat it.
  const cooldownUntil = Number(state.cooldownUntil || 0);
  if (cooldownUntil > now) {
    console.log("[BaileysStore] Full group sync skipped; cooldown active until " +
      new Date(cooldownUntil).toISOString());
    return null;
  }

  try {
    fs.mkdirSync(storeRoot, { recursive: true });
    const bp = await bn.groupFetchAllParticipating();
    const bq = Object.keys(bp);
    for (const br of bq) {
      const bs = bp[br];
      saveGroupStore(bo, br, bs.participants || []);
    }
    fs.writeFileSync(syncStateFile, JSON.stringify({
      lastSuccessAt: Date.now(),
      cooldownUntil: Date.now() + 30 * 60 * 1000
    }, null, 2));
    console.log("[BaileysStore] Built stores for " + bq.length + " groups");
    return bp;
  } catch (bt) {
    const message = String(bt && bt.message || bt);
    const rateLimited = /rate.?limit|over.?limit|429|too many requests/i.test(message);
    const cooldownMs = rateLimited ? 30 * 60 * 1000 : 5 * 60 * 1000;
    try {
      fs.mkdirSync(storeRoot, { recursive: true });
      fs.writeFileSync(syncStateFile, JSON.stringify({
        lastError: message.slice(0, 300),
        lastErrorAt: Date.now(),
        cooldownUntil: Date.now() + cooldownMs
      }, null, 2));
    } catch (_) {}
    if (rateLimited) {
      console.warn("[BaileysStore] WhatsApp rate limit reached; keeping cached group data and pausing full sync for 30 minutes.");
    } else {
      console.warn("[BaileysStore] Full group sync failed; keeping cached group data. Retry cooldown: 5 minutes. " + message);
    }
    return null;
  }
}
module.exports = {
  buildAllStores: buildAllStores,
  updateStore: updateStore,
  loadGroupStore: loadGroupStore,
  getBotAdminFromStore: getBotAdminFromStore,
  getSenderAdminFromStore: getSenderAdminFromStore,
  saveGroupStore: saveGroupStore
};