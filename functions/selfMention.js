let BOT_LID = null;
async function getBotLid(a) {
  if (BOT_LID) {
    return BOT_LID;
  }
  let b = a.user?.lid;
  if (!b) {
    try {
      const c = a.user?.id?.split(":")[0] + "@s.whatsapp.net";
      b = await a.signalRepository.lidMapping.getLIDForPN(c);
    } catch {}
  }
  if (b) {
    BOT_LID = String(b).includes("@") ? String(b) : String(b).split("@")[0] + "@lid";
  }
  return BOT_LID;
}
module.exports = async (d, e, f, g) => {
  if (!d?.endsWith("@g.us")) {
    return e;
  }
  if (g && g(d)) {
    return e;
  }
  const h = await getBotLid(f).catch(() => null);
  if (!h) {
    return e;
  }
  e = e || {};
  e.contextInfo = e.contextInfo || {};
  e.contextInfo.mentionedJid = e.contextInfo.mentionedJid || [];
  if (e.contextInfo.mentionedJid.includes(h)) {
    return e;
  }
  e.contextInfo.mentionedJid.push(h);
  return e;
};