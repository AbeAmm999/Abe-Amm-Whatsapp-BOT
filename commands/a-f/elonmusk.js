const ttsHandler = require("../lib/ttsHandler");
module.exports = async a => {
  await ttsHandler(a, "Elon Musk");
};