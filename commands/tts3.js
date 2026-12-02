const googleTTS = require("google-tts-api");
const {
  execSync
} = require("child_process");
const fs = require("fs");
const path = require("path");
const tmpDir = path.join(__dirname, "..", "tmp");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    args: d,
    prefix: e
  } = a;
  let f = d.join(" ").trim();
  if (!f) {
    return a.reply("🗣️ *Text to Speech3*\n\nUsage:\n" + (e + "tts3 Your text here\n\n") +
      "For other languages:\n" + (e + "tts3 #fr Bonjour\n") + (e + "tts3 #hi Namaste\n") + (e +
        "tts3 #sw Habari yako\n\n") + "Only 2‑letter language codes after # are accepted.");
  }
  let g = "en";
  const h = d[0];
  if (h && h.startsWith("#")) {
    const k = h.slice(1).toLowerCase();
    if (/^[a-z]{2}$/.test(k)) {
      g = k;
      f = d.slice(1).join(" ").trim();
    } else {
      return a.reply("❌ Invalid language code! Use exactly two letters after #, e.g. `#fr`");
    }
  }
  if (!f) {
    return a.reply("❌ Please provide text after the language code.");
  }
  if (f.length > 200) {
    return a.reply("❌ Text is too long! Maximum 200 characters allowed.");
  }
  let i;
  let j;
  try {
    fs.mkdirSync(tmpDir, {
      recursive: true
    });
    const l = await googleTTS.getAudioBase64(f, {
      lang: g,
      slow: false,
      host: "https://translate.google.com"
    });
    const m = Buffer.from(l, "base64");
    i = path.join(tmpDir, "tts_" + Date.now() + ".mp3");
    j = path.join(tmpDir, "tts_" + Date.now() + ".ogg");
    fs.writeFileSync(i, m);
    execSync("ffmpeg -y -i \"" + i + "\" -c:a libopus -b:a 16k \"" + j + "\"", {
      stdio: "ignore"
    });
    await b.sendMessage(c.key.remoteJid, {
      audio: fs.readFileSync(j),
      mimetype: "audio/ogg; codecs=opus",
      ptt: true
    }, {
      quoted: c
    });
  } catch (n) {
    console.error("[TTS]", n);
    a.reply("❌ Failed to generate speech.");
  } finally {
    try {
      if (i) {
        fs.unlinkSync(i);
      }
    } catch (o) {}
    try {
      if (j) {
        fs.unlinkSync(j);
      }
    } catch (p) {}
  }
};