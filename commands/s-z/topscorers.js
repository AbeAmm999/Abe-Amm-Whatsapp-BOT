const {
  getTopScorers,
  LEAGUE_CODES
} = require("../../lib/football");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  let d = c[0]?.toLowerCase();
  if (!d || !LEAGUE_CODES[d]) {
    return b("Usage: .topscorers <league>\nExample: .topscorers pl");
  }
  d = LEAGUE_CODES[d];
  try {
    const e = await getTopScorers(d);
    let f = "╭───────────────━⊷\n";
    f += "┃ 🔥 *Top Scorers - " + e.competition.name + "*\n";
    f += "╰───────────────━⊷\n\n";
    e.scorers.slice(0, 10).forEach((g, h) => {
      f += "┃ " + (h + 1) + ". " + g.player.name + " (" + g.team.shortName + ") - " + g.goals + " goals\n";
    });
    await b(f);
  } catch (i) {
    await b("❌ Could not fetch top scorers.");
  }
};