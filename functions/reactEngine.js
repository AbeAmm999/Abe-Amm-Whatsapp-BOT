'use strict';

const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");
const emojiBlob = require("../lib/emojiBlob.json");
const VALID_EMOJIS = new Set(emojiBlob);

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getFilePath() {
  return path.join(getBaseDir(), "data", "autoreact.json");
}

function defaultState() {
  return {
    mode: "off",
    customChats: [],
    globalEmojis: [],
    chatEmojis: {}
  };
}

function loadState() {
  try {
    const b = getFilePath();
    if (!fs.existsSync(b)) {
      return defaultState();
    }
    const c = JSON.parse(fs.readFileSync(b, "utf8"));
    return {
      ...defaultState(),
      ...c,
      customChats: Array.isArray(c.customChats) ? c.customChats : [],
      globalEmojis: Array.isArray(c.globalEmojis) ? c.globalEmojis : [],
      chatEmojis: c.chatEmojis && typeof c.chatEmojis === "object" ? c.chatEmojis : {}
    };
  } catch (d) {
    return defaultState();
  }
}

function saveState(e) {
  try {
    const f = getFilePath();
    fs.mkdirSync(path.dirname(f), {
      recursive: true
    });
    fs.writeFileSync(f, JSON.stringify(e, null, 2));
    return true;
  } catch (g) {
    return false;
  }
}

function validateEmojis(h) {
  const i = [];
  const j = [];
  for (const k of h) {
    if (VALID_EMOJIS.has(k)) {
      i.push(k);
    } else {
      j.push(k);
    }
  }
  return {
    valid: i,
    invalid: j
  };
}

function extractEmojis(l) {
  if (!l || typeof l !== "string") {
    return [];
  }
  const m = [];
  try {
    const n = new Intl.Segmenter(undefined, {
      granularity: "grapheme"
    });
    for (const o of n.segment(l.trim())) {
      const p = o.segment;
      if (/\p{Emoji_Presentation}/u.test(p) || /\p{Extended_Pictographic}/u.test(p)) {
        m.push(p);
      }
    }
  } catch (q) {
    m.push(...l.trim().split(/\s+/).filter(r => /\p{Extended_Pictographic}/u.test(r)));
  }
  return [...new Set(m)];
}
module.exports = {
  getState: loadState,
  saveState: saveState,
  setMode(s) {
    const t = loadState();
    t.mode = s;
    saveState(t);
  },
  addCustomChat(u) {
    const v = loadState();
    if (!v.customChats.includes(u)) {
      v.customChats.push(u);
      saveState(v);
      return true;
    }
    return false;
  },
  removeCustomChat(w) {
    const x = loadState();
    const y = x.customChats.indexOf(w);
    if (y !== -1) {
      x.customChats.splice(y, 1);
      delete x.chatEmojis[w];
      saveState(x);
      return true;
    }
    return false;
  },
  listCustomChats() {
    return loadState().customChats;
  },
  clearCustomChats() {
    const z = loadState();
    z.customChats = [];
    z.chatEmojis = {};
    saveState(z);
  },
  setGlobalEmojis(aa) {
    const ab = loadState();
    ab.globalEmojis = aa;
    saveState(ab);
  },
  setChatEmojis(ac, ad) {
    const ae = loadState();
    if (!ae.customChats.includes(ac)) {
      return false;
    }
    ae.chatEmojis[ac] = ad;
    saveState(ae);
    return true;
  },
  resetChatEmojis() {
    const af = loadState();
    af.chatEmojis = {};
    saveState(af);
  },
  validateEmojis: validateEmojis,
  extractEmojis: extractEmojis,
  shouldReact(ag, ah) {
    const ai = loadState();
    if (ai.customChats.includes(ag)) {
      return true;
    }
    if (ai.mode === "off") {
      return false;
    }
    if (ai.mode === "groups") {
      return ah;
    }
    if (ai.mode === "dms") {
      return !ah;
    }
    if (ai.mode === "all") {
      return true;
    }
    return false;
  },
  pickEmoji(aj, ak) {
    const al = loadState();
    if (al.customChats.includes(aj)) {
      const an = al.chatEmojis[aj] && al.chatEmojis[aj].length > 0 ? al.chatEmojis[aj] : al.globalEmojis.length > 0 ?
        al.globalEmojis : Array.from(VALID_EMOJIS);
      return an[Math.floor(Math.random() * an.length)] || null;
    }
    if (al.mode === "off") {
      return null;
    }
    if (al.mode === "groups" && !ak) {
      return null;
    }
    if (al.mode === "dms" && ak) {
      return null;
    }
    const am = al.globalEmojis.length > 0 ? al.globalEmojis : Array.from(VALID_EMOJIS);
    return am[Math.floor(Math.random() * am.length)] || null;
  }
};