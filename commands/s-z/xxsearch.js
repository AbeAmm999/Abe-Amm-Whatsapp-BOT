const {
  fetchJSON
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
    const m = await isSenderAdmin(i, j, k).catch(() => false);
    if (!m) {
      return c("❌ Only admins/sudo can use video commands in groups.");
    }
  }
  const l = b.join(" ").trim();
  if (!l) {
    return c("🎥 Usage: " + e + "xxsearch <query>\nExample: " + e + "xxsearch porn");
  }
  await d("🔍");
  try {
    const n = await fetchJSON("/search/xvideos", l);
    if (!Array.isArray(n) || n.length === 0) {
      return c("🎥 No videos found.");
    }
    let o = "🎬 *XxVideo Search Results*\n\n";
    n.slice(0, 5).forEach((p, q) => {
      o += q + 1 + ". *" + p.title + "*\n";
      o += "⏱ " + p.duration + " | 🔗 " + p.url + "\n\n";
    });
    o += "📥 Use " + e + "xxdl <url> to download.\n> _Powered by VANGUARD MD_";
    if (o.length > 3500) {
      o = o.substring(0, 3400) + "...";
    }
    await c(o);
    await d("✅");
  } catch (r) {
    await d("❌");
    await c("❌ " + r.message);
  }
};