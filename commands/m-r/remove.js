const {
  isBotAdmin,
  isSenderAdmin,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    mentions: g,
    quoted: h,
    isSudo: i
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const j = await isSenderAdmin(c, d, f);
  if (!i && !j) {
    return b("❌ Only admins can use this command!");
  }
  const k = await isBotAdmin(c, d);
  if (!k) {
    return b("❌ I need to be an admin to remove members!");
  }
  let l = g?.[0] || null;
  if (!l && h?.sender) {
    l = h.sender;
  }
  if (!l) {
    return b("❌ Mention or reply to someone to remove!\n_Example: .remove @user_");
  }
  const m = r => (r || "").replace(/:[0-9]+@/, "@");
  const n = m(c.user?.id);
  const o = m(l);
  const p = m(f);
  if (o === n || o === p) {
    try {
      await c.groupLeave(d);
    } catch (s) {}
    return;
  }
  try {
    const t = await c.groupMetadata(d);
    const u = t.participants.find(v => v.admin === "superadmin");
    if (u && m(u.id) === o) {
      return b("❎ _Mission Failure Reason: Creator_");
    }
  } catch (w) {}
  const q = jidToNum(l);
  try {
    await c.groupParticipantsUpdate(d, [l], "remove");
    await b({
      text: "✅ _Mission Completed Successfully_",
      mentions: [l]
    });
  } catch (x) {
    await b("❌ Failed to kick: " + x.message);
  }
};