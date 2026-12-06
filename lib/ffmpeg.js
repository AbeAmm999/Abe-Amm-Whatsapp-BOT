'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

function executable(file) {
  if (!file || typeof file !== 'string') return false;
  try {
    fs.accessSync(file, fs.constants.X_OK);
    return fs.statSync(file).isFile();
  } catch (_) {
    return false;
  }
}

function getFfmpegPath() {
  const candidates = [];
  if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH);

  try {
    const packaged = require('ffmpeg-static');
    if (packaged) candidates.push(packaged);
  } catch (_) {}

  candidates.push(
    '/usr/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/bin/ffmpeg',
    path.join(os.homedir(), '.local', 'bin', 'ffmpeg')
  );

  for (const candidate of candidates) {
    if (executable(candidate)) return candidate;
  }

  // Resolve a system-installed ffmpeg from PATH without assuming a fixed path.
  for (const directory of String(process.env.PATH || '').split(path.delimiter)) {
    if (!directory) continue;
    const candidate = path.join(directory, 'ffmpeg');
    if (executable(candidate)) return candidate;
  }

  throw new Error(
    'FFmpeg executable was not found. The project declares ffmpeg-static, ' +
    'but its binary is missing or not executable in this hosting installation. ' +
    'Reinstall project dependencies in the hosting panel (npm install), then restart the bot. ' +
    'You can also set FFMPEG_PATH to the full path of an installed FFmpeg binary.'
  );
}

module.exports = { getFfmpegPath };
