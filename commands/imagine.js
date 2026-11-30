const axios = require("axios");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e,
    args: f
  } = a;
  const g = f.join(" ").trim();
  if (!g) {
    return e("❌ Please provide a prompt for the image.\n\nExample:\n.imagine a beautiful cyberpunk city at night");
  }
  await e("🎨 Generating your image...\nPlease wait a moment.");
  try {
    const h = enhancePrompt(g);
    const i = await axios.get("https://shizoapi.onrender.com/api/ai/imagine?apikey=shizo&query=" +
      encodeURIComponent(h), {
        responseType: "arraybuffer"
      });
    const j = Buffer.from(i.data);
    await b.sendMessage(c, {
      image: j,
      caption: "✅ Generated for: \"" + g + "\""
    }, {
      quoted: d
    });
  } catch (k) {
    console.error("Imagine Error:", k.message);
    return e("❌ Failed to generate image.\nPlease try again later.");
  }
};

function enhancePrompt(l) {
  const m = ["high quality", "detailed", "masterpiece", "best quality", "ultra realistic", "4k", "highly detailed",
    "sharp focus", "cinematic lighting", "professional photography"
  ];
  const n = Math.floor(Math.random() * 2) + 3;
  const o = m.sort(() => Math.random() - 0.5).slice(0, n);
  return l + ", " + o.join(", ");
}