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

function initContactsDb(b) {
  const c = path.join(b, "src");
  if (!fs.existsSync(c)) {
    fs.mkdirSync(c, {
      recursive: true
    });
  }
  const d = path.join(c, "contacts.db");
  const e = path.join(c, "contacts.json");
  let f = null;
  let g = null;
  try {
    const h = require("better-sqlite3");
    g = new h(d);
    g.pragma("journal_mode = WAL");
    g.pragma("synchronous = NORMAL");
    g.exec(
      "\n      CREATE TABLE IF NOT EXISTS contacts (\n        jid TEXT PRIMARY KEY,\n        name TEXT,\n        notify TEXT,\n        verified_name TEXT,\n        status TEXT,\n        is_business INTEGER DEFAULT 0,\n        last_updated INTEGER NOT NULL\n      );\n      CREATE INDEX IF NOT EXISTS idx_contacts_name ON contacts(notify);\n      CREATE INDEX IF NOT EXISTS idx_contacts_verified ON contacts(verified_name);\n    "
      );
    f = "sqlite";
    console.log("[ContactsDB] 🟢 Ready: Using BetterSqlite3 ✅");
    console.log("[ContactsDB] 🍃🍃🍃🍃🍃🍃");
  } catch (i) {
    console.log("[ContactsDB] ❌ BetterSqlite3 compile failed – falling back to disk JSON ✅");
    console.log("[ContactsDB] 📁📁📁📁📁📁");
    f = "json";
    g = createJsonDb(e);
  }
  return g;
}

function getContactsDb() {
  const j = getBaseDir();
  if (!dbInstances.has(j)) {
    dbInstances.set(j, initContactsDb(j));
  }
  return dbInstances.get(j);
}

function createJsonDb(k) {
  let l;
  try {
    if (fs.existsSync(k)) {
      l = JSON.parse(fs.readFileSync(k, "utf8"));
    } else {
      l = {
        contacts: []
      };
    }
  } catch (o) {
    l = {
      contacts: []
    };
  }

  function m() {
    try {
      fs.writeFileSync(k, JSON.stringify(l, null, 2));
    } catch (p) {}
  }
  class n {
    constructor(q) {
      this.sql = q.trim();
    }
    run(...r) {
      const s = this.sql.match(/INSERT\s+INTO\s+contacts\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
      if (s) {
        const t = s[1].split(",").map(y => y.trim());
        const u = r.map(z => z);
        const v = {};
        t.forEach((aa, ab) => {
          v[aa] = u[ab];
        });
        const w = v.jid;
        const x = l.contacts.findIndex(ac => ac.jid === w);
        if (x >= 0) {
          l.contacts[x] = {
            ...l.contacts[x],
            ...v
          };
        } else {
          l.contacts.push(v);
        }
        m();
        return {
          changes: 1
        };
      }
      throw new Error("Unsupported run() SQL: " + this.sql);
    }
    get(...ad) {
      if (this.sql.startsWith("SELECT COUNT(*)")) {
        return {
          count: l.contacts.length
        };
      }
      const ae = this.sql.match(/SELECT\s+\*\s+FROM\s+contacts\s+WHERE\s+(.+)/i);
      if (ae) {
        const af = ae[1].trim();
        const ag = af.match(/jid\s*=\s*\?/);
        if (ag) {
          const ah = ad[0];
          return l.contacts.find(ai => ai.jid === ah) || null;
        }
      }
      throw new Error("Unsupported get() SQL: " + this.sql);
    }
    all() {
      return [];
    }
  }
  return {
    prepare: aj => new n(aj),
    exec: () => {},
    pragma: () => {},
    transaction: ak => {
      return (...al) => {
        ak(...al);
        m();
      };
    }
  };
}
const upsertContact = am => {
  const an = getContactsDb();
  const ao = an.prepare(
    "\n    INSERT INTO contacts (jid, name, notify, verified_name, status, is_business, last_updated)\n    VALUES (?, ?, ?, ?, ?, ?, ?)\n    ON CONFLICT(jid) DO UPDATE SET\n      name = excluded.name,\n      notify = excluded.notify,\n      verified_name = excluded.verified_name,\n      status = excluded.status,\n      is_business = excluded.is_business,\n      last_updated = excluded.last_updated\n  "
    );
  ao.run(am.id, am.name || null, am.notify || null, am.verifiedName || null, am.status || null, am.isBusiness ? 1 : 0,
    Math.floor(Date.now() / 1000));
};
const bulkUpsertContacts = ap => {
  const aq = getContactsDb();
  if (typeof aq.transaction === "function") {
    const ar = aq.prepare(
      "\n      INSERT INTO contacts (jid, name, notify, verified_name, status, is_business, last_updated)\n      VALUES (?, ?, ?, ?, ?, ?, ?)\n      ON CONFLICT(jid) DO UPDATE SET\n        name = excluded.name,\n        notify = excluded.notify,\n        verified_name = excluded.verified_name,\n        status = excluded.status,\n        is_business = excluded.is_business,\n        last_updated = excluded.last_updated\n    "
      );
    const au = aq.transaction(av => {
      for (const aw of av) {
        ar.run(aw.id, aw.name || null, aw.notify || null, aw.verifiedName || null, aw.status || null, aw
          .isBusiness ? 1 : 0, Math.floor(Date.now() / 1000));
      }
    });
    au(ap);
  } else {
    for (const ax of ap) {
      upsertContact(ax);
    }
  }
  return ap.length;
};
const countContacts = () => {
  const ay = getContactsDb();
  const az = ay.prepare("SELECT COUNT(*) as count FROM contacts").get();
  return az.count;
};
const getContact = ba => {
  const bb = getContactsDb();
  return bb.prepare("SELECT * FROM contacts WHERE jid = ?").get(ba) || null;
};
const getAllContacts = () => {
  const bc = getContactsDb();
  try {
    const bd = bc.prepare("SELECT jid FROM contacts").all();
    if (bd && bd.length) {
      return bd;
    }
  } catch (be) {}
  try {
    const bf = path.join(getBaseDir(), "src");
    const bg = path.join(bf, "contacts.json");
    if (fs.existsSync(bg)) {
      const bh = JSON.parse(fs.readFileSync(bg, "utf8"));
      const bi = Array.isArray(bh) ? bh : Array.isArray(bh.contacts) ? bh.contacts : [];
      return bi.map(bj => ({
        jid: bj.jid
      })).filter(bk => bk.jid);
    }
  } catch (bl) {}
  return [];
};
module.exports = {
  getContactsDb: getContactsDb,
  upsertContact: upsertContact,
  bulkUpsertContacts: bulkUpsertContacts,
  countContacts: countContacts,
  getContact: getContact,
  getAllContacts: getAllContacts
};