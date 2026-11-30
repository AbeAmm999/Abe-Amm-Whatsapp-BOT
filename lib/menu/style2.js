module.exports = function(a) {
  const {
    botName: b,
    p: c,
    owner: d,
    senderNum: e,
    ping: f,
    ramPercent: g,
    progressBar: h,
    version: i,
    mode: j,
    time: k,
    uptime: l,
    cmdCount: m,
    quote: n,
    categories: o,
    mentions: q,
    ramLabel: r
  } = a;
  let s = "╭───────────────━⊷\n┃ *🤖 " + b + " 🤖*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 🧑‍💻 *Owner:* @" + d +
    "\n┃ 🛠️ *Prefix:* " + (c || "none") + "\n┃ 👥 *User:* @" + e + "\n┃ 💾 *Host:* Panel\n┃ ⚡ *Speed:* " + f +
    "\n┃ 💿 *Ram* : [" + h + "] " + g + "% \n┃ 📊 *Usage:* " + r + "\n┃ 💻 *Version:* " + i + "\n┃ 🛡️ *Mode:* " + j
    .toUpperCase() + "\n┃ 🕐 *Time:* " + k + "\n┃ ⏱️ *Uptime:* " + l + "\n┃ 🧩 *Modules:* " + m +
    "+\n┃ 🥤 *Developer:* Mr.ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿\n╰───────────────━⊷\n╭───────────────━⊷\n┃ 💬 *Quote:*\n┃ " + n +
    "\n╰───────────────━⊷\n\n";
  for (const t of o) {
    s += "╭─┴❍「 " + t.name + " 」❍\n";
    for (const u of t.commands) {
      s += "│★ " + c + u + "\n";
    }
    s += "╰─┬────────❍\n\n";
  }
  s += "> *🤖 " + b + "* | Made With Love By ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  return {
    text: s,
    mentions: q
  };
};