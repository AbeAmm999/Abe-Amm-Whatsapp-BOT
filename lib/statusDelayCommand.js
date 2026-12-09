'use strict';
const config = require('../config');
const statusStickerStore = require('./statusStickerStore');
const DELAY_KEYS = {
  autoviewstatus: 'autoViewStatusDelayMs',
  autoreactstatus: 'autoReactStatusDelayMs',
  autosrstatus: 'autoStickerReactStatusDelayMs'
};
module.exports = (feature, delayMs) => async ctx => {
  if (feature === 'autosrstatus' ? !ctx.isOwner : (!ctx.isSudo && !ctx.isOwner)) return ctx.reply(feature === 'autosrstatus' ? '❌ Command ini hanya boleh digunakan oleh Owner bot.' : '❌ Only sudo/owner can use this command!');
  const key = DELAY_KEYS[feature];
  if (!key) return ctx.reply('❌ Unknown status feature.');
  if (feature === 'autosrstatus') {
    statusStickerStore.setDelay(delayMs);
  } else {
    config[key] = delayMs;
  }
  const label = delayMs >= 60000 ? (delayMs / 60000) + 'm' : (delayMs / 1000) + 's';
  return ctx.reply('⏱️ *' + feature.toUpperCase() + ' DELAY*\n✅ Delay set to *' + label + '*.');
};
