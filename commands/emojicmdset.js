const real = require("./emojicmd");
module.exports = async a => {
  a.args = ["set", ...a.args];
  return real(a);
};