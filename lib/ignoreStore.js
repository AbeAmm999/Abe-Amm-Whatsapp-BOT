const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");

function getBaseDir() {
  const a = get();
  if (!a || !a.baseDir) {
    return path.join(__dirname, "..");
  }
  return a.baseDir;
}

function getFile() {
  const b = getBaseDir();
  const c = path.join(b, "data");
  if (!fs.existsSync(c)) {
    fs.mkdirSync(c, {
      recursive: true
    });
  }
  return path.join(c, "ignorelist.json");
}
const getIgnoreList = () => {
  try {
    const d = getFile();
    if (!fs.existsSync(d)) {
      return [];
    }
    const e = JSON.parse(fs.readFileSync(d, "utf8"));
    if (Array.isArray(e)) {
      return e;
    } else {
      return [];
    }
  } catch {
    return [];
  }
};
const saveIgnoreList = f => {
  try {
    const g = getFile();
    fs.mkdirSync(path.dirname(g), {
      recursive: true
    });
    fs.writeFileSync(g, JSON.stringify(f, null, 2));
    return true;
  } catch {
    return false;
  }
};
const addIgnore = h => {
  const i = getIgnoreList();
  if (i.includes(h)) {
    return false;
  }
  i.push(h);
  saveIgnoreList(i);
  return true;
};
const removeIgnore = j => {
  const k = getIgnoreList();
  const l = k.filter(m => m !== j);
  if (l.length === k.length) {
    return false;
  }
  saveIgnoreList(l);
  return true;
};
const clearIgnore = () => {
  saveIgnoreList([]);
};
const isIgnored = n => {
  return getIgnoreList().includes(n);
};
module.exports = {
  getIgnoreList: getIgnoreList,
  saveIgnoreList: saveIgnoreList,
  addIgnore: addIgnore,
  removeIgnore: removeIgnore,
  clearIgnore: clearIgnore,
  isIgnored: isIgnored
};