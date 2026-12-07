'use strict';

const {
  downloadContentFromMessage,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const { jidToNum } = require('../lib/utils');
const fs = require('fs');
const { getViewOnce } = require('../lib/messageStore');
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
  // Prefer the media cache populated when the original View Once arrived.
  // Quoted View Once payloads may omit url/directPath, so a reconstructed
  // WAMessage cannot always be downloaded directly by Baileys.
  const quotedId = ctx.quoted?.stanzaId || ctx.quoted?.id;
  if (quotedId) {
    try {
      const cached = getViewOnce(quotedId);
      if (cached?.media_path && fs.existsSync(cached.media_path)) {
        const buffer = fs.readFileSync(cached.media_path);
        if (buffer.length) return buffer;
      }
    } catch (error) {
      console.warn('[VV] Cached View Once lookup failed:', error.message);
    }
  }

  // Try direct media download first when Baileys has a usable media path.
  if (mediaMessage?.url || mediaMessage?.directPath) {
    try {
      return await collectStream(await downloadContentFromMessage(mediaMessage, mediaType));
    } catch (error) {
      console.warn('[VV] Direct media download failed; trying quoted-message reupload:', error.message);
    }
  }

  // Rebuild the quoted message key so Baileys can request a fresh media URL.
  const quoted = ctx.quoted || {};
  const remoteJid = quoted.remoteJid || ctx.jid;
  const id = quoted.stanzaId || quoted.id;
  if (!id || !remoteJid) {
    throw new Error('Quoted message key is incomplete; cannot retrieve media');
  }

  const ownJid = String(ctx.sock?.user?.id || '').replace(/:\d+@/, '@');
  const quotedSender = String(quoted.participant || quoted.sender || '').replace(/:\d+@/, '@');
  const key = { remoteJid, id, fromMe: Boolean(quoted.fromMe || (ownJid && quotedSender === ownJid)) };
  if (remoteJid.endsWith('@g.us') && quotedSender) key.participant = quotedSender;

  const syntheticMessage = { key, message: original };
  let downloadSource = syntheticMessage;

  // If WhatsApp's quoted payload has no URL/directPath at all, request a
  // fresh upload explicitly. reuploadRequest alone only helps after an
  // HTTP media fetch has started and the server reports an expired URL.
  if (!mediaMessage?.url && !mediaMessage?.directPath &&
      typeof ctx.sock?.updateMediaMessage === 'function') {
    try {
      const refreshed = await ctx.sock.updateMediaMessage(syntheticMessage);
      if (refreshed?.message) downloadSource = refreshed;
    } catch (refreshError) {
      console.warn('[VV] Explicit media re-upload failed:', refreshError.message);
    }
  }

  const refreshedPayload = unwrapMessage(downloadSource.message);
  const refreshedMedia = refreshedPayload?.[mediaType + 'Message'] || mediaMessage;
  if (refreshedMedia?.url || refreshedMedia?.directPath) {
    try {
      return await collectStream(await downloadContentFromMessage(refreshedMedia, mediaType));
    } catch (error) {
      console.warn('[VV] Refreshed direct download failed; trying Baileys message download:', error.message);
    }
  }

  const buffer = await downloadMediaMessage(
    downloadSource,
    'buffer',
    {},
    { reuploadRequest: message => ctx.sock.updateMediaMessage(message) }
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
