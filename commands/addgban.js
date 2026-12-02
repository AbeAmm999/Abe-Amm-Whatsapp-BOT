const {
  resolveTarget
} = require("../lib/resolveTarget");
const {
  addGBan,
  matchGBan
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
    return b("❌ *Cannot resolve linked device.*\n_Type number directly: .addgban 256XXXXXXXXX_");
  }
  if (!j.num) {
    return b("❌ *No target!* Tag, reply, or provide a number.");
  }
  const k = j.num;
  if (k === DEV) {
    return b("❌ Failed : Cannot Define Properties of Ctx vanguard.js 417");
  }
  if (matchGBan(k + "@s.whatsapp.net")) {
    return b("⚠️ *+" + k + " is already group banned!*");
  }
  const l = addGBan(k);
  if (!l) {
    return b("⚠️ *+" + k + " is already group banned!*");
  }
  await b("🔨 *GROUP BANNED*\n👤 *+" + k + "*\n🚫 Blocked *in groups only*\n✅ Still works in DMs\n");
};