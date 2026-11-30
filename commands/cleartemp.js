const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
const clearDir = (b, c = null) => {
  try {
    if (!fs.existsSync(b)) {
      return 0;
    }
    const d = fs.readdirSync(b);
    let e = 0;
    for (const f of d) {
      if (c && f === c) {
        continue;
      }
      try {
        const g = path.join(b, f);
        const h = fs.statSync(g);
        if (h.isDirectory()) {
          fs.rmSync(g, {
            recursive: true,
            force: true
          });
        } else {
          fs.unlinkSync(g);
        }
        e++;
      } catch (i) {}
    }
    return e;
  } catch {
    return 0;
  }
};
module.exports = async j => {
  const {
    reply: k,
    isSudo: l
  } = j;
  if (!l) {
    return k("❌ Only sudo/owner can use this command!");
  }
  await k("⏳ *Clearing temp files...*");
  const m = getBaseDir();
  const n = path.join(m, "src");
  const o = m;
  const p = clearDir(path.join(n, "session_media"));
  const q = clearDir(path.join(n, "session_msgs"));
  const r = clearDir(path.join(n, "session_statuses"));
  const s = clearDir(path.join(n, "session_vo"));
  const t = clearDir(o, "creds.json");
  const u = p + q + r + s + t;
  await k("🧹 *CLEAR TEMP*\n✅ *Cleanup Complete!*\n💾 *Media files:* " + p +
    " deleted\n💬 *Message cache:* 📸 *Status cache:* 👁️ *View-once cache:* 🔑 *Session files:* ─────────────────────\n🗑️ *Total:* " +
    q +
    " deleted\n💬 *Message cache:* 📸 *Status cache:* 👁️ *View-once cache:* 🔑 *Session files:* ─────────────────────\n🗑️ *Total:* " +
    r +
    " deleted\n💬 *Message cache:* 📸 *Status cache:* 👁️ *View-once cache:* 🔑 *Session files:* ─────────────────────\n🗑️ *Total:* " +
    s +
    " deleted\n💬 *Message cache:* 📸 *Status cache:* 👁️ *View-once cache:* 🔑 *Session files:* ─────────────────────\n🗑️ *Total:* " +
    t +
    " deleted\n💬 *Message cache:* 📸 *Status cache:* 👁️ *View-once cache:* 🔑 *Session files:* ─────────────────────\n🗑️ *Total:* " +
    u + " files\n_creds.json preserved ✅_\n");
};