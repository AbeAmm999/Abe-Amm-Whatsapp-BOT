const fs = require("fs");
module.exports = function(a) {
  const {
    botName: b,
    p: c,
    owner: d,
    senderNum: e,
    ping: f,
    ramPercent: g,
    progressBar: h,
    ramLabel: i,
    version: j,
    mode: k,
    time: l,
    uptime: m,
    cmdCount: n,
    quote: o,
    categories: q,
    mentions: r,
    menuImagePath: s
  } = a;
  let t = "╭───────────────━⊷\n┃ *🤖 " + b + " 🤖*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 🧑‍💻 *Owner:* @" + d +
    "\n┃ 🛠️ *Prefix:* " + (c || "none") + "\n┃ 👥 *User:* @" + e + "\n┃ 💾 *Host:* Panel\n┃ ⚡ *Speed:* " + f +
    "\n┃ 💿 *Ram* : [" + h + "] " + g + "% \n┃ 📊 *Usage:* " + i + "\n┃ 💻 *Version:* " + j + "\n┃ 🛡️ *Mode:* " + k
    .toUpperCase() + "\n┃ 🕐 *Time:* " + l + "\n┃ ⏱️ *Uptime:* " + m + "\n┃ 🧩 *Modules:* " + n +
    "+\n┃ 🥤 *Developer:* Mr.ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 💬 *Quote:*\n┃ " + o +
    "\n╰───────────────━⊷\n\n";
  for (const v of q) {
    t += "╭─┴❍「 " + v.name + " 」❍\n";
    for (const w of v.commands) {
      t += "│★ " + c + w + "\n";
    }
    t += "╰─┬────────❍\n\n";
  }
  t += "> *🤖 " + b + "* | Made With Love By ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  const u = {
    mentions: r
  };
  if (s && fs.existsSync(s)) {
    u.image = fs.readFileSync(s);
    u.caption = t;
  } else {
    u.text = t;
  }
  return u;
};