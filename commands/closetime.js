module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    args: e,
    fromGroup: f,
    isSudo: g,
    senderNum: h
  } = a;
  if (!f) {
    return d("❌ _Command Supports Use in a group!_");
  }
  const i = await b.groupMetadata(c).catch(() => null);
  const j = i?.participants?.find(l => l.id.includes(h))?.admin;
  if (!g && !j) {
    return d("❌ _For Admins only!_");
  }
  const k = parseInt(e[0]);
  if (!k || k <= 0) {
    return d("❌ _Provide valid minutes!_\n_Example: .closetime 10_");
  }
  try {
    await b.groupSettingUpdate(c, "announcement");
    await d("🔒 _Group closed for " + k + " min! Only admins can send messages._");
    setTimeout(async () => {
      try {
        await b.groupSettingUpdate(c, "not_announcement");
        await b.sendMessage(c, {
          text: "🔓 _Close time expired! Group reopened — members can now send messages._"
        });
      } catch (m) {}
    }, k * 60 * 1000);
  } catch (n) {
    await d("❌ Failed: " + n.message);
  }
};