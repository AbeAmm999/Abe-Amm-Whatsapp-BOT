const axios = require("axios");

module.exports = async context => {
  const { sock, msg, args } = context;
  const input = args[0]?.trim();
  if (!input) {
    return context.reply("📌 *Pinterest Downloader*\n\nUsage: " + context.prefix + "pinterest <url>\nExample: " + context.prefix + "pinterest https://pin.it/...");
  }

  let parsed;
  try { parsed = new URL(input); }
  catch { return context.reply("❌ Invalid Pinterest URL."); }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!["pinterest.com", "pin.it"].includes(host) && !host.endsWith(".pinterest.com")) {
    return context.reply("❌ Please provide a Pinterest link.");
  }

  await context.react("⏳");
  try {
    const { data } = await axios.get("https://apiskeith2-production-3020.up.railway.app/download/pindl3", {
      params: { url: input }, timeout: 35000,
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
    });
    const result = data?.result;
    if (!data?.status || !result) throw new Error(data?.message || "No Pinterest media returned");
    const video = typeof result.video === "string" && /^https?:\/\//i.test(result.video) ? result.video : null;
    const image = typeof result.image === "string" && /^https?:\/\//i.test(result.image) ? result.image : null;
    const target = video || image;
    if (!target) throw new Error("No valid image or video URL returned");

    if (video) {
      await sock.sendMessage(msg.key.remoteJid, { video: { url: video }, mimetype: "video/mp4", caption: "📌 *Pinterest Video*" }, { quoted: msg });
    } else {
      await sock.sendMessage(msg.key.remoteJid, { image: { url: image }, caption: "📌 *Pinterest Image*" }, { quoted: msg });
    }
    await context.react("✅");
  } catch (error) {
    console.error("[PINTEREST] Download failed:", error?.response?.status || error?.message || error);
    await context.react("❌");
    await context.reply("❌ Pinterest download failed. The Pin may be private, unavailable, or the downloader service may be offline.");
  }
};
