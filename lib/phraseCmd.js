const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");
const FORBIDDEN = ["phrasecommand", "dev", "pcommand"];
const VALID_PHRASE = /^[A-Za-z]{1,10}$/;

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getDbDir() {
  return path.join(getBaseDir(), "src", "phrases");
}

function getDbFile() {
  return path.join(getDbDir(), "phraseDb.json");
}

function isValidPhrase(b) {
  return typeof b === "string" && VALID_PHRASE.test(b);
}

function loadDb() {
  try {
    const c = getDbFile();
    if (!fs.existsSync(c)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(c, "utf8"));
  } catch (d) {
    return {};
  }
}

function saveDb(e) {
  try {
    const f = getDbDir();
    fs.mkdirSync(f, {
      recursive: true
    });
    fs.writeFileSync(getDbFile(), JSON.stringify(e, null, 2));
  } catch (g) {
    console.error("[PHRASE_CMD] save error:", g.message);
  }
}

function addPhrase(h, i) {
  if (!isValidPhrase(h)) {
    return {
      error: "Phrase must be 1‑10 letters (A‑Z, a‑z) only. No numbers, symbols, or fancy fonts."
    };
  }
  const j = h.toLowerCase();
  const k = loadDb();
  if (k[j]) {
    return {
      error: "Phrase already mapped (" + k[j].original + " → " + k[j].command + ")."
    };
  }
  if (Object.values(k).some(l => l.command === i)) {
    return {
      error: "Command already taken by another phrase."
    };
  }
  k[j] = {
    original: h,
    command: i
  };
  saveDb(k);
  return {
    success: true,
    original: h,
    command: i
  };
}

function delPhrase(m) {
  const n = loadDb();
  const o = m.toLowerCase();
  if (n[o]) {
    delete n[o];
    saveDb(n);
    return true;
  }
  return false;
}

function listPhrases() {
  const p = loadDb();
  return Object.entries(p).map(([q, r]) => ({
    original: r.original,
    command: r.command,
    norm: q
  }));
}

function clearPhrases() {
  saveDb({});
  return true;
}

function getPhraseCommand(s) {
  const t = loadDb();
  return t[s]?.command || null;
}
module.exports = {
  isValidPhrase: isValidPhrase,
  addPhrase: addPhrase,
  delPhrase: delPhrase,
  listPhrases: listPhrases,
  clearPhrases: clearPhrases,
  getPhraseCommand: getPhraseCommand,
  FORBIDDEN: FORBIDDEN
};