module.exports = function(a) {
  const {
    botName: b,
    p: c,
    ping: d,
    ramPercent: e,
    progressBar: f,
    version: g,
    mode: h,
    time: i,
    uptime: j,
    cmdCount: k,
    quote: l,
    categories: m,
    ramLabel: n
  } = a;
  let o = "╭─────────────━⊷\n┃ 🤖 " + b + " 🤖\n╰─────────────━⊷\n╭─────────────━⊷\n┃ 🛠️ Prefix: " + (c || "none") +
    "\n┃ 💾 Host: Panel\n┃ ⚡ Speed: " + d + "\n┃ 💿 *Ram* : [" + f + "] " + e + "% \n┃ 📊 *Usage:* " + n +
    "\n┃ 💻 Version: " + g + "\n┃ 🛡️ Mode: " + h.toUpperCase() + "\n┃ 🕐 Time: " + i + "\n┃ ⏱️ Uptime: " + j +
    "\n┃ 🧩 Modules: " + k + "+\n┃ 🥤 Developer: Mr.ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿\n╰─────────────━⊷\n╭─────────────━⊷\n┃ 💬 Quote:\n┃ " +
    l + "\n╰─────────────━⊷\n\n";
  for (const q of m) {
    o += "╭─┴❍「 " + q.name + " 」❍\n";
    for (const r of q.commands) {
      o += "│★ " + c + r + "\n";
    }
    o += "╰─┬────────❍\n\n";
  }
  o += "> " + b + " | Made With Love By ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  return {
    text: o,
    requestPaymentFrom: "0@s.whatsapp.net"
  };
};