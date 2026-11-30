const real = require("./chatbot");
module.exports = async a => {
  a.args = ["gc", ...a.args];
  return real(a);
};