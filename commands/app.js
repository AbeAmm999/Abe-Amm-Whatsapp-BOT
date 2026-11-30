const fetch = require("node-fetch");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    args: d,
    prefix: e
  } = a;
  const f = d.join(" ").trim();
  if (!f) {
    return a.reply("📱 *App Search*\n\nUsage: " + e + "app <app name>\nExample: " + e + "app xender");
  }
  try {
    const g = "https://apiskeith2-production-3020.up.railway.app/search/aptoide?q=" + encodeURIComponent(f);
    const h = await fetch(g);
    const i = await h.json();
    if (!i.status || !i.result?.datalist?.list?.length) {
      throw new Error("No apps found");
    }
    const j = i.result.datalist.list[0];
    const {
      name: k,
      size: l,
      icon: m,
      file: n,
      stats: o
    } = j;
    const p = n?.vername || "unknown";
    const q = o?.downloads ? o.downloads.toLocaleString() : "N/A";
    const r = n?.path || n?.path_alt || "";
    const s = "📱 *" + k + "*\n\n📦 *Version:* " + p + "\n📏 *Size:* " + (l / 1000000).toFixed(1) +
      " MB\n⬇️ *Downloads:* " + q + "\n🔗 *Download:* " + r;
    await b.sendMessage(c.key.remoteJid, {
      image: {
        url: m
      },
      caption: s
    }, {
      quoted: c
    });
  } catch (t) {
    a.reply("❌ App not found. Try another search term.");
  }
};