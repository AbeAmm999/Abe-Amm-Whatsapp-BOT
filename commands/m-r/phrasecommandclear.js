const real = require("./phrasecommand");
module.exports = async a => {
  a.args = ["clear", ...a.args];
  return real(a);
};