const axios = require("axios");

module.exports = async context => {
  const { sock, msg, args, prefix } = context;
  const input = args[0]?.trim();
  if (!input) {
    return context.reply("📥 *X / Twitter Downloader*\n\nUsage: " + prefix + "twitter <url>\nExample: " + prefix + "twitter https://x.com/...");
  }

  let parsed;
  try { parsed = new URL(input); }
  catch { return context.reply("❌ Invalid X/Twitter URL."); }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!["x.com", "twitter.com", "t.co"].includes(host) && !host.endsWith(".twitter.com")) {
    return context.reply("❌ Please provide an X/Twitter link.");
  }

  await context.react("⏳");
  try {
    const { data } = await axios.get("https://apiskeith2-production-3020.up.railway.app/download/twitter", {
      params: { url: input }, timeout: 35000,
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
    });
    const result = data?.result;
    const video = typeof result === "string" ? result :
      result?.video || result?.url || result?.download_url;
    if (!data?.status || typeof video !== "string" || !/^https?:\/\//i.test(video)) {
      throw new Error(data?.message || "No downloadable video URL returned");
    }
    await sock.sendMessage(msg.key.remoteJid, {
      video: { url: video },
      mimetype: "video/mp4",
      caption: "🎬 *X / Twitter Video*\n🔗 " + input
    }, { quoted: msg });
    await context.react("✅");
  } catch (error) {
    console.error("[TWITTER] Download failed:", error?.response?.status || error?.message || error);
    await context.react("❌");
    await context.reply("❌ X/Twitter download failed. The post may not contain a public video or the downloader service may be offline.");
  }
};
