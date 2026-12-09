"use strict";

// .yts2 — YouTube result cards with AUDIO / DOCUMENT actions.
// Reuses the existing lib/audioDownloader.js without modifying it.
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
    if (url.protocol !== "https:" || !["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname)) return null;
    return url.toString();
  } catch (_) { return null; }
};

module.exports = async ctx => {
  const { sock, jid, msg, reply, args = [] } = ctx || {};
  const input = (Array.isArray(args) ? args.join(" ") : String(args || "")).trim();
  if (!input) return reply("🎬 *YouTube Search*\\n\\nUsage: *.yts2 <song / video name>*\\nDownload: *.yts2 audio <YouTube URL>*\\nAs document: *.yts2 document <YouTube URL>*");

  const actionMatch = input.match(/^(audio|document)\\s+(https?:\\/\\/\\S+)$/i);
  if (actionMatch) {
    const mode = actionMatch[1].toLowerCase();
    const url = getVideoUrl(actionMatch[2]);
    if (!url) return reply("❌ Please provide a valid YouTube URL.");
    return audioDownloader({ ...ctx, command: "yts2", args: [url] }, mode);
  }

  if (!sock || !jid || typeof sock.sendMessage !== "function") return reply("❌ YouTube search is unavailable in this session.");
  const query = input.slice(0, MAX_QUERY_LENGTH);
  await reply("🔎 Searching YouTube for: *" + query + "*...");

  try {
    const result = await yts(query);
    const videos = Array.isArray(result?.videos) ? result.videos.slice(0, MAX_RESULTS) : [];
    if (!videos.length) return reply("❌ No YouTube results found for: *" + query + "*");
    let sent = 0;
    for (const video of videos) {
      const url = getVideoUrl(video?.url);
      if (!url) continue;
      const title = safeText(video?.title, "Untitled video");
      const artist = safeText(video?.author?.name);
      const duration = safeText(video?.timestamp || video?.duration?.timestamp);
      const views = Number.isFinite(Number(video?.views)) ? Number(video.views).toLocaleString("en-US") : "N/A";
      const published = safeText(video?.ago || video?.published);
      const thumbnail = video?.thumbnail || video?.image;
      const caption =
        "🎵 *" + title + "*\\n\\n" +
        "👤 *ARTIST:* " + artist + "\\n" +
        "📝 *TITLE:* " + title + "\\n" +
        "⏱️ *DURATION:* " + duration + "\\n" +
        "👀 *VIEWS:* " + views + "\\n" +
        "📅 *PUBLISHED:* " + published + "\\n\\n" +
        "━━━━━━━━━━━━━━━━━━\\n" +
        "🔊 *AUDIO*\\n.yts2 audio " + url + "\\n\\n" +
        "📄 *DOCUMENT*\\n.yts2 document " + url;
      try {
        if (thumbnail) await sock.sendMessage(jid, { image: { url: thumbnail }, caption }, { quoted: msg });
        else await sock.sendMessage(jid, { text: caption }, { quoted: msg });
      } catch (sendError) {
        console.warn("[YTS2] Card image failed; sending text card:", sendError?.message || sendError);
        await sock.sendMessage(jid, { text: caption }, { quoted: msg });
      }
      sent++;
    }
    if (!sent) return reply("❌ YouTube results did not contain valid video links.");
    return reply("✅ Sent " + sent + " YouTube result cards. Use AUDIO or DOCUMENT under each card to download.");
  } catch (error) {
    console.error("[YTS2 ERROR]", error?.stack || error);
    return reply("❌ YouTube search failed. Please try again later.");
  }
};
