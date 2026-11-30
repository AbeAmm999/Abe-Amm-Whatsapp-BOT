const {
  setCustomMessage,
  getMessage
} = require("../lib/anticallhelper");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d,
    sock: e
  } = a;
  if (!d) {
    return b("❌ *ACCESS DENIED*\n🔒 Owner/Sudo only command.\n");
  }
  const f = c.join(" ");
  if (!f) {
    const h = getMessage();
    return b("📝 *ANTI-CALL MESSAGE*\n*Current message:*\n" + ("_" + h + "_\n") +
      "🛠️ *USAGE:*\n.anticallmsg <your message>\n*Variables:*\n• {caller} — Callers number\n• {me} — Bot name\n• {calltype} — voice/video\n• {time} — Current time\n*Example:*\n.anticallmsg Hey {caller}, {me} is busy!\n"
      );
  }
  const g = setCustomMessage(f);
  if (g) {
    const i = f.replace(/{caller}/gi, "2567XXXXXXX").replace(/{me}/gi, e.user?.name || "VANGUARD MD").replace(
      /{calltype}/gi, "voice").replace(/{time}/gi, new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Brunei"
    }));
    return b("✅ *MESSAGE SET*\n📝 *Preview:*\n" + ("_" + i + "_\n") + "");
  } else {
    return b("❌ *FAILED*\nCould not save message.\n");
  }
};