const {
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sender: c,
    jid: d,
    fromGroup: e
  } = a;
  const f = jidToNum(c);
  await b("┃ 📱 *Number:* +" + f + "\n┃ 🆔 *JID:* " + c + "\n┃ 💬 *Chat:* " + d + "\n┃ 👥 *Type:* " + (e ? "Group" :
    "Private DM") + "\n╰───────────────━⊷");
};