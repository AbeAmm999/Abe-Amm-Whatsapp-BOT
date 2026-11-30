const fetch = require("node-fetch");
const {
  execSync
} = require("child_process");
const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");

function getTmpDir() {
  const a = get().baseDir || path.join(__dirname, "..");
  return path.join(a, "tmp");
}
module.exports = async (b, c) => {
  const {
    sock: d,
    msg: e,
    jid: f,
    args: g,
    prefix: h,
    command: i
  } = b;
  const j = g.join(" ").trim();
  if (!j) {
    return b.reply("🎤 *" + i + "* — speak as " + c + "\n\nUsage: " + h + i + " <text>");
  }
  let k;
  let l;
  try {
    const m = getTmpDir();
    fs.mkdirSync(m, {
      recursive: true
    });
    const n = "https://apiskeith2-production-3020.up.railway.app/ai/tts?q=" + encodeURIComponent(j);
    const o = await fetch(n);
    const p = await o.json();
    if (!p.status || !p.result?.voices) {
      throw new Error("Invalid API response");
    }
    const q = p.result.voices.find(t => t.voice_name === c);
    if (!q || !q.audio_url) {
      throw new Error("Voice \"" + c + "\" not found");
    }
    const r = await fetch(q.audio_url);
    const s = await r.buffer();
    k = path.join(m, "tts_" + Date.now() + ".wav");
    l = path.join(m, "tts_" + Date.now() + ".ogg");
    fs.writeFileSync(k, s);
    execSync("ffmpeg -y -i \"" + k + "\" -c:a libopus -b:a 16k \"" + l + "\"", {
      stdio: "ignore"
    });
    await d.sendMessage(f, {
      audio: fs.readFileSync(l),
      mimetype: "audio/ogg; codecs=opus",
      ptt: true
    }, {
      quoted: e
    });
  } catch (u) {
    console.error("[TTS]", u);
    b.reply("❌ Failed to generate voice note.");
  } finally {
    try {
      if (k) {
        fs.unlinkSync(k);
      }
    } catch (v) {}
    try {
      if (l) {
        fs.unlinkSync(l);
      }
    } catch (w) {}
  }
};