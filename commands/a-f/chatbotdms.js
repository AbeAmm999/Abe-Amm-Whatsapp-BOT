const real = require("./chatbot");
module.exports = async a => {
  a.args = ["dms", ...a.args];
  return real(a);
};