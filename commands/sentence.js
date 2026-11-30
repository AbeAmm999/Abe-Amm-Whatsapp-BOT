const fs = require("fs").promises;
const path = require("path");
module.exports = async a => {
  const {
    reply: b,
    isOwner: c,
    isSudo: d
  } = a;
  if (!c && !d) {
    return;
  }
  try {
    const e = path.join(process.cwd(), "commands");
    const f = await fs.readdir(e);
    const g = f.filter(l => l.endsWith(".js"));
    const h = [...g].map(m => m.replace(".js", "")).sort((n, o) => n.localeCompare(o)).join(", ");
    const i = await Promise.all(g.map(async p => {
      const q = await fs.stat(path.join(e, p));
      return {
        name: p.replace(".js", ""),
        mtime: q.mtime.getTime()
      };
    }));
    const j = i.sort((r, s) => s.mtime - r.mtime).map(t => t.name).join(", ");
    const k = "Alphabetical order\n" + h + "\nLatest\n" + j;
    await b(k);
  } catch (u) {
    console.error("Sentence Error:", u);
    await b("Error: " + u.message);
  }
};