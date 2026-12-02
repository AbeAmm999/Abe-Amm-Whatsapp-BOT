module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d,
    sock: e
  } = a;
  if (!d) {
    return b("❌ Owner/sudo only!");
  }
  const f = c[0]?.trim();
  if (!f) {
    return b("📢 Usage: .chjid <channel_url_or_code>");
  }
  await a.react("⏳");
  try {
    let g = f;
    if (f.includes("whatsapp.com/channel/")) {
      g = f.split("whatsapp.com/channel/")[1].split(/[/?]/)[0];
    }
    const h = await e.newsletterMetadata("invite", g);
    const i = h?.newsletter || h || {};
    const j = i.id || "N/A";
    const k = i.name?.text || i.subject?.text || i.name || "Unknown";
    const l = i.description?.text || i.description || "No description available";
    const m = i.subscribers_count || i.subscriberCount || "N/A";
    const n = i.verification === "VERIFIED" ? "✅ Verified" : "❌ Not Verified";
    const o = i.state?.type || i.state || "Unknown";
    await a.react("✅");
    await b("📢 *CHANNEL INFO*\n\n" + ("📛 *Name:* " + k + "\n") + ("🆔 *JID:* " + j + "\n") + (
      "👥 *Subscribers:* " + m + "\n") + ("🔰 *Status:* " + n + "\n") + ("📌 *State:* " + o + "\n\n") + (
      "📝 *Description:*\n" + l));
  } catch (p) {
    console.error(p);
    await a.react("❌");
    await b("❌ Failed: " + (p.message || p));
  }
};