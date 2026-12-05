'use strict';

const {
  downloadContentFromMessage,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const { jidToNum } = require('../lib/utils');
const config = require('../config');
const defaults = require('../defaults');
const botName = config.botName || defaults.botName || 'VANGUARD MD';

function unwrapMessage(message) {
  let current = message;
  const wrappers = [
    'deviceSentMessage',
    'ephemeralMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'documentWithCaptionMessage'
  ];
  for (let depth = 0; depth < 10 && current; depth += 1) {
    let next = null;
    for (const key of wrappers) {
      if (current[key]?.message) {
        next = current[key].message;
        break;
      }
    }
    if (!next) break;
    current = next;
  }
  return current;
}

function hasViewOnceFlag(original, payload, media) {
  return Boolean(
    original?.viewOnceMessage || original?.viewOnceMessageV2 ||
    original?.viewOnceMessageV2Extension || payload?.viewOnceMessage ||
    payload?.viewOnceMessageV2 || payload?.viewOnceMessageV2Extension ||
    media?.viewOnce
  );
}

async function collectStream(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new Error('Empty media response');
  return buffer;
}

async function downloadVO(ctx, original, mediaMessage, mediaType) {
  // Fast path for media objects that already carry a usable media URL/path.
  if (mediaMessage?.url || mediaMessage?.directPath) {
    try {
      return await collectStream(await downloadContentFromMessage(mediaMessage, mediaType));
    } catch (error) {
      console.warn('[VV] Direct media download failed; trying message download:', error.message);
    }
  }

  // Quoted-message context can retain the media key even when url/directPath
  // is absent. Let Baileys resolve/re-upload the media using the original key.
  const quoted = ctx.quoted || {};
  const key = {
    remoteJid: quoted.remoteJid || ctx.jid,
    id: quoted.stanzaId || quoted.id,
    fromMe: false
  };
  if (quoted.participant || quoted.sender) {
    key.participant = quoted.participant || quoted.sender;
  }
  if (!key.id || !key.remoteJid) {
    throw new Error('Quoted message key is incomplete; cannot retrieve media');
  }

  const syntheticMessage = { key, message: original };
  const buffer = await downloadMediaMessage(
    syntheticMessage,
    'buffer',
    {},
    { reuploadRequest: ctx.sock.updateMediaMessage }
  );
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new Error('Empty media response');
  }
  return buffer;
}

async function setReaction(ctx, emoji) {
  try {
    if (typeof ctx.react === 'function') {
      await ctx.react(emoji);
    } else if (ctx.msg?.key) {
      await ctx.sock.sendMessage(ctx.msg.key.remoteJid, {
        react: { text: emoji, key: ctx.msg.key }
      });
    }
  } catch (error) {
    console.error('[VV] Reaction update failed:', error.message);
  }
}

function getOwnerJid() {
  const configured = String(config.ownerJid || defaults.ownerJid ||
    config.ownerNumber || defaults.ownerNumber || '').trim();
  if (!configured) return '';
  if (configured.includes('@')) return configured.replace(/:[0-9]+@/, '@');
  const number = configured.replace(/\D/g, '');
  return number ? `${number}@s.whatsapp.net` : '';
}

module.exports = async function viewOnceCommand(ctx) {
  const { reply, sock, jid, msg, quoted, command, isSudo, sender } = ctx;
  const isOwnerForward = command === 'vv2';

  if (!isSudo) return reply('❌ Only owner/sudo can use this command!');
  if (!quoted?.message) {
    return reply(isOwnerForward
      ? '❌ Reply to a view-once message!\nUsage: .vv2 (reply to view-once)'
      : '❌ Reply to a view-once message!\nUsage: .vv (reply to view-once)');
  }

  const original = quoted.message;
  const payload = unwrapMessage(original);
  const image = payload?.imageMessage;
  const video = payload?.videoMessage;
  const mediaMessage = image || video;
  if (!mediaMessage || !hasViewOnceFlag(original, payload, mediaMessage)) {
    return reply('❌ The replied message is not a supported view-once photo or video.');
  }

  const target = isOwnerForward ? getOwnerJid() : jid;
  if (!target) {
    await setReaction(ctx, '❌');
    return;
  }

  await setReaction(ctx, '⏳');
  try {
    const mediaType = image ? 'image' : 'video';
    const media = await downloadVO(ctx, original, mediaMessage, mediaType);

    if (isOwnerForward) {
      await sock.sendMessage(target, {
        text: `VIEW ONCE FORWARDED\nFrom: +${jidToNum(sender)}\nChat: ${jid}`
      });
    }

    const outgoing = image
      ? {
          image: media,
          caption: image.caption || `Powered by ${botName} 🔥`,
          mimetype: image.mimetype || 'image/jpeg'
        }
      : {
          video: media,
          caption: video.caption || `Powered by ${botName} 🔥`,
          mimetype: video.mimetype || 'video/mp4'
        };

    await sock.sendMessage(target, outgoing, {
      quoted: isOwnerForward ? undefined : msg
    });
    await setReaction(ctx, '✅');
  } catch (error) {
    console.error('[VV] View-once retrieval failed:', error.stack || error.message);
    await setReaction(ctx, '⌛');
    await setReaction(ctx, '❌');
  }
};
