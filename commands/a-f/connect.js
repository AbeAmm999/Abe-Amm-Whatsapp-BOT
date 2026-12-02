const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const logger = require("../../lib/logger");
const generateBotId = () => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
  let b = "VANG";
  for (let c = 0; c < 4; c++) {
    b += a[Math.floor(Math.random() * a.length)];
  }
  return b;
};
const validateBotId = d => {
  return /^[A-Za-z0-9]{3,15}$/.test(d);
};

function decodeSessionId(e) {
  if (e.startsWith("VANGUARD-MD;")) {
    const f = e.replace("VANGUARD-MD;", "");
    const g = Buffer.from(f, "base64");
    return JSON.parse(g.toString("utf8"));
  }
  return JSON.parse(e);
}
module.exports = async h => {
  const {
    sock: i,
    msg: j,
    jid: k,
    args: l,
    reply: m,
    isMaster: n,
    manager: o,
    isOwner: p
  } = h;
  if (!n || !o) {
    return m("❌ Only the master bot can use this command.");
  }
  const q = o.getMode();
  if (q === "self" && !p) {
    return m("❌ Multi-session mode is *SELF*. Only the master owner can add bots.");
  }
  let r = l[0]?.trim();
  let s = l[1]?.trim();
  if (r && !validateBotId(r)) {
    if (r.startsWith("VANGUARD-MD;")) {
      s = r;
      r = generateBotId();
    } else {
      return m("❌ Bot ID must be 3-15 characters, letters and numbers only.");
    }
  } else if (!r) {
    r = generateBotId();
  }
  let t = null;
  if (s) {
    try {
      t = decodeSessionId(s);
    } catch (w) {
      return m("❌ Invalid session ID: " + w.message);
    }
  } else {
    const x = h.quoted;
    if (!x?.message) {
      return m("❌ Please reply to a creds.json document or provide a session ID.");
    }
    const y = x.message.documentMessage || x.message.audioMessage || null;
    if (!y) {
      return m("❌ The replied message must be a document (creds.json).");
    }
    try {
      const z = await downloadMediaMessage({
        message: x.message,
        key: j.key
      }, "buffer", {}, {});
      t = JSON.parse(z.toString("utf8"));
    } catch (aa) {
      return m("❌ Failed to read creds.json from document: " + aa.message);
    }
  }
  if (!t || !t.me?.id) {
    return m("❌ Invalid creds.json structure: missing `me.id`.");
  }
  const u = t.me.id.split(":")[0].split("@")[0];
  const v = o.getBotByOwner(u);
  if (v) {
    return m("❌ This account is already connected as " + v.botId + ".");
  }
  try {
    o.createSession(r, t);
    await m("✅ *Bot connection initiated!*\n" + ("🤖 *ID:* " + r + "\n") + ("👤 *Owner:* " + u + "\n") +
      "🔄 The bot will come online automatically...");
    await new Promise(ab => setTimeout(ab, 1000));
    await o.startExistingBot(r);
    logger.info("Master started new bot: " + r);
  } catch (ac) {
    await m("❌ Failed to create session: " + ac.message);
  }
};