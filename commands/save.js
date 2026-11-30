'use strict';

const fs = require('fs');
const {
  downloadContentFromMessage,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const config = require('../config');
const defaults = require('../defaults');
const messageStore = require('../lib/messageStore');

const botName = config.botName || defaults.botName || 'VANGUARD MD';
const STATUS_JID = 'status@broadcast';

function unwrapMessage(message) {
  let current = message || {};
  for (let i = 0; i < 8; i++) {
    const next = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message ||
      current.deviceSentMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function findMedia(message) {
  const m = unwrapMessage(message);
  if (m.imageMessage) return { type: 'image', media: m.imageMessage };
  if (m.videoMessage) return { type: 'video', media: m.videoMessage };
  if (m.audioMessage) return { type: 'audio', media: m.audioMessage };
  if (m.documentMessage) return { type: 'document', media: m.documentMessage };
  if (m.stickerMessage) return { type: 'sticker', media: m.stickerMessage };
  return null;
}

async function streamToBuffer(media, type) {
  const stream = await downloadContentFromMessage(media, type);
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function buildQuotedEnvelope(quoted, jid) {
  const remoteJid = quoted.remoteJid || quoted.contextInfo?.remoteJid || STATUS_JID;
  const id = quoted.stanzaId || quoted.id || quoted.key?.id;
  const participant = quoted.participant || quoted.sender ||
    quoted.contextInfo?.participant || undefined;

  return {
    key: {
      remoteJid,
      id,
      participant,
      fromMe: false
    },
    message: unwrapMessage(quoted.message)
  };
}

function getCachedStatus(stanzaId) {
  if (!stanzaId) return null;
  const lookup = messageStore.getStored ||
    (typeof messageStore.saveMessage?.getStored === 'function'
      ? messageStore.saveMessage.getStored
      : null);
  if (typeof lookup !== 'function') return null;
  try {
    const stored = lookup(stanzaId);
    if (!stored || stored.jid !== STATUS_JID || !stored.mediaPath) return null;
    if (!fs.existsSync(stored.mediaPath)) return null;
    const buffer = fs.readFileSync(stored.mediaPath);
    if (!buffer.length) return null;
    return { stored, buffer };
  } catch (error) {
    console.error('[SAVE STATUS] Cached status lookup failed:', error?.message || error);
    return null;
  }
}

async function downloadQuoted(quoted, jid, sock, found) {
  const stanzaId = quoted.stanzaId || quoted.id || quoted.key?.id;

  // First use the local copy captured when the status arrived. Status reply
  // previews frequently omit mediaUrl/directPath, so this is the reliable path.
  const cached = getCachedStatus(stanzaId);
  if (cached) {
    return { buffer: cached.buffer, stored: cached.stored };
  }

  let lastError;
  try {
    const direct = await streamToBuffer(found.media, found.type);
    if (direct.length) return { buffer: direct, stored: null };
    lastError = new Error('WhatsApp returned an empty media stream.');
  } catch (error) {
    lastError = error;
  }

  try {
    const envelope = buildQuotedEnvelope(quoted, jid);
    const buffer = await downloadMediaMessage(envelope, 'buffer', {}, {
      logger: sock.logger || console,
      reuploadRequest: typeof sock.updateMediaMessage === 'function'
        ? sock.updateMediaMessage.bind(sock)
        : undefined
    });
    if (buffer?.length) return { buffer, stored: null };
  } catch (error) {
    lastError = error;
  }

  throw new Error(
    'WhatsApp did not include downloadable media in this reply, and no cached copy was found. ' +
    'The bot must have received the status while connected before you reply to it. ' +
    (lastError?.message || '')
  );
}

function normalizeOwnerJid(value) {
  const number = String(value || '').replace(/[^0-9]/g, '');
  return number ? `${number}@s.whatsapp.net` : '';
}

module.exports = async function saveStatus(ctx) {
  const { reply, sock, jid, quoted, command, isSudo } = ctx;
  if (!isSudo) return reply('❌ Only owner/sudo can use this command!');

  if (!quoted?.message) {
    return reply(command === 'save2'
      ? '❌ Reply to a status with `.save2` to forward it to the owner inbox.'
      : '❌ Reply to a status with `.save` to save it in this chat.');
  }

  const message = unwrapMessage(quoted.message);
  const found = findMedia(message);
  const destination = command === 'save2'
    ? normalizeOwnerJid(config.ownerNumber || defaults.ownerNumber)
    : jid;

  if (command === 'save2' && !destination) {
    return reply('❌ Owner number is not configured. Check config.js/defaults.js.');
  }

  try {
    if (found) {
      const result = await downloadQuoted(quoted, jid, sock, found);
      const buffer = result.buffer;
      const stored = result.stored || {};
      if (!buffer?.length) throw new Error('Downloaded media is empty.');

      const caption = found.media.caption || stored.caption ||
        `> *${botName} is on Fire* 🔥`;

      if (found.type === 'image') {
        await sock.sendMessage(destination, {
          image: buffer,
          caption,
          mimetype: found.media.mimetype || stored.mimetype || 'image/jpeg'
        });
      } else if (found.type === 'video') {
        await sock.sendMessage(destination, {
          video: buffer,
          caption,
          mimetype: found.media.mimetype || stored.mimetype || 'video/mp4'
        });
      } else if (found.type === 'audio') {
        await sock.sendMessage(destination, {
          audio: buffer,
          mimetype: found.media.mimetype || stored.mimetype || 'audio/ogg; codecs=opus',
          ptt: found.media.ptt ?? Boolean(stored.ptt)
        });
      } else if (found.type === 'document') {
        await sock.sendMessage(destination, {
          document: buffer,
          mimetype: found.media.mimetype || stored.mimetype || 'application/octet-stream',
          fileName: found.media.fileName || stored.fileName || 'saved-file'
        });
      } else if (found.type === 'sticker') {
        await sock.sendMessage(destination, {
          sticker: buffer,
          mimetype: found.media.mimetype || 'image/webp'
        });
      }

      return reply(command === 'save2'
        ? '✅ Status forwarded to owner inbox.'
        : '✅ Status media saved successfully.');
    }

    const text = message.conversation ||
      message.extendedTextMessage?.text ||
      message.imageMessage?.caption ||
      message.videoMessage?.caption ||
      message.documentMessage?.caption;
    if (text) {
      await sock.sendMessage(destination, { text });
      return reply(command === 'save2'
        ? '✅ Text status forwarded to owner inbox.'
        : '✅ Text status saved successfully.');
    }

    return reply('❌ Unsupported status type. Reply to a text, image, video, audio, sticker or document status.');
  } catch (error) {
    console.error('[SAVE STATUS] Failed:', error?.stack || error);
    return reply('❌ *Status save failed:* ' + String(error?.message || error).slice(0, 650));
  }
};
