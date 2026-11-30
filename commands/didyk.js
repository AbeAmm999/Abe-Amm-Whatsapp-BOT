const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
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
    } = await axios.get("https://uselessfacts.jsph.pl/random.json?language=en", {
      timeout: 10000
    });
    const g = config.botName || defaults.botName || "VANGUARD MD";
    await b.sendMessage(d, {
      text: "🧠 *DID YOU KNOW?*\n" + f.text + "\n> _" + g + "_"
    }, {
      quoted: c
    });
  } catch (h) {
    await e("❌ Could not fetch a fact right now. Try again!");
  }
};