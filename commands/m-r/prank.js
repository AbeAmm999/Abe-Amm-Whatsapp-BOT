const activePranks = new Map();
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    args: d,
    isSudo: e
  } = a;
  if (!e) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const f = d[0]?.toLowerCase();
  let g = d[1];
  let h = parseInt(d[2]);
  if (!f || !g || !h) {
    return b(
      "Usage: *.prank* <text/voice> <number or group> <seconds>\n\nExamples:\n*.prank* text 256700123456 60\n*.prank* voice 6738999443 30\n*.prank* text @g.us 45\n\nSeconds limit: 5 - 360"
      );
  }
  if (h < 5 || h > 360) {
    return b("❌ Seconds must be between 5 and 360!");
  }
  g = g.replace(/[^0-9@]/g, "");
  if (!g.includes("@")) {
    g += "@s.whatsapp.net";
  }
  const i = f === "voice" ? "recording" : "composing";
  const j = f === "voice" ? "🎙️ Recording" : "⌨️ Typing";
  try {
    await c.sendPresenceUpdate(i, g);
    const k = setTimeout(async () => {
      try {
        await c.sendPresenceUpdate("paused", g);
      } catch {}
      activePranks.delete(g);
    }, h * 1000);
    activePranks.set(g, {
      timeout: k,
      type: i
    });
    await b("😂 *Prank Started!*\n" + j + " for *" + h + " seconds*\nTarget: `" + g + "`");
  } catch (l) {
    await b("❌ Failed to start prank. Make sure the number/group is valid.");
  }
};