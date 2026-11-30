const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getSettingsPath() {
  return path.join(getBaseDir(), "src", "customChats.json");
}

function ensureDir(b) {
  const c = path.dirname(b);
  if (!fs.existsSync(c)) {
    fs.mkdirSync(c, {
      recursive: true
    });
  }
}

function loadCustomChats() {
  try {
    const d = getSettingsPath();
    if (!fs.existsSync(d)) {
      return [];
    }
    return JSON.parse(fs.readFileSync(d, "utf8"));
  } catch (e) {
    return [];
  }
}

function addCustomChat(f) {
  const g = getSettingsPath();
  ensureDir(g);
  const h = loadCustomChats();
  if (!h.includes(f)) {
    h.push(f);
    fs.writeFileSync(g, JSON.stringify(h, null, 2));
    return true;
  }
  return false;
}

function removeCustomChat(i) {
  const j = getSettingsPath();
  const k = loadCustomChats();
  const l = k.indexOf(i);
  if (l !== -1) {
    k.splice(l, 1);
    fs.writeFileSync(j, JSON.stringify(k, null, 2));
    return true;
  }
  return false;
}

function clearCustomChats() {
  const m = getSettingsPath();
  ensureDir(m);
  fs.writeFileSync(m, JSON.stringify([], null, 2));
}
module.exports = {
  loadCustomChats: loadCustomChats,
  addCustomChat: addCustomChat,
  removeCustomChat: removeCustomChat,
  clearCustomChats: clearCustomChats
};