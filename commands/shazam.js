const fs = require("fs");
const path = require("path");
const {
  tmpdir
} = require("os");
const {
  execFile
} = require("child_process");
const {
  pipeline
} = require("stream/promises");
const {
  Transform
} = require("stream");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  Shazam
} = require("node-shazam");
const shazam = new Shazam();
const MEDIA_TYPES = [{
  key: "audioMessage",
  type: "audio",
  ext: ".mp3"
}, {
  key: "videoMessage",
  type: "video",
  ext: ".mp4"
}];
const MAX_FILE_SIZE_MB = 50;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const SHAZAM_TIMEOUT_MS = 25000;
const FFMPEG_TIMEOUT_MS = 90000;
const RETRY_DELAYS_MS = [3000, 6000];
const MAX_ATTEMPTS = 3;
async function streamMediaToDisk(a, b) {
  if (!a) {
    return null;
  }
  for (const {
      key: c,
      type: d,
      ext: e
    }
    of MEDIA_TYPES) {
    if (!a[c]) {
      continue;
    }
    const f = a[c]?.fileLength ? Number(a[c].fileLength) : null;
    if (f && f > MAX_FILE_SIZE_BYTES) {
      throw new Error("Media too large (" + (f / 1024 / 1024).toFixed(1) + "MB). Max: " + MAX_FILE_SIZE_MB + "MB");
    }
    const g = b || path.join(tmpdir(), "vanguard_shazam_" + Date.now() + e);
    try {
      const h = await downloadContentFromMessage(a[c], d);
      const i = fs.createWriteStream(g);
      let j = 0;
      const k = new Transform({
        transform(l, m, n) {
          j += l.length;
          if (j > MAX_FILE_SIZE_BYTES) {
            i.destroy();
            return n(new Error("Stream exceeded " + MAX_FILE_SIZE_MB + "MB limit mid-download"));
          }
          n(null, l);
        }
      });
      await pipeline(h, k, i);
      if (fs.statSync(g).size === 0) {
        throw new Error("Downloaded file is empty");
      }
      return {
        filePath: g,
        ext: e,
        type: c
      };
    } catch (o) {
      try {
        fs.unlinkSync(g);
      } catch (p) {}
      throw o;
    }
  }
  return null;
}

function extractAudioFromVideo(q) {
  return new Promise((r, s) => {
    const t = q.replace(path.extname(q), ".audio.mp3");
    const u = ["-y", "-i", q, "-vn", "-acodec", "libmp3lame", "-ar", "44100", "-ac", "2", "-b:a", "128k", "-t",
      "180", t
    ];
    execFile("ffmpeg", u, {
      timeout: FFMPEG_TIMEOUT_MS
    }, v => {
      if (v) {
        return s(new Error("ffmpeg failed: " + v.message));
      }
      if (!fs.existsSync(t) || fs.statSync(t).size === 0) {
        return s(new Error("ffmpeg produced an empty audio file"));
      }
      r(t);
    });
  });
}
async function recogniseWithRetry(w) {
  let x = null;
  for (let y = 1; y <= MAX_ATTEMPTS; y++) {
    try {
      console.log("[shazam] Attempt " + y + "/" + MAX_ATTEMPTS);
      const z = await Promise.race([shazam.recognise(w, "en-US"), new Promise((aa, ab) => setTimeout(() => ab(
        new Error("Shazam timeout")), SHAZAM_TIMEOUT_MS))]);
      if (z?.track) {
        return z;
      }
      x = new Error("No match in Shazam response");
    } catch (ac) {
      x = ac;
      console.warn("[shazam] Attempt " + y + " failed: " + ac.message);
    }
    if (y < MAX_ATTEMPTS) {
      const ad = RETRY_DELAYS_MS[y - 1] ?? 6000;
      console.log("[shazam] Retrying in " + ad / 1000 + "s...");
      await new Promise(ae => setTimeout(ae, ad));
    }
  }
  throw x ?? new Error("All Shazam attempts exhausted");
}

function formatResult(af) {
  const ag = af.sections?.find(ao => ao.type === "SONG");
  const ah = af.title || "Unknown";
  const ai = af.subtitle || "Unknown";
  const aj = ag?.metadata?.find(ap => ap.title === "Album")?.text || null;
  const ak = ag?.metadata?.find(aq => aq.title === "Released")?.text || null;
  const al = af.genres?.primary || null;
  const am = af.hub?.providers?.find(ar => ar.type === "SPOTIFY")?.actions?.[0]?.uri || null;
  const an = ["*" + ah + "*", "*Artist:* " + ai];
  if (aj) {
    an.push("💿*Album:* " + aj);
  }
  if (al) {
    an.push("*💝Genre:* " + al);
  }
  if (ak) {
    an.push("⏰*Year:* " + ak);
  }
  if (am) {
    an.push("\n _⛓️‍💥*Spotify:* " + am + "_");
  }
  return an.join("\n");
}

function cleanReason(au) {
  const av = au?.message || String(au);
  if (av.includes("too large")) {
    return av;
  }
  if (av.includes("exceeded")) {
    return av;
  }
  if (av.includes("timeout")) {
    return "Shazam timed out — try a shorter or clearer clip";
  }
  if (av.includes("No match")) {
    return "Song not recognized — try a clearer or longer clip";
  }
  if (av.includes("ffmpeg")) {
    return "Could not extract audio from video";
  }
  if (av.includes("empty")) {
    return "Downloaded file was empty — media may be corrupted";
  }
  if (/ENOTFOUND|ECONNRESET|network/i.test(av)) {
    return "Network error reaching Shazam";
  }
  if (av.includes("All Shazam")) {
    return "All retry attempts exhausted without a match";
  }
  return av.slice(0, 120);
}
module.exports = async aw => {
  const {
    sock: ax,
    msg: ay,
    jid: az,
    quoted: ba,
    reply: bb,
    prefix: bc,
    command: bd
  } = aw;
  const be = ay.message;
  const bf = ba?.message || null;
  const bg = path.join(tmpdir(), "vanguard_shazam_" + Date.now() + ".tmp");
  let bh = null;
  try {
    let bi = null;
    try {
      bi = await streamMediaToDisk(be, bg);
    } catch (bk) {
      if (bk.message.includes("too large") || bk.message.includes("exceeded")) {
        return bb("❌ " + bk.message);
      }
      throw bk;
    }
    if (!bi && bf) {
      try {
        bi = await streamMediaToDisk(bf, bg);
      } catch (bl) {
        if (bl.message.includes("too large") || bl.message.includes("exceeded")) {
          return bb("❌ " + bl.message);
        }
        throw bl;
      }
    }
    if (!bi) {
      return bb("❌ Reply to an audio or video with " + bc + bd);
    }
    bh = bi.filePath;
    if (bi.type === "videoMessage") {
      bh = await extractAudioFromVideo(bi.filePath);
    }
    const bj = await recogniseWithRetry(bh);
    await bb(formatResult(bj.track));
  } catch (bm) {
    console.error("[shazam] Error:", bm.message);
    await bb("❌ " + cleanReason(bm));
  } finally {
    if (bh && bh !== bg) {
      try {
        fs.unlinkSync(bh);
      } catch (bn) {}
    }
    try {
      fs.unlinkSync(bg);
    } catch (bo) {}
  }
};