const {
  countContacts
} = require("../lib/contactsDatabase");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e
  } = a;
  const f = config.botName || defaults.botName || "VANGUARD MD";
  const g = await b.sendMessage(c, {
    text: "🔍 *Scanning contact list…*"
  }, {
    quoted: d
  });
  await new Promise(i => setTimeout(i, 1500));
  const h = countContacts();
  await b.sendMessage(c, {
    text: "✅ *Scan Populated* (" + h + ") Valid Contacts For Recent *" + f + "* Interactions 📇",
    edit: g.key
  });
};