const axios = require("axios");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

module.exports = async context => {
  const {
    sock,
    msg,
    jid,
    reply,
    args
  } = context;

  const prompt = Array.isArray(args) ? args.join(" ").trim() : String(args || "").trim();
  if (!prompt) {
    return reply("❌ Sila masukkan soalan.\nContoh: .gemini terangkan fotosintesis");
  }

  if (!GEMINI_API_KEY) {
    return reply("❌ Gemini belum dikonfigurasi. Tetapkan GEMINI_API_KEY di Environment Variables hosting.");
  }

  let statusMessage;
  try {
    statusMessage = await sock.sendMessage(jid, {
      text: "🌟 Gemini Started\nStatus: Thinking 🧠"
    }, {
      quoted: msg
    });

    const { data } = await axios.post(GEMINI_URL, {
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    }, {
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      timeout: 30000
    });

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .filter(Boolean)
      .join("\n")
      .trim();

    const responseText = answer ||
      "Gemini tidak mengembalikan jawapan. Cuba soalan lain.";

    await sock.sendMessage(jid, {
      text: "🌟 *Gemini*\n❓ *Query:* " + prompt + "\n\n" +
        responseText + "\n\n_Powered by Vanguard MD_",
      edit: statusMessage.key
    });
  } catch (error) {
    const status = error.response?.status;
    const apiMessage = error.response?.data?.error?.message;
    console.error("[Gemini Error]", {
      status: status || null,
      statusText: error.response?.statusText || null,
      message: apiMessage || error.message || "Unknown error"
    });

    let userMessage = "❌ Gemini gagal memproses permintaan.";
    if (status === 403) {
      userMessage += "\nAkses API ditolak. Semak sama ada Generative Language API diaktifkan dan API key mempunyai kebenaran yang betul.";
    } else if (status === 400) {
      userMessage += "\nPermintaan tidak diterima oleh API. Semak format soalan atau konfigurasi model.";
    } else if (status === 401) {
      userMessage += "\nAPI key tidak sah atau tidak diterima.";
    } else if (status === 429) {
      userMessage += "\nHad penggunaan API telah dicapai. Cuba lagi kemudian.";
    } else if (error.code === "ECONNABORTED") {
      userMessage += "\nPermintaan tamat masa. Cuba lagi.";
    }

    if (statusMessage?.key) {
      await sock.sendMessage(jid, {
        text: userMessage,
        edit: statusMessage.key
      }).catch(sendError => {
        console.error("[Gemini Reply Error]", sendError.message);
      });
    } else {
      try {
        await reply(userMessage);
      } catch (sendError) {
        console.error("[Gemini Reply Error]", sendError.message);
      }
    }
  }
};
