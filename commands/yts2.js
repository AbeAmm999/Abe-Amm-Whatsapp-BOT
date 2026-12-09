"use strict";

// .yts2 — Uses @itsliaaa/baileys native cards carousel API.
// Keep this command isolated; reuse the existing audio downloader.
const yts = require("yt-search");
const axios = require("axios");
const sharp = require("sharp");
const {
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  proto
} = require("@whiskeysockets/baileys");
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

    // Build the carousel as an explicit WhatsApp protobuf message.
    // The helper's shorthand path sets carouselCardType to UNKNOWN (0);
    // WhatsApp's horizontal carousel type is HSCROLL_CARDS (1).
    const carouselCards = await Promise.all(cards.map(async card => {
      const media = await prepareWAMessageMedia(
        { image: card.image },
        { upload: sock.waUploadToServer }
      );

      const nativeButtons = card.nativeFlow.map(button => {
        if (button.id) {
          return {
            name: "quick_reply",
            buttonParamsJson: JSON.stringify({
              display_text: button.text,
              id: button.id
            })
          };
        }
        return {
          name: "cta_url",
          buttonParamsJson: JSON.stringify({
            display_text: button.text,
            url: button.url,
            merchant_url: button.url,
            webview_interaction: button.useWebview === true
          })
        };
      });

      return proto.Message.InteractiveMessage.create({
        body: { text: card.caption },
        footer: { text: card.footer || "YouTube Search" },
        header: {
          title: "",
          subtitle: "",
          hasMediaAttachment: true,
          ...media
        },
        nativeFlowMessage: { buttons: nativeButtons }
      });
    }));

    const outgoing = generateWAMessageFromContent(jid, {
      viewOnceMessage: {
        message: {
          messageContextInfo: {
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          interactiveMessage: proto.Message.InteractiveMessage.create({
            body: { text: "🎬 YouTube Search Results" },
            footer: { text: "Swipe left or right to browse" },
            header: { title: "", hasMediaAttachment: false },
            carouselMessage: {
              cards: carouselCards,
              carouselCardType: proto.Message.InteractiveMessage.CarouselMessage.CarouselCardType.HSCROLL_CARDS,
              messageVersion: 1
            }
          })
        }
      }
    }, {
      userJid: sock.user.id,
      quoted: msg
    });

    const sentCarousel = outgoing?.message?.viewOnceMessage?.message?.interactiveMessage?.carouselMessage?.cards;
    if (!outgoing?.key?.id || !Array.isArray(sentCarousel) || sentCarousel.length !== cards.length) {
      console.error("[YTS2] Wrapped carousel protobuf validation failed:", Object.keys(outgoing?.message || {}));
      return reply("❌ Carousel could not be built. Check hosting logs for [YTS2].");
    }

    await sock.relayMessage(jid, outgoing.message, { messageId: outgoing.key.id });
    return reply("✅ YouTube carousel submitted to WhatsApp: " + cards.length + " cards.");
  } catch (error) {
    console.error("[YTS2] Liaa carousel error:", error?.stack || error);
    return reply("❌ Failed to send YouTube carousel. Check hosting logs for [YTS2].");
  }
};
