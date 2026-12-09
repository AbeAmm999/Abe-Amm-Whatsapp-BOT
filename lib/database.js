const path = require("path");
const fs = require("fs");
const {
  get
} = require("./configContext");
const dbInstances = new Map();

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function initDbForBaseDir(b) {
  const c = path.join(b, "src");
  if (!fs.existsSync(c)) {
    fs.mkdirSync(c, {
      recursive: true
    });
  }
  const d = path.join(c, "vanguard.db");
  const e = path.join(c, "vanguard.json");
  let f = null;
  let g = null;
  try {
    const h = require("better-sqlite3");
    g = new h(d);
    g.pragma("journal_mode = WAL");
    g.pragma("synchronous = NORMAL");
    g.pragma("cache_size = -16000");
    g.exec(
      "\n      CREATE TABLE IF NOT EXISTS messages (\n        id TEXT PRIMARY KEY,\n        remote_jid TEXT NOT NULL,\n        sender TEXT NOT NULL,\n        push_name TEXT,\n        body TEXT,\n        media_type TEXT,\n        media_path TEXT,\n        caption TEXT,\n        mimetype TEXT,\n        file_name TEXT,\n        ptt INTEGER DEFAULT 0,\n        from_me INTEGER DEFAULT 0,\n        saved_at INTEGER NOT NULL,\n        timestamp INTEGER NOT NULL\n      );\n      CREATE INDEX IF NOT EXISTS idx_messages_jid ON messages(remote_jid);\n      CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender);\n      CREATE INDEX IF NOT EXISTS idx_messages_saved_at ON messages(saved_at);\n\n      CREATE TABLE IF NOT EXISTS view_once (\n        id TEXT PRIMARY KEY,\n        remote_jid TEXT NOT NULL,\n        sender TEXT NOT NULL,\n        push_name TEXT,\n        media_type TEXT,\n        media_path TEXT,\n        mimetype TEXT,\n        file_name TEXT,\n        ptt INTEGER DEFAULT 0,\n        saved_at INTEGER NOT NULL,\n        timestamp INTEGER NOT NULL\n      );\n      CREATE INDEX IF NOT EXISTS idx_view_once_jid ON view_once(remote_jid);\n\n      CREATE TABLE IF NOT EXISTS message_edits (\n        id TEXT PRIMARY KEY,\n        remote_jid TEXT NOT NULL,\n        sender TEXT NOT NULL,\n        original_body TEXT NOT NULL,\n        new_body TEXT NOT NULL,\n        original_timestamp INTEGER,\n        edit_timestamp INTEGER NOT NULL,\n        alert_sent INTEGER DEFAULT 0\n      );\n      CREATE INDEX IF NOT EXISTS idx_edits_jid ON message_edits(remote_jid);\n\n      CREATE TABLE IF NOT EXISTS chat_memory (\n        id TEXT PRIMARY KEY,\n        chat_jid TEXT NOT NULL,\n        user_jid TEXT NOT NULL,\n        sender TEXT NOT NULL,\n        message TEXT NOT NULL,\n        timestamp INTEGER NOT NULL\n      );\n      CREATE INDEX IF NOT EXISTS idx_chat_memory ON chat_memory(chat_jid, user_jid);\n    "
      );
    f = "sqlite";
    console.log("[Database] 🟢 Ready: Using BetterSqlite3 ✅");
    console.log("[Database] 🍃🍃🍃🍃🍃🍃");
  } catch (i) {
    console.error("[Database] BetterSqlite3 could not be loaded; falling back to disk JSON.", {
      code: i?.code || null,
      message: i?.message || String(i)
    });
    console.log("[Database] 📁 JSON fallback active.");
    f = "json";
    g = createJsonDb(e);
  }
  return {
    db: g,
    engine: f
  };
}

function getDbInstance() {
  const j = getBaseDir();
  if (!dbInstances.has(j)) {
    dbInstances.set(j, initDbForBaseDir(j));
  }
  return dbInstances.get(j);
}

function getDb() {
  return getDbInstance().db;
}

function getEngine() {
  return getDbInstance().engine;
}

function createJsonDb(k) {
  const l = ["messages", "view_once", "message_edits", "chat_memory"];
  let m;
  try {
    if (fs.existsSync(k)) {
      m = JSON.parse(fs.readFileSync(k, "utf8"));
    } else {
      m = {};
    }
  } catch (p) {
    m = {};
  }
  for (const q of l) {
    if (!Array.isArray(m[q])) {
      m[q] = [];
    }
  }

  function n() {
    try {
      fs.writeFileSync(k, JSON.stringify(m, null, 2));
    } catch (r) {}
  }
  class o {
    constructor(s) {
      this.sql = s.trim();
    }
    run(...t) {
      const u = this.sql.match(/INSERT\s+OR\s+REPLACE\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
      if (u) {
        const x = u[1];
        const y = u[2].split(",").map(ac => ac.trim());
        const z = t.map(ad => typeof ad === "string" ? ad : ad);
        const aa = {};
        y.forEach((ae, af) => {
          aa[ae] = z[af];
        });
        if (!m[x]) {
          m[x] = [];
        }
        const ab = m[x].findIndex(ag => ag.id === aa.id);
        if (ab >= 0) {
          m[x][ab] = aa;
        } else {
          m[x].push(aa);
        }
        n();
        return {
          changes: 1
        };
      }
      const v = this.sql.match(/DELETE\s+FROM\s+(\w+)\s+WHERE\s+id\s*=\s*\?/i);
      if (v) {
        const ah = v[1];
        const ai = t[0];
        if (!m[ah]) {
          return {
            changes: 0
          };
        }
        const aj = m[ah].length;
        m[ah] = m[ah].filter(ak => ak.id != ai);
        n();
        return {
          changes: aj - m[ah].length
        };
      }
      const w = this.sql.match(/DELETE\s+FROM\s+(\w+)\s+WHERE\s+(.+)/i);
      if (w) {
        const al = w[1];
        const am = w[2].replace(/\s+/g, " ").trim();
        const an = am.match(/^(\w+)\s*<\s*\?$/);
        if (an) {
          const ao = an[1];
          const ap = t[0];
          if (!m[al]) {
            m[al] = [];
          }
          const aq = m[al].length;
          m[al] = m[al].filter(ar => ar[ao] >= ap);
          n();
          return {
            changes: aq - m[al].length
          };
        }
      }
      throw new Error("Unsupported run() SQL: " + this.sql);
    }
    get(...au) {
      const av = this.sql.match(/SELECT\s+\*\s+FROM\s+(\w+)\s+WHERE\s+(.+)/i);
      if (av) {
        const aw = av[1];
        const ax = av[2].replace(/\s+/g, " ").trim();
        if (!m[aw]) {
          return null;
        }
        const ay = ax.match(/^id\s*=\s*\?$/);
        if (ay) {
          const az = au[0];
          return m[aw].find(ba => ba.id === az) || null;
        }
      }
      if (this.sql.startsWith("SELECT COUNT(*)")) {
        const bb = this.sql.match(/FROM\s+(\w+)/i);
        if (bb) {
          const bc = bb[1];
          return {
            count: (m[bc] || []).length
          };
        }
      }
      throw new Error("Unsupported get() SQL: " + this.sql);
    }
    all(...bd) {
      const be = this.sql.match(
        /SELECT\s+(.+)\s+FROM\s+(\w+)\s*(WHERE\s+(.+?)\s*)?(ORDER\s+BY\s+(.+))?\s*(LIMIT\s+(\d+))?\s*$/i);
      if (!be) {
        throw new Error("Unsupported all() SQL: " + this.sql);
      }
      const bf = be[1] === "*" ? null : be[1].split(",").map(bl => bl.trim());
      const bg = be[2];
      if (!m[bg]) {
        m[bg] = [];
      }
      let bh = m[bg].slice();
      const bi = be[4] ? be[4].trim() : null;
      if (bi) {
        const bm = bi.split(/\s+AND\s+/i).map(bn => bn.trim());
        bh = bh.filter(bo => {
          return bm.every(bp => {
            const bq = bp.split(/\s+/);
            if (bq.length === 3 && bq[1] === "=") {
              const br = bq[0];
              const bs = bq[2].startsWith("?") ? bd.shift() : bq[2].replace(/'/g, "");
              return bo[br] == bs;
            }
            if (bq.length === 3 && bq[1] === "<") {
              const bt = bq[0];
              const bu = bq[2].startsWith("?") ? bd.shift() : bq[2];
              return bo[bt] < bu;
            }
            return true;
          });
        });
      }
      const bj = be[6] ? be[6].trim() : null;
      if (bj) {
        const [bv, bw] = bj.split(/\s+/);
        const bx = bw?.toUpperCase() === "DESC" ? -1 : 1;
        bh.sort((by, bz) => by[bv] < bz[bv] ? -bx : by[bv] > bz[bv] ? bx : 0);
      }
      const bk = be[8] ? parseInt(be[8]) : null;
      if (bk) {
        bh = bh.slice(0, bk);
      }
      if (bf) {
        return bh.map(ca => {
          const cb = {};
          bf.forEach(cc => cb[cc] = ca[cc]);
          return cb;
        });
      }
      return bh;
    }
  }
  return {
    prepare: cd => new o(cd),
    exec: () => {},
    pragma: () => {}
  };
}
module.exports = {
  getDb: getDb,
  getEngine: getEngine,
  get engine() {
    return getEngine();
  }
};