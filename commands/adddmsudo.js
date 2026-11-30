const {
  resolveTarget
} = require("../lib/resolveTarget");
const {
  addDMSudo,
  addDMSudoAlias,
  matchDMSudo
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
      text: "✅ @" + j + " added to DM sudo",
      mentions: [k]
    }, {
      quoted: f
    });
  }
  if (matchDMSudo(j + "@s.whatsapp.net")) {
    return b.sendMessage(c, {
      text: "⚠️ @" + j + " already DM sudo",
      mentions: [k]
    }, {
      quoted: f
    });
  }
  const l = addDMSudo(j);
  if (!l) {
    return b.sendMessage(c, {
      text: "⚠️ @" + j + " already DM sudo",
      mentions: [k]
    }, {
      quoted: f
    });
  }
  try {
    addDMSudoAlias(j, k);
  } catch (m) {}
  return b.sendMessage(c, {
    text: "✅ @" + j + " added to DM sudo",
    mentions: [k]
  }, {
    quoted: f
  });
};