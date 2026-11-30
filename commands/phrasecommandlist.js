const real = require("./phrasecommand");
module.exports = async a => {
  a.args = ["list", ...a.args];
  return real(a);
};