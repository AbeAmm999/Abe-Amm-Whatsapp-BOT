const real = require("./phrasecommand");
module.exports = async a => {
  a.args = ["set", ...a.args];
  return real(a);
};