"use strict";

// ============================================================
// ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿ — .yts2
// YouTube Search → Interactive Carousel
// Standalone command: does not modify existing commands.
// ============================================================

const yts = require("yt-search");
const {
  generateWAMessageFromContent,
  proto,
  prepareWAMessageMedia
} = require("@whiskeysockets/baileys");

const MAX_CARDS = 6;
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
    if (url.protocol !== "https:" ||
        !["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname)) {
      return null;
    }
    return url.toString();
  } catch (_) {
    return null;
  }
};

module.exports = async ctx => {
  const { sock, jid, msg, reply, args } = ctx || {};
  const query = (Array.isArray(args) ? args.join(" ") : String(args || ""))
    .trim()
    .slice(0, MAX_QUERY_LENGTH);

  if (!query) {
    return reply(
      "🎥 *YouTube Search*\n\n" +
      "Usage: *.yts2* <search term>\n\n" +
      "Example:\n" +
      "*.yts2* shape of you\n" +
      "*.yts2* latest afrobeats 2026"
    );
  }

  if (!sock || !jid || typeof sock.relayMessage !== "function") {
    return reply("❌ YouTube carousel is unavailable in this session.");
  }

  await reply("🔍 Searching YouTube for: *" + query + "*...");

  try {
    const result = await yts(query);
    const videos = Array.isArray(result?.videos)
      ? result.videos.slice(0, MAX_CARDS)
      : [];

    if (!videos.length) {
      return reply("❌ No results found on YouTube.");
    }

    const cards = [];

    for (const video of videos) {
      const title = safeText(video?.title, "Untitled video").slice(0, 60);
      const author = safeText(video?.author?.name, "Unknown channel");
      const videoUrl = getVideoUrl(video?.url);

      // Skip malformed results instead of creating buttons with invalid URLs.
      if (!videoUrl) continue;

      let header = proto.Message.InteractiveMessage.Header.create({
        title,
        subtitle: author,
        hasMediaAttachment: false
      });

      const thumbnailUrl = video?.thumbnail || video?.image;
      if (thumbnailUrl && typeof sock.waUploadToServer === "function") {
        try {
          const media = await prepareWAMessageMedia(
            { image: { url: thumbnailUrl } },
            { upload: sock.waUploadToServer }
          );

          if (media?.imageMessage) {
            header = proto.Message.InteractiveMessage.Header.create({
              title,
              subtitle: author,
              hasMediaAttachment: true,
              imageMessage: media.imageMessage
            });
          }
        } catch (mediaError) {
          console.warn("[YTS2] Thumbnail preparation failed; using text-only card:", mediaError?.message || mediaError);
        }
      }

      const duration = safeText(video?.timestamp || video?.duration?.timestamp, "Duration N/A");
      const views = formatViews(video?.views);

      const card = proto.Message.InteractiveMessage.create({
        header,
        body: proto.Message.InteractiveMessage.Body.create({
          text: "⏱️ " + duration + "  •  👀 " + views + " views"
        }),
        footer: proto.Message.InteractiveMessage.Footer.create({
          text: author.slice(0, 60)
        }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
          buttons: [
            {
              name: "cta_url",
              buttonParamsJson: JSON.stringify({
                display_text: "▶️ Watch",
                url: videoUrl
              })
            },
            {
              name: "cta_copy",
              buttonParamsJson: JSON.stringify({
                display_text: "📋 Copy Link",
                copy_code: videoUrl
              })
            }
          ],
          messageParamsJson: "{}"
        })
      });

      cards.push(card);
    }

    if (!cards.length) {
      return reply("❌ YouTube returned results, but none had a valid video link.");
    }

    const interactiveMessage = proto.Message.InteractiveMessage.create({
      body: proto.Message.InteractiveMessage.Body.create({
        text: "🎥 *YouTube Search Results*\n🔎 Query: *" + query + "*"
      }),
      footer: proto.Message.InteractiveMessage.Footer.create({
        text: "Swipe to browse →"
      }),
      carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.create({
        cards,
        carouselCardType: 1,
        messageVersion: 1
      })
    });

    const fullMsg = generateWAMessageFromContent(
      jid,
      { interactiveMessage },
      {
        quoted: msg,
        userJid: sock.user?.id
      }
    );

    // Keep the supplied bizNode wrapper isolated to this command.
    const bizNode = {
      tag: "biz",
      attrs: {},
      content: [{
        tag: "interactive",
        attrs: { type: "native_flow", v: "1" },
        content: [{
          tag: "native_flow",
          attrs: { v: "9", name: "mixed" }
        }]
      }]
    };

    await sock.relayMessage(jid, fullMsg.message, {
      messageId: fullMsg.key.id,
      additionalNodes: [bizNode]
    });
  } catch (error) {
    console.error("[YTS2 ERROR]", error?.stack || error);
    return reply("❌ Failed to build YouTube carousel. Try again later.");
  }
};
