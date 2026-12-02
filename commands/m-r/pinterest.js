const fetch = require("node-fetch");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    args: d,
    prefix: e
  } = a;
  const f = d[0];
  if (!f) {
    return a.reply("📌 *Pinterest Downloader*\n\nUsage: " + e + "pinterest <url>\nExample: " + e +
      "pinterest https://pin.it/...");
  }
  try {
    const g = "https://apiskeith2-production-3020.up.railway.app/download/pindl3?url=" + encodeURIComponent(f);
    const h = await fetch(g);
    const i = await h.json();
    if (!i.status || !i.result) {
      throw new Error("No result");
    }
    const {
      image: j,
      video: k,
      thumb: l
    } = i.result;
    if (k) {
      await b.sendMessage(c.key.remoteJid, {
        video: {
          url: k
        },
        caption: "📌 *Pinterest Video*"
      }, {
        quoted: c
      });
    } else if (j) {
      await b.sendMessage(c.key.remoteJid, {
        image: {
          url: j
        },
        caption: "📌 *Pinterest Image*"
      }, {
        quoted: c
      });
    } else {
      a.reply("❌ No media found at that link.");
    }
  } catch (m) {
    a.reply("❌ Failed to download Pinterest content.");
  }
};