const {
  igdl
} = require("ruhend-scraper");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    args: e,
    reply: f
  } = a;
  const g = e.join(" ").trim();
  if (!g) {
    return f("❌ Please send an Instagram link!\nExample: .instagram https://instagram.com/reel/...");
  }
  const h = /https?:\/\/(?:www\.)?(?:instagram\.com|instagr\.am)\/.+/i;
  if (!h.test(g)) {
    return f("❌ Invalid Instagram link!\nPlease send a valid post, reel, or story link.");
  }
  await b.sendMessage(c, {
    react: {
      text: "🔄",
      key: d.key
    }
  });
  try {
    const i = await igdl(g);
    if (!i || !i.data || i.data.length === 0) {
      await b.sendMessage(c, {
        react: {
          text: "❌",
          key: d.key
        }
      });
      return f("❌ No media found! The post might be private or deleted.");
    }
    const j = new Set();
    const k = i.data.filter(l => {
      if (!l.url || j.has(l.url)) {
        return false;
      }
      j.add(l.url);
      return true;
    });
    if (k.length === 0) {
      await b.sendMessage(c, {
        react: {
          text: "❌",
          key: d.key
        }
      });
      return f("❌ Could not extract any media from this link.");
    }
    for (let m = 0; m < k.length; m++) {
      const n = k[m];
      const o = /\.(mp4|mov|webm|avi|mkv)$/i.test(n.url) || n.type === "video" || g.includes("/reel/") || g
        .includes("/tv/");
      try {
        if (o) {
          await b.sendMessage(c, {
            video: {
              url: n.url
            },
            mimetype: "video/mp4",
            caption: "_POWERED BY VANGUARD MD_"
          }, {
            quoted: d
          });
        } else {
          await b.sendMessage(c, {
            image: {
              url: n.url
            },
            caption: "_POWERED BY VANGUARD MD_"
          }, {
            quoted: d
          });
        }
      } catch (p) {
        console.error("Failed to send media:", p);
      }
      if (m < k.length - 1) {
        await new Promise(q => setTimeout(q, 1200));
      }
    }
    await b.sendMessage(c, {
      react: {
        text: "✅",
        key: d.key
      }
    });
  } catch (r) {
    console.error("Instagram command error:", r);
    await b.sendMessage(c, {
      react: {
        text: "❌",
        key: d.key
      }
    });
    await f("❌ Failed to download from Instagram. Please try again later.");
  }
};