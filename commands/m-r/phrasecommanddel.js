const real = require("./phrasecommand");
module.exports = async a => {
  a.args = ["del", ...a.args];
  return real(a);
};