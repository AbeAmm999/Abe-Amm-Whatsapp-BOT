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
    return a.reply("📦 *Mediafire Downloader*\n\nUsage: " + e + "mediafire <url>\nExample: " + e +
      "mediafire https://www.mediafire.com/file/...");
  }
  try {
    const g = "https://apiskeith2-production-3020.up.railway.app/download/mfire?url=" + encodeURIComponent(f);
    const h = await fetch(g);
    const i = await h.json();
    if (!i.status || !i.result) {
      throw new Error("No result");
    }
    const {
      fileName: j,
      fileType: k,
      size: l,
      date: m,
      dl_link: n
    } = i.result;
    const o = "📦 *Mediafire File*\n\n📄 *Name:* " + j + "\n📁 *Type:* " + k + "\n📏 *Size:* " + l +
      "\n📅 *Date:* " + m + "\n🔗 *Download:* " + n;
    await a.reply(o);
  } catch (p) {
    a.reply("❌ Failed to fetch Mediafire file info.");
  }
};