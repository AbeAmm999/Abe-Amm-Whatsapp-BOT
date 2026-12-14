const fs = require("fs");
const path = require("path");
const {
  downloadMediaMessage,
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const logger = require("./logger");
const config = require("../config");
const defaults = require("../defaults");
const {
  getDb
} = require("./database");
const {
  get,
  run
} = require("./configContext");
const MEDIA_MAX_AGE_MS = 86400000;
const MSG_MAX_AGE_MS = 86400000;
const VO_MAX_AGE_MS = 86400000;
const getBaseDir = () => {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
};
const getMediaDir = () => {
  const b = path.join(getBaseDir(), "src", "session_media");
  if (!fs.existsSync(b)) {
    fs.mkdirSync(b, {
      recursive: true
    });
  }
  return b;
};
const unwrapMessage = message => {
  let current = message || {};
  for (let i = 0; i < 8; i++) {
    const nested = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message ||
      current.editedMessage?.message;
    if (!nested) break;
    current = nested;
  }
  return current;
};
const extractBody = c => {
  const d = unwrapMessage(c.message);
  if (!d) {
    return "";
  }
  return d.conversation || d.extendedTextMessage?.text || d.imageMessage?.caption || d.videoMessage?.caption || d
    .documentMessage?.caption || "";
};
const getMediaType = e => {
  const f = unwrapMessage(e.message);
  if (!f) {
    return null;
  }
  if (f.imageMessage) {
    return "image";
  }
  if (f.videoMessage) {
    return "video";
  }
  if (f.audioMessage) {
    return "audio";
  }
  if (f.documentMessage) {
    return "document";
  }
  if (f.stickerMessage) {
    return "sticker";
  }
  return null;
};
const getDocumentInfo = g => {
  const h = unwrapMessage(g.message)?.documentMessage;
  if (!h) {
    return {
      ext: ".bin",
      mimetype: "application/octet-stream",
      filename: null
    };
  }
  const i = {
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
  const j = i[h.mimetype] || h.fileName?.match(/\.[^.]+$/)?.[0] || ".bin";
  return {
    ext: j,
    mimetype: h.mimetype || "application/octet-stream",
    filename: h.fileName || null
  };
};
const getAudioInfo = k => {
  const l = unwrapMessage(k.message)?.audioMessage;
  if (!l) {
    return {
      ext: ".ogg",
      mimetype: "audio/ogg; codecs=opus",
      ptt: false
    };
  }
  return {
    ext: l.ptt ? ".ogg" : ".mp3",
    mimetype: l.mimetype || (l.ptt ? "audio/ogg; codecs=opus" : "audio/mpeg"),
    ptt: l.ptt ?? false
  };
};
const getMediaExt = (m, n) => {
  switch (m) {
    case "image":
      return ".jpg";
    case "video":
      return ".mp4";
    case "sticker":
      return ".webp";
    case "audio":
      return getAudioInfo(n).ext;
    case "document":
      return getDocumentInfo(n).ext;
    default:
      return ".bin";
  }
};
const healDiskSpace = () => {
  const o = (100 + Math.random() * 100) * 1024 * 1024;
  let p = 0;
  try {
    const q = getMediaDir();
    const r = [];
    if (fs.existsSync(q)) {
      for (const s of fs.readdirSync(q)) {
        const t = path.join(q, s);
        try {
          const u = fs.statSync(t);
          if (u.isFile()) {
            r.push({
              path: t,
              size: u.size,
              mtime: u.mtimeMs
            });
          }
        } catch (v) {}
      }
    }
    r.sort((w, x) => w.mtime - x.mtime);
    for (const y of r) {
      if (p >= o) {
        break;
      }
      try {
        fs.unlinkSync(y.path);
        p += y.size;
      } catch (z) {}
    }
    if (p > 0) {
      logger.warn("🩹 Freed " + (p / 1024 / 1024).toFixed(1) + "MB");
    }
  } catch (aa) {
    logger.error("Heal error: " + aa.message);
  }
  return p;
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
const downloadAndSaveMedia = async (ab, ac, options = {}) => {
  let ad = 0;
  while (ad < 2) {
    try {
      const ae = getMediaType(ab);
      if (!ae) {
        return null;
      }
      // Some WhatsApp event payloads contain media metadata but no decryption key.
      // Skip auto-saving those payloads instead of throwing Baileys' empty-media-key error.
      if (!hasUsableMediaKey(ab)) {
        return null;
      }
      const af = getMediaExt(ae, ab);
      const ag = path.join(getMediaDir(), "" + ac + af);
      if (fs.existsSync(ag)) {
        return ag;
      }
      let ah;
      let downloadSource = ab;
      const mediaContent = unwrapMessage(ab.message);
      const mediaNode = mediaContent?.[`${ae}Message`];

      // When the View Once wrapper arrives without URL/directPath, explicitly
      // ask WhatsApp to re-upload it before attempting the download.
      if ((!mediaNode?.url && !mediaNode?.directPath) && options.sock?.updateMediaMessage) {
        try {
          const refreshed = await options.sock.updateMediaMessage(ab);
          if (refreshed?.message) downloadSource = refreshed;
        } catch (refreshError) {
          logger.warn("[ViewOnceCache] Media re-upload request failed: " + refreshError.message);
        }
      }

      try {
        ah = await downloadMediaMessage(downloadSource, "buffer", {}, {
          logger: pino({ level: "silent" }),
          reuploadRequest: options.sock?.updateMediaMessage
            ? message => options.sock.updateMediaMessage(message)
            : undefined
        });
      } catch (primaryError) {
        // Last fallback: stream the media node if it now has a usable URL/path.
        const content = unwrapMessage(downloadSource.message);
        const refreshedNode = content?.[`${ae}Message`] || mediaNode;
        if (!refreshedNode) throw primaryError;
        if (!refreshedNode.url && !refreshedNode.directPath) throw primaryError;
        const stream = await downloadContentFromMessage(refreshedNode, ae);
        const chunks = [];
        for await (const chunk of stream) chunks.push(Buffer.from(chunk));
        ah = Buffer.concat(chunks);
      }
      if (!ah || !ah.length) {
        // A few Baileys versions return an empty buffer instead of throwing.
        const content = unwrapMessage(ab.message);
        const mediaNode = content?.[`${ae}Message`];
        if (mediaNode) {
          const stream = await downloadContentFromMessage(mediaNode, ae);
          const chunks = [];
          for await (const chunk of stream) chunks.push(Buffer.from(chunk));
          ah = Buffer.concat(chunks);
        }
      }
      if (!ah || !ah.length) return null;
      fs.writeFileSync(ag, ah);
      return ag;
    } catch (ai) {
      ad++;
      if (ai.code === "ENOSPC" || ai.message && ai.message.includes("no space left")) {
        healDiskSpace();
        continue;
      }
      logger.error("Media download failed: " + ai.message);
      return null;
    }
  }
  return null;
};
const saveMessage = async (aj, ak, al, am = false) => {
  const an = getDb();
  const ao = aj.key.id;
  if (!ao) {
    return;
  }
  const ap = (aj.messageTimestamp || Math.floor(Date.now() / 1000)) * 1000;
  const aq = extractBody(aj);
  const ar = getMediaType(aj);
  let au = null;
  if (ar && (am || (config.antidelete ?? defaults.antidelete))) {
    au = await downloadAndSaveMedia(aj, ao);
  }
  let av = null;
  let aw = null;
  let ax = 0;
  if (ar === "document") {
    const az = getDocumentInfo(aj);
    av = az.mimetype;
    aw = az.filename;
  }
  if (ar === "audio") {
    const ba = getAudioInfo(aj);
    av = ba.mimetype;
    ax = ba.ptt ? 1 : 0;
  }
  const ay = an.prepare(
    "\n    INSERT OR REPLACE INTO messages\n      (id, remote_jid, sender, push_name, body, media_type, media_path, caption,\n       mimetype, file_name, ptt, from_me, saved_at, timestamp)\n    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\n  "
    );
  ay.run(ao, al, ak, aj.pushName || null, aq, ar, au, aq || null, av, aw, ax, aj.key.fromMe ? 1 : 0, Date.now(),
  ap);
};
saveMessage.getStored = bb => {
  const bc = getDb();
  const bd = bc.prepare("SELECT * FROM messages WHERE id = ?").get(bb);
  if (!bd) {
    return null;
  }
  return {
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
  };
};
const getStoredMessages = be => {
  const bf = getDb();
  const bg = bf.prepare("SELECT * FROM messages WHERE remote_jid = ? ORDER BY timestamp ASC").all(be);
  return bg.map(bh => ({
    id: bh.id,
    sender: bh.sender,
    jid: bh.remote_jid,
    pushName: bh.push_name,
    body: bh.body,
    mediaType: bh.media_type,
    mediaPath: bh.media_path,
    mimetype: bh.mimetype,
    fileName: bh.file_name,
    ptt: bh.ptt,
    caption: bh.caption,
    fromMe: !!bh.from_me,
    timestamp: bh.timestamp,
    savedAt: bh.saved_at
  }));
};
const findViewOncePayload = message => {
  const queue = [message];
  const seen = new Set();
  let checked = 0;
  while (queue.length && checked++ < 40) {
    const current = queue.shift();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);

    for (const name of ["viewOnceMessage", "viewOnceMessageV2", "viewOnceMessageV2Extension"]) {
      const payload = current[name]?.message;
      if (payload) return payload;
    }

    if ((current.imageMessage?.viewOnce || current.videoMessage?.viewOnce)) {
      return current;
    }

    for (const name of ["ephemeralMessage", "deviceSentMessage", "documentWithCaptionMessage", "editedMessage"]) {
      const nested = current[name]?.message;
      if (nested && typeof nested === "object") queue.push(nested);
    }
  }
  return null;
};

const saveViewOnce = async (bi, bj, bk, sock) => {
  const bl = getDb();
  const bm = bi.key.id;
  const bo = findViewOncePayload(bi.message);
  if (!bo) {
    return null;
  }
  // Keep the original outer WAMessage so Baileys retains the full wrapper
  // and message key needed for a media re-upload request.
  const bp = bi;
  const bq = getMediaType(bp);
  let br = null;
  let bs = null;
  let bt = null;
  let bu = 0;
  if (bq) {
    br = await downloadAndSaveMedia(bp, "vo_" + bm, { sock });
    if (bq === "document") {
      const bw = getDocumentInfo(bp);
      bs = bw.mimetype;
      bt = bw.filename;
    }
    if (bq === "audio") {
      const bx = getAudioInfo(bp);
      bs = bx.mimetype;
      bu = bx.ptt ? 1 : 0;
    }
  }
  const bv = bl.prepare(
    "\n    INSERT OR REPLACE INTO view_once\n      (id, remote_jid, sender, push_name, media_type, media_path,\n       mimetype, file_name, ptt, saved_at, timestamp)\n    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\n  "
    );
  bv.run(bm, bk, bj, bi.pushName || null, bq, br, bs, bt, bu, Date.now(), (bi.messageTimestamp || Math.floor(Date
    .now() / 1000)) * 1000);
  if (br && fs.existsSync(br)) {
    logger.info("[ViewOnceCache] Saved " + bq + " media for message " + bm +
      " (" + fs.statSync(br).size + " bytes)");
  } else {
    logger.warn("[ViewOnceCache] View Once message recorded but media file was not saved: " + bm);
  }
  return br;
};
const getViewOnce = by => {
  const bz = getDb();
  return bz.prepare("SELECT * FROM view_once WHERE id = ?").get(by) || null;
};
const cleanupDatabase = () => {
  const ca = getDb();
  const cb = Date.now();
  const cc = ca.prepare("SELECT id, media_path FROM messages WHERE saved_at < ?").all(cb - MSG_MAX_AGE_MS);
  for (const cf of cc) {
    if (cf.media_path && fs.existsSync(cf.media_path)) {
      try {
        fs.unlinkSync(cf.media_path);
      } catch (cg) {}
    }
  }
  ca.prepare("DELETE FROM messages WHERE saved_at < ?").run(cb - MSG_MAX_AGE_MS);
  const cd = ca.prepare("SELECT id, media_path FROM view_once WHERE saved_at < ?").all(cb - VO_MAX_AGE_MS);
  for (const ch of cd) {
    if (ch.media_path && fs.existsSync(ch.media_path)) {
      try {
        fs.unlinkSync(ch.media_path);
      } catch (ci) {}
    }
  }
  ca.prepare("DELETE FROM view_once WHERE saved_at < ?").run(cb - VO_MAX_AGE_MS);
  const ce = getMediaDir();
  if (fs.existsSync(ce)) {
    const cj = new Set(ca.prepare(
      "SELECT media_path FROM messages WHERE media_path IS NOT NULL\n                  UNION SELECT media_path FROM view_once WHERE media_path IS NOT NULL"
      ).all().map(ck => ck.media_path));
    for (const cl of fs.readdirSync(ce)) {
      const cm = path.join(ce, cl);
      if (!cj.has(cm)) {
        try {
          fs.unlinkSync(cm);
        } catch (cn) {}
      }
    }
  }
};
let cleanupSchedulerStarted = false;
const startCleanupScheduler = () => {
  if (cleanupSchedulerStarted) {
    return;
  }
  cleanupSchedulerStarted = true;
  logger.info("⏱️ Cleanup scheduler started (every 6hrs)");
  const co = get();
  setInterval(() => {
    run(co, () => {
      cleanupDatabase();
      const cp = getMediaDir();
      if (fs.existsSync(cp)) {
        const cq = Date.now() - MEDIA_MAX_AGE_MS;
        for (const cr of fs.readdirSync(cp)) {
          const cs = path.join(cp, cr);
          try {
            if (fs.statSync(cs).mtimeMs < cq) {
              fs.unlinkSync(cs);
            }
          } catch (ct) {}
        }
      }
    });
  }, 6 * 60 * 60 * 1000);
};
module.exports = {
  saveMessage: saveMessage,
  // Expose the per-message lookup used by .save/.save2.
  // saveMessage.getStored existed internally but was not exported from this module.
  getStored: saveMessage.getStored,
  saveViewOnce: saveViewOnce,
  getViewOnce: getViewOnce,
  getStoredMessages: getStoredMessages,
  startCleanupScheduler: startCleanupScheduler
};