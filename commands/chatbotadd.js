const real = require("./chatbot");
module.exports = async a => {
  a.args = ["add", ...a.args];
  return real(a);
};