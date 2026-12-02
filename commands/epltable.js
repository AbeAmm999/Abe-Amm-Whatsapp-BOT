const {
  getStandings
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b
  } = a;
  try {
    const c = await getStandings("PL");
    const d = c.standings[0].table;
    let e = "╭───────────────━⊷\n";
    e += "┃ 🏴󠁧󠁢󠁥󠁮󠁧󠁿 *PREMIER LEAGUE TABLE*\n";
    e += "╰───────────────━⊷\n\n";
    d.slice(0, 10).forEach((f, g) => {
      e += "┃ " + (g + 1) + ". " + (f.team.shortName || f.team.name) + " — " + f.points + " pts (" + f
        .playedGames + " played)\n";
    });
    await b(e);
  } catch (h) {
    await b("❌ Could not load Premier League table right now.");
  }
};