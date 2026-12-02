const real = require("./pcommand");
module.exports = async a => {
  a.args = ["del", ...a.args];
  return real(a);
};