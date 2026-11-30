const {
  getStandings,
  LEAGUE_CODES
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  let d = c[0]?.toLowerCase();
  if (!d || !LEAGUE_CODES[d]) {
    return b("Usage: .standings <league>\nExample: .standings pl  or  .standings laliga");
  }
  d = LEAGUE_CODES[d];
  try {
    const e = await getStandings(d);
    const f = e.standings[0].table;
    let g = "╭───────────────━⊷\n";
    g += "┃ 📊 *" + e.competition.name + " Standings*\n";
    g += "╰───────────────━⊷\n\n";
    f.slice(0, 10).forEach((h, i) => {
      g += "┃ " + (i + 1) + ". " + h.team.name + " | " + h.points + " pts (" + h.playedGames + " games)\n";
    });
    await b(g);
  } catch (j) {
    await b("❌ Could not fetch standings.");
  }
};