const {
  getResults,
  LEAGUE_CODES
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  let d = c[0]?.toLowerCase();
  if (!d || !LEAGUE_CODES[d]) {
    return b("Usage: .results <league>\nExample: .results pl");
  }
  d = LEAGUE_CODES[d];
  try {
    const e = await getResults(d);
    let f = "╭───────────────━⊷\n";
    f += "┃ 📜 *Recent Results - " + e.competition.name + "*\n";
    f += "╰───────────────━⊷\n\n";
    e.matches.slice(0, 10).forEach(g => {
      f += "┃ " + g.homeTeam.name + " " + g.score.fullTime.home + " - " + g.score.fullTime.away + " " + g
        .awayTeam.name + "\n";
    });
    await b(f);
  } catch (h) {
    await b("❌ Could not fetch results.");
  }
};