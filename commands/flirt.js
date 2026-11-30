const axios = require("axios");
module.exports = async a => {
  const {
    msg: b,
    jid: c,
    sock: d,
    reply: e
  } = a;
  try {
    const {
      data: f
    } = await axios.get("https://shizoapi.onrender.com/api/texts/flirt?apikey=shizo", {
      timeout: 10000
    });
    await d.sendMessage(c, {
      text: f.result
    }, {
      quoted: b
    });
  } catch (g) {
    await e("❌ Failed to get flirt message. Try again!");
  }
};