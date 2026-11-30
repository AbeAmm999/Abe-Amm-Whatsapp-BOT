'use strict';

const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const sharp = require('sharp');
const config = require('../config');
const defaults = require('../defaults');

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

function locateImage(ctx) {
  const msg = ctx.msg;
  const current = unwrap(msg?.message);
  if (current.imageMessage) return { content: current, quoted: false };
  const info = current.extendedTextMessage?.contextInfo || {};
  const quoted = unwrap(info.quotedMessage);
  if (quoted.imageMessage) return {
    content: quoted,
    quoted: true,
    stanzaId: info.stanzaId,
    participant: info.participant,
    remoteJid: info.remoteJid || msg?.key?.remoteJid
  };
  return null;
}

module.exports = async function stickerCircle(ctx) {
  const { sock, msg, jid } = ctx;
  let media;
  try {
    media = locateImage(ctx);
    if (!media) {
      return sock.sendMessage(jid, { text: 'Send an image or reply to an image with .stickercircle' }, { quoted: msg });
    }
    await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } });
    const target = media.quoted ? {
      key: {
        remoteJid: media.remoteJid || jid,
        id: media.stanzaId,
        participant: media.participant,
        fromMe: false
      },
      message: media.content
    } : msg;
    const input = await downloadMediaMessage(target, 'buffer', {}, {
      logger: console,
      reuploadRequest: sock.updateMediaMessage?.bind(sock)
    });
    if (!input?.length) throw new Error('WhatsApp returned an empty image.');

    // Crop to a centered square and apply an alpha circle mask locally; no API key or uploader required.
    const metadata = await sharp(input, { failOn: 'none' }).rotate().metadata();
    if (!metadata.width || !metadata.height) throw new Error('Unsupported or damaged image.');
    const side = Math.min(metadata.width, metadata.height);
    const left = Math.floor((metadata.width - side) / 2);
    const top = Math.floor((metadata.height - side) / 2);
    const mask = Buffer.from(`<svg width="${side}" height="${side}" xmlns="http://www.w3.org/2000/svg"><circle cx="${side/2}" cy="${side/2}" r="${side/2}" fill="white"/></svg>`);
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
    await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } });
  } catch (error) {
    console.error('[STICKERCIRCLE]', error?.stack || error);
    try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
    await sock.sendMessage(jid, { text: `Failed to create circular sticker: ${String(error?.message || error).slice(0, 250)}` }, { quoted: msg });
  }
};
