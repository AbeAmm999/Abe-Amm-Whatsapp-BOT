const FONT_MAPS = require("./fonts.json");
module.exports = async (a, b) => {
  const {
    sock: c,
    jid: d,
    msg: e,
    reply: f,
    prefix: g,
    args: h
  } = a;
  const i = FONT_MAPS[b];
  if (!i) {
    return f("❌Error: Font *" + b + "* not found.");
  }
  const j = "The Quick Brown Fox Jumps Over The Lazy Dog 1234567890 Times";
  const k = (n, o) => {
    return [...n].map(p => o[p] || p).join("");
  };
  if (!h.length || h.join("").trim() === "") {
    const q = k(j, i);
    return await c.sendMessage(d, {
      text: "🎨 *" + b.toUpperCase() + " Font*\n\n" + ("Usage: " + g + b + " <text>\n\n") + ("Sample:\n" + q),
      __noFont: true
    }, {
      quoted: e
    });
  }
  const l = h.join(" ");
  const m = k(l, i);
  await c.sendMessage(d, {
    text: m,
    __noFont: true
  }, {
    quoted: e
  });
};