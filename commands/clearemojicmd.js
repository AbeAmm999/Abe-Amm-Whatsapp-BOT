'use strict';

const {
  loadDb,
  saveDb
} = require("../lib/emojiCommand");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c
  } = a;
  if (!c) {
    return b("❌ Only owner/sudo!");
  }
  const d = loadDb();
  const e = Object.keys(d).length;
  if (!e) {
    return b("📭 Nothing to clear!");
  }
  for (const f of Object.keys(d)) {
    delete d[f];
  }
  saveDb(d);
  return b("✅ Cleared *" + e + "* emoji command(s)!");
};