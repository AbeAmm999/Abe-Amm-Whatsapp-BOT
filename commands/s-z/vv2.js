const vv = require("./vv");
module.exports = async a => {
  a.command = "vv2";
  await vv(a);
};