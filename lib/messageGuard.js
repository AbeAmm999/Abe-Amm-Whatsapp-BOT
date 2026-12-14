const fs = require("fs");
const path = require("path");
const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const logger = require("./logger");
const config = require("../config");
const defaults = require("../defaults");
const {
  getDb
} = require("./database");
const MEDIA_DIR = path.join(__dirname, "..", "src", "session_media");
const MEDIA_MAX_AGE_MS = 86400000;
const MSG_MAX_AGE_MS = 86400000;
const VO_MAX_AGE_MS = 86400000;
if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, {
    recursive: true
  });
}
const extractBody = a => {
  const b = a.message;
  if (!b) {
    return "";
  }
  return b.conversation || b.extendedTextMessage?.text || b.imageMessage?.caption || b.videoMessage?.caption || b
    .documentMessage?.caption || "";
};
const getMediaType = c => {
  const d = c.message;
  if (!d) {
    return null;
  }
  if (d.imageMessage) {
    return "image";
  }
  if (d.videoMessage) {
    return "video";
  }
  if (d.audioMessage) {
    return "audio";
  }
  if (d.documentMessage) {
    return "document";
  }
  if (d.stickerMessage) {
    return "sticker";
  }
  return null;
};
const getDocumentInfo = e => {
  const f = e.message?.documentMessage;
  if (!f) {
    return {
      ext: ".bin",
      mimetype: "application/octet-stream",
      filename: null
    };
  }
  const g = {
    "application/pdf": ".pdf",
    "application/zip": ".zip",
    "application/x-zip-compressed": ".zip",
    "application/vnd.rar": ".rar",
    "application/x-rar-compressed": ".rar",
    "application/x-7z-compressed": ".7z",
    "application/x-tar": ".tar",
    "application/gzip": ".gz",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
    "application/vnd.ms-powerpoint": ".ppt",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
    "text/plain": ".txt",
    "text/csv": ".csv",
    "text/html": ".html",
    "application/json": ".json",
    "application/javascript": ".js",
    "application/xml": ".xml",
    "application/epub+zip": ".epub",
    "application/vnd.android.package-archive": ".apk",
    "application/x-msdownload": ".exe",
    "application/x-sh": ".sh",
    "image/svg+xml": ".svg"
  };
  const h = g[f.mimetype] || f.fileName?.match(/\.[^.]+$/)?.[0] || ".bin";
  return {
    ext: h,
    mimetype: f.mimetype || "application/octet-stream",
    filename: f.fileName || null
  };
};
const getAudioInfo = i => {
  const j = i.message?.audioMessage;
  if (!j) {
    return {
      ext: ".ogg",
      mimetype: "audio/ogg; codecs=opus",
      ptt: false
    };
  }
  return {
    ext: j.ptt ? ".ogg" : ".mp3",
    mimetype: j.mimetype || (j.ptt ? "audio/ogg; codecs=opus" : "audio/mpeg"),
    ptt: j.ptt ?? false
  };
};
const getMediaExt = (k, l) => {
  switch (k) {
    case "image":
      return ".jpg";
    case "video":
      return ".mp4";
    case "sticker":
      return ".webp";
    case "audio":
      return getAudioInfo(l).ext;
    case "document":
      return getDocumentInfo(l).ext;
    default:
      return ".bin";
  }
};
const healDiskSpace = () => {
  const m = (100 + Math.random() * 100) * 1024 * 1024;
  let n = 0;
  try {
    const o = [];
    if (fs.existsSync(MEDIA_DIR)) {
      for (const p of fs.readdirSync(MEDIA_DIR)) {
        const q = path.join(MEDIA_DIR, p);
        try {
          const r = fs.statSync(q);
          if (r.isFile()) {
            o.push({
              path: q,
              size: r.size,
              mtime: r.mtimeMs
            });
          }
        } catch (s) {}
      }
    }
    o.sort((t, u) => t.mtime - u.mtime);
    for (const v of o) {
      if (n >= m) {
        break;
      }
      try {
        fs.unlinkSync(v.path);
        n += v.size;
      } catch (w) {}
    }
    if (n > 0) {
      logger.warn("🩹 Freed " + (n / 1024 / 1024).toFixed(1) + "MB");
    }
  } catch (x) {
    logger.error("Heal error: " + x.message);
  }
  return n;
};
const hasUsableMediaKey = message => {
  // Baileys may wrap media inside ephemeral/view-once message containers.
  // Walk the message tree instead of checking only the outermost object.
  const seen = new Set();
  const queue = [message?.message || message];
  let checked = 0;
  while (queue.length && checked++ < 40) {
    const content = queue.shift();
    if (!content || typeof content !== "object" || seen.has(content)) continue;
    seen.add(content);

    for (const type of ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"]) {
      const media = content[type];
      if (!media) continue;
      const key = media.mediaKey;
      if ((Buffer.isBuffer(key) || ArrayBuffer.isView(key)) && key.byteLength > 0) return true;
      if (key instanceof ArrayBuffer && key.byteLength > 0) return true;
    }

    for (const name of ["ephemeralMessage", "viewOnceMessage", "viewOnceMessageV2",
      "viewOnceMessageV2Extension", "documentWithCaptionMessage", "editedMessage"]) {
      const nested = content[name]?.message;
      if (nested && typeof nested === "object") queue.push(nested);
    }
  }
  return false;
};
const downloadAndSaveMedia = async (y, z) => {
  let aa = 0;
  while (aa < 2) {
    try {
      const ab = getMediaType(y);
      if (!ab) {
        return null;
      }
      // Some WhatsApp event payloads contain media metadata but no decryption key.
      // Skip auto-saving those payloads instead of throwing Baileys' empty-media-key error.
      if (!hasUsableMediaKey(y)) {
        return null;
      }
      const ac = getMediaExt(ab, y);
      const ad = path.join(MEDIA_DIR, "" + z + ac);
      if (fs.existsSync(ad)) {
        return ad;
      }
      const ae = await downloadMediaMessage(y, "buffer", {}, {
        logger: pino({
          level: "silent"
        })
      });
      if (!ae || !ae.length) {
        return null;
      }
      fs.writeFileSync(ad, ae);
      return ad;
    } catch (af) {
      aa++;
      if (af.code === "ENOSPC" || af.message && af.message.includes("no space left")) {
        healDiskSpace();
        continue;
      }
      logger.error("Media download failed: " + af.message);
      return null;
    }
  }
  return null;
};
const saveMessage = async (ag, ah, ai) => {
  const aj = getDb();
  const ak = ag.key.id;
  if (!ak) {
    return;
  }
  const al = (ag.messageTimestamp || Math.floor(Date.now() / 1000)) * 1000;
  const am = extractBody(ag);
  const an = getMediaType(ag);
  let ao = null;
  if (an && (config.antidelete ?? defaults.antidelete)) {
    ao = await downloadAndSaveMedia(ag, ak);
  }
  let ap = null;
  let aq = null;
  let ar = 0;
  if (an === "document") {
    const av = getDocumentInfo(ag);
    ap = av.mimetype;
    aq = av.filename;
  }
  if (an === "audio") {
    const aw = getAudioInfo(ag);
    ap = aw.mimetype;
    ar = aw.ptt ? 1 : 0;
  }
  const au = aj.prepare(
    "\n    INSERT OR REPLACE INTO messages\n      (id, remote_jid, sender, push_name, body, media_type, media_path, caption,\n       mimetype, file_name, ptt, from_me, saved_at, timestamp)\n    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\n  "
    );
  au.run(ak, ai, ah, ag.pushName || null, am, an, ao, am || null, ap, aq, ar, ag.key.fromMe ? 1 : 0, Date.now(),
  al);
};
saveMessage.getStored = ax => {
  const ay = getDb();
  const az = ay.prepare("SELECT * FROM messages WHERE id = ?").get(ax);
  if (!az) {
    return null;
  }
  return {
    id: az.id,
    sender: az.sender,
    jid: az.remote_jid,
    pushName: az.push_name,
    body: az.body,
    mediaType: az.media_type,
    mediaPath: az.media_path,
    mimetype: az.mimetype,
    fileName: az.file_name,
    ptt: az.ptt,
    caption: az.caption,
    fromMe: !!az.from_me,
    timestamp: az.timestamp,
    savedAt: az.saved_at
  };
};
const getStoredMessages = ba => {
  const bb = getDb();
  const bc = bb.prepare("SELECT * FROM messages WHERE remote_jid = ? ORDER BY timestamp ASC").all(ba);
  return bc.map(bd => ({
    id: bd.id,
    sender: bd.sender,
    jid: bd.remote_jid,
    pushName: bd.push_name,
    body: bd.body,
    mediaType: bd.media_type,
    mediaPath: bd.media_path,
    mimetype: bd.mimetype,
    fileName: bd.file_name,
    ptt: bd.ptt,
    caption: bd.caption,
    fromMe: !!bd.from_me,
    timestamp: bd.timestamp,
    savedAt: bd.saved_at
  }));
};
const saveViewOnce = async (be, bf, bg) => {
  const bh = getDb();
  const bi = be.key.id;
  const bj = be.message;
  const bk = bj?.viewOnceMessage?.message || bj?.viewOnceMessageV2?.message || bj?.viewOnceMessageV2Extension
    ?.message || null;
  if (!bk) {
    return;
  }
  const bl = {
    message: bk,
    key: be.key
  };
  const bm = getMediaType(bl);
  let bn = null;
  let bo = null;
  let bp = null;
  let bq = 0;
  if (bm) {
    bn = await downloadAndSaveMedia(bl, "vo_" + bi);
    if (bm === "document") {
      const bs = getDocumentInfo(bl);
      bo = bs.mimetype;
      bp = bs.filename;
    }
    if (bm === "audio") {
      const bt = getAudioInfo(bl);
      bo = bt.mimetype;
      bq = bt.ptt ? 1 : 0;
    }
  }
  const br = bh.prepare(
    "\n    INSERT OR REPLACE INTO view_once\n      (id, remote_jid, sender, push_name, media_type, media_path,\n       mimetype, file_name, ptt, saved_at, timestamp)\n    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\n  "
    );
  br.run(bi, bg, bf, be.pushName || null, bm, bn, bo, bp, bq, Date.now(), (be.messageTimestamp || Math.floor(Date
    .now() / 1000)) * 1000);
};
const getViewOnce = bu => {
  const bv = getDb();
  return bv.prepare("SELECT * FROM view_once WHERE id = ?").get(bu) || null;
};
const cleanupDatabase = () => {
  const bw = getDb();
  const bx = Date.now();
  const by = bw.prepare("\n    SELECT id, media_path FROM messages WHERE saved_at < ?\n  ").all(bx - MSG_MAX_AGE_MS);
  for (const ca of by) {
    if (ca.media_path && fs.existsSync(ca.media_path)) {
      try {
        fs.unlinkSync(ca.media_path);
      } catch (cb) {}
    }
  }
  bw.prepare("DELETE FROM messages WHERE saved_at < ?").run(bx - MSG_MAX_AGE_MS);
  const bz = bw.prepare("\n    SELECT id, media_path FROM view_once WHERE saved_at < ?\n  ").all(bx - VO_MAX_AGE_MS);
  for (const cc of bz) {
    if (cc.media_path && fs.existsSync(cc.media_path)) {
      try {
        fs.unlinkSync(cc.media_path);
      } catch (cd) {}
    }
  }
  bw.prepare("DELETE FROM view_once WHERE saved_at < ?").run(bx - VO_MAX_AGE_MS);
  if (fs.existsSync(MEDIA_DIR)) {
    const ce = new Set(bw.prepare(
      "SELECT media_path FROM messages WHERE media_path IS NOT NULL\n                  UNION SELECT media_path FROM view_once WHERE media_path IS NOT NULL"
      ).all().map(cf => cf.media_path));
    for (const cg of fs.readdirSync(MEDIA_DIR)) {
      const ch = path.join(MEDIA_DIR, cg);
      if (!ce.has(ch)) {
        try {
          fs.unlinkSync(ch);
        } catch (ci) {}
      }
    }
  }
};
const startCleanupScheduler = () => {
  logger.info("⏱️ Cleanup scheduler started (every 6hrs)");
  setInterval(() => {
    cleanupDatabase();
    if (fs.existsSync(MEDIA_DIR)) {
      const cj = Date.now() - MEDIA_MAX_AGE_MS;
      for (const ck of fs.readdirSync(MEDIA_DIR)) {
        const cl = path.join(MEDIA_DIR, ck);
        try {
          if (fs.statSync(cl).mtimeMs < cj) {
            fs.unlinkSync(cl);
          }
        } catch (cm) {}
      }
    }
  }, 6 * 60 * 60 * 1000);
};
module.exports = {
  saveMessage: saveMessage,
  saveViewOnce: saveViewOnce,
  getViewOnce: getViewOnce,
  getStoredMessages: getStoredMessages,
  startCleanupScheduler: startCleanupScheduler
};