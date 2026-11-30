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
      const g = f?.data?.response;
      if (g && typeof g === "string" && g.trim()) {
        return g.trim();
      }
    } catch (h) {
      continue;
    }
  }
  throw new Error("All AI APIs failed");
};
module.exports = async (i, {
  emoji: j,
  name: k,
  color: l
}) => {
  const {
    sock: m,
    msg: n,
    jid: o,
    args: p,
    reply: q
  } = i;
  const r = p.join(" ").trim();
  if (!r) {
    return q("" + j + " *" + k + "*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ ┃ _Usage: ." + i.command +
      " <your question>_\n┃ _Example: ." + i.command + " explain quantum physics_\n╰───────────────━⊷");
  }
  await q("*_Thinking 🧠_*");
  let s;
  try {
    s = await askAI(r);
  } catch (t) {
    return q("❌ Failed to get AI response. Please try again later.");
  }
  await q("" + j + " *" + k + "*\n┃ ┃ ❓ *Query:* " + r + "\n┃\n┃ " + s.split("\n").join("\n┃ ") + "\n");
};