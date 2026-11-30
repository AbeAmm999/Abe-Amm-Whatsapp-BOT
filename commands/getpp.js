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
    l = jidToNum(k);
  } else if (g?.sender) {
    k = g.sender;
    l = jidToNum(k);
  } else if (h?.length) {
    const n = h.join(" ").trim().replace(/\s+/g, "");
    l = n.replace(/[^0-9]/g, "");
    if (!l) {
      return b(
        "❌ Mention, reply to, or provide a valid number!\n_Examples:_\n• _.getpp @user_\n• _.getpp 254712345678_");
    }
    k = numToJid(l);
  }
  if (!k) {
    return b("❌ Mention, reply to, or provide a number!\n_Examples:_\n• _.getpp @user_\n• _.getpp 254712345678_");
  }
  const m = new Promise((o, p) => {
    setTimeout(() => p(new Error("TIMEOUT")), 5000);
  });
  try {
    const q = await Promise.race([c.profilePictureUrl(k, "image"), m]);
    await Promise.race([c.sendMessage(d, {
      image: {
        url: q
      },
      caption: "🖼️ *Profile Photo Of @" + l + "*\n> *_Vanguard Is On Fire 🔥_*",
      mentions: [k]
    }, {
      quoted: e
    }), m]);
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