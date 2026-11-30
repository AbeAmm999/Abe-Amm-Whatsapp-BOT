const real = require("./pcommand");
module.exports = async a => {
  a.args = ["clear", ...a.args];
  return real(a);
};