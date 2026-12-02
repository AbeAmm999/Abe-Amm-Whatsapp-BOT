const real = require("./chatbot");
module.exports = async a => {
  a.args = ["rem", ...a.args];
  return real(a);
};