const {
  isActive,
  getAllParticipantsRanked,
  cleanNum
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!isActive(d)) {
    return b("⏸️ *Active counter is OFF*\nUse `.active on` to enable tracking first.");
  }
  const f = await getAllParticipantsRanked(c, d);
  if (f.length === 0) {
    return b("📊 No data yet. Messages will be counted from now on!");
  }
  let g = "\n📊 *ACTIVE USERS*\n" + d.split("@")[0] + "\n\n";
  const h = [];
  f.forEach((i, j) => {
    const k = j + 1;
    const l = i.inactive ? "⚪" : "🔹";
    const m = i.count || 0;
    const n = cleanNum(i.num);
    h.push(i.jid);
    g += k + ". " + l + " @" + n + " 💬" + m + " msgs\n";
  });
  await b({
    text: g,
    mentions: h
  });
};