const real = require("./stickercmd");
module.exports = async a => {
  a.args = ["list", ...a.args];
  return real(a);
};