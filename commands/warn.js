const {
  isBotAdmin,
  isSenderAdmin,
  getWarnCount,
  setWarnCount,
  jidToNum
} = require("../lib/utils");
const MAX_WARNS = 3;
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    mentions: g,
    quoted: h,
    args: i,
    isSudo: j
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const k = await isSenderAdmin(c, d, f);
  if (!j && !k) {
    return b("❌ Only admins can use this command!");
  }
  const l = await isBotAdmin(c, d);
  if (!l) {
    return b("❌ I need to be an admin to warn members!");
  }
  let m = g?.[0] || null;
  if (!m && h?.sender) {
    m = h.sender;
  }
  if (!m) {
    return b("❌ Mention or reply to someone to warn!\n_Example: .warn @user_");
  }
  if (m === f) {
    return b("❌ You cannot warn yourself!");
  }
  const n = jidToNum(m);
  const o = i.join(" ").replace(/@\d+/g, "").trim() || "No reason provided";
  const p = getWarnCount(d, n);
  const q = p + 1;
  setWarnCount(d, n, q);
  if (q >= MAX_WARNS) {
    setWarnCount(d, n, 0);
    try {
      await c.groupParticipantsUpdate(d, [m], "remove");
    } catch (r) {}
    return b({
      text: "🚨 @" + n + " kicked after *" + MAX_WARNS + " warnings*\n📝 _" + o + "_",
      mentions: [m]
    });
  }
  await b({
    text: "⚠️ *Warning " + q + "/" + MAX_WARNS + "* — @" + n + "\n" + o + "_\n" + (q === MAX_WARNS - 1 ?
      "🚨 _One more warning = kick!_" : ""),
    mentions: [m]
  });
};