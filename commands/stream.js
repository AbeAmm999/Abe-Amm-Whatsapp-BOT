const axios = require("axios");
const path = require("path");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    args: e,
    isOwner: f,
    isSudo: g,
    reply: h,
    prefix: i,
    command: j
  } = a;
  if (!f && !g) {
    return h("❌ *Access Denied:* Remote streaming is restricted.");
  }
  const k = e[0]?.trim();
  if (!k || !k.startsWith("http")) {
    return h("╭───────────────━⊷\n┃ 🛰️ *VANGUARD STREAMER*\n╰───────────────━⊷\n" + ("*Usage:* `" + i + j +
      " <url>`\n") + ("*Example:* `" + i + j + " https://uguu.se/file.mp4`\n") + "╰───────────────━⊷");
  }
  await h("⚡ *Establishing secure stream connection...*");
  try {
    const l = await axios.head(k);
    const m = l.headers["content-type"] || "";
    const n = l.headers["content-length"];
    const o = path.basename(new URL(k).pathname) || "vanguard_file";
    if (n && parseInt(n) > 104857600) {
      return h("❌ *Limit Exceeded:* File is too large to stream (>100MB).");
    }
    const p = "╭───────────────━⊷\n┃ 🛰️ *INCOMING STREAM*\n╰───────────────━⊷\n" + ("┃ 📛 *File:* " + o + "\n") + (
      "┃ 🌐 *Type:* " + m + "\n") + ("┃ 📊 *Size:* " + (n ? (n / 1024 / 1024).toFixed(2) + " MB" : "Unknown") +
      "\n") + "╰───────────────━⊷\n> _VANGUARD MD is on Fire 🔥_";
    const q = {
      url: k
    };
    const r = {
      quoted: d,
      caption: p
    };
    if (m.includes("image")) {
      await b.sendMessage(c, {
        image: q,
        caption: p
      }, {
        quoted: d
      });
    } else if (m.includes("video")) {
      await b.sendMessage(c, {
        video: q,
        caption: p
      }, {
        quoted: d
      });
    } else if (m.includes("audio")) {
      await b.sendMessage(c, {
        audio: q,
        mimetype: "audio/mpeg",
        ptt: k.includes(".mp3") ? false : true
      }, {
        quoted: d
      });
    } else {
      await b.sendMessage(c, {
        document: q,
        fileName: o,
        mimetype: m || "application/octet-stream",
        caption: p
      }, {
        quoted: d
      });
    }
  } catch (s) {
    console.error("Stream Error:", s);
    await h("❌ *Stream Failed:* " + s.message + "\n_Ensure the link is direct and still active._");
  }
};