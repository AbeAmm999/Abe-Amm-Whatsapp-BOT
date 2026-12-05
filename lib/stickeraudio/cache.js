'use strict';

const TTL = 60 * 1000;
const selections = new Map();

function key(chatId, userId) {
  return `${chatId || ''}:${userId || ''}`;
}

function setSelection(chatId, userId, type, media) {
  const id = key(chatId, userId);
  selections.set(id, { type, media, expiresAt: Date.now() + TTL });
}

function getSelection(chatId, userId) {
  const id = key(chatId, userId);
  const value = selections.get(id);
  if (!value) return null;
  if (value.expiresAt <= Date.now()) {
    selections.delete(id);
    return null;
  }
  return value;
}

function clearSelection(chatId, userId) {
  return selections.delete(key(chatId, userId));
}

module.exports = { TTL, setSelection, getSelection, clearSelection };
