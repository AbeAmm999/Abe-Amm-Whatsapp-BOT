'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const {
  downloadContentFromMessage,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');

function unwrapMessage(message) {
  let current = message || {};
  for (let i = 0; i < 4; i++) {
    const next = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getQuotedMedia(quoted) {
  const message = unwrapMessage(quoted?.message);
  if (!message) return null;
  if (message.videoMessage) return { media: message.videoMessage, type: 'video' };
  if (message.documentMessage && /video\//i.test(message.documentMessage.mimetype || '')) {
    return { media: message.documentMessage, type: 'document' };
  }
  return null;
}

async function collectStream(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function downloadQuotedVideo(quoted, jid, sock, media, type) {
  let lastError;
  try {
    const buffer = await collectStream(downloadContentFromMessage(media, type === 'document' ? 'document' : 'video'));
    if (buffer.length) return buffer;
    lastError = new Error('WhatsApp returned an empty video stream.');
  } catch (error) {
    lastError = error;
  }

  try {
    const syntheticMessage = {
      key: {
        remoteJid: jid,
        id: quoted.stanzaId,
        participant: quoted.sender || undefined,
        fromMe: false
      },
      message: unwrapMessage(quoted.message)
    };
    const buffer = await downloadMediaMessage(syntheticMessage, 'buffer', {}, {
      logger: sock.logger || console,
      reuploadRequest: sock.updateMediaMessage
    });
    if (buffer?.length) return buffer;
  } catch (error) {
    lastError = error;
  }
  throw new Error('Could not download the replied video. ' + (lastError?.message || 'Please try again.'));
}

function runFfmpeg(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    let ffmpegPath = 'ffmpeg';
    try {
      ffmpegPath = require('ffmpeg-static') || 'ffmpeg';
    } catch (_) {}

    const args = [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', inputPath,
      '-map', '0:a:0', '-vn', '-map_metadata', '-1',
      '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '44100', '-ac', '2',
      '-f', 'mp3', outputPath
    ];
    const child = spawn(ffmpegPath, args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', error => reject(new Error('Unable to start FFmpeg: ' + error.message)));
    child.on('close', code => {
      if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) return resolve();
      reject(new Error(stderr.trim().slice(-700) || `FFmpeg exited with code ${code}. The video may not contain an audio track.`));
    });
  });
}

module.exports = async function toAudio(ctx) {
  const { sock, jid, msg, quoted, reply } = ctx;
  const source = getQuotedMedia(quoted);
  if (!source) {
    return reply('❌ *Usage:* Reply to a video (or video file) with `.toaudio`.');
  }

  const tempDir = path.join(os.tmpdir(), 'vanguard-toaudio');
  const id = `${Date.now()}_${process.pid}_${Math.random().toString(16).slice(2)}`;
  const inputPath = path.join(tempDir, `input_${id}.bin`);
  const outputPath = path.join(tempDir, `audio_${id}.mp3`);

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    await reply('⏳ *Extracting audio from video...*');
    const input = await downloadQuotedVideo(quoted, jid, sock, source.media, source.type);
    if (!input?.length) throw new Error('The downloaded video is empty.');
    fs.writeFileSync(inputPath, input);

    await runFfmpeg(inputPath, outputPath);
    const audio = fs.readFileSync(outputPath);
    await sock.sendMessage(jid, {
      audio,
      mimetype: 'audio/mpeg',
      fileName: 'extracted-audio.mp3',
      ptt: false
    }, { quoted: msg });
    await reply('✅ *Audio extracted and sent successfully.*');
  } catch (error) {
    console.error('[TOAUDIO] Conversion failed:', error?.stack || error);
    await reply('❌ *ToAudio failed:* ' + String(error?.message || error).slice(0, 500));
  } finally {
    for (const file of [inputPath, outputPath]) {
      try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch (_) {}
    }
  }
};
