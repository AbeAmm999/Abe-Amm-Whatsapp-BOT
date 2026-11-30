const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    msg: f
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  try {
    const g = await c.groupMetadata(d);
    const h = g.participants.filter(m => m.admin === "admin" || m.admin === "superadmin");
    if (!h.length) {
      return b("❌ No admins found in this group!");
    }
    const i = config.botName || defaults.botName || "VANGUARD MD";
    const j = h.map(n => n.id);
    const k = h.map(o => {
      const p = o.id.split("@")[0];
      const q = o.admin === "superadmin" ? "👑 Owner" : "⭐ Admin";
      return "" + q + ": @" + p;
    }).join("\n");
    const l = "⭐ *GROUP ADMINS*\n📛 *Group:* " + g.subject + "\n⭐ *Total Admins:* " + h.length + "\n" + k +
      "\n> *_" + i + "_*";
    await c.sendMessage(d, {
      text: l,
      mentions: j
    }, {
      quoted: f
    });
  } catch (r) {
    await b("❌ Failed to fetch admins: " + r.message);
  }
};