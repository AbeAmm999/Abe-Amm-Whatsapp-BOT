'use strict';

const statusStickerStore = require('../lib/statusStickerStore');

module.exports = async ctx => {
  // This command is Owner-only. Sudo users and delegated admins are rejected.
  if (!ctx.isOwner) {
    return ctx.reply('❌ Command ini hanya boleh digunakan oleh Owner bot.');
  }

  const option = String(ctx.args?.[0] || '').toLowerCase();

  if (option === 'on' || option === 'off') {
    const enabled = option === 'on';
    statusStickerStore.setEnabled(enabled);
    return ctx.reply(
      '🎭 *AUTO STICKER REACT STATUS*\n' +
      '*Status:* ' + (enabled ? '✅ ON' : '❌ OFF') + '\n' +
      '*Sticker tersimpan:* ' + statusStickerStore.getSavedStickers().length
    );
  }

  if (option) {
    return ctx.reply('❌ Pilihan tidak sah. Gunakan *.autostickerreactstatus on/off* atau reply kepada sticker untuk menyimpannya.');
  }

  if (!ctx.quoted?.message) {
    const settings = statusStickerStore.getSettings();
    return ctx.reply(
      '🎭 *AUTO STICKER REACT STATUS*\n' +
      '*Status:* ' + (settings.enabled ? '✅ ON' : '❌ OFF') + '\n' +
      '*Sticker tersimpan:* ' + statusStickerStore.getSavedStickers().length + '\n\n' +
      '• Reply kepada satu sticker dengan *.autostickerreactstatus* untuk simpan.\n' +
      '• *.autostickerreactstatus on* untuk aktifkan.\n' +
      '• *.autostickerreactstatus off* untuk matikan.\n\n' +
      '_Akses Owner sahaja._'
    );
  }

  try {
    const count = await statusStickerStore.saveQuotedSticker(ctx);
    return ctx.reply('✅ Sticker berjaya disimpan untuk koleksi Status Sticker Reaction.\nJumlah sticker: *' + count + '*');
  } catch (error) {
    return ctx.reply('❌ Gagal menyimpan sticker: ' + (error?.message || 'Ralat tidak diketahui.'));
  }
};
