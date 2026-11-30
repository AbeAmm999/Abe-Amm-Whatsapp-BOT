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
    return d("❌ _Command Supports Use in a group!_");
  }
  const h = await b.groupMetadata(c).catch(() => null);
  const i = h?.participants?.find(j => j.id.includes(g))?.admin;
  if (!f && !i) {
    return d("❌ _For Admins only!_");
  }
  try {
    await b.groupSettingUpdate(c, "announcement");
    await d("🔒 _Group closed! Only admins can send messages._");
  } catch (k) {
    await d("❌ Failed: " + k.message);
  }
};