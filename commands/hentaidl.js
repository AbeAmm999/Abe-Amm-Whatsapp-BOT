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
    const m = await isSenderAdmin(i, j, k).catch(() => false);
    if (!m) {
      return c("❌ Only admins/sudo can use video commands in groups.");
    }
  }
  const l = b[0]?.trim();
  if (!l) {
    return c("📥 Usage: " + e + "hentaidl <index or video_url>\nGet the index from " + e + "hentai");
  }
  await d("⏳");
  try {
    let n = null;
    let o = "hentai video";
    if (/^https?:\/\//i.test(l)) {
      n = l;
    } else {
      const q = parseInt(l);
      if (isNaN(q) || q < 1) {
        throw new Error("Invalid index. Provide a number or a video URL.");
      }
      const r = await fetchJSON("/dl/hentaivid");
      if (!Array.isArray(r) || r.length === 0) {
        throw new Error("No videos available");
      }
      const s = r[q - 1];
      if (!s) {
        throw new Error("Index out of range.");
      }
      o = s.title || o;
      n = s.media?.video_url || s.media?.fallback_url;
      if (!n) {
        throw new Error("No download URL found for this video.");
      }
    }
    await c("🎬 *" + o + "*\n📥 Downloading...");
    const p = await downloadVideo(n);
    await sendVideo(a, p, "🎬 " + o);
    await d("✅");
    setTimeout(() => i.sendMessage(j, {
      react: {
        text: "",
        key: a.msg.key
      }
    }).catch(() => {}), 3000);
  } catch (t) {
    await d("❌");
    await c("❌ " + t.message);
  }
};