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
  const g = d.join(" ").trim();
  if (!g) {
    return c("❌ Please provide a name.\nExample: .setownername ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿");
  }
  if (g.length > 24) {
    return c("❌ Name is too long!\nMaximum 24 characters allowed.");
  }
  const h = path.join(getBaseDir(), "data");
  const i = path.join(h, "config.json");
  try {
    fs.mkdirSync(h, {
      recursive: true
    });
  } catch (k) {}
  let j = {};
  try {
    j = JSON.parse(fs.readFileSync(i, "utf8"));
  } catch (l) {}
  j.MyName = g;
  fs.writeFileSync(i, JSON.stringify(j, null, 2));
  return c("✅ Owner name successfully set to:\n" + g);
};