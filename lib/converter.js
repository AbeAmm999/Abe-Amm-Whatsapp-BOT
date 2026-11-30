const fs = require("fs");
const path = require("path");
const {
  execFile
} = require("child_process");
const {
  get
} = require("./configContext");

function getTmpDir() {
  const a = get().baseDir || path.join(__dirname, "..");
  const b = path.join(a, "tmp");
  if (!fs.existsSync(b)) {
    fs.mkdirSync(b, {
      recursive: true
    });
  }
  return b;
}
const execFileAsync = (c, d) => new Promise((e, f) => {
  execFile(c, d, {
    windowsHide: true
  }, g => {
    if (g) {
      return f(g);
    }
    e();
  });
});
async function toAudio(h, i = "m4a") {
  const j = getTmpDir();
  const k = Date.now() + "_" + Math.random().toString(16).slice(2);
  const l = path.join(j, k + "." + i);
  const m = path.join(j, k + ".mp3");
  fs.writeFileSync(l, h);
  try {
    await execFileAsync("ffmpeg", ["-y", "-i", l, "-vn", "-acodec", "libmp3lame", "-ab", "192k", m]);
    return fs.readFileSync(m);
  } finally {
    try {
      fs.unlinkSync(l);
    } catch {}
    try {
      fs.unlinkSync(m);
    } catch {}
  }
}
module.exports = {
  toAudio: toAudio
};