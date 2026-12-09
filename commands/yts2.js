"use strict";

// .yts2 — Uses @itsliaaa/baileys native cards carousel API.
// Keep this command isolated; reuse the existing audio downloader.
const yts = require("yt-search");
const audioDownloader = require("../lib/audioDownloader");

const MAX_CARDS = 6;
const MAX_QUERY_LENGTH = 200;

const safeText = (value, fallback = "N/A") => {
  const text = String(value ?? "").trim();
  return text || fallback;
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
  const { sock, jid, msg, reply, args = [] } = ctx || {};
  const input = (Array.isArray(args) ? args.join(" ") : String(args || "")).trim();

  if (!input) {
    return reply(
      "🎬 *YouTube Search*\n\n" +
      "Usage: *.yts2 <song / video name>*\n" +
      "Download: tap AUDIO or DOCUMENT on a result card."
    );
  }

  // Button replies are routed through getBody() as selectedButtonId in main.js.
  const actionMatch = input.match(/^(?:\.yts2\s+)?(audio|document)\s+(https?:\/\/\S+)$/i);
  if (actionMatch) {
    const mode = actionMatch[1].toLowerCase();
    const url = getVideoUrl(actionMatch[2]);
    if (!url) return reply("❌ Invalid YouTube URL.");
    return audioDownloader({ ...ctx, command: "yts2", args: [url] }, mode);
  }

  if (!sock || !jid || typeof sock.sendMessage !== "function") {
    return reply("❌ YouTube search is unavailable in this session.");
  }

  const query = input.replace(/^\.yts2\s+/i, "").slice(0, MAX_QUERY_LENGTH);
  await reply("🔎 Searching YouTube for: *" + query + "*...");

  try {
    const result = await yts(query);
    const videos = Array.isArray(result?.videos) ? result.videos.slice(0, MAX_CARDS) : [];
    if (!videos.length) return reply("❌ No YouTube results found for: *" + query + "*");

    const cards = [];
    for (const video of videos) {
      const url = getVideoUrl(video?.url);
      if (!url) continue;

      const title = safeText(video?.title, "Untitled video");
      const artist = safeText(video?.author?.name);
      const duration = safeText(video?.timestamp || video?.duration?.timestamp);
      const views = Number.isFinite(Number(video?.views))
        ? Number(video.views).toLocaleString("en-US")
        : "N/A";
      const published = safeText(video?.ago || video?.published);
      const rawThumbnail = video?.thumbnail || video?.image;
      const thumbnailValue = typeof rawThumbnail === "string"
        ? rawThumbnail
        : rawThumbnail?.url || rawThumbnail?.[0]?.url;
      let thumbnailUrl;
      try {
        const imageUrl = new URL(String(thumbnailValue || ""));
        if (imageUrl.protocol === "https:") thumbnailUrl = imageUrl.toString();
      } catch (_) {}

      if (!thumbnailUrl) {
        console.warn("[YTS2] Skipping result with invalid thumbnail URL:", url);
        continue;
      }

      // Match the official @itsliaaa/baileys carousel example:
      // provide image media as { url } and let Baileys download/upload it.
      const image = { url: thumbnailUrl };

      const caption =
        "👤 *ARTIST:* " + artist + "\n" +
        "📝 *TITLE:* " + title + "\n" +
        "⏱️ *DURATION:* " + duration + "\n" +
        "👀 *VIEWS:* " + views + "\n" +
        "📅 *PUBLISHED:* " + published;

      cards.push({
        image,
        caption,
        footer: "YouTube Search",
        nativeFlow: [
          { text: "AUDIO", id: ".yts2 audio " + url },
          { text: "DOCUMENT", id: ".yts2 document " + url },
          { text: "WATCH", url, useWebview: false }
        ]
      });
    }

    if (!cards.length) {
      return reply("❌ YouTube results were found, but no usable thumbnails were returned.");
    }

    // Official Baileys carousel shape: top-level text + cards, without viewOnce.
    // Native carousel must be wrapped by Baileys as a view-once interactive
    // envelope. Keep URL-based card images so Baileys handles download/upload.
    const sent = await sock.sendMessage(jid, {
      text: "🎬 YouTube Search Results",
      footer: "Swipe left or right to browse",
      cards,
      viewOnce: true
    }, { quoted: msg });

    const wrappedMessage = sent?.message?.viewOnceMessage?.message;
    const builtCards = wrappedMessage?.interactiveMessage?.carouselMessage?.cards;
    if (!sent?.key?.id || !Array.isArray(builtCards) || builtCards.length !== cards.length) {
      console.error("[YTS2] Wrapped carousel build failed:", {
        outerMessageKeys: Object.keys(sent?.message || {}),
        innerMessageKeys: Object.keys(wrappedMessage || {}),
        builtCardCount: Array.isArray(builtCards) ? builtCards.length : 0,
        expectedCardCount: cards.length
      });
      return reply("❌ Carousel envelope was not built correctly. Check hosting logs for [YTS2].");
    }

    console.log("[YTS2] Wrapped carousel built:", JSON.stringify({
      outerMessageKeys: Object.keys(sent.message),
      innerMessageKeys: Object.keys(wrappedMessage),
      contextInfoKeys: Object.keys(wrappedMessage?.messageContextInfo || {}),
      cardCount: builtCards.length,
      carouselCardType: wrappedMessage.interactiveMessage.carouselMessage.carouselCardType,
      firstCardHeader: Object.keys(builtCards[0]?.header || {}),
      firstCardHasImage: Boolean(builtCards[0]?.header?.imageMessage),
      firstCardButtonCount: builtCards[0]?.nativeFlowMessage?.buttons?.length || 0,
      messageId: sent.key.id
    }));

    return reply("✅ YouTube carousel relay accepted: " + builtCards.length + " cards.");
  } catch (error) {
    console.error("[YTS2] Liaa carousel error:", error?.stack || error);
    return reply("❌ Failed to send YouTube carousel. Check hosting logs for [YTS2].");
  }
};
