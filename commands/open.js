module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    fromGroup: e,
    isSudo: f,
    senderNum: g
  } = a;
  if (!e) {
    return d("❌ _Command supports Use in a group!_");
  }
  const h = await b.groupMetadata(c).catch(() => null);
  const i = h?.participants?.find(j => j.id.includes(g))?.admin;
  if (!f && !i) {
    return d("❌ _Command For Admins only!_");
  }
  try {
    await b.groupSettingUpdate(c, "not_announcement");
    await d("🔓 _Group opened! Members can now send messages._");
  } catch (k) {
    await d("❌ Failed: " + k.message);
  }
};