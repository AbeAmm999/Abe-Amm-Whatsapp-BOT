const axios = require("axios");
const AI_APIS = [a => "https://mistral.stacktoy.workers.dev/?apikey=Suhail&text=" + encodeURIComponent(a), b =>
  "https://llama.gtech-apiz.workers.dev/?apikey=Suhail&text=" + encodeURIComponent(b), c =>
  "https://mistral.gtech-apiz.workers.dev/?apikey=Suhail&text=" + encodeURIComponent(c)
];
const askAI = async d => {
  for (const e of AI_APIS) {
    try {
      const {
        data: f
      } = await axios.get(e(d), {
        timeout: 15000
      });
      const g = f?.data?.response || f?.response;
      if (g && typeof g === "string" && g.trim()) {
        return g.trim();
      }
    } catch (h) {
      continue;
    }
  }
  throw new Error("All AI APIs failed");
};
module.exports = async i => {
  const {
    sock: j,
    jid: k,
    msg: l,
    reply: m,
    args: n
  } = i;
  const o = n.join(" ").trim();
  await m("⏳ Writing ...");
  const p = !o ? "Write a short, fun, and engaging original story. Make it interesting and creative." :
    "Write a short, fun, and engaging story about: " + o;
  try {
    const q = await askAI(p);
    await j.sendMessage(k, {
      text: "📖 *Story Time* 📖\n\n" + q + "\n\n> Powered By Vanguard Md"
    }, {
      quoted: l
    });
  } catch (r) {
    console.error("Story Error:", r.message);
    await m("❌ Failed to generate story. Please try again later.");
  }
};