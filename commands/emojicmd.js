'use strict';

const fs = require("fs");
const path = require("path");
const config = require("../config");
const {
  loadDb,
  saveDb,
  FORBIDDEN
} = require("../lib/emojiCommand");
const emojiBlob = require("../lib/emojiBlob.json");
const validEmojis = new Set(emojiBlob);
const SKIN_TONES = ["🏻", "🏼", "🏽", "🏾", "🏿"];
const stripSkinTone = a => {
  let b = a;
  for (const c of SKIN_TONES) {
    b = b.split(c).join("");
  }
  return b;
};
const COMMANDS_DIR = path.join(__dirname, "..", "commands");
const commandExists = d => {
  return fs.existsSync(path.join(COMMANDS_DIR, d + ".js"));
};
module.exports = async e => {
  const {
    reply: f,
    isSudo: g,
    args: h
  } = e;
  if (!g) {
    return f("❌ Only owner/sudo can use this command !");
  }
  const i = (h[0] || "").toLowerCase();
  const j = h[1];
  const k = h[2];
  if (!i || !["set", "del"].includes(i)) {
    return f(
      "Usage: *.emojicmd <action>*\n\n*Actions:*\n• `set <emoji> <command>` — Map emoji to command\n• `del <emoji>`           — Remove mapping\n\nExample: `.emojicmd set 😂 tag`"
      );
  }
  const l = loadDb();
  if (i === "set") {
    if (!j || !k) {
      return f("❌ Usage: `.emojicmd set <emoji> <command>`");
    }
    const m = k.toLowerCase();
    const n = stripSkinTone(j);
    if (!validEmojis.has(j) && !validEmojis.has(n)) {
      return f("❌ Rejected!\n\nOnly *one emoji* is allowed.\nNo words, numbers, abbreviations, or symbols.\n\n");
    }
    const o = config.prefix || ".";
    if (j === o) {
      return f("❌ Collision detected!\n" + (j + " is currently the bot prefix.\n") +
        "Change prefix first: .setprefix <new>");
    }
    if (l[j]) {
      return f("❌ Emoji is Already mapped!\n\n" + (j + " → *" + l[j] + "*\n\n") + (
        "Remove it first: .emojicmd del " + j));
    }
    const p = Object.keys(l).find(q => l[q] === m);
    if (p) {
      return f("❌ Command already taken!\n\n" + ("*" + m + "* is already mapped to " + p + "\n\n") +
        "One command = one emoji. No duplicates.");
    }
    if (FORBIDDEN.includes(m)) {
      return f("❌ Cannot map to setter commands!");
    }
    if (!commandExists(m)) {
      return f("❌ Command *" + m + "* does not exist in the system!");
    }
    l[j] = m;
    saveDb(l);
    return f("✅ " + j + " now works as → *" + m + "*");
  }
  if (i === "del") {
    if (!j) {
      return f("❌ Usage: `.emojicmd del <emoji>`");
    }
    if (!l[j]) {
      return f("❌ " + j + " is not mapped!");
    }
    delete l[j];
    saveDb(l);
    return f("✅ EmojiCmd Removed " + j);
  }
};