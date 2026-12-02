const {
  getStandings
} = require("../../lib/football");
module.exports = async a => {
  const {
    reply: b
  } = a;
  try {
    const c = await getStandings("BL1");
    let d = "🇩🇪 *BUNDESLIGA TABLE*\n\n";
    c.standings[0].table.slice(0, 10).forEach((e, f) => {
      d += f + 1 + ". " + e.team.shortName + " — " + e.points + " pts\n";
    });
    await b(d.trim());
  } catch (g) {
    await b("❌ Could not load Bundesliga table.");
  }
};