module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e,
    isSudo: f
  } = a;
  if (!f) {
    return e("❌ Only owner/sudo can use this command!");
  }
  try {
    const g = await b.groupFetchAllParticipating();
    const h = Object.entries(g || {});
    if (!h.length) {
      return e("❌ Bot is not in any groups.");
    }
    const i = h.map(([o, p], q) => {
      const r = p?.subject || "Unknown Group";
      return [q + 1 + ". 🍒" + r, "🫐" + o].join("\n");
    });
    const j = "✅Jabber IDs Scan Complete ❇️\n\n";
    const k = "\n\n> _Vanguard MD is On Fire🔥_";
    const l = 3500;
    const m = [];
    let n = j;
    for (const s of i) {
      const t = n + s + "\n\n";
      if (t.length + k.length > l) {
        m.push(n.trimEnd());
        n = j + s + "\n\n";
      } else {
        n = t;
      }
    }
    m.push(n.trimEnd() + k);
    for (let u = 0; u < m.length; u++) {
      await b.sendMessage(c, {
        text: m[u]
      }, {
        quoted: d
      });
    }
  } catch (v) {
    console.error("[ALLJID ERROR]", v);
    return e("❌ Failed to fetch group list: " + v.message);
  }
};