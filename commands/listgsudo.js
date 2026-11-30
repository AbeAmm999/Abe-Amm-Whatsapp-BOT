const {
  getGSudoEntries
} = require("../lib/authStore");
const DEV = "123721465471064";
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    isOwner: e,
    isSudo: f
  } = a;
  if (!e && !f) {
    return b.sendMessage(c, {
      text: "❌ *Owner and sudo only*"
    }, {
      quoted: d
    });
  }
  const g = getGSudoEntries().filter(j => j.num !== DEV);
  if (!g.length) {
    return b.sendMessage(c, {
      text: "No group sudo users set"
    }, {
      quoted: d
    });
  }
  const h = [];
  const i = g.map((k, l) => {
    const m = k.aliases?.find(n => n.endsWith("@lid")) || k.aliases?.find(o => o.endsWith("@s.whatsapp.net")) ||
      k.aliases?.[0] || k.num + "@s.whatsapp.net";
    h.push(m);
    return l + 1 + ". @" + k.num;
  });
  return b.sendMessage(c, {
    text: i.join("\n"),
    mentions: h
  }, {
    quoted: d
  });
};