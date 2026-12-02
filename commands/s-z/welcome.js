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
    return b("┃ 📍 *Status:* " + (h.welcome ? "ON ✅" : "OFF ❌") +
      "\n┃\n┃ *Usage:*\n┃ .welcome on\n┃ .welcome off\n┃ .welcome set Your message\n┃ .welcome reset\n┃\n┃ *Variables:*\n┃ {user} — mention member\n┃ {group} — group name\n┃ {desc} — group description\n┃ {count} — member count\n╰───────────────━⊷"
      );
  }
  if (g === "on") {
    saveGroupSettings(c, {
      welcome: true
    });
    return b("✅ _Welcome messages enabled!_");
  }
  if (g === "off") {
    saveGroupSettings(c, {
      welcome: false
    });
    return b("❌ _Welcome messages disabled!_");
  }
  if (g === "reset") {
    saveGroupSettings(c, {
      welcomeMsg: null
    });
    return b("✅ _Welcome message reset to default!_");
  }
  if (g === "set") {
    const i = e.slice(1).join(" ").trim();
    if (!i) {
      return b("❌ _Provide a message! Example: .welcome set Welcome {user}!_");
    }
    saveGroupSettings(c, {
      welcome: true,
      welcomeMsg: i
    });
    return b("✅ _Welcome message set!_\n_" + i + "_");
  }
  return b("❌ _Usage: .welcome on/off/set/reset_");
};