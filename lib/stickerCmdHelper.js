const fs = require("fs");
const path = require("path");
const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const {
  get
} = require("./configContext");
const COMMANDS_DIR = path.join(__dirname, "..", "commands");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getStickerDir() {
  return path.join(getBaseDir(), "src", "stickers");
}

function getDbFile() {
  return path.join(getStickerDir(), "stickers.json");
}

function ensureStickerDir() {
  const b = getStickerDir();
  fs.mkdirSync(b, {
    recursive: true
  });
  return b;
}
const loadMappings = () => {
  try {
    const c = getDbFile();
    if (!fs.existsSync(c)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(c, "utf8"));
  } catch (d) {
    return {};
  }
};
const saveMappings = e => {
  ensureStickerDir();
  fs.writeFileSync(getDbFile(), JSON.stringify(e, null, 2));
};
const getStickerSha = f => {
  const g = f?.message?.stickerMessage || f?.stickerMessage;
  if (!g?.fileSha256) {
    return null;
  }
  const h = g.fileSha256;
  if (Buffer.isBuffer(h)) {
    return h.toString("base64");
  }
  return String(h);
};
const commandExists = i => {
  return fs.existsSync(path.join(COMMANDS_DIR, i + ".js"));
};
const registerSticker = async (j, k, l) => {
  const m = loadMappings();
  if (!commandExists(l)) {
    return {
      error: "Command *" + l + "* does not exist."
    };
  }
  if (m[l]) {
    return {
      error: "Command *" + l + "* is already mapped to another sticker."
    };
  }
  const n = getStickerSha(k);
  if (!n) {
    return {
      error: "Could not read sticker SHA. Is it a valid sticker?"
    };
  }
  const o = Object.entries(m).find(([r, s]) => s.sha === n);
  if (o) {
    return {
      error: "This sticker is already mapped to *" + o[0] + "*."
    };
  }
  let p;
  try {
    p = await downloadMediaMessage(k, "buffer", {});
  } catch (t) {
    return {
      error: "Failed to download sticker."
    };
  }
  ensureStickerDir();
  const q = n + ".webp";
  fs.writeFileSync(path.join(getStickerDir(), q), p);
  m[l] = {
    sha: n,
    file: q
  };
  saveMappings(m);
  return {
    success: true,
    command: l
  };
};
const removeMapping = u => {
  const v = loadMappings();
  if (v[u]) {
    const w = v[u];
    delete v[u];
    try {
      fs.unlinkSync(path.join(getStickerDir(), w.file));
    } catch (x) {}
    saveMappings(v);
    return true;
  }
  for (const [y, z] of Object.entries(v)) {
    if (z.sha === u) {
      delete v[y];
      try {
        fs.unlinkSync(path.join(getStickerDir(), z.file));
      } catch (aa) {}
      saveMappings(v);
      return true;
    }
  }
  return false;
};
const listMappings = () => {
  const ab = loadMappings();
  return Object.entries(ab).map(([ac, ad]) => ({
    command: ac,
    ...ad
  }));
};
const findCommandBySha = ae => {
  const af = loadMappings();
  for (const [ag, ah] of Object.entries(af)) {
    if (ah.sha === ae) {
      return ag;
    }
  }
  return null;
};
module.exports = {
  getStickerSha: getStickerSha,
  registerSticker: registerSticker,
  removeMapping: removeMapping,
  listMappings: listMappings,
  findCommandBySha: findCommandBySha,
  commandExists: commandExists
};