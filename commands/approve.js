const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    args: e,
    fromGroup: f,
    isSudo: g,
    sender: h
  } = a;
  if (!f) {
    return d("❌ Groups only!");
  }
  const i = await isBotAdmin(b, c);
  if (!i) {
    return d("❌ _Bot must be admin!_");
  }
  const j = await isSenderAdmin(b, c, h);
  if (!g && !j) {
    return d("❌ _Admins only!_");
  }
  const k = a.command;
  try {
    const l = await b.groupRequestParticipantsList(c);
    if (!l || !l.length) {
      return d("ℹ️ _No pending join requests!_");
    }
    if (k === "approveall") {
      const o = l.map(p => p.jid);
      await b.groupRequestParticipantsUpdate(c, o, "approve");
      return d("✅ _Approved *" + o.length + "* pending requests!_");
    }
    const m = parseInt(e[0]);
    if (!e[0] || isNaN(m) || m < 1) {
      return d("✅ *APPROVE*\n📊 *Pending:* " + l.length +
        " requests\n*Usage:*\n.approve 5 — approve 5\n.approveall — approve all\n");
    }
    const n = l.slice(0, m).map(q => q.jid);
    await b.groupRequestParticipantsUpdate(c, n, "approve");
    await d("✅ _Approved *" + n.length + "/" + l.length + "* requests!_");
  } catch (r) {
    await d("❌ _Failed: " + r.message + "_");
  }
};