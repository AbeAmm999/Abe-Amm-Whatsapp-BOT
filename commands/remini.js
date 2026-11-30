const axios = require("axios");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  uploadImage
} = require("../lib/uploadImage");
async function getImageUrl(a, b) {
  const c = b.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (c?.imageMessage) {
    const d = await downloadContentFromMessage(c.imageMessage, "image");
    const e = [];
    for await (const g of d) {
      e.push(g);
    }
    const f = Buffer.concat(e);
    return await uploadImage(f);
  }
  if (b.message?.imageMessage) {
    const h = await downloadContentFromMessage(b.message.imageMessage, "image");
    const i = [];
    for await (const k of h) {
      i.push(k);
    }
    const j = Buffer.concat(i);
    return await uploadImage(j);
  }
  return null;
}
module.exports = async l => {
  const {
    sock: m,
    jid: n,
    msg: o,
    reply: p,
    args: q
  } = l;
  let r = null;
  if (q.length > 0) {
    const s = q.join(" ").trim();
    if (s.startsWith("http")) {
      r = s;
    } else {
      return p("❌ Invalid URL!\n\nUsage: `.remini https://example.com/image.jpg`");
    }
  } else {
    await p("📸 Processing image...");
    r = await getImageUrl(m, o);
    if (!r) {
      return p("📸 *Remini AI Enhancement*\n\nReply to an image or send one with `.remini`");
    }
  }
  await p("✨ Enhancing image with Remini AI...\nPlease wait.");
  try {
    const t = "https://api.princetechn.com/api/tools/remini?apikey=prince_tech_api_azfsbshfb&url=" +
      encodeURIComponent(r);
    const u = await axios.get(t, {
      timeout: 60000
    });
    if (!u.data?.success || !u.data?.result?.image_url) {
      throw new Error("API failed");
    }
    const v = u.data.result.image_url;
    const w = await axios.get(v, {
      responseType: "arraybuffer",
      timeout: 30000
    });
    await m.sendMessage(n, {
      image: w.data,
      caption: "✨ *Image Enhanced Successfully!*\n\n𝗣𝗢𝗪𝗘𝗥𝗘𝗗 𝗕𝗬 𝗩𝗔𝗡𝗚𝗨𝗔𝗥𝗗 𝗠𝗗 🔥"
    }, {
      quoted: o
    });
  } catch (x) {
    console.error("Remini Error:", x.message);
    await p("❌ Failed to enhance image. Please try again later.");
  }
};