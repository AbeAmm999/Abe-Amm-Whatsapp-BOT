const {
  saveGroupSettings,
  getGroupSettings
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    args: e,
    isSudo: f
  } = a;
  if (!d) {
    return b("❌ Groups only!");
  }
  if (!f) {
    return b("❌ Owner/sudo only!");
  }
  const g = e[0]?.toLowerCase();
  if (!g) {
    const h = getGroupSettings(c);
    return b("👋 *GOODBYE*\n📍 *Status:* " + (h.goodbye ? "ON ✅" : "OFF ❌") +
      "\n*Usage:*\n.goodbye on\n.goodbye off\n.goodbye set Your message\n.goodbye reset\n*Variables:*\n{user} — mention member\n{group} — group name\n{desc} — group description\n{count} — remaining members\n"
      );
  }
  if (g === "on") {
    saveGroupSettings(c, {
      goodbye: true
    });
    return b("✅ _Goodbye messages enabled!_");
  }
  if (g === "off") {
    saveGroupSettings(c, {
      goodbye: false
    });
    return b("❌ _Goodbye messages disabled!_");
  }
  if (g === "reset") {
    saveGroupSettings(c, {
      goodbyeMsg: null
    });
    return b("✅ _Goodbye message reset to default!_");
  }
  if (g === "set") {
    const i = e.slice(1).join(" ").trim();
    if (!i) {
      return b("❌ _Provide a message! Example: .goodbye set Goodbye {user}!_");
    }
    saveGroupSettings(c, {
      goodbye: true,
      goodbyeMsg: i
    });
    return b("✅ _Goodbye message set!_\n_" + i + "_");
  }
  return b("❌ _Usage: .goodbye on/off/set/reset_");
};