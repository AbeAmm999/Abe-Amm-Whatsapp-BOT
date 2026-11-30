const axios = require("axios");
const BASE_URL = "https://apiskeith2-production-3020.up.railway.app/education";
async function fetchEduData(a, b = "") {
  const c = "" + BASE_URL + a + (b ? "?q=" + encodeURIComponent(b) : "");
  const {
    data: d
  } = await axios.get(c, {
    timeout: 15000
  });
  if (!d || !d.status) {
    throw new Error(d?.error || "Failed to fetch data from education API");
  }
  return d.result;
}
module.exports = {
  fetchEduData: fetchEduData
};