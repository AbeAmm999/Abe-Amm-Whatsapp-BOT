const real = require("./stickercmd");
module.exports = async a => {
  a.args = ["set", ...a.args];
  return real(a);
};