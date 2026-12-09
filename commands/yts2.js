"use strict";

// .yts2 — Uses @itsliaaa/baileys native cards carousel API.
// Keep this command isolated; reuse the existing audio downloader.
const yts = require("yt-search");
const {
  proto,
  prepareWAMessageMedia,
  generateWAMessageFromContent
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

    // Build the native carousel explicitly. WhatsApp requires messageContextInfo
    // INSIDE viewOnceMessage.message, not only on the outer message envelope.
    const carouselCards = await Promise.all(cards.map(async card => {
      const imageMessage = await prepareWAMessageMedia(
        { image: card.image },
        { upload: sock.waUploadToServer }
      );

      const buttons = card.nativeFlow.map(button => {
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
            webview_interaction: Boolean(button.useWebview)
          })
        };
      });

      return proto.Message.InteractiveMessage.CarouselMessage.Card.create({
        header: proto.Message.InteractiveMessage.Header.create({
          title: "",
          subtitle: "",
          hasMediaAttachment: true,
          ...imageMessage
        }),
        body: proto.Message.InteractiveMessage.Body.create({
          text: card.caption
        }),
        footer: proto.Message.InteractiveMessage.Footer.create({
          text: card.footer
        }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
          buttons,
          messageParamsJson: ""
        })
      });
    }));

    const interactiveMessage = proto.Message.InteractiveMessage.create({
      body: proto.Message.InteractiveMessage.Body.create({
        text: "🎬 YouTube Search Results"
      }),
      footer: proto.Message.InteractiveMessage.Footer.create({
        text: "Swipe left or right to browse"
      }),
      header: proto.Message.InteractiveMessage.Header.create({
        hasMediaAttachment: false
      }),
      carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.create({
        cards: carouselCards,
        carouselCardType: 0,
        messageVersion: 1
      })
    });

    const waMessage = generateWAMessageFromContent(jid, {
      viewOnceMessage: proto.Message.FutureProofMessage.create({
        message: proto.Message.create({
          messageContextInfo: proto.MessageContextInfo.create({
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          }),
          interactiveMessage
        })
      })
    }, {
      quoted: msg,
      userJid: sock.user?.id
    });

    const inner = waMessage?.message?.viewOnceMessage?.message;
    const innerContext = inner?.messageContextInfo;
    const innerCarousel = inner?.interactiveMessage?.carouselMessage;
    if (
      !waMessage?.key?.id ||
      !innerContext?.deviceListMetadata ||
      innerContext.deviceListMetadataVersion !== 2 ||
      !Array.isArray(innerCarousel?.cards) ||
      innerCarousel.cards.length !== cards.length
    ) {
      console.error("[YTS2] Native carousel envelope validation failed:", {
        outerMessageKeys: Object.keys(waMessage?.message || {}),
        innerMessageKeys: Object.keys(inner || {}),
        innerContextKeys: Object.keys(innerContext || {}),
        cardCount: innerCarousel?.cards?.length || 0
      });
      return reply("❌ Carousel protocol envelope validation failed. Check hosting logs for [YTS2].");
    }

    console.log("[YTS2] Native carousel envelope validated:", JSON.stringify({
      outerMessageKeys: Object.keys(waMessage.message),
      innerMessageKeys: Object.keys(inner),
      innerContextKeys: Object.keys(innerContext),
      deviceListMetadataVersion: innerContext.deviceListMetadataVersion,
      cardCount: innerCarousel.cards.length,
      firstCardHasImage: Boolean(innerCarousel.cards[0]?.header?.imageMessage),
      firstCardButtonCount: innerCarousel.cards[0]?.nativeFlowMessage?.buttons?.length || 0,
      messageId: waMessage.key.id
    }));

    await sock.relayMessage(jid, waMessage.message, {
      messageId: waMessage.key.id
    });

    console.log("[YTS2] Native carousel relay call completed:", waMessage.key.id);
    return reply("✅ YouTube carousel relay submitted: " + innerCarousel.cards.length + " cards.");
  } catch (error) {
    console.error("[YTS2] Liaa carousel error:", error?.stack || error);
    return reply("❌ Failed to send YouTube carousel. Check hosting logs for [YTS2].");
  }
};
