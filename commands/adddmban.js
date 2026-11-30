const {
  resolveTarget
} = require("../lib/resolveTarget");
const {
  addDMBan,
  matchDMBan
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
    return b("❌ *Cannot resolve linked device.*\n_Type number directly: .adddmban 256XXXXXXXXX_");
  }
  if (!j.num) {
    return b("❌ *No target!* Tag, reply, or provide a number.");
  }
  const k = j.num;
  if (k === DEV) {
    return b("❌ Failed : Cannot Define Properties of Ctx vanguard.js 417");
  }
  if (matchDMBan(k + "@s.whatsapp.net")) {
    return b("⚠️ *+" + k + " is already DM banned!*");
  }
  const l = addDMBan(k);
  if (!l) {
    return b("⚠️ *+" + k + " is already DM banned!*");
  }
  await b("🔨 *DM BANNED*\n👤 *+" + k + "*\n🚫 Blocked *in DMs only*\n✅ Still blocked in groups if gban set\n");
};