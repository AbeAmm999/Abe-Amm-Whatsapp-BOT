module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    args: f,
    body: g,
    prefix: h
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const i = g.slice(h.length + 5).trim();
  const j = i.split("|").map(m => m.trim()).filter(Boolean);
  if (j.length < 3) {
    return b(
      "❌ Usage: *.poll Question | Option1 | Option2 | ...*\n_Example: .poll Best fruit? | Mango | Apple | Banana_"
      );
  }
  const k = j[0];
  const l = j.slice(1);
  if (l.length < 2) {
    return b("❌ Provide at least *2 options* for the poll!");
  }
  if (l.length > 12) {
    return b("❌ Maximum *12 options* allowed!");
  }
  try {
    await c.sendMessage(d, {
      poll: {
        name: k,
        values: l,
        selectableCount: 1
      }
    });
  } catch (n) {
    await b("❌ Failed to create poll: " + n.message);
  }
};