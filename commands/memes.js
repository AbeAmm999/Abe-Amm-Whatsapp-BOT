const axios = require("axios");
const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");
const REPO_OWNER = "ojoco";
const REPO_NAME = "memes";
const MEMES_FOLDER = "memes";

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
module.exports = async b => {
  const {
    reply: c,
    sock: d,
    msg: e
  } = b;
  await c("⏳ Loading memes please wait ..");
  const f = getBaseDir();
  const g = path.join(f, "memesdata.json");
  try {
    fs.mkdirSync(f, {
      recursive: true
    });
  } catch (h) {}
  if (!fs.existsSync(g)) {
    fs.writeFileSync(g, JSON.stringify([]));
  }
  try {
    const i = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/contents/" + MEMES_FOLDER;
    const {
      data: j
    } = await axios.get(i, {
      timeout: 8000
    });
    const k = j.filter(q => q.type === "file" && /\.(jpg|jpeg|png|gif|webp)$/i.test(q.name));
    if (k.length === 0) {
      return c("❌ No memes found.");
    }
    let l = [];
    try {
      l = JSON.parse(fs.readFileSync(g, "utf8"));
    } catch (r) {}
    let m = k.filter(s => !l.includes(s.name));
    if (m.length < 10) {
      l = [];
      m = k;
    }
    const n = [];
    const o = [...m].sort(() => 0.5 - Math.random());
    for (let t = 0; t < 10 && t < o.length; t++) {
      n.push(o[t]);
    }
    for (const u of n) {
      const v = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/main/" + MEMES_FOLDER +
        "/" + u.name;
      await d.sendMessage(e.key.remoteJid, {
        image: {
          url: v
        }
      });
    }
    const p = n.map(w => w.name);
    l = [...new Set([...l, ...p])];
    fs.writeFileSync(g, JSON.stringify(l, null, 2));
    await c("Memes Delivered Successfully ✅");
  } catch (x) {
    console.error("Memes error:", x);
    await c("❌ Failed to load memes. Please try again later.");
  }
};