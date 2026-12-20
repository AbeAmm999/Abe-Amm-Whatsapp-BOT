const axios = require("axios");
const PAIR_SITE = "https://vanguard-md-pairing-abeamm.onrender.com";
const POLL_INTERVAL = 4000;
const POLL_TIMEOUT = 180000;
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
    text: "⏳ pair2: requesting code for +" + k + "..."
  }, {
    quoted: c
  });
  const m = l.key;
  let n;
  try {
    const {
      data: s
    } = await axios.post(PAIR_SITE + "/generate-max", {
      phone: k
    }, {
      timeout: 10000
    });
    if (!s.success) {
      throw new Error("Failed to start MAX session");
    }
    n = s.sessionId;
  } catch (t) {
    await b.sendMessage(d, {
      text: "❌ " + (t.message || "Cannot reach pairing site."),
      edit: m
    });
    return;
  }
  let o = null;
  const p = Date.now();
  while (!o && Date.now() - p < POLL_TIMEOUT) {
    await new Promise(u => setTimeout(u, POLL_INTERVAL));
    try {
      const {
        data: v
      } = await axios.get(PAIR_SITE + "/getcode/" + n, {
        timeout: 8000
      });
      if (v?.code) {
        o = v.code;
        break;
      }
      if (v?.status === "already_paired") {
        break;
      }
    } catch (w) {
      const status = w.response?.status
      if (status === 404 || status === 502) {
        throw new Error(w.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
      }
    }
  }
  if (o) {
    await b.sendMessage(d, {
      text: "✅ Pair Code For +" + k + " = " + o +
        "\n\n📲 How To Link\n1. Open WhatsApp Settings\n2. Tap Linked Devices\n3. Tap \"Link with phone number\"\n4. Enter the pairing code\n⚠️ Code expires soon.",
      footer: j + " | Pairing",
      nativeFlow: [{
        text: "📋 Copy Code",
        copy: o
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
    } catch (x) {}
  } else {
    await b.sendMessage(d, {
      text: "⏳ Waiting for you to complete pairing on your phone...",
      edit: m
    });
  }
  let q = null;
  const r = Date.now();
  while (!q && Date.now() - r < POLL_TIMEOUT) {
    await new Promise(y => setTimeout(y, POLL_INTERVAL));
    try {
      const {
        data: z
      } = await axios.get(PAIR_SITE + "/getcreds/" + n, {
        timeout: 8000
      });
      if (z?.success && z.creds) {
        q = Buffer.from(z.creds, "base64");
        break;
      }
    } catch (aa) {
      const status = aa.response?.status
      if (status === 404 || status === 502) {
        throw new Error(aa.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
      }
    }
  }
  if (!q) {
    await b.sendMessage(d, {
      text: "❌ Credentials not received within time limit."
    });
    return;
  }
  await b.sendMessage(d, {
    document: q,
    mimetype: "application/json",
    fileName: "creds.json",
    caption: "✅ Paired successfully, Keep Secure 🔐"
  });
};