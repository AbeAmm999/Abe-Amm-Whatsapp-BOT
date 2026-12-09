'use strict';
const statusStickerStore = require('../lib/statusStickerStore');
module.exports = async ctx => {
  if (!ctx.isOwner) return ctx.reply('❌ Command ini hanya boleh digunakan oleh Owner bot.');
  const option = String(ctx.args?.[0] || '').toLowerCase();
  if (option === 'on' || option === 'off') {
    const enabled = option === 'on';
    statusStickerStore.setEnabled(enabled);
    return ctx.reply('🎭 *AUTO STICKER REACT STATUS*\n*Status:* ' + (enabled ? '✅ ON' : '❌ OFF') +
      '\n*Delay:* ' + (statusStickerStore.getSettings().delayMs >= 60000 ? statusStickerStore.getSettings().delayMs / 60000 + 'm' : statusStickerStore.getSettings().delayMs / 1000 + 's') +
      '\n*Sticker tersimpan:* ' + statusStickerStore.getSavedStickers().length);
  }
  if (option) return ctx.reply('❌ Pilihan tidak sah. Gunakan *.autosrstatus on/off* atau reply kepada sticker untuk menyimpannya.');
  if (!ctx.quoted?.message) {
    const settings = statusStickerStore.getSettings();
    const delay = settings.delayMs || 0;
    return ctx.reply('🎭 *AUTO STICKER REACT STATUS*\n*Status:* ' + (settings.enabled ? '✅ ON' : '❌ OFF') +
      '\n*Delay:* ' + (delay >= 60000 ? delay / 60000 + 'm' : delay / 1000 + 's') +
      '\n*Sticker tersimpan:* ' + statusStickerStore.getSavedStickers().length +
      '\n\n• Reply sticker dengan *.autosrstatus* untuk simpan.\n• *.autosrstatus on/off* untuk aktif/matikan.\n• *.autosrstatus10s* hingga *.autosrstatus30m* untuk delay.\n_Akses Owner sahaja._');
  }
  try {
    const result = await statusStickerStore.saveQuotedSticker(ctx);
    if (result.duplicate) {
      return ctx.reply('ℹ️ Sticker ini sudah ada dalam koleksi Auto Sticker React Status. Tiada salinan baharu dibuat.\nJumlah sticker: *' + result.count + '*');
    }
    return ctx.reply('✅ Sticker berjaya disimpan untuk koleksi Status Sticker Reaction.\nJumlah sticker: *' + result.count + '*');
  } catch (error) {
    return ctx.reply('❌ Gagal menyimpan sticker: ' + (error?.message || 'Ralat tidak diketahui.'));
  }
};
