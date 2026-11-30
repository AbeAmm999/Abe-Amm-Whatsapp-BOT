const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
const {
  isActive,
  getInactiveUsers,
  setPendingKick,
  hasPendingKick,
  removePendingKick,
  normalizeJid
} = require("../lib/activeHelper");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    sender: f,
    isSudo: g
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  const h = normalizeJid(d);
  if (hasPendingKick(h)) {
    return b(
    "⏳ A kick operation is already pending for this group!\nUse `.cancelkickinactive` to cancel it first.");
  }
  const i = await isSenderAdmin(c, d, f);
  if (!g && !i) {
    return b("❌ Only admins can use this command!");
  }
  const j = await isBotAdmin(c, d);
  if (!j) {
    return b("❌ I need to be an admin to kick members!");
  }
  if (!isActive(d)) {
    return b("⏸️ *Active counter is OFF*\nUse `.active on` to enable tracking first.");
  }
  const k = await getInactiveUsers(c, d);
  if (k.length === 0) {
    return b("✅ No inactive users to kick!\nEveryone has sent at least one message.");
  }
  const l = "⚠️ *KICK INACTIVE USERS*\n\n" + ("Kicking *" + k.length + "* inactive users in *5 seconds*...\n") +
    "_⚠️ Bot is unaware of users who sent messages before it was an admin or deployed_\nType `.cancelkickinactive` to stop this operation.";
  await b(l);
  const m = setTimeout(async () => {
    removePendingKick(h);
    try {
      const n = await getInactiveUsers(c, d);
      const o = n.map(p => p.jid);
      if (o.length === 0) {
        await c.sendMessage(d, {
          text: "✅ No inactive users remaining to kick."
        });
        return;
      }
      for (let q = 0; q < o.length; q += 10) {
        const r = o.slice(q, q + 10);
        await c.groupParticipantsUpdate(d, r, "remove");
        await new Promise(s => setTimeout(s, 1000));
      }
      await c.sendMessage(d, {
        text: "✅ Kicked *" + o.length + "* inactive users.\n💬 They had 0 recorded messages."
      });
    } catch (t) {
      await c.sendMessage(d, {
        text: "❌ Failed to kick some users: " + t.message
      });
    }
  }, 10000);
  setPendingKick(h, {
    timeout: m,
    startedBy: f,
    count: k.length,
    startedAt: Date.now(),
    originalJid: d
  });
};