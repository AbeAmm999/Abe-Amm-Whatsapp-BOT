'use strict';

const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");
const FORBIDDEN = ["emojicmd", "listemojicmd", "clearemojicmd"];

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getDbDir() {
  return path.join(getBaseDir(), "src", "emojis");
}

function getDbFile() {
  return path.join(getDbDir(), "emojiDb.json");
}
const loadDb = () => {
  try {
    const b = getDbFile();
    if (!fs.existsSync(b)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(b, "utf8"));
  } catch (c) {
    return {};
  }
};
const saveDb = d => {
  try {
    const e = getDbDir();
    fs.mkdirSync(e, {
      recursive: true
    });
    fs.writeFileSync(getDbFile(), JSON.stringify(d, null, 2));
  } catch (f) {
    console.error("[EMOJI_CMD] save error:", f.message);
  }
};
const extractEmojiCommand = g => {
  if (!g) {
    return null;
  }
  const h = loadDb();
  const i = Object.keys(h).sort((j, k) => k.length - j.length);
  for (const l of i) {
    if (g.startsWith(l)) {
      const m = g.slice(l.length).trim();
      return {
        emoji: l,
        command: h[l],
        rest: m
      };
    }
  }
  return null;
};
const runEmojiCommand = async (n, o, p, q) => {
  try {
    const r = extractEmojiCommand(p.body || "");
    if (!r) {
      return false;
    }
    const {
      command: s,
      rest: t
    } = r;
    if (!q[s]) {
      return false;
    }
    const u = t ? t.split(/\s+/).filter(Boolean) : [];
    const v = {
      ...p,
      command: s,
      args: u,
      body: s + (t ? " " + t : "")
    };
    await q[s](v);
    return true;
  } catch (w) {
    console.error("[EMOJI_CMD] run error:", w.message);
    return false;
  }
};
module.exports = {
  loadDb: loadDb,
  saveDb: saveDb,
  extractEmojiCommand: extractEmojiCommand,
  runEmojiCommand: runEmojiCommand,
  FORBIDDEN: FORBIDDEN
};