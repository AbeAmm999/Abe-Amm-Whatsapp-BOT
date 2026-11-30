const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    reply: c,
    quoted: d,
    isSudo: e
  } = a;
  if (!e) {
    return c("❌ Command Restricted to Owner/sudo only!");
  }
  const f = d?.message?.imageMessage;
  if (!f) {
    return c("❌ _That is not an Image ,Reply to an image!_");
  }
  try {
    const g = await downloadContentFromMessage(f, "image");
    const h = [];
    for await (const j of g) {
      h.push(j);
    }
    const i = Buffer.concat(h);
    await b.updateProfilePicture(b.user.id, i);
    await c("✅ _Profile Photo updated Successfully!_");
  } catch (k) {
    await c("❌ Failed to update profile photo: " + k.message);
  }
};