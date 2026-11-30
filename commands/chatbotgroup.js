const real = require("./chatbot");
module.exports = async a => {
  a.args = ["group", ...a.args];
  return real(a);
};