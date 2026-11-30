const config = require("../config");
module.exports = async a => {
  const {
    sock: b,
    args: c,
    isSudo: d,
    reply: e,
    command: f
  } = a;
  if (!d) {
    return e("❌ This command is only for Owner/Sudo users!");
  }
  const g = c.join(" ").trim();
  if (!g) {
    return e("🚀 *Channel Reaction Bomb*\n\n" + ("Usage: *." + f + "* <channel link> <emoji> <count>\n\n") +
      "Example:\n*.ch* https://whatsapp.com/channel/xxxxxx/123 🔥 50\n\n_Max limit: 500 reactions_");
  }
  const h = g.split(/\s+/);
  if (h.length < 3) {
    return e("❌ Missing arguments!\nUse: `.ch <link> <emoji> <count>`");
  }
  const i = h[0];
  const j = h[1];
  let k = parseInt(h[2]);
  if (!i.includes("whatsapp.com/channel/")) {
    return e("❌ Please provide a valid WhatsApp Channel link.");
  }
  if (isNaN(k) || k <= 0) {
    return e("❌ Count must be a valid number greater than 0.");
  }
  if (k > 500) {
    k = 500;
    await e("⚠️ Count too high. Limited to maximum 500 reactions to avoid ban.");
  }
  const l = i.split("/");
  const m = l[4];
  const n = l[5];
  if (!m || !n) {
    return e("❌ Invalid channel link. Could not extract IDs.");
  }
  try {
    const o = await b.newsletterMetadata("invite", m);
    await e("🚀 *Starting Reaction Bomb...*\n\n" + ("📺 Channel: *" + (o.name || "Unknown") + "*\n") + (
      "😀 Emoji: " + j + "\n") + ("🔢 Count: " + k + "\n\n") + "Please wait...");
    let p = 0;
    for (let q = 1; q <= k; q++) {
      try {
        await b.newsletterReactMessage(o.id, n, j);
        p++;
        await new Promise(r => setTimeout(r, 350));
      } catch (s) {
        console.error("Reaction " + q + " failed:", s.message);
      }
    }
    await e("✅ *Reaction Bomb Completed!*\n\n" + ("📺 Channel: " + (o.name || m) + "\n") + ("😀 Emoji: " + j +
      "\n") + ("✅ Sent: *" + p + "/" + k + "* reactions"));
  } catch (t) {
    console.error("[CH ERROR]", t);
    await e("❌ Operation failed: " + (t.message || "Unknown error"));
  }
};