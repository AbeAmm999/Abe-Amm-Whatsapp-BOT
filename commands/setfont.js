const config = require("../config");
const FONT_MAPS = require("../lib/fonts.json");
module.exports = async a => {
  const {
    args: b,
    isSudo: c,
    reply: d
  } = a;
  if (!c) {
    return d("❌ Only sudo/owner can change the font style.");
  }
  const e = b[0]?.toLowerCase();
  if (!e) {
    const f = config.fontStyle || "default";
    return d("🎨 *Font Styler*\n\n" + ("Current style: *" + f + "*\n") + "Usage: .setfont <style>\n" + ("Styles: " +
      Object.keys(FONT_MAPS).join(", ") + "\n") + ".setfont off — disable styling");
  }
  if (e === "off" || e === "default") {
    config.fontStyle = "default";
    return d("✅ Font styling disabled (default text).");
  }
  if (!FONT_MAPS[e]) {
    return d("❌ Unknown style. Available: " + Object.keys(FONT_MAPS).join(", "));
  }
  config.fontStyle = e;
  return d("✅ Font style changed to *" + e + "*");
};