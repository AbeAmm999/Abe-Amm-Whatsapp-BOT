const {
  resolveTarget
} = require("../lib/resolveTarget");
const {
  remGSudo
} = require("../lib/authStore");
const DEV = "123721465471064";
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    args: d,
    quoted: e,
    msg: f,
    isOwner: g,
    isSudo: h
  } = a;
  if (!g && !h) {
    return b.sendMessage(c, {
      text: "❌ *Owner and sudo only*"
    }, {
      quoted: f
    });
  }
  const i = await resolveTarget(d, e, f, b, c);
  if (!i.num) {
    return b.sendMessage(c, {
      text: "❌ *No target!* Tag or reply to a user."
    }, {
      quoted: f
    });
  }
  const j = i.num;
  const k = i.displayJid || j + "@s.whatsapp.net";
  if (j === DEV) {
    return b.sendMessage(c, {
      text: "❌ *Cannot remove dev*"
    }, {
      quoted: f
    });
  }
  const l = remGSudo(j);
  if (!l) {
    return b.sendMessage(c, {
      text: "⚠️ @" + j + " not in group sudo",
      mentions: [k]
    }, {
      quoted: f
    });
  }
  return b.sendMessage(c, {
    text: "✅ @" + j + " removed from group sudo",
    mentions: [k]
  }, {
    quoted: f
  });
};