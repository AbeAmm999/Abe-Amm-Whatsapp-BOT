const {
  fetchJSON,
  downloadVideo,
  sendVideo
} = require("../lib/videoHelper");
const {
  isSenderAdmin
} = require("../lib/utils");
module.exports = async a => {
  const {
    args: b,
    reply: c,
    react: d,
    prefix: e,
    fromGroup: f,
    isOwner: g,
    isSudo: h,
    sock: i,
    jid: j,
    sender: k
  } = a;
  if (f && !g && !h) {
    const l = await isSenderAdmin(i, j, k).catch(() => false);
    if (!l) {
      return c("❌ Only admins/sudo can use video commands in groups.");
    }
  }
  await d("🔍");
  try {
    const m = await fetchJSON("/dl/hentaivid");
    if (!Array.isArray(m) || m.length === 0) {
      return c("🔞 No Chitinkai videos found.");
    }
    let n = "🔞 *Hentai Videos*\n\n";
    m.slice(0, 5).forEach((o, p) => {
      n += p + 1 + ". *" + o.title + "*\n📁 " + o.category + " | 👁 " + o.views_count + " views\n🔗 " + o.link +
        "\n\n";
    });
    n += "📥 Use " + e + "hentaidl <index> to download.\n> _Powered by VANGUARD MD_";
    if (n.length > 3500) {
      n = n.substring(0, 3400) + "...";
    }
    await c(n);
    await d("✅");
  } catch (q) {
    await d("❌");
    await c("❌ " + q.message);
  }
};