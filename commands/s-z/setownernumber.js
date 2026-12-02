const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
module.exports = async b => {
  const {
    reply: c,
    args: d,
    isOwner: e,
    isSudo: f
  } = b;
  if (!e && !f) {
    return c("❌ Only owner and sudo can use this command!");
  }
  let g = d.join(" ").trim();
  if (!g) {
    return c("❌ Please provide a number.\nExample: .setownernumber +256746223422");
  }
  let h = g.replace(/[^0-9+]/g, "");
  if (!h) {
    return c("❌ Invalid number!\nOnly digits and + allowed, maximum 20 characters.");
  }
  if (!h.startsWith("+")) {
    h = "+" + h;
  }
  if (h.length > 21 || !/^\+\d{1,20}$/.test(h)) {
    return c("❌ Invalid number!\nOnly digits and + allowed, maximum 20 characters.");
  }
  const i = path.join(getBaseDir(), "data");
  const j = path.join(i, "config.json");
  try {
    fs.mkdirSync(i, {
      recursive: true
    });
  } catch (l) {}
  let k = {};
  try {
    k = JSON.parse(fs.readFileSync(j, "utf8"));
  } catch (m) {}
  k.MyNum = h;
  fs.writeFileSync(j, JSON.stringify(k, null, 2));
  return c("✅ Owner number successfully set to:\n" + h);
};