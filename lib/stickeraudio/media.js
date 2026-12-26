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
const WATERMARK_OPACITY = 0.65; // 65% opacity
const WATERMARK_OFFSET = 155; // User-selected position B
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

async function getAvSyncTiming(inputBuffer, inputExt = 'mp4') {
  const input = tempFile(inputExt);
  fs.writeFileSync(input, inputBuffer);
  try {
    // Read only the opening two seconds and compare the first decoded PTS values.
    const log = await runFfmpeg([
      '-hide_banner', '-loglevel', 'info', '-i', input,
      '-filter_complex',
      "[0:v:0]select='eq(n,0)',showinfo[v];[0:a:0]aselect='eq(n,0)',ashowinfo[a]",
      '-map', '[v]', '-map', '[a]', '-t', '2', '-f', 'null', '-'
    ]);
    const firstTimestamp = (name) => {
      const match = log.match(new RegExp(
        '\\[Parsed_' + name + '_\\d+[^\\]]*\\][^\\n]*pts_time:([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))'
      ));
      return match ? Number(match[1]) : null;
    };
    const videoStart = firstTimestamp('showinfo');
    const audioStart = firstTimestamp('ashowinfo');
    if (!Number.isFinite(videoStart) || !Number.isFinite(audioStart)) {
      console.warn('[SA] Could not read source A/V start timestamps; using zero offset.');
      return { audioDelaySeconds: 0, videoDelaySeconds: 0 };
    }

    const offset = audioStart - videoStart;
    const timing = {
      audioDelaySeconds: offset > 0.002 ? offset : 0,
      videoDelaySeconds: offset < -0.002 ? -offset : 0
    };
    console.info(
      '[SA] Source A/V offset: audio ' +
      (offset >= 0 ? 'starts after video by ' : 'starts before video by ') +
      Math.abs(offset).toFixed(3) + 's'
    );
    return timing;
  } catch (error) {
    console.warn('[SA] A/V timestamp probe failed; using zero offset:', error?.message || error);
    return { audioDelaySeconds: 0, videoDelaySeconds: 0 };
  } finally {
    try { fs.unlinkSync(input); } catch {}
  }
}

async function toOpus(inputBuffer, inputExt = 'bin', seconds = MAX_SECONDS, syncTiming = {}) {
  const input = tempFile(inputExt);
  const output = tempFile('ogg');
  fs.writeFileSync(input, inputBuffer);
  try {
    const limit = Math.min(MAX_SECONDS, Math.max(1, Number(seconds) || MAX_SECONDS));
    const audioDelayMs = Math.max(0, Math.round((Number(syncTiming.audioDelaySeconds) || 0) * 1000));
    const audioFilters = [];
    if (audioDelayMs > 0) audioFilters.push('adelay=' + audioDelayMs + ':all=1');
    audioFilters.push('asetpts=PTS-STARTPTS', 'aresample=48000:async=0:first_pts=0');
    await runFfmpeg([
      '-y', '-i', input,
      '-map', '0:a:0', '-vn', '-sn', '-dn',
      '-t', String(limit),
      '-map_metadata', '-1',
      '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'on',
      '-compression_level', '5', '-application', 'audio', '-frame_duration', '20',
      '-af', audioFilters.join(','),
      '-ar', '48000', '-avoid_negative_ts', 'make_zero',
      '-f', 'ogg', output
    ]);
    const buffer = fs.readFileSync(output);
    if (buffer.length < 128 || buffer.subarray(0, 4).toString() !== 'OggS') {
      throw new Error('FFmpeg did not produce a valid OGG/Opus audio stream.');
    }

    // Measure the encoded output itself. Input container duration and WhatsApp
    // seconds metadata are often rounded and can create visible/audio drift.
    const probeLog = await runFfmpeg(['-i', output, '-map', '0:a:0', '-f', 'null', '-']);
    const timestamps = [...probeLog.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
    const last = timestamps[timestamps.length - 1];
    const measured = last
      ? Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3])
      : Math.min(limit, Math.max(1, Number(seconds) || limit));
    return { buffer, seconds: Math.max(0.1, Math.min(MAX_SECONDS, measured)) };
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
    `fill="#d9d9d9" fill-opacity="${WATERMARK_OPACITY}" stroke="#000000" stroke-opacity="0.22" ` +
    `stroke-width="${Math.max(0.7, size * 0.0025)}" paint-order="stroke">` +
    `${WATERMARK_TEXT}</text></svg>`
  );
  return sharp(svg).png().toBuffer();
}

async function imageToAnimatedWebp(buffer, seconds) {
  const watermark = await makeWatermarkPng(512);
  const contentWidth = 466;
  const contentHeight = 512;

  // Apply EXIF orientation first so the dimensions below match the pixels
  // that will actually be placed on the sticker canvas.
  const oriented = await sharp(buffer, { animated: false }).rotate().png().toBuffer();
  const metadata = await sharp(oriented).metadata();
  if (!metadata.width || !metadata.height) throw new Error('Unsupported or damaged image.');

  let portrait;
  let left;
  let top;

  if (metadata.width <= contentWidth && metadata.height <= contentHeight) {
    // Small images stay at their original pixel dimensions; do not enlarge
    // them just to fill the sticker frame.
    portrait = oriented;
    left = Math.floor((512 - metadata.width) / 2);
    top = Math.floor((512 - metadata.height) / 2);
  } else {
    // Larger images are scaled proportionally to cover the configured
    // content window, then center-cropped to 466x512.
    portrait = await sharp(oriented)
      .resize(contentWidth, contentHeight, {
        fit: 'cover',
        position: 'centre',
        withoutEnlargement: false
      })
      .png()
      .toBuffer();
    left = Math.floor((512 - contentWidth) / 2);
    top = 0;
  }

  const still = await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([
      { input: portrait, left, top },
      { input: watermark, left: 0, top: WATERMARK_OFFSET }
    ])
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

async function videoToWebp(buffer, audioSeconds = MAX_SECONDS, inputExt = 'mp4', syncTiming = {}) {
  const input = tempFile(inputExt);
  const output = tempFile('webp');
  const watermarkFile = tempFile('png');
  fs.writeFileSync(input, buffer);

  try {
    const animationSeconds = Math.min(MAX_SECONDS, Math.max(0.1, Number(audioSeconds) || MAX_SECONDS));
    // Start with the highest practical sticker canvas and frame rate. Step
    // down only when the 500 KB WhatsApp sticker limit requires it.
    // Keep conversion fast: use one balanced encode for most clips and
    // only one smaller fallback if the WhatsApp 500 KB limit is exceeded.
    const attempts = [
      { fps: 12, quality: 28, scale: 384 },
      { fps: 8, quality: 22, scale: 320 },
      // Extra fallbacks for longer or high-motion clips that narrowly exceed
      // the size budget at 320px. They run only when earlier encodes are too large.
      { fps: 7, quality: 18, scale: 288 },
      { fps: 6, quality: 16, scale: 256 }
    ];
    const videoDelaySeconds = Math.max(0, Number(syncTiming.videoDelaySeconds) || 0);
    const startPad = videoDelaySeconds > 0.002
      ? 'start_mode=clone:start_duration=' + videoDelaySeconds.toFixed(3) + ':'
      : '';
    const targetBytes = 480 * 1024;
    let lastSize = 0;

    for (const attempt of attempts) {
      try { fs.unlinkSync(output); } catch {}

      const watermark = await makeWatermarkPng(attempt.scale);
      fs.writeFileSync(watermarkFile, watermark);
      const contentWidth = Math.round(attempt.scale * 466 / 512);
      const filterComplex =
        '[0:v]setpts=PTS-STARTPTS,fps=' + attempt.fps +
        ':round=near,scale=' + contentWidth + ':' + attempt.scale +
        ':force_original_aspect_ratio=decrease:flags=lanczos,pad=' +
        attempt.scale + ':' + attempt.scale +
        ':(ow-iw)/2:(oh-ih)/2:color=black@0,' +
        'tpad=' + startPad + 'stop_mode=clone:stop_duration=' + animationSeconds +
        '[base];[base][1:v]overlay=(W-w)/2:(H-h)/2+' +
        Math.round(WATERMARK_OFFSET * attempt.scale / 512) + ':format=auto';

      await runFfmpeg([
        '-y', '-i', input, '-i', watermarkFile,
        '-filter_complex', filterComplex,
        '-t', String(animationSeconds),
        '-an', '-fps_mode', 'cfr',
        '-vcodec', 'libwebp', '-lossless', '0',
        '-q:v', String(attempt.quality),
        '-compression_level', '0', '-threads', '0',
        '-preset', 'picture', '-loop', '0',
        output
      ]);

      lastSize = fs.statSync(output).size;
      console.info(
        '[SA] Video encode attempt ' + animationSeconds.toFixed(3) + 's / ' +
        attempt.fps + ' FPS / ' + attempt.scale + 'px / q' +
        attempt.quality + ': ' + Math.ceil(lastSize / 1024) + ' KB'
      );

      if (lastSize <= targetBytes) {
        const result = fs.readFileSync(output);
        if (!result.length) throw new Error('Could not convert the video to animated WebP.');
        return result;
      }
    }

    throw new Error(
      'Could not fit the full ' + animationSeconds.toFixed(3) +
      's animation under the 500 KB sticker limit after ' +
      attempts.length + ' adaptive encodes (last attempt: ' +
      Math.ceil(lastSize / 1024) + ' KB). Try a shorter or simpler source video.'
    );
  } finally {
    for (const file of [input, output, watermarkFile]) {
      try { fs.unlinkSync(file); } catch {}
    }
  }
}
async function stickerFromBuffer(buffer, type, audioSeconds, syncTiming = {}) {
  if (type === 'video') return videoToWebp(buffer, audioSeconds, 'mp4', syncTiming);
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
  getAvSyncTiming,
  ttsBuffer,
  detectTtsLanguage,
  toOpus,
  stickerFromBuffer,
  addStickerExif
};
