const config = require("../config");
const defaults = require("../defaults");
const splitGraphemes = a => {
  if (!a) {
    return [];
  }
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const b = new Intl.Segmenter("en", {
        granularity: "grapheme"
      });
      return [...b.segment(a)].map(c => c.segment);
    }
  } catch (d) {}
  return [...a];
};
const hasEmojiProperty = e => {
  try {
    return /\p{Extended_Pictographic}/u.test(e) || /\p{Emoji_Presentation}/u.test(e) || /\p{Emoji}/u.test(e);
  } catch (f) {
    return false;
  }
};
const analyzeEmoji = g => {
  if (!g || typeof g !== "string") {
    return {
      valid: false,
      reason: "empty input"
    };
  }
  const h = g.trim();
  if (!h) {
    return {
      valid: false,
      reason: "empty input"
    };
  }
  const i = splitGraphemes(h).filter(l => !/^\s+$/.test(l));
  if (i.length !== 1) {
    return {
      valid: false,
      reason: "multiple characters or emojis"
    };
  }
  const j = i[0];
  const k = [...j].map(m => m.codePointAt(0));
  if (k.includes(8205)) {
    return {
      valid: false,
      reason: "ZWJ sequence"
    };
  }
  if (k.some(n => n >= 127995 && n <= 127999)) {
    return {
      valid: false,
      reason: "skin tone modifier"
    };
  }
  if (k.includes(8419)) {
    return {
      valid: false,
      reason: "keycap sequence"
    };
  }
  if (k.some(o => o >= 127462 && o <= 127487)) {
    return {
      valid: false,
      reason: "flag sequence"
    };
  }
  if (!hasEmojiProperty(j)) {
    return {
      valid: false,
      reason: "not a valid emoji"
    };
  }
  return {
    valid: true,
    emoji: j
  };
};
module.exports = async p => {
  const {
    reply: q,
    args: r,
    isSudo: s
  } = p;
  if (!s) {
    return q("❌ Only sudo/owner can use this command!");
  }
  if (!r.length) {
    const x = (config.statusEmojis || defaults.statusEmojis || []).join(" ");
    return q("📍 Current Emojis: " + (x || "None") +
      "\n💡 Usage: .statusemoji 💙 💚 🔥\n⚠️ Max 30 emojis\n❌ No skin tones, ZWJ, flags or keycaps");
  }
  const t = r.join(" ").trim();
  const u = splitGraphemes(t).filter(y => !/^\s+$/.test(y));
  const v = [];
  const w = [];
  for (const z of u) {
    const aa = analyzeEmoji(z);
    if (aa.valid) {
      if (!v.includes(aa.emoji)) {
        v.push(aa.emoji);
      }
    } else {
      w.push(z + " (" + aa.reason + ")");
    }
  }
  if (!v.length) {
    return q("❌ No valid emojis provided!\n" + (w.length ? "⚠️ Rejected: " + w.join(" | ") + "\n" : "") +
      "💡 Use solo emojis like: 💙 💚 😂 🔥 😍 ❤️\n❌ No skin tones, flags, family emojis or keycaps");
  }
  if (v.length > 30) {
    return q("❌ Maximum 30 emojis allowed!\n✅ Valid: " + v.join(" ") + "\n" + (w.length ? "⚠️ Rejected: " + w.join(
      " | ") + "\n" : ""));
  }
  config.statusEmojis = v;
  await q("✅ New Emojis: " + v.join(" ") + "\n" + (w.length ? "⚠️ Rejected: " + w.join(" | ") + "\n" : "") +
    "Bot will now react to statuses with these emojis");
};