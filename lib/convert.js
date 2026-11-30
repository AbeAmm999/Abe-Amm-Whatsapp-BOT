const fs = require("fs");
const path = require("path");
const {
  spawn
} = require("child_process");

function ffmpeg(a, b = [], c = "", d = "") {
  return new Promise(async (e, f) => {
    try {
      const g = path.join(__dirname, "../temp");
      if (!fs.existsSync(g)) {
        fs.mkdirSync(g, {
          recursive: true
        });
      }
      let h = path.join(g, Date.now() + "." + c);
      let i = h + "." + d;
      await fs.promises.writeFile(h, a);
      spawn("ffmpeg", ["-y", "-i", h, ...b, i]).on("error", f).on("close", async j => {
        try {
          await fs.promises.unlink(h);
          if (j !== 0) {
            return f(j);
          }
          e(await fs.promises.readFile(i));
          await fs.promises.unlink(i);
        } catch (k) {
          f(k);
        }
      });
    } catch (l) {
      f(l);
    }
  });
}

function toAudio(m, n) {
  return ffmpeg(m, ["-vn", "-ac", "2", "-b:a", "128k", "-ar", "44100", "-f", "mp3"], n, "mp3");
}

function toPTT(o, p) {
  return ffmpeg(o, ["-vn", "-c:a", "libopus", "-b:a", "128k", "-vbr", "on", "-compression_level", "10"], p, "opus");
}

function toVideo(q, r) {
  return ffmpeg(q, ["-c:v", "libx264", "-c:a", "aac", "-ab", "128k", "-ar", "44100", "-crf", "32", "-preset", "slow"],
    r, "mp4");
}
module.exports = {
  toAudio: toAudio,
  toPTT: toPTT,
  toVideo: toVideo,
  ffmpeg: ffmpeg
};