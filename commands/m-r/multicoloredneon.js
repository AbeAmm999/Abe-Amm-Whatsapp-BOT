const ephoto = require("../lib/ephotoFactory");
module.exports = async a => {
  const {
    args: b,
    reply: c
  } = a;
  const d = b.join(" ").trim();
  if (!d) {
    return c("❌ Please provide text!\n\nExample: .multicoloredneon VANGUARD MD");
  }
  if (d.length > 60) {
    return c("❌ Text too long! Maximum 60 characters.");
  }
  await ephoto(a, "multicoloredneon", d);
};