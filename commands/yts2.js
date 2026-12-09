"use strict";

// ============================================================
// .yts2 — YouTube Search (WhatsApp-compatible text results)
// Standalone command. No interactive carousel/native-flow payload.
// ============================================================

const yts = require("yt-search");

const MAX_RESULTS = 6;
const MAX_QUERY_LENGTH = 200;

const safeText = (value, fallback = "Unknown") => {
  const text = String(value ?? "").trim();
  return text || fallback;
};

const formatViews = value => {
  const count = Number(value);
  return Number.isFinite(count) && count >= 0
    ? count.toLocaleString("en-US")
    : "N/A";
};

const getVideoUrl = value => {
  try {
    const url = new URL(String(value || ""));
    if (
      url.protocol !== "https:" ||
      !["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname)
    ) return null;
    return url.toString();
  } catch (_) {
    return null;
  }
};

module.exports = async ctx => {
  const { reply, args } = ctx || {};
  const query = (Array.isArray(args) ? args.join(" ") : String(args || ""))
    .trim()
    .slice(0, MAX_QUERY_LENGTH);

  if (!query) {
    return reply(
      "🎥 *YouTube Search*\n\n" +
      "Usage: *.yts2* <search term>\n" +
      "Example: *.yts2* shape of you"
    );
  }

  await reply("🔎 Searching YouTube for: *" + query + "*...");

  try {
    const result = await yts(query);
    const videos = Array.isArray(result?.videos)
      ? result.videos.slice(0, MAX_RESULTS)
      : [];

    if (!videos.length) {
      return reply("❌ No YouTube results found for: *" + query + "*");
    }

    const entries = [];

    for (const video of videos) {
      const url = getVideoUrl(video?.url);
      if (!url) continue;

      const title = safeText(video?.title, "Untitled video");
      const author = safeText(video?.author?.name, "Unknown channel");
      const duration = safeText(video?.timestamp || video?.duration?.timestamp, "N/A");
      const views = formatViews(video?.views);

      entries.push(
        "*" + (entries.length + 1) + ". " + title + "*\n" +
        "👤 " + author + "\n" +
        "⏱️ " + duration + "  •  👀 " + views + " views\n" +
        "🔗 " + url
      );
    }

    if (!entries.length) {
      return reply("❌ YouTube returned results, but no valid video links were found.");
    }

    // Plain text with standard HTTPS links works on older WhatsApp clients too.
    const message =
      "🎥 *YOUTUBE SEARCH RESULTS*\n" +
      "🔎 Query: *" + query + "*\n" +
      "━━━━━━━━━━━━━━━━━━\n\n" +
      entries.join("\n\n━━━━━━━━━━━━━━━━━━\n\n") +
      "\n\n━━━━━━━━━━━━━━━━━━\n" +
      "Tap a link to watch on YouTube.";

    return reply(message);
  } catch (error) {
    console.error("[YTS2 ERROR]", error?.stack || error);
    return reply("❌ YouTube search failed. Please try again later.");
  }
};
