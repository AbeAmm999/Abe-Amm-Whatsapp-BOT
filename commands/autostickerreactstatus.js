'use strict';

const config = require('../config');
const defaults = require('../defaults');

module.exports = async ctx => {
  if (!ctx.isSudo && !ctx.isOwner && !ctx.isMaster) {
    return ctx.reply('❌ Only sudo/owner can use this command!');
  }

  const option = String(ctx.args?.[0] || '').toLowerCase();
  if (!['on', 'off'].includes(option)) {
    const enabled = config.autoStickerReactStatus ?? defaults.autoStickerReactStatus ?? false;
    return ctx.reply(
      '🎭 *AUTO STICKER REACT STATUS*\n' +
      'Usage: *.autostickerreactstatus on/off*\n' +
      'Current: ' + (enabled ? '✅ ON' : '❌ OFF') + '\n' +
      'Sticker source: your saved stickers from *.SSR*\n' +
      'Save at least one sticker with *.SSR* before enabling. Native custom-sticker key mapping is experimental.'
    );
  }

  config.autoStickerReactStatus = option === 'on';
  return ctx.reply(
    '🎭 *AUTO STICKER REACT STATUS*\n' +
    (config.autoStickerReactStatus
      ? '✅ ON — Bot will send a native WhatsApp Story Sticker Reaction using a sticker saved with .SSR.'
      : '❌ OFF — Automatic story sticker reactions are disabled.') +
    '\nSticker source: *.SSR* collection. Native reaction mode.'
  );
};
