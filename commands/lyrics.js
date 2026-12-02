const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    args: e,
    reply: f,
    prefix: g
  } = a;
  try {
    const h = e.join(" ").trim();
    if (!h) {
      return f("🎶 *Lyrics*\n\n" + ("Usage: " + g + "lyrics <song name>\n\n") + ("Example: " + g +
        "lyrics Yeah Chris Brown"));
    }
    const i = "https://api-faa.my.id/faa/lyrics?q=" + encodeURIComponent(h);
    let j;
    try {
      const p = await axios.get(i, {
        timeout: 15000,
        validateStatus: q => q < 500
      });
      j = p.data;
    } catch (r) {
      console.error("[LYRICS ERROR]", r);
      return f("❌ Failed to fetch lyrics. Please try again later.");
    }
    if (!j?.status || !j?.result) {
      return f("❌ Lyrics not found. Try another song.");
    }
    const k = j.result;
    const l = (k.lyrics || "").replace(/&#39;/g, "'").replace(/&quot;/g, "\"").replace(/&amp;/g, "&").trim();
    const m = config.botName || defaults.botName || "VANGUARD MD";
    let n = "🎙️ *" + m + " Lyrics*\n\n" + ("🎵 *Title:* " + (k.title || "Unknown") + "\n") + ("👤 *Artist:* " + (k
      .artist || "Unknown") + "\n") + ("💿 *Album:* " + (k.album || "N/A") + "\n") + ("🎼 *Genre:* " + (k.genre ||
      "N/A") + "\n") + ("📅 *Released:* " + ((k.release_date || "").split("T")[0] || "N/A") + "\n\n") + (
      "📝 *Lyrics:*\n" + l);
    if (n.length > 4000) {
      n = n.slice(0, 3900) + "\n\n...truncated";
    }
    const o = k.cover?.hd || k.cover?.large || k.cover?.medium || k.cover?.small;
    if (o) {
      await b.sendMessage(c, {
        image: {
          url: o
        },
        caption: n
      }, {
        quoted: d
      });
    } else {
      await b.sendMessage(c, {
        text: n
      }, {
        quoted: d
      });
    }
  } catch (s) {
    console.error("[LYRICS ERROR]", s);
    await f("❌ Failed to fetch lyrics.");
  }
};