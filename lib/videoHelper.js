const axios = require("axios");
const config = require("../config");
const defaults = require("../defaults");
const BASE = "https://apiskeith2-production-3020.up.railway.app";
async function fetchJSON(a, b = "") {
  const c = "" + BASE + a + (b ? "?q=" + encodeURIComponent(b) : "");
  const {
    data: d
  } = await axios.get(c, {
    timeout: 15000
  });
  if (!d || !d.status) {
    throw new Error(d?.error || "No response");
  }
  return d.result;
}
async function downloadJSON(e, f) {
  const g = "" + BASE + e + "?url=" + encodeURIComponent(f);
  const {
    data: h
  } = await axios.get(g, {
    timeout: 15000
  });
  if (!h || !h.status) {
    throw new Error(h?.error || "No response");
  }
  return h.result;
}
async function downloadVideo(i) {
  const j = await axios.get(i, {
    responseType: "arraybuffer",
    timeout: 120000,
    headers: {
      "User-Agent": "VanguardMD"
    }
  });
  return Buffer.from(j.data);
}
async function sendVideo(k, l, m = "") {
  const {
    sock: n,
    msg: o,
    jid: p
  } = k;
  const q = config.botName || defaults.botName || "VANGUARD MD";
  if (!l || l.length === 0) {
    throw new Error("Empty video buffer");
  }
  await n.sendMessage(p, {
    video: l,
    caption: m ? m + "\n\n> _Powered by " + q + "_" : "> _Powered by " + q + "_",
    mimetype: "video/mp4"
  }, {
    quoted: o
  });
}
module.exports = {
  fetchJSON: fetchJSON,
  downloadJSON: downloadJSON,
  downloadVideo: downloadVideo,
  sendVideo: sendVideo
};