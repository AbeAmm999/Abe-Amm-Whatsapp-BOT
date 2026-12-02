'use strict';

const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const {
  spawn,
  exec
} = require("child_process");
const fs = require("fs");
const fspath = require("path");
const {
  tmpdir
} = require("os");
const sharp = require("sharp");
const STATUS_BG = "#1E90FF";
const MAX_AUDIO_BYTES = 16777216;

function probeIsOpus(a) {
  return new Promise(c => {
    const d = spawn("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_streams", "pipe:0"]);
    const e = [];
    d.stdout.on("data", f => e.push(f));
    d.on("error", () => c(false));
    d.on("close", () => {
      try {
        const h = JSON.parse(Buffer.concat(e).toString());
        c((h.streams || []).some(i => i.codec_name === "opus" && i.codec_type === "audio"));
      } catch {
        c(false);
      }
    });
    d.stdin.write(a);
    d.stdin.end();
  });
}

function toOpus(j) {
  return new Promise((k, l) => {
    const m = spawn("ffmpeg", ["-v", "error", "-i", "pipe:0", "-map", "0:a:0", "-map_metadata", "-1", "-c:a",
      "libopus", "-ar", "48000", "-ac", "1", "-b:a", "64k", "-vbr", "on", "-compression_level", "10", "-af",
      "aresample=resampler=swr", "-f", "ogg", "pipe:1"
    ]);
    const n = [];
    const o = [];
    m.stdout.on("data", p => n.push(p));
    m.stderr.on("data", q => o.push(q));
    m.stdin.on("error", () => {});
    m.on("error", s => l(new Error("ffmpeg spawn: " + s.message)));
    m.on("close", t => {
      const u = Buffer.concat(n);
      if (t === 0 && u.length > 0) {
        return k(u);
      }
      l(new Error("ffmpeg exit " + t + ": " + Buffer.concat(o).toString().slice(0, 400)));
    });
    m.stdin.write(j);
    m.stdin.end();
  });
}
async function safeToOpus(v) {
  if (await probeIsOpus(v)) {
    console.log("[GSTATUS] Audio already OGG/Opus — skipping re-encode");
    return v;
  }
  try {
    return await toOpus(v);
  } catch (w) {
    console.warn("[GSTATUS] Primary encode failed, trying safe-mode:", w.message);
    const x = await new Promise((y, z) => {
      const aa = spawn("ffmpeg", ["-v", "error", "-i", "pipe:0", "-map", "0:a:0", "-map_metadata", "-1",
        "-acodec", "pcm_s16le", "-ar", "48000", "-ac", "1", "-f", "wav", "pipe:1"
      ]);
      const ab = [];
      aa.stdout.on("data", ac => ab.push(ac));
      aa.stderr.on("data", () => {});
      aa.stdin.on("error", () => {});
      aa.on("error", z);
      aa.on("close", ad => {
        const ae = Buffer.concat(ab);
        if (ad === 0 && ae.length > 0) {
          return y(ae);
        }
        z(new Error("Safe-mode PCM decode failed"));
      });
      aa.stdin.write(v);
      aa.stdin.end();
    });
    console.log("[TOGSTATUS] Safe-mode PCM: " + x.length + " bytes — re-encoding to Opus");
    return await new Promise((af, ag) => {
      const ah = spawn("ffmpeg", ["-v", "error", "-f", "wav", "-i", "pipe:0", "-map_metadata", "-1", "-c:a",
        "libopus", "-ar", "48000", "-ac", "1", "-b:a", "64k", "-vbr", "on", "-compression_level", "10", "-f",
        "ogg", "pipe:1"
      ]);
      const ai = [];
      const aj = [];
      ah.stdout.on("data", ak => ai.push(ak));
      ah.stderr.on("data", al => aj.push(al));
      ah.stdin.on("error", () => {});
      ah.on("error", ag);
      ah.on("close", am => {
        const an = Buffer.concat(ai);
        if (am === 0 && an.length > 0) {
          return af(an);
        }
        ag(new Error("Safe-mode Opus encode failed (" + am + "): " + Buffer.concat(aj).toString().slice(0,
          300)));
      });
      ah.stdin.write(x);
      ah.stdin.end();
    });
  }
}
async function stickerToImage(ao) {
  const ap = await sharp(ao).resize(512, 512, {
    fit: "contain",
    background: {
      r: 0,
      g: 0,
      b: 0,
      alpha: 0
    }
  }).jpeg({
    quality: 90
  }).toBuffer();
  if (!ap || ap.length === 0) {
    throw new Error("sharp produced empty JPEG buffer");
  }
  return ap;
}
async function stickerToVideo(aq) {
  const ar = Date.now();
  const au = fspath.join(tmpdir(), "vg_sticker_" + ar + ".webp");
  const av = fspath.join(tmpdir(), "vg_frames_" + ar);
  const aw = fspath.join(tmpdir(), "vg_video_" + ar + ".mp4");
  try {
    fs.writeFileSync(au, aq);
    fs.mkdirSync(av, {
      recursive: true
    });
    const ax = await sharp(au, {
      animated: true
    }).metadata();
    const ay = ax.pages || 1;
    const az = Math.max(1, Math.round(1000 / (ax.delay?.[0] || 100)));
    console.log("[TOGSTATUS] Animated sticker: " + ay + " frames @ " + az + " fps");
    for (let bb = 0; bb < ay; bb++) {
      await sharp(au, {
        animated: false,
        page: bb
      }).resize(512, 512, {
        fit: "contain",
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 0
        }
      }).jpeg({
        quality: 90
      }).toFile(fspath.join(av, "frame_" + String(bb).padStart(4, "0") + ".jpg"));
    }
    await new Promise((bc, bd) => {
      exec("ffmpeg -y -framerate " + az + " -i \"" + av +
        "/frame_%04d.jpg\" -c:v libx264 -pix_fmt yuv420p -profile:v baseline -level 3.0 " + (
          "-preset fast -crf 23 -movflags +faststart \"" + aw + "\""), be => be ? bd(new Error(
          "ffmpeg MP4 assembly failed: " + be.message)) : bc());
    });
    const ba = fs.readFileSync(aw);
    if (!ba || ba.length === 0) {
      throw new Error("MP4 output is empty");
    }
    console.log("[GSTATUS] MP4 ready: " + ba.length + " bytes");
    return ba;
  } finally {
    try {
      fs.unlinkSync(au);
    } catch (bf) {}
    try {
      fs.unlinkSync(aw);
    } catch (bg) {}
    try {
      if (fs.existsSync(av)) {
        fs.readdirSync(av).forEach(bh => {
          try {
            fs.unlinkSync(fspath.join(av, bh));
          } catch (bi) {}
        });
        fs.rmdirSync(av);
      }
    } catch (bj) {}
  }
}
module.exports = async bk => {
  const {
    sock: bl,
    msg: bm,
    jid: bn,
    fromGroup: bo,
    reply: bp,
    args: bq,
    react: br
  } = bk;
  let bs = bn;
  let bt = [...bq];
  if (bq.length > 0 && /^\d{10,}@g\.us$/.test(bq[0])) {
    bs = bq[0];
    bt = bq.slice(1);
  }
  if (!bs.endsWith("@g.us")) {
    if (bo) {
      return bp(
        "📢 *Togstatus*\n\nTarget a group with `.togstatus [groupJid] [caption]`\nExample: `.togstatus 120363…@g.us Hello`\n\n_Cross‑group targeting is supported._Reply to media or provide text to post as group status.\n\n• `.togstatus [caption]` — post text status\n• Reply to image/video/audio/sticker + `.togstatus [caption]`\n• `.togstatus [groupJid] [caption]` — target another group\n\n_Stickers auto‑convert: static → image, animated → video_Provide a valid JID + reply to media or provide text to post as group status.\n\n_Get group JIDs with `.alljid`_"
        );
    } else {
      return bp(
        "❌ A valid group JID is required to post a group status.\n\n• `.togstatus [groupJid] [caption]` — post text status\n• Reply to media + `.togstatus [groupJid] [caption]`\n\n💡 Get your group JIDs with `.alljid`"
        );
    }
  }
  const bu = bt.join(" ").trim();
  console.log("[TOGSTATUS] Target: " + bs);
  const bv = bm.message?.extendedTextMessage?.contextInfo || bm.message?.imageMessage?.contextInfo || bm.message
    ?.videoMessage?.contextInfo || bm.message?.audioMessage?.contextInfo || bm.message?.stickerMessage
    ?.contextInfo || bm.message?.documentMessage?.contextInfo;
  const bw = bv?.quotedMessage;
  const bx = !!bw;
  if (!bx && !bu) {
    if (bo) {
      return bp(
        "📢 *Togstatus*\n\nTarget a group with `.togstatus [groupJid] [caption]`\nExample: `.togstatus 120363…@g.us Hello`\n\n_Cross‑group targeting is supported._Reply to media or provide text to post as group status.\n\n• `.togstatus [caption]` — post text status\n• Reply to image/video/audio/sticker + `.togstatus [caption]`\n• `.togstatus [groupJid] [caption]` — target another group\n\n_Stickers auto‑convert: static → image, animated → video_Provide a valid JID + reply to media or provide text to post as group status.\n\n_Get group JIDs with `.alljid`_"
        );
    } else {
      return bp(
        "📢 *Togstatus*\n\nTarget a group with `.togstatus [groupJid] [caption]`\nExample: `.togstatus 120363…@g.us Hello`\n\n_Cross‑group targeting is supported._Reply to media or provide text to post as group status.\n\n• `.togstatus [caption]` — post text status\n• Reply to image/video/audio/sticker + `.togstatus [caption]`\n• `.togstatus [groupJid] [caption]` — target another group\n\n_Stickers auto‑convert: static → image, animated → video_Provide a valid JID + reply to media or provide text to post as group status.\n\n_Get group JIDs with `.alljid`_"
        );
    }
  }
  await br("⏳");
  if (!bx && bu) {
    try {
      await bl.sendMessage(bs, {
        text: bu,
        backgroundColor: STATUS_BG,
        font: 2,
        groupStatus: true
      });
    } catch (ca) {
      await br("❌");
      return bp("❌ Failed to post status: " + ca.message);
    }
    await br("✅");
    setTimeout(() => bl.sendMessage(bn, {
      react: {
        text: "",
        key: bm.key
      }
    }).catch(() => {}), 3000);
    return bp("✅ Status posted successfully.");
  }
  const by = Object.keys(bw)[0] || "";
  console.log("[TOGSTATUS] Quoted type: " + by);
  let bz;
  try {
    bz = await downloadMediaMessage({
      key: {
        remoteJid: bv.participant || bn,
        id: bv.stanzaId,
        fromMe: false
      },
      message: bw
    }, "buffer", {}, {
      logger: bl.logger || console,
      reuploadRequest: bl.updateMediaMessage
    });
  } catch (cb) {
    console.error("[GSTATUS] Download failed:", cb.message);
    await br("❌");
    return bp("❌ Failed to download quoted media: " + cb.message);
  }
  if (!bz || bz.length === 0) {
    await br("❌");
    return bp("❌ Downloaded media buffer is empty.");
  }
  console.log("[GSTATUS] Buffer: " + bz.length + " bytes, type: " + by);
  try {
    const cc = bu || "_Vanguard Md is on Fire 🔥_";
    if (/image/i.test(by)) {
      await bl.sendMessage(bs, {
        image: bz,
        caption: cc,
        groupStatus: true
      });
    } else if (/video/i.test(by)) {
      await bl.sendMessage(bs, {
        video: bz,
        caption: cc,
        groupStatus: true
      });
    } else if (/audio/i.test(by)) {
      if (bz.length > MAX_AUDIO_BYTES) {
        await br("❌");
        return bp("❌ Audio too large (" + (bz.length / 1024 / 1024).toFixed(1) + " MB). " + ("Max allowed is " +
          MAX_AUDIO_BYTES / 1024 / 1024 + " MB."));
      }
      let cd;
      try {
        cd = await safeToOpus(bz);
      } catch (ce) {
        await br("❌");
        return bp("❌ Audio conversion failed.\n_Ensure ffmpeg is installed with libopus support._\n" + ("Error: " +
          ce.message));
      }
      if (cd.length === 0) {
        await br("❌");
        return bp("❌ Encoded audio buffer is empty — source may be silent or corrupt.");
      }
      await bl.sendMessage(bs, {
        audio: cd,
        mimetype: "audio/ogg; codecs=opus",
        ptt: true,
        contextInfo: {
          isGroupStatus: true
        }
      });
    } else if (/sticker/i.test(by)) {
      const cf = !!bw.stickerMessage?.isAnimated;
      console.log("[GSTATUS] Sticker: animated=" + cf);
      if (cf) {
        let cg;
        try {
          cg = await stickerToVideo(bz);
        } catch (ch) {
          await br("❌");
          return bp(
            "❌ Failed to convert animated sticker to video.\n_Ensure ffmpeg (libx264) and sharp are installed._\n" +
            ("Error: " + ch.message));
        }
        await bl.sendMessage(bs, {
          video: cg,
          caption: cc,
          groupStatus: true,
          mimetype: "video/mp4"
        });
      } else {
        let ci;
        try {
          ci = await stickerToImage(bz);
        } catch (cj) {
          await br("❌");
          return bp("❌ Failed to convert sticker to image.\n_Ensure sharp is installed (`npm i sharp`)._\n" + (
            "Error: " + cj.message));
        }
        await bl.sendMessage(bs, {
          image: ci,
          caption: cc,
          groupStatus: true,
          mimetype: "image/jpeg"
        });
      }
    } else if (/document/i.test(by)) {
      await bl.sendMessage(bs, {
        document: bz,
        mimetype: bw.documentMessage?.mimetype || "application/octet-stream",
        fileName: bw.documentMessage?.fileName || "file",
        caption: cc,
        groupStatus: true
      });
    } else {
      await br("❌");
      return bp("❌ Unsupported media type: `" + by + "`");
    }
  } catch (ck) {
    console.error("[GSTATUS] Send failed for " + bs + ":", ck.message);
    await br("❌");
    return bp("❌ Status push failed: " + ck.message);
  }
  await br("✅");
  setTimeout(() => bl.sendMessage(bn, {
    react: {
      text: "",
      key: bm.key
    }
  }).catch(() => {}), 3000);
  return bp("✅ Status posted successfully.");
};