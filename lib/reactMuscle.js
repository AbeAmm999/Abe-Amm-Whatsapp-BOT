const logger = require("./logger");
const pureReact = async (a, b) => {
  if (!b.key || b.key.fromMe) {
    return;
  }
  const c = b.key.remoteJid;
  if (!c || c === "status@broadcast") {
    return;
  }
  try {
    await a.sendMessage(c, {
      react: {
        text: "💙",
        key: b.key
      }
    });
  } catch (d) {
    const e = d?.output?.statusCode === 429 ? "Rate Limited" : d?.message || "Unknown";
    logger.debug("[ReactMuscle] Failed for " + c + ": " + e);
    if (d?.output?.statusCode === 429) {
      global.reactRateLimited = Date.now();
    }
  }
};
module.exports = {
  pureReact: pureReact
};