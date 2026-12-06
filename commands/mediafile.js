const axios = require("axios");

module.exports = async context => {
  const { args, prefix } = context;
  const input = args[0]?.trim();
  if (!input) {
    return context.reply("📦 *MediaFire Downloader*\n\nUsage: " + prefix + "mediafire <url>\nExample: " + prefix + "mediafire https://www.mediafire.com/file/...");
  }

  let parsed;
  try { parsed = new URL(input); }
  catch { return context.reply("❌ Invalid MediaFire URL."); }
  if (!/(^|\.)mediafire\.com$/i.test(parsed.hostname)) {
    return context.reply("❌ Please provide a valid MediaFire link.");
  }

  try {
    const { data } = await axios.get("https://apiskeith2-production-3020.up.railway.app/download/mfire", {
      params: { url: input },
      timeout: 30000,
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }
    });
    const item = data?.result;
    if (!data?.status || !item) throw new Error(data?.message || "No file information returned");
    const link = item.dl_link;
    if (typeof link !== "string" || !/^https?:\/\//i.test(link)) {
      throw new Error("No valid download URL returned");
    }
    await context.reply(
      "📦 *MediaFire File*\n\n" +
      "📄 *Name:* " + (item.fileName || "Unknown") + "\n" +
      "📁 *Type:* " + (item.fileType || "Unknown") + "\n" +
      "📏 *Size:* " + (item.size || "Unknown") + "\n" +
      "📅 *Date:* " + (item.date || "Unknown") + "\n" +
      "🔗 *Download:* " + link
    );
  } catch (error) {
    console.error("[MEDIAFIRE] Lookup failed:", error?.response?.status || error?.message || error);
    await context.reply("❌ Could not retrieve this MediaFire file. Check that the link is public and try again later.");
  }
};
