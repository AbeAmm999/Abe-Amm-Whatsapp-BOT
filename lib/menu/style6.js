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
  for (const u of o) {
    s += "╭─┴❍「 " + u.name + " 」❍\n";
    for (const v of u.commands) {
      s += "│★ " + c + v + "\n";
    }
    s += "╰─┬────────❍\n\n";
  }
  s += "> *🤖 " + b + "* | Made With Love By ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  const t = Buffer.from("PK\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0", "binary");
  return {
    document: t,
    mimetype: "application/zip",
    fileName: b.replace(/ /g, "_") + "_menu.zip",
    caption: s,
    mentions: q
  };
};