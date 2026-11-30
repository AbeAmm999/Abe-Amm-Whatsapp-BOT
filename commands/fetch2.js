const fetch = require("./fetch");
module.exports = async a => {
  a.command = "fetch2";
  await fetch(a);
};