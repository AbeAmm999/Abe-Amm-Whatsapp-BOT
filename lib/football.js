const axios = require("axios");
const TOKENS = ["8ed6a61e7dd94c2d95f6d5b4e0a98a1e", "d5fc19bc777e4900934c84778d211e19"];
let tokenIndex = 0;
const getToken = () => {
  const a = TOKENS[tokenIndex];
  tokenIndex = (tokenIndex + 1) % TOKENS.length;
  return a;
};
const api = axios.create({
  baseURL: "https://api.football-data.org/v4",
  timeout: 12000
});
const request = async b => {
  const c = getToken();
  try {
    const {
      data: d,
      headers: e
    } = await api.get(b, {
      headers: {
        "X-Auth-Token": c
      }
    });
    if (e["x-ratelimit-remaining"]) {
      console.log("[Football API] Remaining: " + e["x-ratelimit-remaining"] + " | Token: " + c.slice(0, 8) + "...");
    }
    return d;
  } catch (f) {
    if (f.response?.status === 429) {
      console.log("[Football API] Rate limit hit → switching token");
      return request(b);
    }
    throw f;
  }
};
const LEAGUE_CODES = {
  pl: "PL",
  epl: "PL",
  premier: "PL",
  cl: "CL",
  champions: "CL",
  laliga: "PD",
  pd: "PD",
  bundesliga: "BL1",
  bl1: "BL1",
  seriea: "SA",
  sa: "SA",
  ligue1: "FL1",
  fl1: "FL1",
  eredivisie: "DED",
  ded: "DED",
  primeiraliga: "PPL",
  ppl: "PPL",
  championship: "ELC",
  elc: "ELC",
  brasileirao: "BSA",
  bsa: "BSA",
  worldcup: "WC",
  wc: "WC",
  euro: "EC",
  ec: "EC"
};
module.exports = {
  request: request,
  LEAGUE_CODES: LEAGUE_CODES,
  getStandings: g => request("/competitions/" + g + "/standings"),
  getFixtures: (h, i = 10) => request("/competitions/" + h + "/matches?dateFrom=" + new Date().toISOString().split(
    "T")[0] + "&dateTo=" + new Date(Date.now() + i * 86400000).toISOString().split("T")[0]),
  getResults: j => request("/competitions/" + j + "/matches?status=FINISHED&limit=20"),
  getLiveMatches: () => request("/matches?status=LIVE,IN_PLAY"),
  getTopScorers: k => request("/competitions/" + k + "/scorers?limit=10"),
  getLeagueList: () => request("/competitions")
};