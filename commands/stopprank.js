const activePranks = new Map();
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  if (activePranks.size === 0) {
    return b("😌 No active pranks running right now.");
  }
  let e = 0;
  for (const [f, g] of activePranks.entries()) {
    clearTimeout(g.timeout);
    try {
      await c.sendPresenceUpdate("paused", f);
    } catch (h) {}
    activePranks.delete(f);
    e++;
  }
  await b("✅ Successfully stopped *" + e + "* active prank(s).");
};