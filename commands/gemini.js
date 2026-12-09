const axios = require("axios");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    reply: e,
    args: f
  } = a;
  const g = f.join(" ").trim();
  if (!g) {
    return e("");
  }
  if (!GEMINI_API_KEY) {
    return e("❌ Gemini is not configured. Set GEMINI_API_KEY in the server environment.");
  }
  let h = await b.sendMessage(d, {
    text: "\n🌟 Gemini Started\nStatus: Thinking 🧠\n"
  }, {
    quoted: c
  });
  try {
    const {
      data: i
    } = await axios.post(GEMINI_URL, {
      contents: [{
        parts: [{
          text: g
        }]
      }]
    }, {
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      timeout: 15000
    });
    const j = i.candidates?.[0]?.content?.parts?.[0]?.text || "No response from Gemini 😭";
    await b.sendMessage(d, {
      text: "\n🌟 *Gemini*\n_Usage: .gemini <your question>_\n_Example: .gemini explain quantum physics_\n❓ *Query:* " +
        g + "\n" + j.split("\n").join("\n") + "\n_Powered by Vanguard MD 🔥_",
      edit: h.key
    });
  } catch (k) {
    console.error("[Gemini Error]", k.message || k);
    await b.sendMessage(d, {
      text: "\n❌ Gemini Error\n" + (k.message || "Something went wrong") + "\n",
      edit: h.key
    });
  }
};