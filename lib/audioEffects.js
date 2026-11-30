const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const fs = require("fs");
const path = require("path");
const {
  exec
} = require("child_process");
const {
  get
} = require("./configContext");
const FILTERS = {
  bass: "equalizer=f=94:width_type=o:width=2:g=30",
  blown: "acrusher=.1:1:64:0:log",
  deep: "atempo=1,asetrate=44500*2/3",
  earrape: "volume=12",
  fast: "atempo=1.63",
  fat: "atempo=1.6",
  nightcore: "atempo=1.06",
  reverse: "areverse",
  robot: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)'",
  slow: "atempo=0.7",
  chipmunk: "atempo=0.5"
};
const EFFECTS_MENU =
  "🎧 *Audio Effects*\n\n• *bass* — Heavy bass boost\n• *blown* — Distorted blown out\n• *deep* — Deep slowed voice\n• *earrape* — Loud ear destruction 🔊\n• *fast* — Sped up\n• *fat* — Fat pitched down\n• *nightcore* — Nightcore effect\n• *reverse* — Reversed audio\n• *robot* — Robot voice\n• *slow* — Slowed down\n• *chipmunk* — Chipmunk voice\n\n📌 *Usage:* Reply to a voice note / audio with the command\n_Example: .bass_";

function getTmpDir() {
  const a = get().baseDir || path.join(__dirname, "..");
  return path.join(a, "tmp");
}
const getAudio = async b => {
  const c = b.message || {};
  const d = c.extendedTextMessage?.contextInfo?.quotedMessage || {};
  const e = c.audioMessage || c.voiceMessage || d.audioMessage || d.voiceMessage || null;
  if (!e) {
    return null;
  }
  try {
    const f = await downloadContentFromMessage(e, "audio");
    const g = [];
    for await (const h of f) {
      g.push(h);
    }
    return Buffer.concat(g);
  } catch (i) {
    return null;
  }
};
const applyEffect = async (j, k) => {
  const {
    reply: l,
    sock: m,
    msg: n,
    jid: o
  } = j;
  const p = FILTERS[k];
  if (!p) {
    return l("❌ Unknown effect: " + k);
  }
  const q = await getAudio(n);
  if (!q) {
    return l(EFFECTS_MENU);
  }
  await l("⏳ Applying *" + k + "* effect...");
  try {
    const r = getTmpDir();
    if (!fs.existsSync(r)) {
      fs.mkdirSync(r, {
        recursive: true
      });
    }
    const s = path.join(r, "vmd_in_" + Date.now() + ".ogg");
    const t = path.join(r, "vmd_out_" + Date.now() + ".ogg");
    fs.writeFileSync(s, q);
    exec("ffmpeg -y -i \"" + s + "\" -af \"" + p +
      ",aresample=48000,asetpts=N/SR\" -c:a libopus -b:a 64k -ac 1 \"" + t + "\"", async u => {
        if (u) {
          try {
            fs.unlinkSync(s);
          } catch (v) {}
          try {
            await l("❌ ffmpeg error: " + u.message.slice(0, 200));
          } catch (w) {}
          return;
        }
        try {
          const x = fs.readFileSync(t);
          await m.sendMessage(o, {
            audio: x,
            mimetype: "audio/ogg; codecs=opus",
            ptt: true
          }, {
            quoted: n
          });
        } catch (y) {
          try {
            await l("❌ Failed to send processed audio.");
          } catch (z) {}
        } finally {
          try {
            fs.unlinkSync(s);
          } catch (aa) {}
          try {
            fs.unlinkSync(t);
          } catch (ab) {}
        }
      });
  } catch (ac) {
    await l("❌ Audio processing failed. Try Again Later.");
  }
};
module.exports = {
  applyEffect: applyEffect,
  EFFECTS_MENU: EFFECTS_MENU,
  FILTERS: FILTERS
};