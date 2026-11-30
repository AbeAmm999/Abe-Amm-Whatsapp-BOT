const {
  isActive,
  getTopActive,
  cleanNum
} = require("../lib/activeHelper");
const MEDALS = ["🥇", "🥈", "🥉", "🏅", "🎖️"];
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d
  } = a;
  if (!d) {
    return b("❌ This command can only be used in groups!");
  }
  if (!isActive(c)) {
    return b("⏸️ *Active counter is OFF*\nUse `.active on` to enable tracking first.");
  }
  const e = getTopActive(c, 5);
  if (e.length === 0) {
    return b("📊 No data yet. Messages will be counted from now on!");
  }
  let f = "╭───────────────━⊷\n┃ 🏆 *TOP ACTIVE MEMBERS*\n╰───────────────━⊷\n\n";
  const g = [];
  e.forEach((h, i) => {
    const j = MEDALS[i] || "🏅";
    const k = cleanNum(h.num);
    g.push(h.jid);
    f += j + " @" + k + " — 💬" + h.count + " msgs\n";
  });
  await b({
    text: f,
    mentions: g
  });
};