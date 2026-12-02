'use strict';

const fs = require('fs');
const path = require('path');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { get } = require('./configContext');

const MAX_SLOT = 6;
const WAIT_MS = 2500;

function getBaseDir() {
  const context = get();
  return context.baseDir || path.join(__dirname, '..');
}

function getStoreDir() {
  return path.join(getBaseDir(), 'data', 'sticker-reactions');
}

function getStoreFile() {
  return path.join(getStoreDir(), 'slots.json');
}

function ensureStore() {
  fs.mkdirSync(getStoreDir(), { recursive: true });
}

function loadSlots() {
  try {
    const file = getStoreFile();
    if (!fs.existsSync(file)) return {};
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    console.error('[STICKER-REACTION] Failed to read slots:', error.message);
    return {};
  }
}

function saveSlots(slots) {
  ensureStore();
  const file = getStoreFile();
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(slots, null, 2));
  fs.renameSync(temp, file);
}

function unwrap(message) {
  let current = message;
  for (let i = 0; i < 8 && current; i++) {
    const wrapper = current.ephemeralMessage || current.viewOnceMessage ||
      current.viewOnceMessageV2 || current.viewOnceMessageV2Extension ||
      current.documentWithCaptionMessage;
    if (wrapper?.message) current = wrapper.message;
    else break;
  }
  return current || {};
}

function getQuotedSticker(ctx) {
  const quoted = ctx.quoted;
  const content = unwrap(quoted?.message);
  if (!content.stickerMessage) return null;
  const stanzaId = quoted.stanzaId || quoted.id;
  if (!stanzaId) return null;
  return {
    key: {
      remoteJid: quoted.remoteJid || ctx.jid,
      id: stanzaId,
      participant: quoted.participant || quoted.sender || undefined,
      fromMe: false
    },
    message: content
  };
}

function getQuotedTarget(ctx) {
  const quoted = ctx.quoted;
  const stanzaId = quoted?.stanzaId || quoted?.id;
  if (!quoted?.message || !stanzaId) return null;
  return {
    key: {
      remoteJid: quoted.remoteJid || ctx.jid,
      id: stanzaId,
      participant: quoted.participant || quoted.sender || undefined,
      fromMe: false
    },
    message: quoted.message
  };
}

async function saveSticker(ctx, slot) {
  const target = getQuotedSticker(ctx);
  if (!target) {
    return ctx.reply('Reply to a sticker with .srs' + slot + ' to save it.');
  }
  try {
    const buffer = await downloadMediaMessage(target, 'buffer', {}, {
      logger: console,
      reuploadRequest: ctx.sock.updateMediaMessage?.bind(ctx.sock)
    });
    if (!buffer?.length) throw new Error('WhatsApp returned an empty sticker file.');
    const slots = loadSlots();
    const fileName = 'reaction-' + slot + '.webp';
    ensureStore();
    const finalPath = path.join(getStoreDir(), fileName);
    const tempPath = finalPath + '.tmp';
    fs.writeFileSync(tempPath, buffer);
    fs.renameSync(tempPath, finalPath);
    slots[String(slot)] = { file: fileName, updatedAt: Date.now() };
    saveSlots(slots);
    return ctx.reply('✅ Reaction sticker saved in slot ' + slot + '. Use .rs' + slot + ' on a message.');
  } catch (error) {
    console.error('[STICKER-REACTION] Save failed:', error?.stack || error);
    return ctx.reply('❌ Could not save this sticker: ' + String(error?.message || error).slice(0, 180));
  }
}

async function removeSticker(ctx, slot) {
  const slots = loadSlots();
  const entry = slots[String(slot)];
  if (!entry) return ctx.reply('Slot ' + slot + ' is already empty.');
  delete slots[String(slot)];
  saveSlots(slots);
  try {
    const file = path.join(getStoreDir(), path.basename(entry.file || ''));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  } catch (error) {
    console.error('[STICKER-REACTION] Could not remove sticker file:', error.message);
  }
  return ctx.reply('🗑️ Reaction sticker removed from slot ' + slot + '.');
}

async function reactWithSticker(ctx, slot) {
  const target = getQuotedTarget(ctx);
  if (!target) {
    return ctx.reply('Reply to the text or message you want to react to with .rs' + slot + '.');
  }
  const entry = loadSlots()[String(slot)];
  if (!entry) {
    return ctx.reply('No sticker saved in slot ' + slot + '. Reply to a sticker with .srs' + slot + ' first.');
  }
  const stickerPath = path.join(getStoreDir(), path.basename(entry.file || ''));
  if (!fs.existsSync(stickerPath)) {
    return ctx.reply('The sticker file for slot ' + slot + ' is missing. Save it again with .srs' + slot + '.');
  }

  const reactionKey = target.key;
  try {
    await ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: reactionKey } });
    await new Promise(resolve => setTimeout(resolve, WAIT_MS));
    const stickerBuffer = fs.readFileSync(stickerPath);
    await ctx.sock.sendMessage(ctx.jid, { react: { text: '', key: reactionKey } });
    await ctx.sock.sendMessage(ctx.jid, { sticker: stickerBuffer }, { quoted: target });
  } catch (error) {
    console.error('[STICKER-REACTION] Send failed:', error?.stack || error);
    try {
      await ctx.sock.sendMessage(ctx.jid, { react: { text: '', key: reactionKey } });
    } catch (_) {}
    return ctx.reply('❌ Could not send reaction sticker: ' + String(error?.message || error).slice(0, 180));
  }
}

module.exports = {
  saveSticker,
  removeSticker,
  reactWithSticker,
  MAX_SLOT,
  WAIT_MS
};
