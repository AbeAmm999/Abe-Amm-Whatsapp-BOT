'use strict';

const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const config = require('../config');
const defaults = require('../defaults');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const MEDIA_KEYS = ['imageMessage', 'videoMessage', 'stickerMessage', 'documentMessage'];
const unwrap = (message) => {
  let current = message;
  for (let i = 0; i < 6 && current; i++) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message;
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message;
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message;
    else if (current.viewOnceMessageV2Extension?.message) current = current.viewOnceMessageV2Extension.message;
    else break;
  }
  return current || {};
};

function locateMedia(ctx) {
  const msg = ctx.msg;
  const current = unwrap(msg?.message);
  for (const key of MEDIA_KEYS) if (current[key]) return { content: current, key, isQuoted: false };
  const context = current.extendedTextMessage?.contextInfo ||
    current.imageMessage?.contextInfo || current.videoMessage?.contextInfo || {};
  const quoted = unwrap(context.quotedMessage);
  for (const key of MEDIA_KEYS) {
    if (quoted[key]) return {
      content: quoted,
      key,
      isQuoted: true,
      stanzaId: context.stanzaId,
      participant: context.participant,
      remoteJid: context.remoteJid || msg?.key?.remoteJid
    };
  }
  return null;
}

function buildDownloadMessage(ctx, media) {
  if (!media.isQuoted) return ctx.msg;
  return {
    key: {
      remoteJid: media.remoteJid || ctx.jid,
      id: media.stanzaId,
      participant: media.participant,
      fromMe: false
    },
    message: media.content
  };
}

async function downloadMedia(ctx, media) {
  const target = buildDownloadMessage(ctx, media);
  const buffer = await downloadMediaMessage(target, 'buffer', {}, {
    logger: console,
    reuploadRequest: ctx.sock.updateMediaMessage?.bind(ctx.sock)
  });
  if (!buffer?.length) throw new Error('WhatsApp returned an empty media file.');
  return buffer;
}

async function makeVideoSticker(input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanguard-sticker-'));
  const inputPath = path.join(dir, 'input.mp4');
  const outputPath = path.join(dir, 'output.mp4');
  try {
    fs.writeFileSync(inputPath, input);
    const ffmpeg = (() => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; } })();
    await execFileAsync(ffmpeg, ['-y', '-i', inputPath, '-t', '6', '-vf', 'scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,fps=15,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000', '-an', '-c:v', 'libwebp', '-loop', '0', '-preset', 'default', '-q:v', '55', '-compression_level', '6', outputPath], { timeout: 90000, maxBuffer: 1024 * 1024 * 4 });
    return fs.readFileSync(outputPath);
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

module.exports = async function sticker(ctx) {
  const { sock, msg, jid } = ctx;
  const media = locateMedia(ctx);
  if (!media) {
    return sock.sendMessage(jid, { text: 'Send an image/video or reply to one with .sticker' }, { quoted: msg });
  }
  const mediaMessage = media.content[media.key];
  const mime = (mediaMessage.mimetype || '').split(';')[0].toLowerCase();
  const isVideo = media.key === 'videoMessage' || (media.key === 'documentMessage' && mime.startsWith('video/'));
  const isImage = media.key === 'imageMessage' || media.key === 'stickerMessage' || (media.key === 'documentMessage' && mime.startsWith('image/'));
  if (!isVideo && !isImage) {
    return sock.sendMessage(jid, { text: 'Unsupported media. Please use an image or video.' }, { quoted: msg });
  }
  try {
    await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
    let buffer = await downloadMedia(ctx, media);
    if (isVideo) buffer = await makeVideoSticker(buffer);
    else buffer = await sharp(buffer, { failOn: 'none' }).rotate().webp({ quality: 88, effort: 5 }).toBuffer();
    const sticker = new Sticker(buffer, {
      pack: config.stickerPackname || config.sticker_packname || defaults.stickerPackname || defaults.packname,
      author: config.stickerAuthor || config.sticker_author || defaults.stickerAuthor || defaults.author,
      type: StickerTypes.DEFAULT,
      quality: 88,
      background: '#00000000'
    });
    await sock.sendMessage(jid, { sticker: await sticker.toBuffer() }, { quoted: msg });
    await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
  } catch (error) {
    console.error('[STICKER]', error?.stack || error);
    try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
    await sock.sendMessage(jid, { text: `Failed to create sticker: ${String(error?.message || error).slice(0, 250)}` }, { quoted: msg });
  }
};
