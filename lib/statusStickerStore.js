'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

const DATA_DIR = path.join(__dirname, '..', 'data', 'status-stickers');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const STICKERS_FILE = path.join(DATA_DIR, 'stickers.json');

function ensure() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SETTINGS_FILE)) {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify({ enabled: false }, null, 2));
  }
  if (!fs.existsSync(STICKERS_FILE)) {
    fs.writeFileSync(STICKERS_FILE, JSON.stringify([], null, 2));
  }
}

function readJson(file, fallback) {
  ensure();
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  ensure();
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(value, null, 2));
  fs.renameSync(temp, file);
}

function unwrap(message) {
  let current = message || {};
  for (let i = 0; i < 8; i++) {
    const nested =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!nested) break;
    current = nested;
  }
  return current;
}

function getSettings() {
  const value = readJson(SETTINGS_FILE, { enabled: false });
  return { enabled: value.enabled === true, delayMs: Math.max(0, Number(value.delayMs || 0)) };
}

function setDelay(delayMs) {
  const settings = getSettings();
  settings.delayMs = Math.max(0, Number(delayMs) || 0);
  writeJson(SETTINGS_FILE, settings);
  return settings;
}

function setEnabled(enabled) {
  const settings = getSettings();
  settings.enabled = enabled === true;
  writeJson(SETTINGS_FILE, settings);
  return settings;
}

function getSavedStickers() {
  const value = readJson(STICKERS_FILE, []);
  return Array.isArray(value) ? value : [];
}

function getStickerKey(sticker) {
  if (typeof sticker?.stickerKey === 'string' && sticker.stickerKey.trim()) {
    return sticker.stickerKey.trim();
  }
  if (typeof sticker?.buffer !== 'string' || !sticker.buffer) {
    return null;
  }

  const buffer = Buffer.from(sticker.buffer, 'base64');
  if (buffer.length < 12 ||
      buffer.toString('ascii', 0, 4) !== 'RIFF' ||
      buffer.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }

  // Existing saved entries predate stickerKey; derive the hash from their WebP.
  return crypto.createHash('sha256').update(buffer).digest('base64');
}

async function saveQuotedSticker(ctx) {
  const quoted = ctx.quoted;
  const message = unwrap(quoted?.message);
  const stickerMessage = message?.stickerMessage;
  if (!stickerMessage) {
    throw new Error('Sila reply terus kepada mesej sticker sebelum menggunakan command ini.');
  }
  if (!quoted.stanzaId || !ctx.jid) {
    throw new Error('Maklumat sticker asal tidak lengkap. Cuba reply kepada sticker sekali lagi.');
  }

  const envelope = {
    key: {
      remoteJid: quoted.remoteJid || ctx.jid,
      id: quoted.stanzaId,
      ...(quoted.sender ? { participant: quoted.sender } : {}),
      fromMe: false
    },
    message: { stickerMessage }
  };

  const buffer = await downloadMediaMessage(envelope, 'buffer', {}, {
    logger: ctx.sock.logger || console,
    reuploadRequest: ctx.sock.updateMediaMessage?.bind(ctx.sock)
  });

  if (!Buffer.isBuffer(buffer) || buffer.length < 12 ||
      buffer.toString('ascii', 0, 4) !== 'RIFF' ||
      buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Sticker yang diterima bukan fail WebP yang sah.');
  }

  const sourceStickerHash = stickerMessage.fileSha256
    ? Buffer.from(stickerMessage.fileSha256)
    : null;
  const stickerKey = sourceStickerHash?.length === 32
    ? sourceStickerHash.toString('base64')
    : crypto.createHash('sha256').update(buffer).digest('base64');

  const stickers = getSavedStickers();

  // A sticker already saved for Auto Sticker React Status must not be duplicated.
  // Compare the original WhatsApp fileSha256 key, with a derived hash fallback
  // for older saved entries that do not yet contain stickerKey.
  const duplicate = stickers.some(saved => getStickerKey(saved) === stickerKey);
  if (duplicate) {
    return { count: stickers.length, duplicate: true };
  }

  stickers.push({
    id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    savedAt: new Date().toISOString(),
    mimetype: 'image/webp',
    stickerKey,
    buffer: buffer.toString('base64')
  });
  writeJson(STICKERS_FILE, stickers);
  return { count: stickers.length, duplicate: false };
}

module.exports = {
  ensure,
  getSettings,
  setEnabled,
  setDelay,
  getSavedStickers,
  getStickerKey,
  saveQuotedSticker,
  SETTINGS_FILE,
  STICKERS_FILE
};
