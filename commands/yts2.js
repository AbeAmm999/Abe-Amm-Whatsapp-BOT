"use strict";

// .yts2 — Uses @itsliaaa/baileys native cards carousel API.
// Keep this command isolated; reuse the existing audio downloader.
const yts = require("yt-search");
const axios = require("axios");
const sharp = require("sharp");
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

      // Download and normalize thumbnails before passing them to Baileys.
      // This avoids Baileys failing its media-header check on remote image responses.
      let thumbnail;
      try {
        const response = await axios.get(thumbnailUrl, {
          responseType: "arraybuffer",
          timeout: 15000,
          maxContentLength: 8 * 1024 * 1024,
          maxBodyLength: 8 * 1024 * 1024,
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
            Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
          }
        });
        const sourceBuffer = Buffer.from(response.data);
        if (!sourceBuffer.length) throw new Error("Empty thumbnail response");
        thumbnail = await sharp(sourceBuffer, { failOn: "none" })
          .rotate()
          .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer();
        if (!thumbnail.length) throw new Error("Thumbnail conversion returned empty data");
      } catch (imageError) {
        console.warn("[YTS2] Skipping thumbnail that could not be normalized:", thumbnailUrl, imageError.message);
        continue;
      }

      const caption =
        "👤 *ARTIST:* " + artist + "\n" +
        "📝 *TITLE:* " + title + "\n" +
        "⏱️ *DURATION:* " + duration + "\n" +
        "👀 *VIEWS:* " + views + "\n" +
        "📅 *PUBLISHED:* " + published;

      cards.push({
        image: thumbnail,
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

    // IMPORTANT: Liaa Baileys checks top-level "text" before "cards".
    // Do not pass top-level text here; that bypasses carousel generation.
    // Each card caption supplies its own visible body text.
    // A top-level text body is required to avoid Baileys' generic
    // media fallback before its later carousel-building branch.
    // The cards branch then replaces the initial text message with the carousel.
    const sent = await sock.sendMessage(jid, {
      text: "🎬 YouTube Search Results",
      footer: "Swipe left or right to browse",
      cards
    }, { quoted: msg });

    if (!sent?.key?.id) {
      console.error("[YTS2] Carousel send returned no message key.");
      return reply("❌ WhatsApp did not confirm carousel delivery. Check hosting logs for [YTS2].");
    }

    const sentCards = sent?.message?.interactiveMessage?.carouselMessage?.cards;
    if (!Array.isArray(sentCards) || sentCards.length !== cards.length) {
      console.error("[YTS2] Send returned without the expected carousel payload:", Object.keys(sent?.message || {}));
      return reply("❌ Carousel payload was not generated. Check hosting logs for [YTS2].");
    }

    return reply("✅ YouTube carousel delivered: " + sentCards.length + " cards.");
  } catch (error) {
    console.error("[YTS2] Liaa carousel error:", error?.stack || error);
    return reply("❌ Failed to send YouTube carousel. Check hosting logs for [YTS2].");
  }
};
