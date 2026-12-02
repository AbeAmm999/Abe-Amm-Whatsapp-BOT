module.exports = async a => {
  const {
    reply: b,
    isSudo: c,
    isMaster: d
  } = a;
  if (!d) {
    return b("❌ *Master Bot Only:* Restart is restricted to the master bot.");
  }
  if (!c) {
    return b("❌ Only sudo/owner can use this command!");
  }
  await b("🔄 VANGUARD MD is restarting...\n⏳ Please wait a few seconds.\n");
  setTimeout(() => process.exit(1), 5000);
};