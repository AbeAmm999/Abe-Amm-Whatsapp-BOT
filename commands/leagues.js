const {
  getLeagueList
} = require("../lib/football");
module.exports = async a => {
  const {
    reply: b
  } = a;
  try {
    const c = await getLeagueList();
    let d = "╭───────────────━⊷\n";
    d += "┃ 🌍 *AVAILABLE LEAGUES*\n";
    d += "╰───────────────━⊷\n\n";
    c.competitions.forEach(e => {
      d += "┃ " + e.area.name + " | *" + e.name + "* (" + e.code + ")\n";
    });
    await b(d);
  } catch (f) {
    await b("❌ Failed to fetch leagues.");
  }
};