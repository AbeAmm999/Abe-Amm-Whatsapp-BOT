'use strict';

const config = require("../config");
const defaults = require("../defaults");
const fs = require("fs");
const path = require("path");
const VALID = ["off", "all", "groups", "dms", "custom"];
const HELPER_FILE = path.join(__dirname, "..", "data", "autoreacthelper.json");
const DEFAULT_EMOJIS = ["😂", "😭", "❤️", "🥰", "😳", "🙌", "🥲", "😍", "🔥", "💀", "😤", "🙏", "🙄", "🗿", "🙂", "😁",
  "😘", "😏", "🥵", "🫣", "🤗", "👄", "😎", "🥳", "😕", "😋", "😌", "😩", "😒", "🤔", "👍", "🤧", "🤤", "🫠", "🤭",
  "😆", "😅", "🤣", "😊", "😇", "🥹", "😉", "😜", "😝", "😛", "🤑", "😠", "😡", "🤬", "😈", "👿", "💯", "🫶", "👏",
  "🤝", "💪", "🤙", "👌", "✌️", "🤞", "🫰", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞",
  "💓", "💗", "💖", "💘", "💝", "💫", "⭐", "🌟", "✨", "🎉", "🎊", "🏆", "🥇", "🎯", "💥", "💢", "💨", "💦", "🌈", "⚡",
  "🎶", "🎵", "👑", "💎", "🫧", "🧿", "🎀", "🙈", "🙉", "🙊", "🐐", "🦁", "🐯", "🦊", "🦄", "🐉", "🦋", "🌹", "🌺",
  "🌸", "🍀", "🌙", "☀️", "🌊", "🏔️", "🤡", "👻", "☠️", "🥶", "🥴", "🤢", "🥸", "🧐", "🤓", "🎭", "🎲", "🎮", "🏅",
  "🥈", "🥉", "🚀", "🛸", "🌍", "🌎", "🌏", "🗺️", "🌋", "🌅", "🌄", "🌠", "🌌", "🌃", "🏙️", "🌆", "🌇", "🌉", "🎆",
  "🎇", "🏰", "🏯", "🕌", "⛪", "🕍", "🩷", "🩵", "🩶", "🫀", "🫁", "🧠", "👀", "👁️", "💅", "🫦", "🦷", "🦴", "🐾",
  "🌿", "🍃", "🌾", "🍁", "🍂", "🌻", "🌼", "🌷", "🌱", "🌵", "🎋", "🎍", "🪴"
];
const loadEmojis = () => {
  try {
    if (fs.existsSync(HELPER_FILE)) {
      return JSON.parse(fs.readFileSync(HELPER_FILE, "utf8"));
    }
  } catch (a) {}
  try {
    fs.mkdirSync(path.dirname(HELPER_FILE), {
      recursive: true
    });
    fs.writeFileSync(HELPER_FILE, JSON.stringify(DEFAULT_EMOJIS, null, 2));
  } catch (b) {}
  return DEFAULT_EMOJIS;
};
module.exports = async c => {
  const {
    reply: d,
    args: e,
    isSudo: f
  } = c;
  if (!f) {
    return d("❌ Owner/sudo only!");
  }
  const g = e[0]?.toLowerCase();
  if (!g || !VALID.includes(g)) {
    const h = config.autoReact ?? defaults.autoReact ?? "off";
    const i = config.autoReactCustom ?? defaults.autoReactCustom ?? [];
    const j = loadEmojis();
    return d("❤️ *AUTO REACT*\n📍 *Current:* 🎨 *Custom set!*\n" + h + "\n" + (i.length ? "🎨 *Custom:* " + i.join(
        " ") + "\n" : "") + "📚 *Library:* " + j.length +
      " emojis\n*Usage:* .areact <scope>\n• off    — disabled\n• all    — everywhere\n• groups — groups only\n• dms    — DMs only\n• custom 🩷😇 — set custom emojis\n"
      );
  }
  if (g === "custom") {
    const k = e.slice(1).join(" ").trim();
    if (!k) {
      return d("❌ _Provide emojis! Example: .areact custom 🩷😇😌_");
    }
    const l = [...new Intl.Segmenter().segment(k)];
    const m = l.map(n => n.segment.trim()).filter(o => o.length > 0);
    if (!m.length) {
      return d("❌ _No valid emojis found!_");
    }
    config.autoReactCustom = m;
    config.autoReact = "all";
    return d("❤️ *AUTO REACT*\n📍 *Current:* 🎨 *Custom set!*\n" + m.join(" ") +
      "\n_Auto react enabled with custom emojis_\n");
  }
  config.autoReact = g;
  if (g === "off") {
    config.autoReactCustom = [];
  }
  await d("❤️ *AUTO REACT*\n📍 *Current:* 🎨 *Custom set!*\n" + (g === "off" ? "❌ *OFF* — Auto react disabled\n" :
    "✅ *" + g.toUpperCase() + "* — Reacting in " + g + "\n_Using library emojis randomly_\n"));
};