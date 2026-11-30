const axios = require("axios");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    sender: e,
    senderNum: f,
    mentions: g,
    quoted: h,
    reply: i
  } = a;
  let j = null;
  if (g?.length > 0) {
    j = g[0];
  } else if (h?.sender) {
    j = h.sender;
  }
  const k = !j;
  if (k) {
    j = e;
  }
  const l = j.replace(/:[0-9]+@/, "@").replace("@s.whatsapp.net", "").replace("@g.us", "").trim();
  let m;
  try {
    m = await b.profilePictureUrl(j, "image");
  } catch (n) {
    m = "https://i.imgur.com/2wzGhpF.jpeg";
  }
  try {
    const {
      data: o
    } = await axios.get("https://some-random-api.com/canvas/overlay/wasted?avatar=" + encodeURIComponent(m), {
      responseType: "arraybuffer",
      timeout: 15000
    });
    await b.sendMessage(d, {
      image: Buffer.from(o),
      caption: k ? "👀🗿 @" + l + " wasted their own self Bruh 🫩😂\n_reply or tag a victim next time_" :
        "⚰️ *WASTED* — @" + l + " 💀\n_Rest in pieces_ 🪦",
      mentions: [j]
    }, {
      quoted: c
    });
  } catch (p) {
    await i("❌ Failed to create wasted image: " + p.message);
  }
};