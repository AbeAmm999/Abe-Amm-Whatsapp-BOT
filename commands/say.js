const googleTTS = require("google-tts-api");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    args: d,
    msg: e
  } = a;
  let f = d.join(" ").trim();
  if (!f) {
    return b(
      "🗣️ *Say Command*\nUsage:\n/say Your text here → English by default\nFor other languages:\n/say #fr Bonjour\n/say #sw Habari yako\nOnly 2-letter language codes allowed."
      );
  }
  let g = "en";
  const h = d[0];
  if (h && h.startsWith("#")) {
    const i = h.slice(1).toLowerCase();
    if (/^[a-z]{2}$/.test(i)) {
      g = i;
      f = d.slice(1).join(" ").trim();
    } else {
      return b("❌ Invalid language code. Use 2-letter codes like #fr, #sw");
    }
  }
  if (!f) {
    return b("❌ Provide text after language code.");
  }
  if (f.length > 200) {
    return b("❌ Max 200 characters allowed.");
  }
  try {
    const j = await googleTTS.getAudioBase64(f, {
      lang: g,
      slow: false,
      host: "https://translate.google.com"
    });
    const k = Buffer.from(j, "base64");
    await c.sendMessage(e.key.remoteJid, {
      audio: k,
      mimetype: "audio/ogg; codecs=opus",
      ptt: true
    }, {
      quoted: e
    });
  } catch (l) {
    console.error("Say command error:", l);
    await b("❌ Failed: " + l.message);
  }
};