const real = require("./emojicmd");
module.exports = async a => {
  a.args = ["del", ...a.args];
  return real(a);
};