const real = require("./chatbot");
module.exports = async a => {
  a.args = ["list", ...a.args];
  return real(a);
};