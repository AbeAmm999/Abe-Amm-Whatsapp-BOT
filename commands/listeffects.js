module.exports = async a => {
  const {
    reply: b
  } = a;
  const c = ["sand", "summerbeach", "1917style", "advancedglow", "blackpinklogo", "blackpinkstyle", "cartoonstyle",
    "deletingtext", "dragonball", "effectclouds", "flag3dtext", "flagtext", "galaxystyle", "glitchtext",
    "glowingtext", "gradienttext", "graffiti", "incandescent", "lighteffects", "luxurygold", "makingneon",
    "matrix", "multicoloredneon", "neonglitch", "papercutstyle", "pixelglitch", "royaltext", "topography",
    "typography", "watercolortext", "writetext"
  ];
  let d = "🎨 *Available Text Effects* (" + c.length + ")\n\n";
  c.forEach((e, f) => {
    d += "• `" + e + "`\n";
    if ((f + 1) % 3 === 0) {
      d += "\n";
    }
  });
  d += "\nUsage: .sand Your Text";
  await b(d);
};