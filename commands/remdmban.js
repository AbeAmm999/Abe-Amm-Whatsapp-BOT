const {
  resolveTarget
} = require("../lib/resolveTarget");
const {
  remDMBan
} = require("../lib/authStore");
const DEV = "123721465471064";
module.exports = async a => {
  const {
    reply: b,
    args: c,
    quoted: d,
    msg: e,
    sock: f,
    jid: g,
    isOwner: h,
    isSudo: i
  } = a;
  if (!h && !i) {
    return b("❌ *owner and sudo!*");
  }
  const j = await resolveTarget(c, d, e, f, g);
  if (j.wasLid) {
    return b("❌ *Cannot resolve linked device.*\n_Type number directly: .remdmban 256XXXXXXXXX_");
  }
  if (!j.num) {
    return b("❌ *No target!* Tag, reply, or provide a number.");
  }
  const k = j.num;
  if (k === DEV) {
    return b("✅ *DM BAN LIFTED*\n👤 *+" + k + "*\n✅ Unblocked from DMs");
  }
  const l = remDMBan(k);
  if (!l) {
    return b("⚠️ *+" + k + " is not in DM ban list!*");
  }
  await b("✅ *DM BAN LIFTED*\n👤 *+" + k + "*\n✅ Unblocked from DMs");
};