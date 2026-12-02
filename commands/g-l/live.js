const {
  getLiveMatches
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b
  } = a;
  try {
    const c = await getLiveMatches();
    if (!c.matches || c.matches.length === 0) {
      return b("✅ No live matches right now.");
    }
    let d = "╭───────────────━⊷\n";
    d += "┃ ⚽ *LIVE MATCHES*\n";
    d += "╰───────────────━⊷\n\n";
    c.matches.forEach(e => {
      d += "┃ " + e.homeTeam.name + " " + (e.score.fullTime.home ?? "-") + " - " + (e.score.fullTime.away ??
        "-") + " " + e.awayTeam.name + "\n";
      d += "┃ " + e.competition.name + "\n\n";
    });
    await b(d);
  } catch (f) {
    await b("❌ Could not fetch live scores.");
  }
};