const axios = require("axios");
const {
  readData,
  randItem
} = require("../lib/utils");
const JOKE_API = "https://apiskeith2-production-3020.up.railway.app/fun/jokes";
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e
  } = a;
  c.sendPresenceUpdate("composing", d);
  let f = null;
  try {
    const g = await axios.get(JOKE_API, {
      timeout: 5000
    });
    if (g?.data?.status === true && g.data.result) {
      const {
        setup: h,
        punchline: i
      } = g.data.result;
      f = "😂 *Joke of the moment*\n\n*" + h + "*\n_" + i + "_";
    }
  } catch (j) {
    console.log("[joke] API failed, falling back to local:", j.message);
  }
  if (!f) {
    const k = readData("jokes.json");
    if (!k.length) {
      c.sendPresenceUpdate("paused", d);
      return b("❌ No jokes found locally either!");
    }
    const {
      joke: l
    } = randItem(k);
    f = "😂 *Joke of the moment*\n\n" + l;
  }
  c.sendPresenceUpdate("paused", d);
  await b(f, {
    quoted: e
  });
};