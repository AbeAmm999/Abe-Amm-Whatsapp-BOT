const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    isSudo: d
  } = a;
  if (!d) {
    return b("❌ Only sudo/owner can use this command!");
  }
  const e = c[0]?.toLowerCase();
  if (!e) {
    const h = config.autoSaveStatus ?? defaults.autoSaveStatus ?? "off";
    const i = config.autoSaveStatusNumbers ?? [];
    return b("📸 *AUTO SAVE STATUS*\n📍 *Current:* ✅ *Mode:* NUMBERS\n📱 *Tracking:* " + h.toUpperCase() + "\n" + (i
        .length ? "📱 *Numbers:* " + i.join(", ") + "\n" : "") +
      "*Usage:*\n.autosavestatus off\n.autosavestatus all\n.autosavestatus contacts\n.autosavestatus group\n.autosavestatus 256787287967\n.autosavestatus 256787...,256745...\n"
      );
  }
  if (/^[0-9,]+$/.test(e)) {
    const j = e.split(",").map(k => k.replace(/[^0-9]/g, "").trim()).filter(Boolean);
    config.autoSaveStatus = "numbers";
    config.autoSaveStatusNumbers = j;
    return b("📸 *AUTO SAVE STATUS*\n📍 *Current:* ✅ *Mode:* NUMBERS\n📱 *Tracking:* " + j.join(", ") +
      "\n_Statuses forwarded to owner inbox_\n");
  }
  const f = ["off", "all", "contacts", "group"];
  if (!f.includes(e)) {
    return b("❌ Invalid mode! Use: off / all / contacts / group / <number>");
  }
  config.autoSaveStatus = e;
  config.autoSaveStatusNumbers = [];
  const g = {
    off: "❌ *OFF* — No statuses saved",
    all: "✅ *ALL* — Every status forwarded to owner",
    contacts: "✅ *CONTACTS* — Only saved contacts forwarded",
    group: "✅ *GROUP* — Only group mentions forwarded"
  };
  await b("📸 *AUTO SAVE STATUS*\n📍 *Current:* ✅ *Mode:* NUMBERS\n📱 *Tracking:* " + g[e] + "\n");
};