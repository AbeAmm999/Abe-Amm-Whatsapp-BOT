'use strict';

const {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} = require('@whiskeysockets/baileys');

async function sendSoundSticker(sock, jid, stickerBuffer, audioBuffer, seconds, quoted) {
  const stickerSize = Buffer.byteLength(stickerBuffer);
  const MAX_STICKER_BYTES = 500 * 1024;
  if (stickerSize > MAX_STICKER_BYTES) {
    throw new Error(`Sticker is too large (${Math.ceil(stickerSize / 1024)} KB). Maximum allowed by this sender is 500 KB.`);
  }

  if (typeof sock.waUploadToServer !== 'function') {
    throw new Error('This Baileys build does not expose waUploadToServer; sound-sticker upload is unavailable.');
  }

  const upload = sock.waUploadToServer.bind(sock);
  const durationSeconds = Math.max(1, Math.min(60, Math.ceil(Number(seconds) || 1)));
  const uploadOptions = { upload, logger: console };
  const [stickerPayload, audioPayload] = await Promise.all([
    prepareWAMessageMedia({ sticker: stickerBuffer, mimetype: 'image/webp' }, uploadOptions),
    prepareWAMessageMedia({ audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false, seconds: durationSeconds }, uploadOptions)
  ]);

  if (!stickerPayload?.stickerMessage || !audioPayload?.audioMessage) {
    throw new Error('Baileys did not return both sticker and audio upload payloads.');
  }

  const stickerMessage = {
    ...stickerPayload.stickerMessage,
    isAnimated: true,
    audioMessage: {
      ...audioPayload.audioMessage,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: false,
      seconds: durationSeconds
    }
  };
  const content = { stickerMessage };
  const message = generateWAMessageFromContent(jid, content, {
    userJid: sock.user?.id,
    quoted: quoted || undefined
  });
  await sock.relayMessage(jid, message.message, { messageId: message.key.id });
  return message;
}

module.exports = { sendSoundSticker };
