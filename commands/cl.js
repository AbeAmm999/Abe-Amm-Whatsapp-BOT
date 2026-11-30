const {
  getStandings
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b
  } = a;
  try {
    const c = await getStandings("CL");
    let d = "⚽ *CHAMPIONS LEAGUE TABLE*\n\n";
    c.standings[0].table.slice(0, 8).forEach((e, f) => {
      d += f + 1 + ". " + e.team.shortName + " — " + e.points + " pts\n";
    });
    await b(d.trim());
  } catch (g) {
    await b("❌ Could not load CL table.");
  }
};