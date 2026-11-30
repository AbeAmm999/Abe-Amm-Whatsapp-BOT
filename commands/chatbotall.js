const real = require("./chatbot");
module.exports = async a => {
  a.args = ["all", ...a.args];
  return real(a);
};