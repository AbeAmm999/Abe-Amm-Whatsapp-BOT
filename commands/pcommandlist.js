const real = require("./pcommand");
module.exports = async a => {
  a.args = ["list", ...a.args];
  return real(a);
};