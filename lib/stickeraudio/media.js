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

const ffmpegPath = (() => {
  try { return require('ffmpeg-static') || '/usr/bin/ffmpeg'; }
  catch { return '/usr/bin/ffmpeg'; }
})();
const webp = webpmux.default || webpmux;
const MAX_SECONDS = 60;
const WATERMARK_TEXT = '@Abe Amm';
const WATERMARK_OPACITY = 0.40; // Slightly transparent, still clearly visible
const WATERMARK_OFFSET = 174; // Place watermark near the lower center, as approved in the sample
const STICKER_PACK_NAME = 'ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿';

function tempFile(ext) {
  return path.join(os.tmpdir(), `vanguard_sa_${crypto.randomBytes(6).toString('hex')}.${ext}`);
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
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

async function ttsBuffer(text) {
  const value = String(text || '').trim();
  if (!value) throw new Error('Enter text after .sa to generate speech.');
  if (value.length > 200) throw new Error('Text-to-speech is limited to 200 characters.');
  const base64 = await googleTTS.getAudioBase64(value, { lang: 'en', slow: false, host: 'https://translate.google.com' });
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
      '-map', '0:a:0', '-vn',
      '-t', String(duration),
      '-af', 'aresample=async=1:first_pts=0,asetpts=PTS-STARTPTS',
      '-c:a', 'libopus', '-b:a', '80k', '-vbr', 'on',
      '-compression_level', '10', '-application', 'audio',
      '-ac', '1', '-ar', '48000', '-avoid_negative_ts', 'make_zero',
      '-f', 'ogg', output
    ]);
    const buffer = fs.readFileSync(output);
    if (!buffer.length) throw new Error('FFmpeg produced an empty audio file.');
    const durationMatch = log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/i);
    const probed = durationMatch ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3]) : duration;
    // Keep the exact trimmed duration; rounding up made the visual sticker outlast the audio.
    const actualSeconds = Math.max(0.1, Math.min(MAX_SECONDS, duration, probed || duration));
    return { buffer, seconds: actualSeconds };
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
  const base = sharp(buffer, { animated: false })
    .rotate()
    .resize(512, 512, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .composite([{ input: watermark, left: 0, top: WATERMARK_OFFSET }]);

  const durationMs = Math.max(100, Math.min(MAX_SECONDS, Number(seconds) || MAX_SECONDS) * 1000);
  const firstDelay = Math.max(1, Math.floor(durationMs / 2));
  const secondDelay = Math.max(1, durationMs - firstDelay);
  // Preserve 512px resolution and high quality for normal images. Only lower
  // WebP quality if the complete animated sticker exceeds the size limit.
  for (const quality of [92, 88, 84, 80, 76, 72, 68, 64, 60]) {
    const still = await base.clone()
      .webp({ quality, effort: 6, alphaQuality: 90, smartSubsample: true })
      .toBuffer();
    const frame1 = await webp.Image.generateFrame({ buffer: still, delay: firstDelay });
    const frame2 = await webp.Image.generateFrame({ buffer: still, delay: secondDelay });
    const result = await webp.Image.save(null, {
      width: 512,
      height: 512,
      frames: [frame1, frame2],
      loops: 0,
      bgColor: [0, 0, 0, 0]
    });
    if (result.length <= 450 * 1024) return result;
  }
  throw new Error('Image sticker remains over 450 KB after adaptive compression. Try a smaller image.');
}
async function videoToWebp(buffer, audioSeconds = MAX_SECONDS) {
  const input = tempFile('mp4');
  const output = tempFile('webp');
  const watermarkFile = tempFile('png');
  fs.writeFileSync(input, buffer);

  try {
    // Match the visual track to the encoded audio duration. Convert variable
    // frame-rate sources to smooth 15 FPS and preserve 512px quality unless
    // compression is needed to fit WhatsApp's sticker size limit.
    const duration = Math.max(0.1, Math.min(MAX_SECONDS, Number(audioSeconds) || MAX_SECONDS));
    const attempts = [
      { fps: 15, quality: 88, scale: 512 },
      { fps: 15, quality: 82, scale: 512 },
      { fps: 15, quality: 76, scale: 512 },
      { fps: 15, quality: 70, scale: 512 },
      { fps: 15, quality: 64, scale: 512 },
      { fps: 15, quality: 58, scale: 448 },
      { fps: 15, quality: 52, scale: 448 },
      { fps: 15, quality: 46, scale: 384 },
      { fps: 15, quality: 40, scale: 384 },
      { fps: 15, quality: 34, scale: 320 },
      { fps: 12, quality: 42, scale: 320 },
      { fps: 10, quality: 38, scale: 288 },
      { fps: 8, quality: 32, scale: 256 },
      { fps: 6, quality: 26, scale: 224 },
      { fps: 4, quality: 22, scale: 224 },
      { fps: 2, quality: 18, scale: 192 },
      { fps: 1, quality: 14, scale: 160 }
    ];
    let lastSize = 0;

    for (const attempt of attempts) {
      try { fs.unlinkSync(output); } catch {}

      fs.writeFileSync(watermarkFile, await makeWatermarkPng(attempt.scale));
      await runFfmpeg([
        '-y', '-i', input, '-i', watermarkFile,
        '-t', String(duration),
        '-an',
        '-filter_complex',
        `[0:v]trim=duration=${duration},setpts=PTS-STARTPTS,fps=${attempt.fps}:round=near,scale=${attempt.scale}:${attempt.scale}:force_original_aspect_ratio=decrease,pad=${attempt.scale}:${attempt.scale}:(ow-iw)/2:(oh-ih)/2:color=0x00000000[base];[base][1:v]overlay=(W-w)/2:(H-h)/2+${Math.round(WATERMARK_OFFSET * attempt.scale / 512)}:format=auto`,
        '-loop', '0',
        '-vcodec', 'libwebp',
        '-lossless', '0',
        '-q:v', String(attempt.quality),
        '-compression_level', '6',
        '-preset', 'default',
        output
      ]);

      lastSize = fs.statSync(output).size;

      if (lastSize <= 450 * 1024) {
        const result = fs.readFileSync(output);
        if (!result.length) throw new Error('Could not convert the video to animated WebP.');
        return result;
      }
    }

    throw new Error(
      `Video sticker is still too large (${Math.ceil(lastSize / 1024)} KB) after compression. Try a shorter or simpler video.`
    );
  } finally {
    for (const file of [input, output, watermarkFile]) {
      try { fs.unlinkSync(file); } catch {}
    }
  }
}

async function stickerFromBuffer(buffer, type, audioSeconds) {
  if (type === 'video') return videoToWebp(buffer, audioSeconds);
  // Re-encode existing stickers too, rather than passing through an
  // oversized animated WebP unchanged.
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
  toOpus,
  stickerFromBuffer,
  addStickerExif
};
