module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    msg: e,
    args: f
  } = a;
  const g = parseInt(f[0]) || 16;
  if (g < 4 || g > 128) {
    return b("❌ Password length must be between *4* and *128*!\n_Example: .genpass 20_");
  }
  const h = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const i = "abcdefghijklmnopqrstuvwxyz";
  const j = "0123456789";
  const k = "!@#$%^&*()_+-=[]{}|;:,.<>?";
  const l = h + i + j + k;
  let m = h[Math.floor(Math.random() * h.length)] + i[Math.floor(Math.random() * i.length)] + j[Math.floor(Math
    .random() * j.length)] + k[Math.floor(Math.random() * k.length)];
  for (let o = m.length; o < g; o++) {
    m += l[Math.floor(Math.random() * l.length)];
  }
  m = m.split("").sort(() => Math.random() - 0.5).join("");
  let n = "";
  if (g < 8) {
    n = "🔴 Weak";
  } else if (g < 12) {
    n = "🟡 Medium";
  } else if (g < 20) {
    n = "🟢 Strong";
  } else {
    n = "🔵 Very Strong";
  }
  await c.sendMessage(d, {
    text: "🔐 *PASSWORD GENERATOR*\n📏 *Length:* " + g + "\n💪 *Strength:* " + n +
      "\n⚠️ _Save this password somewhere safe!_\n"
  }, {
    quoted: e
  });
  await c.sendMessage(d, {
    text: "`" + m + "`"
  }, {
    quoted: e
  });
};