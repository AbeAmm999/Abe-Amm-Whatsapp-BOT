const axios = require("axios");
module.exports = async a => {
  const {
    args: b,
    reply: c,
    react: d,
    sock: e,
    msg: f,
    jid: g,
    prefix: h
  } = a;
  const i = b.join(" ").trim();
  if (!i) {
    return c("❌ Usage: " + h + "image <search query>\nExample: " + h + "image Ronaldo ");
  }
  await d("🔍");
  try {
    const j = await axios.get("https://apiskeith2-production-3020.up.railway.app/search/images", {
      params: {
        query: i
      },
      timeout: 8000
    });
    if (j?.data?.status === true && j.data.result?.length) {
      const k = j.data.result;
      await d("✅");
      for (const l of k) {
        await e.sendMessage(g, {
          image: {
            url: l.url
          }
        }, {
          quoted: f
        });
        await new Promise(m => setTimeout(m, 500));
      }
    } else {
      await d("❌");
      return c("❌ No images found for: " + i);
    }
  } catch (n) {
    await d("❌");
    await c("❌ Failed to fetch images: " + n.message);
  }
};