const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    reply: d,
    quoted: e,
    fromGroup: f,
    isOwner: g,
    isSudo: h
  } = a;
  if (!f) {
    return d("❌ _Please Use in a group!_");
  }
  if (!h) {
    const j = await b.groupMetadata(c).catch(() => null);
    const k = b.user.id.split(":")[0] + "@s.whatsapp.net";
    const l = j?.participants?.find(o => o.id.includes(k.split("@")[0]))?.admin;
    if (!l) {
      return d("❌ _You must be admin first!_");
    }
    const m = a.sender;
    const n = j?.participants?.find(p => p.id.includes(a.senderNum))?.admin;
    if (!n && !h) {
      return d("❌ _You are not an Admin!_");
    }
  }
  const i = e?.message?.imageMessage;
  if (!i) {
    return d("❌ _Reply to an image!_");
  }
  try {
    const q = await downloadContentFromMessage(i, "image");
    const r = [];
    for await (const t of q) {
      r.push(t);
    }
    const s = Buffer.concat(r);
    await b.updateProfilePicture(c, s);
    await d("✅ _Group icon updated!_");
  } catch (u) {
    await d("❌ Failed: " + u.message);
  }
};