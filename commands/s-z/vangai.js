const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
const geminiApis = [async a => {
  const b = await axios.get("https://vapis.my.id/api/gemini?q=" + encodeURIComponent(a), {
    timeout: 15000
  });
  const c = b.data?.message || b.data?.data || b.data?.answer || b.data?.result;
  if (c) {
    return c;
  }
  throw new Error("no answer");
}, async d => {
  const e = await axios.get("https://api.siputzx.my.id/api/ai/gemini-pro?content=" + encodeURIComponent(d), {
    timeout: 15000
  });
  const f = e.data?.message || e.data?.data || e.data?.answer || e.data?.result;
  if (f) {
    return f;
  }
  throw new Error("no answer");
}, async g => {
  const h = await axios.get("https://api.ryzendesu.vip/api/ai/gemini?text=" + encodeURIComponent(g), {
    timeout: 15000
  });
  const i = h.data?.message || h.data?.data || h.data?.answer || h.data?.result;
  if (i) {
    return i;
  }
  throw new Error("no answer");
}, async j => {
  const k = await axios.get("https://zellapi.autos/ai/chatbot?text=" + encodeURIComponent(j), {
    timeout: 15000
  });
  const l = k.data?.message || k.data?.data || k.data?.answer || k.data?.result;
  if (l) {
    return l;
  }
  throw new Error("no answer");
}, async m => {
  const n = await axios.get("https://api.giftedtech.my.id/api/ai/geminiai?apikey=gifted&q=" +
    encodeURIComponent(m), {
      timeout: 15000
    });
  const o = n.data?.message || n.data?.data || n.data?.answer || n.data?.result;
  if (o) {
    return o;
  }
  throw new Error("no answer");
}, async p => {
  const q = await axios.get("https://api.giftedtech.my.id/api/ai/geminiaipro?apikey=gifted&q=" +
    encodeURIComponent(p), {
      timeout: 15000
    });
  const r = q.data?.message || q.data?.data || q.data?.answer || q.data?.result;
  if (r) {
    return r;
  }
  throw new Error("no answer");
}, async s => {
  const t = await axios.get("https://mistral.stacktoy.workers.dev/?apikey=Suhail&text=" +
    encodeURIComponent(s), {
      timeout: 15000
    });
  const u = t.data?.data?.response;
  if (u && typeof u === "string" && u.trim()) {
    return u.trim();
  }
  throw new Error("no answer");
}, async v => {
  const w = await axios.get("https://llama.gtech-apiz.workers.dev/?apikey=Suhail&text=" +
    encodeURIComponent(v), {
      timeout: 15000
    });
  const x = w.data?.data?.response;
  if (x && typeof x === "string" && x.trim()) {
    return x.trim();
  }
  throw new Error("no answer");
}, async y => {
  const z = await axios.get("https://mistral.gtech-apiz.workers.dev/?apikey=Suhail&text=" +
    encodeURIComponent(y), {
      timeout: 15000
    });
  const aa = z.data?.data?.response;
  if (aa && typeof aa === "string" && aa.trim()) {
    return aa.trim();
  }
  throw new Error("no answer");
}];
const gptFallback = async ab => {
  const ac = await axios.get("https://zellapi.autos/ai/chatbot?text=" + encodeURIComponent(ab), {
    timeout: 15000
  });
  const ad = ac.data?.result || ac.data?.message || ac.data?.data || ac.data?.answer;
  if (ad) {
    return ad;
  }
  throw new Error("GPT fallback failed");
};
const getAiAnswer = async ae => {
  for (const af of geminiApis) {
    try {
      const ag = await af(ae);
      if (ag) {
        return ag;
      }
    } catch (ah) {}
  }
  return await gptFallback(ae);
};
module.exports = async ai => {
  const {
    args: aj,
    reply: ak
  } = ai;
  const al = aj.join(" ").trim();
  const am = config.botName || defaults.botName || "VANGUARD MD";
  if (!al) {
    return ak("┃ ❓ *Query:* ");
  }
  await ak("*_Thinking 🧠_*");
  let an;
  try {
    an = await getAiAnswer(al);
  } catch (ao) {
    return ak("❌ All AI sources failed. Please try again later.");
  }
  await ak("┃ ❓ *Query:* " + al + "\n┃\n┃ " + an.split("\n").join("\n┃ ") + "\n> _Powered by " + am + "_ 🔥");
};