const fs = require("fs");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const {
  exec
} = require("child_process");
const {
  tmpdir
} = require("os");
const webp = require("node-webpmux");
const config = require("../config");
const defaults = require("../defaults");
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || config.telegramBotToken || defaults.telegramBotToken;
const delay = a => new Promise(b => setTimeout(b, a));
const fetchJson = c => {
  return new Promise((d, e) => {
    const request = https.get(c, {
      headers: { "User-Agent": "node" }
    }, response => {
      let body = "";
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          return e(new Error("Telegram API returned HTTP " + response.statusCode));
        }
        try { d(JSON.parse(body)); } catch (error) { e(error); }
      });
    });
    request.setTimeout(20000, () => request.destroy(new Error("Telegram API request timed out")));
    request.on("error", e);
  });
};
const fetchBuffer = j => {
  return new Promise((resolve, reject) => {
    const request = https.get(j, {
      headers: { "User-Agent": "node" }
    }, response => {
      if (response.statusCode < 200 || response.statusCode >= 300) {
        response.resume();
        return reject(new Error("Telegram file download returned HTTP " + response.statusCode));
      }
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve(Buffer.concat(chunks)));
    });
    request.setTimeout(30000, () => request.destroy(new Error("Telegram file download timed out")));
    request.on("error", reject);
  });
};
const toWebp = (p, q, r) => {
  return new Promise((s, t) => {
    const u = r ?
      "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000" :
      "scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000";
    const v = "ffmpeg -y -i \"" + p + "\" -vf \"" + u +
      "\" -c:v libwebp -preset default -loop 0 -vsync 0 -pix_fmt yuva420p -quality 75 -compression_level 6 \"" +
      q + "\"";
    exec(v, w => {
      if (w) {
        t(w);
      } else {
        s();
      }
    });
  });
};
const injectExif = async (x, y, z, aa) => {
  const ab = path.join(tmpdir(), crypto.randomBytes(6).toString("hex") + ".webp");
  const ac = path.join(tmpdir(), crypto.randomBytes(6).toString("hex") + ".webp");
  fs.writeFileSync(ab, x);
  const ad = new webp.Image();
  const ae = {
    "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
    "sticker-pack-name": z || config.packname || defaults.packname || "VANGUARD MD",
    "sticker-pack-publisher": aa || config.author || defaults.author || "Admin",
    emojis: [y || "🤖"]
  };
  const af = Buffer.from([73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 65, 87, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
  const ag = Buffer.from(JSON.stringify(ae), "utf-8");
  const ah = Buffer.concat([af, ag]);
  ah.writeUIntLE(ag.length, 14, 4);
  await ad.load(ab);
  ad.exif = ah;
  await ad.save(ac);
  const ai = fs.readFileSync(ac);
  try {
    fs.unlinkSync(ab);
  } catch (aj) {}
  try {
    fs.unlinkSync(ac);
  } catch (ak) {}
  return ai;
};
module.exports = async al => {
  const {
    reply: am,
    args: an,
    sock: ao,
    jid: ap
  } = al;
  if (!BOT_TOKEN) {
    return am("❌ Telegram bot token is not configured. Set TELEGRAM_BOT_TOKEN in the server environment.");
  }
  if (!an[0]) {
    return am("┃ 📦 Sent: *");
  }
  const aq = an[0].trim();
  if (!aq.match(/https:\/\/t\.me\/addstickers\//i)) {
    return am("❌ Invalid URL!\n_Must be a Telegram sticker URL._\n_Example: https://t.me/addstickers/PackName_");
  }
  const ar = aq.replace("https://t.me/addstickers/", "").split("/")[0].trim();
  await am("⏳ *Fetching sticker pack…*");
  let au;
  try {
    const ay = await fetchJson("https://api.telegram.org/bot" + BOT_TOKEN + "/getStickerSet?name=" +
      encodeURIComponent(ar));
    if (!ay.ok || !ay.result) {
      throw new Error("Pack not found");
    }
    au = ay.result;
  } catch (az) {
    return am("❌ Could not fetch sticker pack.\n_Check the URL and make sure the pack is public._");
  }
  const av = au.stickers;
  await am("┃ 📦 Sent: *" + (au.title || ar) + "*\n┃ 🎯 " + av.length + " stickers found\n┃ ⏳ Sending now…\n");
  const aw = path.join(process.cwd(), "tmp");
  if (!fs.existsSync(aw)) {
    fs.mkdirSync(aw, {
      recursive: true
    });
  }
  let ax = 0;
  for (let ba = 0; ba < av.length; ba++) {
    const bb = av[ba];
    try {
      const bc = await fetchJson("https://api.telegram.org/bot" + BOT_TOKEN + "/getFile?file_id=" + bb.file_id);
      if (!bc.ok || !bc.result || !bc.result.file_path) {
        continue;
      }
      const bd = "https://api.telegram.org/file/bot" + BOT_TOKEN + "/" + bc.result.file_path;
      const be = await fetchBuffer(bd);
      const bf = bb.is_animated || bb.is_video;
      const bg = crypto.randomBytes(6).toString("hex");
      const bh = path.join(aw, "tg_in_" + bg);
      const bi = path.join(aw, "tg_out_" + bg + ".webp");
      fs.writeFileSync(bh, be);
      await toWebp(bh, bi, bf);
      const bj = fs.readFileSync(bi);
      const bk = await injectExif(bj, bb.emoji || "🤖", au.title || ar, "VANGUARD MD");
      await ao.sendMessage(ap, {
        sticker: bk
      });
      ax++;
      try {
        fs.unlinkSync(bh);
      } catch (bl) {}
      try {
        fs.unlinkSync(bi);
      } catch (bm) {}
      await delay(800);
    } catch (bn) {
      continue;
    }
  }
  await am("┃ 📦 Sent: *" + ax + "/" + av.length + "*\n");
};