'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');
const sharp = require('sharp');
const webpmux = require('node-webpmux');
const googleTTS = require('google-tts-api');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const { getFfmpegPath } = require('../ffmpeg');
const webp = webpmux.default || webpmux;
const MAX_SECONDS = 60;
const WATERMARK_TEXT = '@Abe Amm';
const WATERMARK_OPACITY = 0.45; // Confirmed watermark opacity: 45%
const WATERMARK_OFFSET = 75; // Watermark text center: 75px below the vertical center
const STICKER_PACK_NAME = 'ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿';

function tempFile(ext) {
  return path.join(os.tmpdir(), `vanguard_sa_${crypto.randomBytes(6).toString('hex')}.${ext}`);
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(stderr) : reject(new Error(stderr.slice(-1200) || `FFmpeg exited with code ${code}`)));
  });
}

async function downloadMedia(mediaMessage, mediaType) {
  if (!mediaMessage) throw new Error('The selected media is no longer available.');
  const stream = await downloadContentFromMessage(mediaMessage, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new Error('Downloaded media is empty.');
  return buffer;
}

function detectTtsLanguage(text) {
  const value = String(text || '').toLowerCase();
  // Lightweight Malay/English detection for common Malay function words.
  // Latin text without clear Malay markers defaults to English.
  const malayWords = new Set(['saya','awak','kamu','anda','dia','kami','kita','mereka','yang','dan','dengan','untuk','ini','itu','tidak','tak','bukan','boleh','sudah','belum','terima','kasih','selamat','pagi','malam','apa','kenapa','macam','mana','berapa','makan','minum','sayang','jangan','tolong','sila','baik','brunei']);
  const words = value.match(/[\p{L}]+/gu) || [];
  if (!words.length) return 'en';
  const hits = words.filter(word => malayWords.has(word)).length;
  return hits >= 1 && (hits / words.length >= 0.12 || hits >= 2) ? 'ms' : 'en';
}

async function ttsBuffer(text) {
  const value = String(text || '').trim();
  if (!value) throw new Error('Enter text after .sa to generate speech.');
  if (value.length > 200) throw new Error('Text-to-speech is limited to 200 characters.');
  const lang = detectTtsLanguage(value);
  const base64 = await googleTTS.getAudioBase64(value, { lang, slow: false, host: 'https://translate.google.com' });
  return Buffer.from(base64, 'base64');
}

async function toOpus(inputBuffer, inputExt = 'bin', seconds = MAX_SECONDS) {
  const input = tempFile(inputExt);
  const output = tempFile('ogg');
  fs.writeFileSync(input, inputBuffer);
  try {
    const duration = Math.min(MAX_SECONDS, Math.max(1, Number(seconds) || MAX_SECONDS));
    const log = await runFfmpeg([
      '-y', '-i', input,
      '-map', '0:a:0', '-vn', '-sn', '-dn',
      '-t', String(duration),
      '-map_metadata', '-1',
      '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'on',
      '-compression_level', '5', '-application', 'audio', '-frame_duration', '20',
      '-af', 'aresample=async=1:first_pts=0', '-ar', '48000', '-f', 'ogg', output
    ]);
    const buffer = fs.readFileSync(output);
    if (buffer.length < 128 || buffer.subarray(0, 4).toString() !== 'OggS') {
      throw new Error('FFmpeg did not produce a valid OGG/Opus audio stream.');
    }
    const durationMatch = log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/i);
    const probed = durationMatch ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3]) : duration;
    return { buffer, seconds: Math.max(1, Math.min(MAX_SECONDS, Math.ceil(Math.min(probed || duration, duration)))) };
  } finally {
    for (const file of [input, output]) { try { fs.unlinkSync(file); } catch {} }
  }
}


async function makeWatermarkPng(size) {
  const fontSize = Math.max(12, Math.round(size * 0.045));
  const svg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
    `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" ` +
    `font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="700" ` +
    `fill="#ffffff" fill-opacity="${WATERMARK_OPACITY}" stroke="#000000" stroke-opacity="0.22" ` +
    `stroke-width="${Math.max(0.7, size * 0.0025)}" paint-order="stroke">` +
    `${WATERMARK_TEXT}</text></svg>`
  );
  return sharp(svg).png().toBuffer();
}

async function imageToAnimatedWebp(buffer, seconds) {
  const watermark = await makeWatermarkPng(512);
  const still = await sharp(buffer, { animated: false })
    .rotate()
    .resize(512, 512, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .composite([{ input: watermark, left: 0, top: WATERMARK_OFFSET }])
    .webp({ quality: 45, effort: 6, alphaQuality: 40, smartSubsample: true })
    .toBuffer();

  // Keep the visual loop short and continuous while the separate audio track plays.
  // Long frame delays (up to 30 seconds) made the sticker appear frozen.
  const frame1 = await webp.Image.generateFrame({ buffer: still, delay: 500 });
  const frame2 = await webp.Image.generateFrame({ buffer: still, delay: 500 });

  const result = await webp.Image.save(null, {
    width: 512,
    height: 512,
    frames: [frame1, frame2],
    loops: 0,
    bgColor: [0, 0, 0, 0]
  });

  if (result.length > 450 * 1024) {
    throw new Error(`Generated sticker is ${Math.ceil(result.length / 1024)} KB. Please use a simpler image.`);
  }
  return result;
}

async function videoToWebp(buffer, audioSeconds = MAX_SECONDS, inputExt = 'mp4') {
  const input = tempFile(inputExt);
  const output = tempFile('webp');
  const watermarkFile = tempFile('png');
  fs.writeFileSync(input, buffer);

  try {
    // Preserve the full source duration (up to the existing 60-second audio limit).
    // Use fast WebP settings to reduce processing time without trimming the clip.
    const matchedDuration = Math.min(MAX_SECONDS, Math.max(1, Number(audioSeconds) || MAX_SECONDS));
    // Progressively reduce frame rate, dimensions and quality until the
    // complete animation fits safely below WhatsApp's 500 KB sticker limit.
    // Duration is never shortened by these compression attempts.
    // Try the highest practical frame rate first. Only lower FPS and size
    // when the complete animation cannot fit under the WhatsApp sticker cap.
    // Try the best visual quality first, then step down only as needed.
    // FPS is prioritized; within each FPS, preserve the largest practical
    // dimensions and quality that fit below the 490 KB safety target.
    const attempts = [
      { fps: 10, quality: 52, scale: 512 },
      { fps: 10, quality: 44, scale: 448 },
      { fps: 10, quality: 38, scale: 384 },
      { fps: 8, quality: 46, scale: 448 },
      { fps: 8, quality: 40, scale: 384 },
      { fps: 8, quality: 35, scale: 352 },
      { fps: 6, quality: 42, scale: 384 },
      { fps: 6, quality: 36, scale: 352 },
      { fps: 6, quality: 32, scale: 320 },
      { fps: 5, quality: 36, scale: 352 },
      { fps: 5, quality: 32, scale: 320 },
      { fps: 4, quality: 32, scale: 320 },
      { fps: 4, quality: 30, scale: 288 },
      { fps: 3, quality: 28, scale: 256 },
      { fps: 2, quality: 26, scale: 224 }
    ];
    let lastSize = 0;

    for (const attempt of attempts) {
      try { fs.unlinkSync(output); } catch {}
      fs.writeFileSync(watermarkFile, await makeWatermarkPng(attempt.scale));

      await runFfmpeg([
        '-y', '-i', input, '-i', watermarkFile,
        '-t', String(matchedDuration),
        '-an',
        '-filter_complex',
        `[0:v]setpts=PTS-STARTPTS,fps=${attempt.fps}:round=near,scale=${attempt.scale}:${attempt.scale}:force_original_aspect_ratio=decrease,pad=${attempt.scale}:${attempt.scale}:(ow-iw)/2:(oh-ih)/2:color=0x00000000[base];[base][1:v]overlay=(W-w)/2:(H-h)/2+${Math.round(WATERMARK_OFFSET * attempt.scale / 512)}:format=auto`,
        '-loop', '0',
        '-fps_mode', 'cfr',
        '-vcodec', 'libwebp',
        '-lossless', '0',
        '-q:v', String(attempt.quality),
        '-compression_level', '6',
        '-threads', '0',
        output
      ]);

      lastSize = fs.statSync(output).size;
      console.info(`[SA] Fast video encode: ${matchedDuration}s, ${attempt.fps} FPS / ${attempt.scale}px / q${attempt.quality}, ${Math.ceil(lastSize / 1024)} KB`);

      if (lastSize <= 490 * 1024) {
        const result = fs.readFileSync(output);
        if (!result.length) throw new Error('Could not convert the video to animated WebP.');
        return result;
      }
    }

    throw new Error(
      `Could not fit the full ${matchedDuration}-second video under 500 KB. Final attempt: ${Math.ceil(lastSize / 1024)} KB. The video was not trimmed; try a lower-motion or simpler source.`
    );
  } finally {
    for (const file of [input, output, watermarkFile]) {
      try { fs.unlinkSync(file); } catch {}
    }
  }
}

async function stickerFromBuffer(buffer, type, audioSeconds) {
  if (type === 'video') return videoToWebp(buffer, audioSeconds, 'mp4');
  // Preserve animated WebP frames and repeat the source animation for the
  // full audio duration. Re-encoding an animated sticker as a still image
  // would discard its motion.
  if (type === 'sticker') return videoToWebp(buffer, audioSeconds, 'webp');
  return imageToAnimatedWebp(buffer, audioSeconds);
}

function addStickerExif(buffer) {
  return new Promise(async (resolve, reject) => {
    const input = tempFile('webp');
    const output = tempFile('webp');
    try {
      fs.writeFileSync(input, buffer);
      const image = new webp.Image();
      const json = {
        'sticker-pack-id': `${STICKER_PACK_NAME}-${crypto.randomBytes(4).toString('hex')}`,
        'sticker-pack-name': STICKER_PACK_NAME,
        'sticker-pack-publisher': STICKER_PACK_NAME,
        emojis: ['🔊']
      };
      const exifHeader = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
      const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
      const exif = Buffer.concat([exifHeader, jsonBuffer]);
      exif.writeUIntLE(jsonBuffer.length, 14, 4);
      await image.load(input);
      image.exif = exif;
      await image.save(output);
      resolve(fs.readFileSync(output));
    } catch (error) {
      reject(error);
    } finally {
      for (const file of [input, output]) { try { fs.unlinkSync(file); } catch {} }
    }
  });
}

module.exports = {
  MAX_SECONDS,
  downloadMedia,
  ttsBuffer,
  detectTtsLanguage,
  toOpus,
  stickerFromBuffer,
  addStickerExif
};
