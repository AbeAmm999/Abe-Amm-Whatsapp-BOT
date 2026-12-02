'use strict';

const {
  loadDb
} = require("../lib/emojiCommand");
module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = loadDb();
  const d = Object.entries(c);
  if (!d.length) {
    return b("📭 No emoji commands set!\n\nUse `.emojicmd set <emoji> <command>`");
  }
  let e = "🎭 *Emoji Commands*\n\n";
  d.forEach(([f, g]) => {
    e += f + " → *" + g + "*\n";
  });
  return b(e);
};