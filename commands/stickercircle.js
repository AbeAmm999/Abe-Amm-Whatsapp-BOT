'use strict';

const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');
const config = require('../config');
const defaults = require('../defaults');
const { getFfmpegPath } = require('../lib/ffmpeg');
const { toOpus, addStickerExif } = require('../lib/stickeraudio/media');
const { sendSoundSticker } = require('../lib/stickeraudio/send');

const MAX_VIDEO_SECONDS = 6;
const MAX_STICKER_BYTES = 500 * 1024;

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
  for (const key of ['imageMessage', 'videoMessage']) {
    if (current[key]) return { content: current, key, quoted: false };
  }
  const info = current.extendedTextMessage?.contextInfo ||
    current.imageMessage?.contextInfo || current.videoMessage?.contextInfo || {};
  const quoted = unwrap(info.quotedMessage);
  for (const key of ['imageMessage', 'videoMessage']) {
    if (quoted[key]) return {
      content: quoted,
      key,
      quoted: true,
      stanzaId: info.stanzaId,
      participant: info.participant,
      remoteJid: info.remoteJid || msg?.key?.remoteJid
    };
  }
  return null;
}

function buildDownloadMessage(ctx, media) {
  if (!media.quoted) return ctx.msg;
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

function tempFile(ext) {
  return path.join(os.tmpdir(), `vanguard_stickercircle_${crypto.randomBytes(6).toString('hex')}.${ext}`);
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => code === 0
      ? resolve(stderr)
      : reject(new Error(stderr.slice(-1000) || `FFmpeg exited with code ${code}`)));
  });
}

async function videoToCircleWebp(buffer) {
  const input = tempFile('mp4');
  const output = tempFile('webp');
  fs.writeFileSync(input, buffer);
  const attempts = [
    { fps: 15, size: 512, quality: 32 },
    { fps: 15, size: 448, quality: 28 },
    { fps: 12, size: 384, quality: 25 },
    { fps: 10, size: 320, quality: 22 }
  ];

  try {
    let lastSize = 0;
    for (const attempt of attempts) {
      try { fs.unlinkSync(output); } catch {}
      const s = attempt.size;
      const circleFilter =
        `fps=${attempt.fps},scale=${s}:${s}:force_original_aspect_ratio=increase:flags=lanczos,` +
        `crop=${s}:${s},format=rgba,` +
        `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':` +
        `a='if(lte((X-W/2)*(X-W/2)+(Y-H/2)*(Y-H/2),(W/2)*(W/2)),alpha(X,Y),0)'`;

      await runFfmpeg([
        '-y', '-i', input,
        '-t', String(MAX_VIDEO_SECONDS),
        '-an', '-sn', '-dn',
        '-vf', circleFilter,
        '-loop', '0',
        '-fps_mode', 'cfr',
        '-c:v', 'libwebp',
        '-lossless', '0',
        '-q:v', String(attempt.quality),
        '-compression_level', '6',
        '-threads', '1',
        output
      ]);

      lastSize = fs.statSync(output).size;
      if (lastSize > 0 && lastSize <= MAX_STICKER_BYTES) {
        const result = fs.readFileSync(output);
        if (result.length < 16 || result.subarray(0, 4).toString() !== 'RIFF') {
          throw new Error('FFmpeg did not produce a valid WebP sticker.');
        }
        return result;
      }
    }
    throw new Error(`Circular video sticker is too large (${Math.ceil(lastSize / 1024)} KB). Try a shorter or smaller video.`);
  } finally {
    for (const file of [input, output]) {
      try { fs.unlinkSync(file); } catch {}
    }
  }
}

async function videoHasAudio(buffer) {
  const input = tempFile('mp4');
  fs.writeFileSync(input, buffer);
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(getFfmpegPath(), ['-hide_banner', '-i', input], {
        stdio: ['ignore', 'ignore', 'pipe']
      });
      let stderr = '';
      child.stderr.on('data', chunk => { stderr += chunk.toString(); });
      child.on('error', reject);
      child.on('close', () => resolve(/Stream #\\d+:\\d+[^\\n]*Audio:/i.test(stderr)));
    });
  } finally {
    try { fs.unlinkSync(input); } catch {}
  }
}

module.exports = async function stickerCircle(ctx) {
  const { sock, msg, jid } = ctx;
  try {
    const media = locateMedia(ctx);
    if (!media) {
      return sock.sendMessage(jid, {
        text: 'Send an image/video or reply to an image/video with .stickercircle'
      }, { quoted: msg });
    }

    await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
    const target = buildDownloadMessage(ctx, media);
    const input = await downloadMediaMessage(target, 'buffer', {}, {
      logger: console,
      reuploadRequest: sock.updateMediaMessage?.bind(sock)
    });
    if (!input?.length) throw new Error('WhatsApp returned an empty media file.');

    if (media.key === 'videoMessage') {
      const seconds = Math.min(MAX_VIDEO_SECONDS, Math.max(1, Number(media.content.videoMessage?.seconds) || MAX_VIDEO_SECONDS));
      const webp = await videoToCircleWebp(input);
      const hasAudio = await videoHasAudio(input);

      if (hasAudio) {
        const audio = await toOpus(input, 'mp4', seconds);
        const stickerWithExif = await addStickerExif(webp);
        await sendSoundSticker(sock, jid, stickerWithExif, audio.buffer, audio.seconds, msg);
      } else {
        const sticker = new Sticker(webp, {
          pack: config.stickerPackname || config.sticker_packname || defaults.stickerPackname || defaults.packname,
          author: config.stickerAuthor || config.sticker_author || defaults.stickerAuthor || defaults.author,
          type: StickerTypes.DEFAULT,
          quality: 88,
          background: '#00000000'
        });
        await sock.sendMessage(jid, { sticker: await sticker.toBuffer() }, { quoted: msg });
      }
    } else {
      const metadata = await sharp(input, { failOn: 'none' }).rotate().metadata();
      if (!metadata.width || !metadata.height) throw new Error('Unsupported or damaged image.');
      const side = Math.min(metadata.width, metadata.height);
      const left = Math.floor((metadata.width - side) / 2);
      const top = Math.floor((metadata.height - side) / 2);
      const mask = Buffer.from(
        `<svg width="${side}" height="${side}" xmlns="http://www.w3.org/2000/svg"><circle cx="${side / 2}" cy="${side / 2}" r="${side / 2}" fill="white"/></svg>`
      );
      const circlePng = await sharp(input, { failOn: 'none' })
        .rotate()
        .extract({ left, top, width: side, height: side })
        .resize(512, 512, { fit: 'cover' })
        .composite([{ input: await sharp(mask).resize(512, 512).png().toBuffer(), blend: 'dest-in' }])
        .png()
        .toBuffer();
      const webp = await sharp(circlePng).webp({ quality: 90, effort: 6 }).toBuffer();
      const sticker = new Sticker(webp, {
        pack: config.stickerPackname || config.sticker_packname || defaults.stickerPackname || defaults.packname,
        author: config.stickerAuthor || config.sticker_author || defaults.stickerAuthor || defaults.author,
        type: StickerTypes.DEFAULT,
        quality: 90,
        background: '#00000000'
      });
      await sock.sendMessage(jid, { sticker: await sticker.toBuffer() }, { quoted: msg });
    }

    await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
  } catch (error) {
    console.error('[STICKERCIRCLE]', error?.stack || error);
    try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
    await sock.sendMessage(jid, {
      text: `Failed to create circular sticker: ${String(error?.message || error).slice(0, 300)}`
    }, { quoted: msg });
  }
};
