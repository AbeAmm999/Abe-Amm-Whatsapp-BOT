'use strict';

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { jidToNum } = require('../lib/utils');
const config = require('../config');
const defaults = require('../defaults');
const botName = config.botName || defaults.botName || 'VANGUARD MD';

function unwrapMessage(message) {
  let current = message;
  for (let i = 0; i < 8 && current; i += 1) {
    const wrapped = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message;
    if (!wrapped) break;
    current = wrapped;
  }
  return current;
}

async function downloadVO(mediaMessage, mediaType) {
  if (!mediaMessage || (!mediaMessage.url && !mediaMessage.directPath)) {
    throw new Error('No downloadable media reference in quoted ViewOnce payload');
  }
  const stream = await downloadContentFromMessage(mediaMessage, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new Error('Downloaded media is empty');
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

module.exports = async function viewOnceCommand(ctx) {
  const {
    reply, sock, jid, msg, quoted, command, isSudo, sender
  } = ctx;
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
  const isViewOnce = Boolean(
    original.viewOnceMessage || original.viewOnceMessageV2 ||
    original.viewOnceMessageV2Extension || image?.viewOnce || video?.viewOnce
  );

  if (!isViewOnce || (!image && !video)) {
    return reply('❌ The replied message is not a supported view-once photo or video.');
  }

  await setReaction(ctx, '⏳');
  try {
    const mediaType = image ? 'image' : 'video';
    const mediaMessage = image || video;
    const media = await downloadVO(mediaMessage, mediaType);
    const target = isOwnerForward
      ? `${config.ownerNumber || defaults.ownerNumber}@s.whatsapp.net`
      : jid;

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
    console.error('[VV] View-once retrieval failed:', error.message);
    await setReaction(ctx, '⌛');
    await setReaction(ctx, '❌');
  }
};
