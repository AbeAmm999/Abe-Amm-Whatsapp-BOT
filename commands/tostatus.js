const fs = require("fs");
const path = require("path");
const {
  exec
} = require("child_process");
const {
  tmpdir
} = require("os");
const sharp = require("sharp");
const {
  downloadContentFromMessage,
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const {
  getAllContacts
} = require("../lib/contactsDatabase");
const STATUS_JID = "status@broadcast";
const TMP_DIR = path.join(process.cwd(), "tmp");
if (!fs.existsSync(TMP_DIR)) {
  fs.mkdirSync(TMP_DIR, {
    recursive: true
  });
}
const DEFAULT_CAPTION = "_Vanguard MD is on Fire 🔥_";
const MAX_TEXT_LENGTH = 650;
const MAX_CAPTION_LENGTH = 1000;
module.exports = async a => {
  const {
    reply: c,
    sock: d,
    msg: e,
    quoted: f,
    args: h,
    isSudo: i,
    prefix: j,
    command: k
  } = a;
  if (!i) {
    return c("❌ Only sudo/owner can use this command!");
  }
  const l = h.join(" ").trim();
  const m = f && Object.keys(f.message || {}).length > 0;
  if (!l && !m) {
    return c("📱 *Status Usage*\n\n" + ("• " + (j + k) + " Hello world\n") + (
      "• Reply to an image/video/sticker and use " + (j + k) + " your caption\n") + ("• " + (j + k) +
      " (without caption) will use a default message\n\n") + "Your status will be sent to all synced contacts.");
  }
  const n = getAllContacts();
  let o = n.map(q => q.jid).filter(s => typeof s === "string" && /^\d+@s\.whatsapp\.net$/.test(s));
  // Include the posting account in the Status audience as well as synced contacts.
  // On linked-device sessions this helps WhatsApp sync the new Status to the
  // owner's own Updates/Status view; the sender JID is not a normal contact entry.
  const p = d.user?.id?.replace(/:.*@/, "@") || d.user?.id;
  if (p && /^\d+@s\.whatsapp\.net$/.test(p) && !o.includes(p)) {
    o.push(p);
  }
  if (o.length === 0) {
    return c("❌ No contacts synced yet. The bot will collect them automatically over time.");
  }
  try {
    const u = f || e;
    const v = u.message || {};
    const w = Object.keys(v)[0] || "";
    await c("⏳ Posting to status...");
    if (!f || !w) {
      const y = l || DEFAULT_CAPTION;
      await d.sendMessage(STATUS_JID, {
        text: y.slice(0, MAX_TEXT_LENGTH)
      }, {
        broadcast: true,
        statusJidList: o
      });
      return c("✅ Text status posted to " + o.length + " contacts!");
    }
    if (w === "stickerMessage") {
      const z = v.stickerMessage;
      const aa = z?.isAnimated || false;
      const ab = await downloadContentFromMessage(z, "sticker");
      let ac = Buffer.from([]);
      for await (const ag of ab) {
        ac = Buffer.concat([ac, ag]);
      }
      const ad = Date.now();
      const ae = path.join(tmpdir(), "status_sticker_" + ad + ".webp");
      let af = l || DEFAULT_CAPTION;
      af = af.slice(0, MAX_CAPTION_LENGTH);
      if (!aa) {
        fs.writeFileSync(ae, ac);
        const ah = path.join(tmpdir(), "status_img_" + ad + ".jpg");
        try {
          await sharp(ae).toFormat("jpeg").jpeg({
            quality: 90
          }).toFile(ah);
          const ai = fs.readFileSync(ah);
          await d.sendMessage(STATUS_JID, {
            image: ai,
            caption: af
          }, {
            broadcast: true,
            statusJidList: o
          });
          try {
            fs.unlinkSync(ae);
          } catch (aj) {}
          try {
            fs.unlinkSync(ah);
          } catch (ak) {}
          return c("✅ Sticker converted to image & posted!");
        } catch (al) {
          return c("❌ Failed to convert static sticker: " + al.message);
        }
      } else {
        fs.writeFileSync(ae, ac);
        const am = path.join(tmpdir(), "status_frames_" + ad);
        const an = path.join(tmpdir(), "status_vid_" + ad + ".mp4");
        fs.mkdirSync(am, {
          recursive: true
        });
        try {
          const ao = await sharp(ae, {
            animated: true
          }).metadata();
          const ap = ao.pages || 1;
          const aq = ao.delay?.[0] || 100;
          const ar = Math.round(1000 / aq) || 10;
          for (let av = 0; av < ap; av++) {
            const aw = path.join(am, "frame_" + String(av).padStart(4, "0") + ".jpg");
            await sharp(ae, {
              animated: false,
              page: av
            }).resize(512, 512, {
              fit: "contain",
              background: {
                r: 0,
                g: 0,
                b: 0
              }
            }).jpeg({
              quality: 90
            }).toFile(aw);
          }
          await new Promise((ax, ay) => {
            exec("ffmpeg -y -framerate " + ar + " -i \"" + am +
              "/frame_%04d.jpg\" -c:v libx264 -pix_fmt yuv420p -movflags +faststart -preset fast -crf 28 \"" +
              an + "\"", az => az ? ay(az) : ax());
          });
          const au = fs.readFileSync(an);
          await d.sendMessage(STATUS_JID, {
            video: au,
            caption: af,
            mimetype: "video/mp4"
          }, {
            broadcast: true,
            statusJidList: o
          });
          return c("✅ Animated sticker converted to video & posted!");
        } catch (ba) {
          return c("❌ Failed to convert animated sticker: " + ba.message);
        } finally {
          try {
            fs.unlinkSync(ae);
          } catch (bb) {}
          try {
            fs.unlinkSync(an);
          } catch (bc) {}
          try {
            if (fs.existsSync(am)) {
              fs.readdirSync(am).forEach(bd => {
                try {
                  fs.unlinkSync(path.join(am, bd));
                } catch (be) {}
              });
              fs.rmdirSync(am);
            }
          } catch (bf) {}
        }
      }
    }
    if (/image/i.test(w)) {
      const bg = await downloadMediaMessage(u, "buffer", {}, {
        logger: require("pino")({
          level: "silent"
        })
      });
      let bh = l || v.imageMessage?.caption || DEFAULT_CAPTION;
      bh = bh.slice(0, MAX_CAPTION_LENGTH);
      // Send the original downloaded image buffer directly. Do not resize,
      // recompress, or force a JPEG extension: preserve its original pixels
      // and MIME type for the WhatsApp upload.
      const imageMime = String(v.imageMessage?.mimetype || "image/jpeg").split(";")[0];
      await d.sendMessage(STATUS_JID, {
        image: bg,
        mimetype: imageMime,
        caption: bh
      }, {
        broadcast: true,
        statusJidList: o
      });
      return c("✅ Image status posted in original resolution (source quality preserved)!");
    }
    if (/video/i.test(w)) {
      const bk = await downloadMediaMessage(u, "buffer", {}, {
        logger: require("pino")({
          level: "silent"
        })
      });
      let bl = l || v.videoMessage?.caption || DEFAULT_CAPTION;
      bl = bl.slice(0, MAX_CAPTION_LENGTH);
      // Send the original video bytes directly. No re-encoding, resizing,
      // frame-rate reduction, or quality change is performed by this command.
      const videoMime = String(v.videoMessage?.mimetype || "video/mp4").split(";")[0];
      await d.sendMessage(STATUS_JID, {
        video: bk,
        caption: bl,
        mimetype: videoMime
      }, {
        broadcast: true,
        statusJidList: o
      });
      return c("✅ Video status posted in original resolution (source quality preserved)!");
    }
    if (/audio|voice|ptt/i.test(w)) {
      const bo = await downloadMediaMessage(u, "buffer", {}, {
        logger: require("pino")({
          level: "silent"
        })
      });
      const bp = path.join(TMP_DIR, "status_audio_" + Date.now() + ".ogg");
      fs.writeFileSync(bp, bo);
      await d.sendMessage(STATUS_JID, {
        audio: {
          url: bp
        },
        mimetype: "audio/ogg; codecs=opus",
        ptt: true
      }, {
        broadcast: true,
        statusJidList: o
      });
      setTimeout(() => {
        try {
          fs.unlinkSync(bp);
        } catch (bq) {}
      }, 8000);
      return c("✅ Voice status posted!");
    }
    if (w === "conversation" || w === "extendedTextMessage") {
      let br = v.conversation || v.extendedTextMessage?.text || "";
      const bs = (l || br).slice(0, MAX_TEXT_LENGTH);
      await d.sendMessage(STATUS_JID, {
        text: bs
      }, {
        broadcast: true,
        statusJidList: o
      });
      return c("✅ Text status posted (from quoted message) to " + o.length + " contacts!");
    }
    const x = await downloadMediaMessage(u, "buffer", {}, {
      logger: require("pino")({
        level: "silent"
      })
    });
    if (x) {
      let bt = l || DEFAULT_CAPTION;
      bt = bt.slice(0, MAX_CAPTION_LENGTH);
      const bu = path.join(TMP_DIR, "status_other_" + Date.now() + ".bin");
      fs.writeFileSync(bu, x);
      await d.sendMessage(STATUS_JID, {
        document: {
          url: bu
        },
        mimetype: "application/octet-stream",
        fileName: "status",
        caption: bt
      }, {
        broadcast: true,
        statusJidList: o
      });
      setTimeout(() => {
        try {
          fs.unlinkSync(bu);
        } catch (bv) {}
      }, 5000);
      return c("✅ Media posted as document status.");
    }
    return c("❌ Unsupported media type for status.");
  } catch (bw) {
    console.error("tostatus error:", bw);
    return c("❌ Failed to post status: " + (bw.message || bw));
  }
};