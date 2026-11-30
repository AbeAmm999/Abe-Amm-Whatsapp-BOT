const save = require("./save");
module.exports = async a => {
  a.command = "save2";
  await save(a);
};