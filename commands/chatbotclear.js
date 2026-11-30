const real = require("./chatbot");
module.exports = async a => {
  a.args = ["clear", ...a.args];
  return real(a);
};