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
    return c("📥 Usage: " + e + "xndl <video_url>\nGet the URL from " + e + "xnsearch");
  }
  await d("⏳");
  try {
    const n = await downloadJSON("/download/xnxx", l);
    const o = n?.files?.high || n?.files?.low;
    if (!o) {
      throw new Error("No download link");
    }
    await c("🎬 *" + (n.title || "Video") + "*\n⏱ Duration: " + (n.duration || "N/A") + "s\n📥 Downloading...");
    const p = await downloadVideo(o);
    await sendVideo(a, p, "🎬 " + (n.title || ""));
    await d("✅");
    setTimeout(() => i.sendMessage(j, {
      react: {
        text: "",
        key: a.msg.key
      }
    }).catch(() => {}), 3000);
  } catch (q) {
    await d("❌");
    await c("❌ " + q.message);
  }
};