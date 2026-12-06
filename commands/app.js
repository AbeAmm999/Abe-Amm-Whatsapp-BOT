const axios = require("axios");

module.exports = async context => {
  const { sock, msg, args, prefix } = context;
  const query = args.join(" ").trim();
  if (!query) {
    return context.reply("📱 *App Search*\n\nUsage: " + prefix + "app <app name>\nExample: " + prefix + "app xender");
  }

  try {
    const { data } = await axios.get("https://apiskeith2-production-3020.up.railway.app/search/aptoide", {
      params: { q: query },
      timeout: 25000,
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
    });
    const item = data?.result?.datalist?.list?.[0];
    if (!data?.status || !item) throw new Error(data?.message || "No apps found");

    const file = item.file || {};
    const downloadUrl = file.path || file.path_alt;
    if (typeof downloadUrl !== "string" || !/^https?:\/\//i.test(downloadUrl)) {
      throw new Error("The app service did not return a valid download link");
    }
    const size = Number(item.size);
    const caption = "📱 *" + (item.name || "App") + "*\n\n" +
      "📦 *Version:* " + (file.vername || "Unknown") + "\n" +
      "📏 *Size:* " + (Number.isFinite(size) && size > 0 ? (size / 1000000).toFixed(1) + " MB" : "Unknown") + "\n" +
      "⬇️ *Downloads:* " + (item.stats?.downloads ? Number(item.stats.downloads).toLocaleString() : "N/A") + "\n" +
      "🔗 *Download:* " + downloadUrl;

    if (typeof item.icon === "string" && /^https?:\/\//i.test(item.icon)) {
      await sock.sendMessage(msg.key.remoteJid, { image: { url: item.icon }, caption }, { quoted: msg });
    } else {
      await context.reply(caption);
    }
  } catch (error) {
    console.error("[APP DOWNLOADER] Search failed:", error?.response?.status || error?.message || error);
    await context.reply("❌ App search failed. The app may be unavailable or the download service may be temporarily offline.");
  }
};
