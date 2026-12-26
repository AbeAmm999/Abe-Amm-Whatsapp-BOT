'use strict';

const path = require('path');
const { getSelection, setSelection, clearSelection, TTL } = require('../lib/stickeraudio/cache');
const { MAX_SECONDS, downloadMedia, getAvSyncTiming, ttsBuffer, toOpus, stickerFromBuffer, addStickerExif } = require('../lib/stickeraudio/media');
const { sendSoundSticker } = require('../lib/stickeraudio/send');

const VISUAL_TYPES = new Set(['image', 'video', 'sticker']);
const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|amr|wma|3gp)$/i;

function unwrap(content) {
  let current = content || {};
  for (let i = 0; i < 5; i++) {
    const key = Object.keys(current)[0];
    if (key === 'ephemeralMessage' || key === 'viewOnceMessage' || key === 'viewOnceMessageV2' || key === 'viewOnceMessageV2Extension' || key === 'documentWithCaptionMessage') {
      current = current[key]?.message || current[key] || {};
    } else break;
  }
  return current;
}

function mediaInfo(content) {
  const message = unwrap(content);
  for (const [key, type] of [
    ['imageMessage', 'image'], ['videoMessage', 'video'], ['stickerMessage', 'sticker'], ['audioMessage', 'audio'], ['documentMessage', 'document']
  ]) {
    const media = message[key];
    if (!media) continue;
    if (type === 'document') {
      const mime = String(media.mimetype || '').toLowerCase();
      const name = String(media.fileName || '');
      if (mime.startsWith('audio/') || AUDIO_EXT.test(name)) return { type: 'audio', downloadType: 'document', media, message };
      if (mime.startsWith('image/')) return { type: 'image', downloadType: 'document', media, message };
      if (mime.startsWith('video/')) return { type: 'video', downloadType: 'document', media, message };
      return { type: 'document', downloadType: 'document', media, message };
    }
    return { type, downloadType: type, media, message };
  }
  return null;
}

function getContext(message) {
  const content = unwrap(message?.message);
  for (const value of Object.values(content)) {
    if (value?.contextInfo?.quotedMessage) return value.contextInfo;
  }
  return null;
}

function getQuotedMessageKey(quoted, jid, sock) {
  if (!quoted) return null;
  if (quoted.key?.id) return quoted.key;

  const id = quoted.stanzaId || quoted.id;
  if (!id) return null;

  const sender = quoted.sender || quoted.participant || quoted.participantJid;
  const botJid = String(sock?.user?.id || '').split(':')[0];
  const normalizedSender = String(sender || '').split(':')[0];
  const fromMe = quoted.fromMe === true || Boolean(botJid && normalizedSender && normalizedSender === botJid);
  const key = { remoteJid: jid, id, fromMe };
  if (sender && String(jid).endsWith('@g.us')) key.participant = sender;
  return key;
}

async function deleteSourceVideo(sock, jid, key) {
  if (!key?.id) return false;
  try {
    await sock.sendMessage(jid, { delete: key });
    return true;
  } catch (error) {
    console.error('[SA] Could not delete source video:', error?.message || error);
    return false;
  }
}

function help(prefix) {
  const cmd = `${prefix || '.'}sa`;
  return [
    `🔊 *${cmd} — WhatsApp Sound Sticker*`,
    '',
    `1. Reply to an image or sticker: *${cmd} Hello there*`,
    `2. Send an image with caption: *${cmd} Hello there*`,
    `3. Reply to a video with *${cmd}* to use its own audio.`,
    `4. Combine two existing messages: reply to the image/sticker or audio with *${cmd}*, then reply to the other with *${cmd}* within 1 minute.`,
    `5. Reply to an audio note with *${cmd}* if that audio note itself replies to an image/sticker/video.`,
    '',
    `Use *${cmd} cancel* to clear a saved selection.`,
    `_Audio duration follows the source length; the sticker file must remain within 500 KB._`
  ].join('\n');
}

async function makeAudioPlan({ current, quoted, text, selected }) {
  // When the command is sent as a reply to an audio note that itself
  // quotes a visual, the current message is the audio source and the quoted
  // message is the visual. Combine them immediately instead of asking for a
  // second command.
  if (current?.type === 'audio' && quoted && VISUAL_TYPES.has(quoted.type)) {
    return { visual: quoted, audio: { source: 'current', info: current } };
  }

  if (current && VISUAL_TYPES.has(current.type)) {
    if (quoted?.type === 'audio') return { visual: current, audio: { source: 'quoted', info: quoted } };
    if (selected?.type === 'audio') return { visual: current, audio: { source: 'saved', info: selected.media } };
    if (text) return { visual: current, audio: { source: 'tts', text } };
    if (current.type === 'video') return { visual: current, audio: { source: 'visual', info: current } };
    return { message: 'This image has no audio source. Add text after .sa, reply to an audio note, or select an audio message first.' };
  }

  if (quoted && VISUAL_TYPES.has(quoted.type)) {
    if (text) return { visual: quoted, audio: { source: 'tts', text } };
    if (selected?.type === 'audio') return { visual: quoted, audio: { source: 'saved', info: selected.media } };
    if (quoted.type === 'video') return { visual: quoted, audio: { source: 'visual', info: quoted } };
    return { select: { type: 'visual', media: quoted }, message: 'Image/sticker selected. Now reply to the voice note or audio file with .sa within 1 minute.' };
  }

  if (quoted?.type === 'audio') {
    if (selected?.type === 'visual') return { visual: selected.media, audio: { source: 'quoted', info: quoted } };
    const nestedQuoted = quoted.media?.contextInfo?.quotedMessage;
    const nested = nestedQuoted ? mediaInfo(nestedQuoted) : null;
    if (nested && VISUAL_TYPES.has(nested.type)) return { visual: nested, audio: { source: 'quoted', info: quoted } };
    return { select: { type: 'audio', media: quoted }, message: 'Audio selected. Now reply to the image, sticker or video with .sa within 1 minute.' };
  }

  if (selected) {
    return { message: `You already have a ${selected.type} selected. Reply to the ${selected.type === 'audio' ? 'image/sticker/video' : 'audio note'} with .sa, or use .sa cancel.` };
  }
  return { message: help('.') };
}

module.exports = async function stickerAudio(ctx) {
  const { sock, msg, jid, args = [], quoted, reply, react, sender, prefix } = ctx;
  const userId = sender || msg.key?.participant || msg.key?.remoteJid || 'unknown';
  const text = args.join(' ').trim();
  const lower = text.toLowerCase();

  if (lower === 'cancel' || lower === 'batal') {
    const removed = clearSelection(jid, userId);
    return reply(removed ? '✅ Saved .sa selection cleared.' : 'There is no saved .sa selection.');
  }

  const current = mediaInfo(msg.message);
  const quotedMedia = quoted?.message ? mediaInfo(quoted.message) : null;
  const selected = getSelection(jid, userId);
  const plan = await makeAudioPlan({ current, quoted: quotedMedia, text, selected });

  if (plan.select) {
    setSelection(jid, userId, plan.select.type, plan.select.media);
    return reply(`${plan.message}\n\nSelection expires in ${TTL / 60000} minute.`);
  }
  if (plan.message) return reply(plan.message === help('.') ? help(prefix) : plan.message);

  // Delete only the actual source video, and only after the generated sticker
  // has been successfully relayed. Never delete an unrelated selected image/audio.
  let sourceVideoKey = null;
  if (plan.visual?.type === 'video') {
    if (current?.type === 'video') sourceVideoKey = msg.key;
    else if (quotedMedia?.type === 'video') sourceVideoKey = getQuotedMessageKey(quoted, jid, sock);
  }

  try {
    await react?.('⏳');
    // Download independent media concurrently. When the video supplies both
    // picture and sound, reuse its single download instead of downloading twice.
    const visualPromise = downloadMedia(plan.visual.media, plan.visual.downloadType);
    let audioExt = 'bin';
    let audioInputPromise;

    if (plan.audio.source === 'tts') {
      audioExt = 'mp3';
      audioInputPromise = ttsBuffer(plan.audio.text);
    } else {
      const audioInfo = plan.audio.info;
      if (!audioInfo?.media) throw new Error('The selected audio message is unavailable. Please select it again.');
      audioExt = audioInfo.downloadType === 'document'
        ? (path.extname(audioInfo.media.fileName || '').slice(1) || 'bin')
        : audioInfo.downloadType === 'audio' ? 'ogg' : audioInfo.downloadType === 'video' ? 'mp4' : 'bin';
      audioInputPromise = plan.audio.source === 'visual' && audioInfo === plan.visual
        ? visualPromise
        : downloadMedia(audioInfo.media, audioInfo.downloadType);
    }

    const [visualBuffer, audioInput] = await Promise.all([visualPromise, audioInputPromise]);

    // Correct timestamp offsets only when audio and picture come from the same video.
    // Separate audio/TTS intentionally starts at zero with the selected visual.
    const syncTiming = plan.audio.source === 'visual' && plan.visual.type === 'video'
      ? await getAvSyncTiming(visualBuffer, 'mp4')
      : { audioDelaySeconds: 0, videoDelaySeconds: 0 };
    // Use the real media end (up to 60s), not rounded WhatsApp duration metadata.
    const audio = await toOpus(audioInput, audioExt, MAX_SECONDS, syncTiming);
    const webpBuffer = await stickerFromBuffer(visualBuffer, plan.visual.type, audio.seconds, syncTiming);
    const config = require('../config');
    const stickerBuffer = await addStickerExif(
      webpBuffer,
      config.stickerPackname || config.sticker_packname || config.packname || config.botName,
      config.stickerAuthor || config.sticker_author || config.author || config.botName
    );

    await sendSoundSticker(sock, jid, stickerBuffer, audio.buffer, audio.seconds, msg);

    // Keep the source available throughout download/conversion/upload. Delete it
    // only after sendSoundSticker resolves successfully.
    if (sourceVideoKey) {
      const deleted = await deleteSourceVideo(sock, jid, sourceVideoKey);
      if (!deleted) console.warn('[SA] Sticker sent, but source video could not be deleted.');
    }

    clearSelection(jid, userId);
    await react?.('✅');
  } catch (error) {
    console.error('[SA] Sound sticker error:', error?.stack || error);
    try { if (react) await react('❌'); } catch {}
    await reply(`❌ Failed to create sound sticker.\n${String(error?.message || error).slice(0, 500)}`);
  } finally {
  }
};
