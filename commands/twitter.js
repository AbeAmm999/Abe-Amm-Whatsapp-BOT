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
    return a.reply("📥 *Twitter Downloader*\n\nUsage: " + e + "twitter <url>\nExample: " + e +
      "twitter https://twitter.com/...");
  }
  try {
    const g = "https://apiskeith2-production-3020.up.railway.app/download/twitter?url=" + encodeURIComponent(f);
    const h = await fetch(g);
    const i = await h.json();
    if (!i.status || !i.result) {
      throw new Error("Failed to fetch video");
    }
    await b.sendMessage(c.key.remoteJid, {
      video: {
        url: i.result
      },
      caption: "🎬 *Twitter Video*\n🔗 " + f
    }, {
      quoted: c
    });
  } catch (j) {
    a.reply("❌ Could not download that Twitter video. Make sure the link is correct.");
  }
};