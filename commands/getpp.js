const {
  jidToNum,
  numToJid
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e,
    mentions: f,
    quoted: g,
    args: h,
    isOwner: i,
    isSudo: j
  } = a;
  if (!i && !j) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  let k = null;
  let l = null;
  if (f?.[0]) {
    k = f[0];
  } else if (g?.sender || g?.participant || g?.senderAlt || g?.participantAlt) {
    k = g.sender || g.participant || g.senderAlt || g.participantAlt;
  } else if (h?.length) {
    const n = h.join(" ").trim().replace(/\s+/g, "");
    const digits = n.replace(/[^0-9]/g, "");
    if (!digits) {
      return b("❌ Mention, reply to, or provide a valid number!\n_Examples:_\n• _.getpp @user_\n• _.getpp 254712345678_");
    }
    k = numToJid(digits);
  }
  if (!k) {
    return b("❌ Mention, reply to, or provide a number!\n_Examples:_\n• _.getpp @user_\n• _.getpp 254712345678_");
  }

  // Baileys may expose a participant as an @lid JID. Resolve it to the
  // corresponding phone-number JID before requesting the profile picture.
  if (String(k).endsWith("@lid")) {
    try {
      const mapped = await c.signalRepository?.lidMapping?.getPNForLID?.(k);
      if (mapped) k = mapped;
    } catch (error) {
      console.warn("[getpp] LID mapping lookup failed:", error.message);
    }
  }
  l = jidToNum(k);
  if (!String(k).endsWith("@s.whatsapp.net") && !String(k).includes("@")) {
    k = numToJid(l);
  }

  let timeout;
  const withTimeout = (promise, ms = 10000) => Promise.race([
    promise,
    new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error("TIMEOUT")), ms);
    })
  ]);
  try {
    const q = await withTimeout(c.profilePictureUrl(k, "image"));
    clearTimeout(timeout);
    await withTimeout(c.sendMessage(d, {
      image: { url: q },
      caption: "🖼️ *Profile Photo Of @" + l + "*\n> *_Vanguard Is On Fire 🔥_*",
      mentions: [k]
    }, { quoted: e }));
    clearTimeout(timeout);
  } catch (r) {
    if (r.message === "TIMEOUT") {
      return b("❌Failed : To String Barrier");
    }
    if (r.message?.includes("404") || r.message?.includes("not-authorized")) {
      await b("❌ *+" + l + "* has no profile picture or it's private.");
    } else {
      await b("❌ Failed to get profile picture: " + (r.message || "Unknown error"));
    }
  }
};