'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { getFfmpegPath } = require('../lib/ffmpeg');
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

function createSyntheticMessage(quoted, jid) {
  return {
    key: {
      remoteJid: jid,
      id: quoted.stanzaId,
      participant: quoted.sender || undefined,
      fromMe: false
    },
    message: unwrapMessage(quoted.message)
  };
}

async function downloadViaStream(media, type) {
  const buffer = await collectStream(
    downloadContentFromMessage(media, type === 'document' ? 'document' : 'video')
  );
  if (!buffer.length) throw new Error('WhatsApp returned an empty video stream.');
  return buffer;
}

async function downloadViaMessage(quoted, jid, sock) {
  const buffer = await downloadMediaMessage(
    createSyntheticMessage(quoted, jid),
    'buffer',
    {},
    {
      logger: sock.logger || console,
      reuploadRequest: sock.updateMediaMessage
    }
  );
  if (!buffer?.length) throw new Error('WhatsApp returned an empty video download.');
  return buffer;
}

async function downloadQuotedVideo(quoted, jid, sock, media, type) {
  let streamError;
  try {
    return { buffer: await downloadViaStream(media, type), method: 'stream' };
  } catch (error) {
    streamError = error;
  }

  try {
    return { buffer: await downloadViaMessage(quoted, jid, sock), method: 'message' };
  } catch (messageError) {
    throw new Error(
      'Could not download the replied video. ' +
      'Stream download: ' + (streamError?.message || 'failed') +
      '. Message download: ' + (messageError?.message || 'failed')
    );
  }
}

async function downloadAlternateVideo(quoted, jid, sock, media, type, currentMethod) {
  // Retry with Baileys' other supported media-download path before giving up.
  return currentMethod === 'stream'
    ? downloadViaMessage(quoted, jid, sock)
    : downloadViaStream(media, type);
}

function runFfmpegAttempt(ffmpegPath, inputPath, outputPath, inputOptions, outputOptions) {
  return new Promise((resolve, reject) => {
    const args = [
      '-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
      ...inputOptions,
      '-i', inputPath,
      '-map', '0:a:0',
      '-vn',
      '-map_metadata', '-1',
      ...outputOptions,
      '-c:a', 'libmp3lame',
      '-b:a', '192k',
      '-ar', '44100',
      '-ac', '2',
      '-f', 'mp3',
      outputPath
    ];

    let child;
    try {
      child = spawn(ffmpegPath, args, { windowsHide: true });
    } catch (error) {
      reject(new Error('Unable to start FFmpeg: ' + error.message));
      return;
    }

    let stderr = '';
    child.stderr.on('data', chunk => {
      // Keep only the tail so a malformed file cannot grow this buffer forever.
      stderr = (stderr + chunk.toString()).slice(-6000);
    });
    child.once('error', error => {
      reject(new Error('Unable to start FFmpeg: ' + error.message));
    });
    child.once('close', code => {
      let outputSize = 0;
      try {
        if (fs.existsSync(outputPath)) outputSize = fs.statSync(outputPath).size;
      } catch (_) {}

      if (code === 0 && outputSize > 0) return resolve();
      reject(new Error(
        stderr.trim().slice(-1800) ||
        (code === 0
          ? 'FFmpeg produced an empty audio file.'
          : 'FFmpeg exited with code ' + code + '. The video may not contain a readable audio track.')
      ));
    });
  });
}

async function runFfmpeg(inputPath, outputPath) {
  const ffmpegPath = getFfmpegPath();
  const attempts = [
    {
      name: 'standard decode',
      input: [],
      output: []
    },
    {
      name: 'AAC error recovery',
      // Discard damaged packets, continue decoding after bitstream errors,
      // and inspect more of the container before selecting the audio stream.
      input: [
        '-fflags', '+discardcorrupt+genpts',
        '-err_detect', 'ignore_err',
        '-analyzeduration', '100M',
        '-probesize', '100M'
      ],
      output: [
        '-max_error_rate', '1.0',
        '-af', 'aresample=async=1:first_pts=0'
      ]
    }
  ];

  const failures = [];
  for (const attempt of attempts) {
    try {
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      await runFfmpegAttempt(
        ffmpegPath,
        inputPath,
        outputPath,
        attempt.input,
        attempt.output
      );
      return;
    } catch (error) {
      failures.push(attempt.name + ': ' + (error?.message || error));
    }
  }

  throw new Error(failures.join('\n\n'));
}

function getHelpfulConversionError(error) {
  const detail = String(error?.message || error);
  if (/channel element|SBR|AAC|Invalid data found when processing input/i.test(detail)) {
    return 'The video was downloaded, but its AAC audio stream could not be decoded, even with recovery enabled. The audio track may be damaged or encoded in an unsupported way. Try sending the original video again or use another copy.';
  }
  if (/matches no streams|does not contain any stream|Stream map .* matches no streams/i.test(detail)) {
    return 'This video does not contain a readable audio track.';
  }
  return detail.slice(-900);
}

module.exports = async function toAudio(ctx) {
  const { sock, jid, msg, quoted, reply } = ctx;
  const source = getQuotedMedia(quoted);
  if (!source) {
    return reply('❌ *Usage:* Reply to a video (or video file) with .toaudio.');
  }

  const tempDir = path.join(os.tmpdir(), 'vanguard-toaudio');
  const id = Date.now() + '_' + process.pid + '_' + Math.random().toString(16).slice(2);
  const inputPath = path.join(tempDir, 'input_' + id + '.bin');
  const outputPath = path.join(tempDir, 'audio_' + id + '.mp3');

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    await reply('⏳ *Extracting audio from video...*');

    const downloaded = await downloadQuotedVideo(
      quoted, jid, sock, source.media, source.type
    );
    let input = downloaded.buffer;
    fs.writeFileSync(inputPath, input);

    try {
      await runFfmpeg(inputPath, outputPath);
    } catch (firstError) {
      // A non-empty download can still be incomplete or malformed. Retry once
      // through Baileys' alternate downloader, then run both FFmpeg strategies.
      try {
        const alternateInput = await downloadAlternateVideo(
          quoted, jid, sock, source.media, source.type, downloaded.method
        );
        if (!alternateInput.length) throw new Error('The alternate video download was empty.');
        if (alternateInput.equals(input)) throw firstError;

        input = alternateInput;
        fs.writeFileSync(inputPath, input);
        await runFfmpeg(inputPath, outputPath);
      } catch (retryError) {
        const combinedError = new Error(
          'Audio conversion failed after retrying both media download and FFmpeg recovery.\n' +
          'First attempt: ' + (firstError?.message || firstError) + '\n' +
          'Retry: ' + (retryError?.message || retryError)
        );
        throw combinedError;
      }
    }

    const audio = fs.readFileSync(outputPath);
    if (!audio.length) throw new Error('FFmpeg produced an empty audio file.');

    await sock.sendMessage(jid, {
      audio,
      mimetype: 'audio/mpeg',
      fileName: 'extracted-audio.mp3',
      ptt: false
    }, { quoted: msg });
    await reply('✅ *Audio extracted and sent successfully.*');
  } catch (error) {
    console.error('[TOAUDIO] Conversion failed:', error?.stack || error);
    await reply('❌ *ToAudio failed:* ' + getHelpfulConversionError(error));
  } finally {
    for (const file of [inputPath, outputPath]) {
      try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch (_) {}
    }
  }
};
