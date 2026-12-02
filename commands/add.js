const {
  isBotAdmin,
  numToJid,
  jidToNum
} = require("../lib/utils");
module.exports = async a => {
  const {
    reply: b,
    sock: c,
    jid: d,
    fromGroup: e,
    args: f,
    isSudo: g,
    sender: h
  } = a;
  if (!e) {
    return b("❌ This command can only be used in groups!");
  }
  if (!g) {
    return b("❌ Only owner and sudo users can use this command!");
  }
  const i = await isBotAdmin(c, d);
  const j = f[0]?.replace(/[^0-9]/g, "");
  if (!j) {
    return b("❌ Provide a number to add!\n_Example: .add +6738999443_");
  }
  const k = numToJid(j);
  try {
    const l = await c.groupParticipantsUpdate(d, [k], "add");
    const m = l?.[0]?.status;
    if (m === "200") {
      return b("➕ *ADDED*\n✅ *+" + j + "* has been added!\n" + (i ? "" :
        "ℹ️ _Added without admin rights (group allows it)_\n") + "");
    } else if (m === "403") {
      return b("➕ *ADD*\n❌ *+😌 *+⚠️ Could not add *+❌ Failed to add: " + j +
        "* has privacy settings on\nℹ️ _They need to join via invite link_\n");
    } else if (m === "409") {
      return b("➕ *ADD*\n❌ *+😌 *+⚠️ Could not add *+❌ Failed to add: " + j + "* is already in the group!\n");
    } else {
      return b("➕ *ADD*\n❌ *+😌 *+⚠️ Could not add *+❌ Failed to add: " + j + "*\n" + (i ?
        "❌ _Unknown error (status: " + m + ")_\n" : "ℹ️ _I may need admin rights in this group_\n") + "");
    }
  } catch (n) {
    return b("➕ *ADD*\n❌ *+😌 *+⚠️ Could not add *+❌ Failed to add: " + n.message + "\n" + (i ? "" :
      "ℹ️ _Try making me an admin, or check if group allows member invites_\n") + "");
  }
};