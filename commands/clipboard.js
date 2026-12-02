const fs = require("fs");
const path = require("path");
const CLIPBOARD_DIR = path.join(__dirname, "..", "data", "clipboard");
const PIN_FILE = path.join(CLIPBOARD_DIR, "pin.json");
if (!fs.existsSync(CLIPBOARD_DIR)) {
  fs.mkdirSync(CLIPBOARD_DIR, {
    recursive: true
  });
}
const getNextId = () => {
  try {
    const a = fs.readdirSync(CLIPBOARD_DIR).filter(b => b.endsWith(".json") && !b.includes("pin")).map(c => parseInt(c
      .replace(".json", ""))).filter(d => !isNaN(d));
    if (a.length > 0) {
      return Math.max(...a) + 1;
    } else {
      return 1;
    }
  } catch {
    return 1;
  }
};
const getAllClips = () => {
  try {
    return fs.readdirSync(CLIPBOARD_DIR).filter(e => e.endsWith(".json") && !e.includes("pin")).map(f => {
      const g = parseInt(f.replace(".json", ""));
      const h = JSON.parse(fs.readFileSync(path.join(CLIPBOARD_DIR, f), "utf8"));
      return {
        num: g,
        content: h.text || h
      };
    }).sort((i, j) => i.num - j.num);
  } catch {
    return [];
  }
};
module.exports = async k => {
  const {
    sock: l,
    msg: m,
    jid: n,
    reply: o,
    args: p,
    isOwner: q,
    isSudo: r
  } = k;
  if (!q && !r) {
    return o("❌ This command is reserved for Owner and Sudo users only.");
  }
  const s = p[0]?.toLowerCase();
  if (!s) {
    return o(
      "*📋 Clipboard Commands*\n`clipboard add <text>` - Save text (auto-numbered)\n`clipboard del <num>` - Delete specific clip\n`clipboard view <num>` - Show clip content (copy-friendly)\n`clipboard list` - Show all clips (first 15 chars)\n`clipboard pin <num>` - Pin a clip for quick access\n`clipboard pv` - View pinned clip\n`clipboard clear` - Delete all clips\n_Example: `clipboard add Meeting at 5pm`_"
      );
  }
  if (s === "add") {
    const t = p.slice(1).join(" ");
    if (!t) {
      return o("❌ Provide text to save.\nExample: `clipboard add Hello World`");
    }
    const u = getNextId();
    const v = path.join(CLIPBOARD_DIR, u + ".json");
    fs.writeFileSync(v, JSON.stringify({
      text: t,
      savedAt: new Date().toISOString()
    }));
    return o("✅ Added: Successfully \nCode Number is " + u);
  }
  if (s === "del" || s === "delete") {
    const w = parseInt(p[1]);
    if (!w || isNaN(w)) {
      return o("❌ Provide a valid number.\nExample: `clipboard del 3`");
    }
    const x = path.join(CLIPBOARD_DIR, w + ".json");
    if (!fs.existsSync(x)) {
      return o("❌ No clip found with number " + w);
    }
    fs.unlinkSync(x);
    return o("✅ Deleted clip " + w);
  }
  if (s === "view" || s === "show") {
    const y = parseInt(p[1]);
    if (!y || isNaN(y)) {
      return o("❌ Provide a valid number.\nExample: `clipboard view 3`");
    }
    const z = path.join(CLIPBOARD_DIR, y + ".json");
    if (!fs.existsSync(z)) {
      return o("❌ No clip found with number " + y);
    }
    const aa = JSON.parse(fs.readFileSync(z, "utf8"));
    await o(aa.text || aa);
    return o("✅ Delivered");
  }
  if (s === "list" || s === "ls") {
    const ab = getAllClips();
    if (ab.length === 0) {
      return o("📋 Clipboard is empty.\nAdd something with `clipboard add <text>`");
    }
    let ac = ab.map(ae => {
      const af = ae.content.length > 15 ? ae.content.substring(0, 15) + "..." : ae.content;
      return ae.num + ". " + af;
    });
    const ad = ac.join("\n");
    if (ad.length > 3500) {
      const ag = [];
      let ah = "";
      for (const ai of ac) {
        if ((ah + ai + "\n").length > 3500) {
          ag.push(ah);
          ah = ai + "\n";
        } else {
          ah += ai + "\n";
        }
      }
      if (ah) {
        ag.push(ah);
      }
      for (let aj = 0; aj < ag.length; aj++) {
        await o("📋 Clipboard (" + (aj + 1) + "/" + ag.length + "):\n" + ag[aj]);
      }
      return;
    }
    return o("📋 Saved Clips:\n" + ad + "\n_View with: clipboard view <number>_");
  }
  if (s === "pin") {
    const ak = parseInt(p[1]);
    if (!ak || isNaN(ak)) {
      return o("❌ Provide a valid number to pin.\nExample: `clipboard pin 3`");
    }
    const al = path.join(CLIPBOARD_DIR, ak + ".json");
    if (!fs.existsSync(al)) {
      return o("❌ No clip found with number " + ak);
    }
    fs.writeFileSync(PIN_FILE, JSON.stringify({
      pinned: ak
    }));
    return o("📌 Pinned clip " + ak + ". Use `clipboard pv` to view it anytime.");
  }
  if (s === "pv" || s === "pinview") {
    if (!fs.existsSync(PIN_FILE)) {
      return o("❌ No clip pinned yet.\nPin one with `clipboard pin <num>`");
    }
    const am = JSON.parse(fs.readFileSync(PIN_FILE, "utf8"));
    const an = path.join(CLIPBOARD_DIR, am.pinned + ".json");
    if (!fs.existsSync(an)) {
      return o("❌ Pinned clip " + am.pinned + " no longer exists.");
    }
    const ao = JSON.parse(fs.readFileSync(an, "utf8"));
    await o(ao.text || ao);
    return o("✅ Delivered");
  }
  if (s === "clear" || s === "clr") {
    try {
      const ap = fs.readdirSync(CLIPBOARD_DIR).filter(aq => aq.endsWith(".json"));
      if (ap.length === 0) {
        return o("📋 Clipboard is already empty.");
      }
      for (const ar of ap) {
        fs.unlinkSync(path.join(CLIPBOARD_DIR, ar));
      }
      return o("🗑️ Clipboard cleared. All clips deleted.");
    } catch (au) {
      return o("❌ Error clearing clipboard: " + au.message);
    }
  }
  return o("❌ Unknown action. Use `clipboard` alone to see available commands.");
};