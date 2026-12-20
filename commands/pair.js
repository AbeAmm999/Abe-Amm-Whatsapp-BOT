const axios = require("axios");
const PAIR_SITE = "https://vanguard-md-pairing-abeamm.onrender.com";
const POLL_INTERVAL = 3000;
const POLL_TIMEOUT = 120000;
const FAQ_URL = "https://faq.whatsapp.com/1317564962315842/?helpref=uf_share";
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    args: e,
    prefix: f,
    reply: g,
    botName: h,
    config: i
  } = a;
  const j = h || i && i.botName || "VANGUARD MD";
  const k = (e[0] || "").replace(/[^0-9]/g, "");
  if (!k || k.length < 9 || k.length > 15) {
    return g("❌ Please provide an international phone number with country code (digits only), e.g. `" + f + "pair 673XXXXXXXX`);
  }
  const l = await b.sendMessage(d, {
    text: "⏳ Requesting pair code for +" + k + "..."
  }, {
    quoted: c
  });
  const m = l.key;
  try {
    const {
      data: n
    } = await axios.post(PAIR_SITE + "/generate", {
      phone: k
    }, {
      timeout: 10000
    });
    if (!n.success) {
      throw new Error("Failed to start pairing session");
    }
    const o = n.sessionId;
    let p = null;
    const q = Date.now();
    while (!p && Date.now() - q < POLL_TIMEOUT) {
      await new Promise(r => setTimeout(r, POLL_INTERVAL));
      try {
        const {
          data: s
        } = await axios.get(PAIR_SITE + "/getcode/" + o, {
          timeout: 8000
        });
        if (s?.code) {
          p = s.code;
          break;
        }
      } catch (t) {
        const status = t.response?.status
        if (status === 404 || status === 502) {
          throw new Error(t.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
        }
      }
    }
    if (!p) {
      throw new Error("Timed out waiting for pairing code");
    }
    await b.sendMessage(d, {
      text: "🔑 Pair Code For +" + k + " = " + p +
        "\n\n📲 How To Link\n1. Open WhatsApp Settings\n2. Tap Linked Devices\n3. Tap \"Link with phone number\"\n4. Enter the pairing code\n⚠️ Code expires soon.",
      footer: j + " | Pairing",
      nativeFlow: [{
        text: "📋 Copy Code",
        copy: p
      }, {
        text: "❓ WhatsApp FAQ",
        url: FAQ_URL,
        useWebview: true
      }]
    }, {
      quoted: c
    });
    try {
      await b.sendMessage(d, {
        text: "",
        edit: m
      });
    } catch (u) {}
  } catch (v) {
    console.error("pair error:", v.message);
    try {
      await b.sendMessage(d, {
        text: "❌ " + (v.message || "Pairing failed. Please try again."),
        edit: m
      });
    } catch (w) {
      const status = w.response?.status
      if (status === 404 || status === 502) {
        throw new Error(w.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
      }
    }
  }
};