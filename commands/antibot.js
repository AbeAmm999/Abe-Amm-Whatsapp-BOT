'use strict';

const {
  isBotAdmin,
  saveGroupSettings,
  getGroupSettings
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    jid: c,
    fromGroup: d,
    args: e,
    isSudo: f,
    sock: g
  } = a;
  if (!d) {
    return b("❌ This command can only be used in groups!");
  }
  if (!f) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const h = await isBotAdmin(g, c);
  if (!h) {
    return b(
      "🛡️ *ANTI BOT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n❌ Usage: *.antibot <action> on/off*\n*Actions:*\n• warn   — Warn (3 = kick)\n• delete — Silent delete only\n• remove — Delete + message + kick\n• kick   — Silent kick only\n📍 *Current:* "
      );
  }
  const i = e[0]?.toLowerCase();
  const j = e[1]?.toLowerCase();
  const k = ["warn", "delete", "kick", "remove"];
  const l = ["on", "off"];
  if (!i || !k.includes(i) || !j || !l.includes(j)) {
    const m = getGroupSettings(c);
    return b(
      "🛡️ *ANTI BOT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n❌ Usage: *.antibot <action> on/off*\n*Actions:*\n• warn   — Warn (3 = kick)\n• delete — Silent delete only\n• remove — Delete + message + kick\n• kick   — Silent kick only\n📍 *Current:* " +
      (m.antibot ? "ON ✅" : "OFF ❌") + "\n⚙️ *Action:* " + (m.antibotAction || "warn") +
      "\n_Example: .antibot warn on_\n");
  }
  saveGroupSettings(c, {
    antibot: j === "on",
    antibotAction: i
  });
  await b(
    "🛡️ *ANTI BOT*\n❌ *I need to be an admin first!*\n_Make me an admin before enabling_\n❌ Usage: *.antibot <action> on/off*\n*Actions:*\n• warn   — Warn (3 = kick)\n• delete — Silent delete only\n• remove — Delete + message + kick\n• kick   — Silent kick only\n📍 *Current:* " +
    (j === "on" ? "✅ *ON* — Action: *" + i.toUpperCase() + "*\n_Bot‑like behaviour will be " + (i === "warn" ?
      "warned (3 = kick)" : i === "delete" ? "silently deleted" : i === "kick" ? "silently kicked" :
      "deleted + user kicked") + "_\n" : "❌ *OFF* — Bot detection disabled\n"));
};