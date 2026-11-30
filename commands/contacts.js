const {
  getContactsDb
} = require("../lib/contactsDatabase");
const fs = require("fs");
const path = require("path");
const os = require("os");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e,
    react: f
  } = a;
  const g = "VANGUARD MD";
  await f("⏳");
  await e("📇 *Exporting " + g + " contacts...*");
  try {
    const h = getContactsDb();
    let i = [];
    if (h.prepare) {
      const l = h.prepare("SELECT * FROM contacts ORDER BY last_updated DESC");
      i = l.all ? l.all() : [];
      if (i.length === 0 && h.transaction) {
        i = h.prepare("SELECT * FROM contacts").getAll?.() || [];
      }
    }
    if (i.length === 0) {
      const m = path.join(__dirname, "..", "contacts", "contacts.json");
      if (fs.existsSync(m)) {
        const n = fs.readFileSync(m, "utf8");
        const o = JSON.parse(n);
        i = o.contacts || [];
      }
    }
    if (i.length === 0) {
      await f("❌");
      return e("❌ No contacts found in database");
    }
    const j = {
      exported_at: new Date().toISOString(),
      total_contacts: i.length,
      bot: g,
      contacts: i
    };
    const k = path.join(os.tmpdir(), "contacts_" + Date.now() + ".json");
    fs.writeFileSync(k, JSON.stringify(j, null, 2));
    await b.sendMessage(c, {
      document: fs.readFileSync(k),
      fileName: "phina_contacts_" + i.length + ".json",
      mimetype: "application/json",
      caption: "✅ *Contacts Export Complete*\n\n📊 *Total:* " + i.length + "\n📅 *Exported:* " + new Date()
        .toLocaleString()
    }, {
      quoted: d
    });
    fs.unlinkSync(k);
    await f("✅");
  } catch (p) {
    console.error("[contactsdump]", p);
    await f("❌");
    e("❌ Error exporting contacts: " + p.message);
  }
};