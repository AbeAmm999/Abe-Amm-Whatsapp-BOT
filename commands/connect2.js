const axios = require("axios");
const logger = require("../lib/logger");
const PAIR_SITE = "https://vanguard-md-pairing-abeamm.onrender.com";
const POLL_INTERVAL = 4000;
const POLL_TIMEOUT = 180000;
const FAQ_URL = "https://faq.whatsapp.com/1317564962315842/?helpref=uf_share";
const generateBotId = () => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
  let b = "VANG";
  for (let c = 0; c < 4; c++) {
    b += a[Math.floor(Math.random() * a.length)];
  }
  return b;
};
const validateBotId = d => /^[A-Za-z0-9]{3,15}$/.test(d);
module.exports = async e => {
  const {
    sock: f,
    msg: g,
    jid: h,
    args: i,
    reply: j,
    isMaster: k,
    manager: l,
    isOwner: m,
    botName: n,
    config: o
  } = e;
  const p = n || o && o.botName || "VANGUARD MD";
  if (!k || !l) {
    return j("❌ Only the master bot can use this command.");
  }
  const q = l.getMode();
  if (q === "self" && !m) {
    return j("❌ Multi-session mode is *SELF*. Only the master owner can add bots.");
  }
  const r = (i[0] || "").replace(/[^0-9]/g, "");
  if (!r || r.length < 9 || r.length > 15) {
    return j("❌ Please provide an international phone number with country code (digits only), e.g. .connect2 673XXXXXXXX");
  }
  let s = i[1]?.trim();
  if (s && !validateBotId(s)) {
    return j("❌ Invalid bot ID. Use 3-15 letters/numbers.");
  }
  if (!s) {
    s = generateBotId();
  }
  const t = await f.sendMessage(h, {
    text: "⏳ Requesting code for +" + r + "..."
  }, {
    quoted: g
  });
  const u = t.key;
  let v;
  try {
    const {
      data: ad
    } = await axios.post(PAIR_SITE + "/generate-max", {
      phone: r
    }, {
      timeout: 10000
    });
    if (!ad.success) {
      throw new Error("Failed to start MAX session");
    }
    v = ad.sessionId;
  } catch (ae) {
    await f.sendMessage(h, {
      text: "❌ " + (ae.message || "Cannot reach pairing site.")
    });
    return;
  }
  let w = null;
  const x = Date.now();
  while (!w && Date.now() - x < POLL_TIMEOUT) {
    await new Promise(af => setTimeout(af, POLL_INTERVAL));
    try {
      const {
        data: ag
      } = await axios.get(PAIR_SITE + "/getcode/" + v, {
        timeout: 8000
      });
      if (ag?.code) {
        w = ag.code;
        break;
      }
      if (ag?.status === "already_paired") {
        break;
      }
    } catch (ah) {
      const status = ah.response?.status
      if (status === 404 || status === 502) {
        throw new Error(ah.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
      }
    }
  }
  if (w) {
    await f.sendMessage(h, {
      text: "✅ Pair Code For +" + r + " = " + w + "\n\n" + ("🤖 Bot ID: " + s + "\n\n") +
        "📲 How To Link\n1. Open WhatsApp Settings\n2. Tap Linked Devices\n3. Tap \"Link with phone number\"\n4. Enter the pairing code\n⚠️ Code expires soon.",
      footer: p + " | Sub-Bot Pairing",
      nativeFlow: [{
        text: "📋 Copy Code",
        copy: w
      }, {
        text: "❓ WhatsApp FAQ",
        url: FAQ_URL,
        useWebview: true
      }]
    }, {
      quoted: g
    });
    try {
      await f.sendMessage(h, {
        text: "",
        edit: u
      });
    } catch (ai) {}
  } else {
    await f.sendMessage(h, {
      text: "⏳ Waiting for you to complete pairing..."
    });
  }
  let y = null;
  const z = Date.now();
  while (!y && Date.now() - z < POLL_TIMEOUT) {
    await new Promise(aj => setTimeout(aj, POLL_INTERVAL));
    try {
      const {
        data: ak
      } = await axios.get(PAIR_SITE + "/getcreds/" + v, {
        timeout: 8000
      });
      if (ak?.success && ak.creds) {
        y = Buffer.from(ak.creds, "base64");
        break;
      }
    } catch (al) {
      const status = al.response?.status
      if (status === 404 || status === 502) {
        throw new Error(al.response?.data?.error || 'Pairing session failed or expired. Please request a new code.')
      }
    }
  }
  if (!y) {
    await f.sendMessage(h, {
      text: "❌ Credentials not received within time limit."
    });
    return;
  }
  let aa;
  try {
    aa = JSON.parse(y.toString("utf8"));
  } catch (am) {
    return j("❌ Failed to parse creds.json.");
  }
  const ab = aa.me?.id?.split(":")[0].split("@")[0];
  if (!ab) {
    return j("❌ Invalid creds.json structure.");
  }
  const ac = l.getBotByOwner(ab);
  if (ac) {
    return j("❌ This account is already connected as " + ac.botId + ".");
  }
  try {
    l.createSession(s, aa);
    await j("✅ Pairing complete! Starting bot " + s + "...");
    await new Promise(an => setTimeout(an, 1000));
    await l.startExistingBot(s);
    logger.info("Master started new bot: " + s);
  } catch (ao) {
    await j("❌ Failed to create session: " + ao.message);
  }
};