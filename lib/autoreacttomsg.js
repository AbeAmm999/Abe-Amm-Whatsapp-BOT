'use strict';

const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");
const DEFAULT_POOL = ["😂", "😭", "❤️", "🥰", "😳", "🙌", "🥲", "😍", "🔥", "💀", "😤", "🙏", "🙄", "🗿", "🙂", "😁",
  "😘", "😏", "🥵", "🫣", "🤗", "👄", "😎", "🥳", "😕", "😋", "😌", "😩", "😒", "🤔", "👍", "🤧", "🤤", "🫠", "🤭",
  "😆", "😅", "🤣", "😊", "😇", "🥹", "😉", "😜", "😝", "😛", "🤑", "😠", "😡", "🤬", "😈", "👿", "💯", "🫶", "👏",
  "🤝", "💪", "🤙", "👌", "✌️", "🤞", "🫰", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞",
  "💓", "💗", "💖", "💘", "💝", "💫", "⭐", "🌟", "✨", "🎉", "🎊", "🏆", "🥇", "🎯", "💥", "💢", "💨", "💦", "🌈", "⚡",
  "🎶", "🎵", "👑", "💎", "🫧", "🧿", "🎀", "🙈", "🙉", "🙊", "🐐", "🦁", "🐯", "🦊", "🦄", "🐉", "🦋", "🌹", "🌺",
  "🌸", "🍀", "🌙", "☀️", "🌊", "🏔️", "🤡", "👻", "☠️", "🥶", "🥴", "🤢", "🥸", "🧐", "🤓", "🎭", "🎲", "🎮", "🏅",
  "🚀", "🛸", "🌍", "🌅", "🌌", "🌃", "🏙️", "🎆", "🎇", "🩷", "🩵", "🩶", "🫀", "🧠", "👀", "💅", "🫦", "🌿", "🍃",
  "🌾", "🍁", "🌻", "🌼", "🌷", "🌱", "🌵", "🎋", "🪴", "🫐", "🍇", "🍓", "🍑", "🥭", "🍍", "🥥", "🍒", "🍌"
];

function getHelperFile() {
  const a = get().baseDir || path.join(__dirname, "..");
  return path.join(a, "data", "autoreacthelper.json");
}
const getPool = () => {
  try {
    const b = getHelperFile();
    if (!fs.existsSync(b)) {
      return DEFAULT_POOL;
    }
    const c = JSON.parse(fs.readFileSync(b, "utf8"));
    if (Array.isArray(c) && c.length) {
      return c;
    } else {
      return DEFAULT_POOL;
    }
  } catch {
    return DEFAULT_POOL;
  }
};
const savePool = d => {
  try {
    const e = getHelperFile();
    const f = path.dirname(e);
    if (!fs.existsSync(f)) {
      fs.mkdirSync(f, {
        recursive: true
      });
    }
    fs.writeFileSync(e, JSON.stringify(d, null, 2));
    return true;
  } catch {
    return false;
  }
};
const resetPool = () => savePool(DEFAULT_POOL);
const inScope = (g, h) => {
  if (!g || g === "off" || g === false) {
    return false;
  }
  if (g === true || g === "all") {
    return true;
  }
  if (g === "groups") {
    return h;
  }
  if (g === "dms") {
    return !h;
  }
  return false;
};
const enforce = (i, j, k, l, m) => {
  if (!inScope(m, l)) {
    return;
  }
  const n = getPool();
  const o = n[Math.floor(Math.random() * n.length)];
  setImmediate(async () => {
    try {
      await i.sendMessage(k, {
        react: {
          text: o,
          key: j.key
        }
      });
    } catch (p) {}
  });
};
module.exports = {
  enforce: enforce,
  getPool: getPool,
  savePool: savePool,
  resetPool: resetPool,
  DEFAULT_POOL: DEFAULT_POOL
};