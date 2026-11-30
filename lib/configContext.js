const {
  AsyncLocalStorage
} = require("async_hooks");
const configContext = new AsyncLocalStorage();

function get() {
  const a = configContext.getStore();
  if (!a) {
    return {};
  }
  return a;
}

function run(b, c) {
  return configContext.run(b, c);
}
module.exports = {
  get: get,
  run: run
};