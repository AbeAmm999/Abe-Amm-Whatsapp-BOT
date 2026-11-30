const https = require("https");
const config = require("../config");
const defaults = require("../defaults");
const OWNER = "blessboydach";
const REPO = "blessboydach";
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    reply: e,
    isSudo: f,
    isMaster: g
  } = a;
  if (!g) {
    return e("❌ *Master Bot Only:* Update is restricted to the master bot.");
  }
  if (!f) {
    return e("❌ Command restricted to Owner/Sudo only!");
  }
  const h = config.botName || defaults.botName || "VANGUARD MD";
  const i = await b.sendMessage(d, {
    text: "⏳ Checking for updates..."
  }, {
    quoted: c
  });
  try {
    const j = await fetchJSON("https://api.github.com/repos/" + OWNER + "/" + REPO + "/commits");
    if (!Array.isArray(j) || j.length === 0) {
      throw new Error("No commits found");
    }
    const k = new Date(j[0].commit.author.date).getTime();
    const l = Date.now() - process.uptime() * 1000;
    if (l > k) {
      return b.sendMessage(d, {
        text: "System is up to date ✅",
        edit: i.key
      });
    }
    let m = 0;
    for (const n of j) {
      const o = new Date(n.commit.author.date).getTime();
      if (o > l) {
        m++;
      } else {
        break;
      }
    }
    await b.sendMessage(d, {
      text: "⚠️ " + m + " update(s) found",
      edit: i.key
    });
    await e("❇️ " + h + " is restarting to apply updates...\n⏳ Please wait a few seconds.");
    setTimeout(() => process.exit(1), 5000);
  } catch (p) {
    await b.sendMessage(d, {
      text: "❌ Failed: " + p.message,
      edit: i.key
    });
  }
};
const fetchJSON = q => {
  return new Promise((r, s) => {
    https.get(q, {
      headers: {
        "User-Agent": "VanguardMD"
      }
    }, t => {
      if (t.statusCode !== 200) {
        return s(new Error("HTTP " + t.statusCode));
      }
      let u = "";
      t.on("data", v => u += v);
      t.on("end", () => {
        try {
          r(JSON.parse(u));
        } catch {
          s(new Error("Invalid JSON"));
        }
      });
    }).on("error", s);
  });
};