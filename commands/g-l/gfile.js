const fs = require("fs").promises;
const path = require("path");
const exists = async a => {
  try {
    await fs.access(a);
    return true;
  } catch {
    return false;
  }
};
const isDirectory = async b => {
  try {
    return (await fs.stat(b)).isDirectory();
  } catch {
    return false;
  }
};
async function findFileRecursively(c, d) {
  const e = await fs.readdir(c, {
    withFileTypes: true
  });
  for (const f of e) {
    const g = path.join(c, f.name);
    if (f.isDirectory()) {
      if (["node_modules", ".git", "temp", ".npm"].includes(f.name)) {
        continue;
      }
      const h = await findFileRecursively(g, d);
      if (h) {
        return h;
      }
    } else if (f.name.toLowerCase() === d.toLowerCase()) {
      return g;
    }
  }
  return null;
}
async function findFilesByBaseName(i, j, k = ["js", "json", "txt"]) {
  const l = [];
  const m = async n => {
    let o;
    try {
      o = await fs.readdir(n, {
        withFileTypes: true
      });
    } catch {
      return;
    }
    for (const p of o) {
      const q = path.join(n, p.name);
      if (p.isDirectory()) {
        if (["node_modules", ".git", "temp", ".npm"].includes(p.name)) {
          continue;
        }
        await m(q);
      } else {
        const r = path.parse(p.name);
        if (r.name.toLowerCase() === j.toLowerCase() && k.includes(r.ext.replace(".", "").toLowerCase())) {
          l.push(q);
        }
      }
    }
  };
  await m(i);
  return l;
}
module.exports = async s => {
  const {
    sock: t,
    jid: u,
    msg: v,
    args: w,
    isOwner: x,
    isSudo: y,
    reply: z,
    prefix: aa,
    command: ab,
    isMaster: ac
  } = s;
  if (!ac) {
    return z("❌ *Master Bot Only:* This command is restricted to the master bot.");
  }
  if (!x && !y) {
    return z("❌ *Access Denied:* Unauthorised File Access.");
  }
  const ad = w[0]?.trim();
  if (!ad) {
    return z("*📂 VANGUARD FILE EXTRACTOR*\n" + ("Usage: `" + aa + ab + " <filename|path>`\n") + "Examples:\n" + (
      "  `" + aa + ab + " config`   (tries config.js, config.json, config.txt)\n") + ("  `" + aa + ab +
      " data/config`   (same, with path)"));
  }
  await z("⚡ *Locating and extracting* `" + ad + "`...");
  try {
    const ae = Date.now();
    let af = [];
    if (ad.includes("/")) {
      const ah = path.resolve(process.cwd(), ad);
      if ((await exists(ah)) && !(await isDirectory(ah))) {
        af.push(ah);
      } else {
        for (const ai of ["js", "json", "txt"]) {
          const aj = ah + "." + ai;
          if ((await exists(aj)) && !(await isDirectory(aj))) {
            af.push(aj);
          }
        }
      }
    } else {
      const ak = await findFileRecursively(process.cwd(), ad);
      if (ak) {
        af.push(ak);
      }
      if (af.length === 0) {
        af = await findFilesByBaseName(process.cwd(), ad, ["js", "json", "txt"]);
      }
    }
    const ag = ((Date.now() - ae) / 1000).toFixed(2);
    if (af.length === 0) {
      return z("❌ *Search Failed:* File `" + ad + "` not found (tried .js, .json, .txt).");
    }
    if (af.length > 2) {
      const al = af.map(am => path.relative(process.cwd(), am)).join("\n  ");
      return z("📂 *Multiple files found for* `" + ad + "`:\n\n" + ("  " + al + "\n\n") +
        "_Use a more specific name or path to extract just one._");
    }
    for (const an of af) {
      const ao = await fs.stat(an);
      const ap = (ao.size / 1024).toFixed(2);
      const aq = path.relative(process.cwd(), an);
      const ar = path.extname(an).toLowerCase();
      let au = "application/octet-stream";
      if (ar === ".js") {
        au = "application/javascript";
      } else if (ar === ".json") {
        au = "application/json";
      } else if (ar === ".txt") {
        au = "text/plain";
      }
      const av = "\n🚀 *VANGUARD FILE DISPATCH*\n\n" + ("📍 *Path:* " + aq + "\n") + ("⚡ *Scan:* " + ag + "s\n") + (
        "📊 *Size:* " + ap + " KB\n\n") + "> _Source: Vanguard MD Core_";
      await t.sendMessage(u, {
        document: {
          url: an
        },
        fileName: path.basename(an),
        mimetype: au,
        caption: av
      }, {
        quoted: v
      });
    }
  } catch (aw) {
    console.error("GFile Error:", aw);
    await z("❌ *Extraction Error:* " + aw.message);
  }
};