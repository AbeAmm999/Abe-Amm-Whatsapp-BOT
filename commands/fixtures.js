const {
  getFixtures,
  LEAGUE_CODES
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  let d = c[0]?.toLowerCase();
  if (!d || !LEAGUE_CODES[d]) {
    return b("Usage: .fixtures <league>\nExample: .fixtures pl");
  }
  d = LEAGUE_CODES[d];
  try {
    const e = await getFixtures(d, 10);
    let f = "╭───────────────━⊷\n";
    f += "┃ 📅 *" + e.competition.name + " Fixtures*\n";
    f += "╰───────────────━⊷\n\n";
    e.matches.slice(0, 12).forEach(g => {
      f += "┃ " + g.homeTeam.name + " vs " + g.awayTeam.name + "\n";
      f += "┃ " + g.utcDate.slice(0, 16).replace("T", " ") + "\n\n";
    });
    await b(f);
  } catch (h) {
    await b("❌ Could not fetch fixtures.");
  }
};