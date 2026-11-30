const {
  downloadJSON,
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
    return c("📥 Usage: " + e + "xxdl <video_url>\nGet the URL from " + e + "xxsearch");
  }
  await d("⏳");
  try {
    const n = await downloadJSON("/download/xvideos", l);
    if (!n?.download_url) {
      throw new Error("Download link missing");
    }
    await c("🎬 *" + (n.title || "Video") + "*\n⏱ Size: " + (n.size || "N/A") + "\n📥 Downloading...");
    const o = await downloadVideo(n.download_url);
    await sendVideo(a, o, "🎬 " + (n.title || ""));
    await d("✅");
    setTimeout(() => i.sendMessage(j, {
      react: {
        text: "",
        key: a.msg.key
      }
    }).catch(() => {}), 3000);
  } catch (p) {
    await d("❌");
    await c("❌ " + p.message);
  }
};