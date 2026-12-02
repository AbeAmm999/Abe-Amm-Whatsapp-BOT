const axios = require("axios");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    reply: e
  } = a;
  try {
    const {
      data: f
    } = await axios.get("https://shizoapi.onrender.com/api/texts/lovenight?apikey=shizo", {
      timeout: 10000
    });
    await b.sendMessage(d, {
      text: f.result
    }, {
      quoted: c
    });
  } catch (g) {
    await e("❌ Failed to get goodnight message. Try again!");
  }
};