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
    if (!h) {
      return b("❌ Could not fetch channel information.");
    }
    const i = h.subscribers_count || h.subscribersCount || h.thread_metadata?.subscribers_count || h.state
      ?.subscribers_count || "N/A";
    const j = h.name?.text || h.thread_metadata?.name?.text || "Unknown Channel";
    const k = h.id || "N/A";
    const l = h.verification === "VERIFIED" ? "✅ Verified" : "❌ Not Verified";
    const m = h.state?.type || h.thread_metadata?.state?.type || "UNKNOWN";
    const n = h.thread_metadata?.description?.text || h.description?.text || "No description available";
    await a.react("✅");
    await b("📢 *CHANNEL INFO*\n\n" + ("📛 *Name:* " + j + "\n") + ("🆔 *JID:* " + k + "\n") + (
      "👥 *Subscribers:* " + i + "\n") + ("🔰 *Status:* " + l + "\n") + ("📌 *State:* " + m + "\n\n") + (
      "📝 *Description:*\n" + n));
  } catch (o) {
    console.error("chjid error:", o);
    await a.react("❌");
    await b("❌ Failed: " + (o.message || "Unknown error"));
  }
};