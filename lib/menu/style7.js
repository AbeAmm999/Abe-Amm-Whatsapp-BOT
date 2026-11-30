const fs = require("fs");
module.exports = function(a) {
  const {
    botName: b,
    p: c,
    ping: d,
    ramPercent: e,
    progressBar: f,
    ramLabel: g,
    version: h,
    mode: i,
    time: j,
    uptime: k,
    cmdCount: l,
    quote: m,
    categories: n,
    menuVideoPath: o
  } = a;
  let q = "╭───────────────━⊷\n┃ 🤖 " + b + " 🤖\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 🛠️ Prefix: " + (c ||
      "none") + "\n┃ 💾 Host: Panel\n┃ ⚡ Speed: " + d + "\n┃ 💿 Ram : [" + f + "] " + e + "% \n┃ 📊 *Usage:* " + g +
    "\n┃ 💻 Version: " + h + "\n┃ 🛡️ Mode: " + i.toUpperCase() + "\n┃ 🕐 Time: " + j + "\n┃ ⏱️ Uptime: " + k +
    "\n┃ 🧩 Modules: " + l +
    "+\n┃ 🥤 Developer: Mr.ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 💬 Quote:\n┃ " + m +
    "\n╰───────────────━⊷\n\n";
  for (const r of n) {
    q += "╭─┴❍「 " + r.name + " 」❍\n";
    for (const s of r.commands) {
      q += "│★ " + c + s + "\n";
    }
    q += "╰─┬────────❍\n\n";
  }
  q += "> " + b + " | Made With Love By ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  if (o && fs.existsSync(o)) {
    return {
      video: fs.readFileSync(o),
      caption: q,
      mimetype: "video/mp4"
    };
  } else {
    return {
      text: q
    };
  }
};