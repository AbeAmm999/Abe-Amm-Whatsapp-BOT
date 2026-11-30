const yts = require("yt-search");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  const d = c.join(" ").trim();
  if (!d) {
    return b(
      "🎥 *YouTube Search*\n\nUsage: *.yts* <search term>\n\nExample:\n*.yts* shape of you\n*.yts* latest afrobeats 2026"
      );
  }
  await b("🔍 Searching YouTube for: *" + d + "*...");
  try {
    const e = await yts(d);
    if (!e.videos || e.videos.length === 0) {
      return b("❌ No results found on YouTube.");
    }
    const f = e.videos.slice(0, 6);
    let g = "📽️ *YouTube Search Results*\n" + ("🔎 Query: *" + d + "*\n\n");
    f.forEach((h, i) => {
      g += "*" + (i + 1) + ".* " + h.title + "\n" + ("📽️ *Channel:* " + h.author.name + "\n") + (
        "🕰️ *Duration:* " + h.timestamp + "\n") + ("👀 *Views:* " + h.views.toLocaleString() + "\n") + (
        "🔗 *Link:* " + h.url + "\n\n");
    });
    g += "_Powered by Vanguard Md_\nUse prefix video + link to dl 🔥";
    await b(g);
  } catch (j) {
    console.error("[YTS ERROR]", j);
    await b("❌ Failed to search YouTube. Try again later.");
  }
};