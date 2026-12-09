"use strict";

// .yts2 — YouTube result cards with AUDIO / DOCUMENT actions.
// Isolated command; reuses the existing audioDownloader helper.
const yts = require("yt-search");
const audioDownloader = require("../lib/audioDownloader");

const MAX_RESULTS = 6;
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

const sendAndConfirm = async (sock, jid, content, msg) => {
  const sent = await sock.sendMessage(jid, content, msg ? { quoted: msg } : {});
  if (!sent?.key?.id) {
    throw new Error("WhatsApp did not return a message ID for the result card.");
  }
  return sent;
};

module.exports = async ctx => {
  const { sock, jid, msg, reply, args = [] } = ctx || {};
  const input = (Array.isArray(args) ? args.join(" ") : String(args || "")).trim();

  if (!input) {
    return reply(
      "🎬 *YouTube Search*\n\n" +
      "Usage: *.yts2 <song / video name>*\n" +
      "Download: *.yts2 audio <YouTube URL>*\n" +
      "As document: *.yts2 document <YouTube URL>*"
    );
  }

  // Accept a complete YouTube URL, including query strings and extra parameters.
  const actionMatch = input.match(/^(audio|document)\s+(https?:\/\/\S+)$/i);
  if (actionMatch) {
    const mode = actionMatch[1].toLowerCase();
    const url = getVideoUrl(actionMatch[2]);
    if (!url) return reply("❌ Please provide a valid YouTube URL.");
    return audioDownloader({ ...ctx, command: "yts2", args: [url] }, mode);
  }

  if (!sock || !jid || typeof sock.sendMessage !== "function") {
    return reply("❌ YouTube search is unavailable in this session.");
  }

  const query = input.slice(0, MAX_QUERY_LENGTH);
  await reply("🔎 Searching YouTube for: *" + query + "*...");

  try {
    const result = await yts(query);
    const videos = Array.isArray(result?.videos) ? result.videos.slice(0, MAX_RESULTS) : [];
    if (!videos.length) return reply("❌ No YouTube results found for: *" + query + "*");

    let sentCount = 0;
    let failedCount = 0;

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

      const caption =
        "🎵 *" + title + "*\n\n" +
        "👤 *ARTIST:* " + artist + "\n" +
        "📝 *TITLE:* " + title + "\n" +
        "⏱️ *DURATION:* " + duration + "\n" +
        "👀 *VIEWS:* " + views + "\n" +
        "📅 *PUBLISHED:* " + published + "\n\n" +
        "━━━━━━━━━━━━━━━━━━\n" +
        "🔊 *AUDIO*\n.yts2 audio " + url + "\n\n" +
        "📄 *DOCUMENT*\n.yts2 document " + url;

      const thumbnail = video?.thumbnail || video?.image;
      try {
        let sent;
        if (thumbnail) {
          try {
            sent = await sendAndConfirm(sock, jid, {
              image: { url: thumbnail },
              caption
            }, msg);
          } catch (imageError) {
            console.warn("[YTS2] Thumbnail send failed; trying text card:", imageError?.message || imageError);
          }
        }

        // Text fallback is also used when thumbnail is absent or image delivery failed.
        if (!sent) {
          sent = await sendAndConfirm(sock, jid, { text: caption }, msg);
        }
        if (sent?.key?.id) sentCount++;
      } catch (cardError) {
        failedCount++;
        console.error("[YTS2] Result card delivery failed:", cardError?.stack || cardError);
      }
    }

    if (sentCount === 0) {
      return reply("❌ YouTube found results, but WhatsApp did not confirm delivery of any result cards. Check hosting logs for [YTS2].");
    }

    const summary = "✅ WhatsApp confirmed " + sentCount + " of " + (sentCount + failedCount) +
      " YouTube result cards. Use the AUDIO or DOCUMENT command shown under each card.";
    return reply(summary);
  } catch (error) {
    console.error("[YTS2 ERROR]", error?.stack || error);
    return reply("❌ YouTube search failed. Please try again later.");
  }
};
