const {
  get
} = require("./lib/configContext");
const defaults = require("./defaults");
const configProxy = new Proxy({}, {
  get(a, b) {
    const c = get();
    const d = c && c.config ? c.config : c;
    if (d && b in d) {
      return d[b];
    }
    return defaults[b];
  },
  set(e, f, g) {
    const h = get();
    const i = h && h.config ? h.config : h;
    if (!i || typeof i !== "object") {
      return false;
    }
    i[f] = g;
    return true;
  }
});
module.exports = configProxy;