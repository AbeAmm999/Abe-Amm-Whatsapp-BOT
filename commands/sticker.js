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
const { getFfmpegPath } = require('../lib/ffmpeg');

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
  const outputPath = path.join(dir, 'output.webp');
  const attempts = [
    { size: 512, fps: 15, quality: 48 },
    { size: 448, fps: 15, quality: 42 },
    { size: 384, fps: 12, quality: 38 },
    { size: 320, fps: 10, quality: 34 }
  ];

  try {
    fs.writeFileSync(inputPath, input);
    const ffmpeg = getFfmpegPath();
    let lastSize = 0;

    for (const attempt of attempts) {
      try { fs.unlinkSync(outputPath); } catch {}
      const size = attempt.size;
      const filter =
        `fps=${attempt.fps},scale=${size}:${size}:force_original_aspect_ratio=decrease:flags=lanczos,` +
        `pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=yuva420p`;

      await execFileAsync(ffmpeg, [
        '-y', '-hide_banner', '-i', inputPath,
        '-t', '6',
        '-vf', filter,
        '-an', '-sn', '-dn',
        '-c:v', 'libwebp',
        '-lossless', '0',
        '-q:v', String(attempt.quality),
        '-compression_level', '4',
        '-preset', 'default',
        '-loop', '0',
        '-threads', '1',
        '-f', 'webp',
        outputPath
      ], { timeout: 90000, maxBuffer: 1024 * 1024 });

      lastSize = fs.statSync(outputPath).size;
      if (lastSize > 0 && lastSize <= 480 * 1024) {
        const result = fs.readFileSync(outputPath);
        if (result.length < 16 || result.subarray(0, 4).toString() !== 'RIFF' ||
            result.subarray(8, 12).toString() !== 'WEBP') {
          throw new Error('FFmpeg output is not a valid WebP file.');
        }
        return result;
      }
    }

    throw new Error(`Video sticker is too large after compression (${Math.ceil(lastSize / 1024)} KB). Try a shorter video.`);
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
    else buffer = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .webp({ quality: 88, effort: 5, alphaQuality: 90 })
      .toBuffer();
    const sticker = new Sticker(buffer, {
      pack: config.stickerPackname || config.sticker_packname || defaults.stickerPackname || defaults.packname,
      author: config.stickerAuthor || config.sticker_author || defaults.stickerAuthor || defaults.author,
      type: StickerTypes.DEFAULT,
      quality: 88,
      background: '#00000000'
    });
    const stickerBuffer = await sticker.toBuffer();
    if (stickerBuffer.length > 500 * 1024) {
      throw new Error(`Sticker exceeds WhatsApp's 500 KB size limit (${Math.ceil(stickerBuffer.length / 1024)} KB).`);
    }
    await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg });
    await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
  } catch (error) {
    console.error('[STICKER]', error?.stack || error);
    try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
    await sock.sendMessage(jid, { text: `Failed to create sticker: ${String(error?.message || error).slice(0, 250)}` }, { quoted: msg });
  }
};
