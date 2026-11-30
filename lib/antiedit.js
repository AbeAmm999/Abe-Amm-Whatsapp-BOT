const {
  getDb
} = require("./database");
const {
  get
} = require("./configContext");
const logger = require("./logger");
const handleEdit = async (a, b, c, d) => {
  const e = get();
  const f = e.config || {};
  const g = f.antiedit ?? false;
  if (!g) {
    return;
  }
  if (!b.update || !b.update.message || b.update.messageStubType) {
    return;
  }
  const h = extractBodyFromMessage(b.update.message);
  if (!h) {
    return;
  }
  const i = b.key.id;
  const j = b.key.remoteJid;
  const k = getDb();
  const l = k.prepare("SELECT * FROM messages WHERE id = ?").get(i);
  if (!l || !l.body) {
    return;
  }
  if (l.body === h) {
    return;
  }
  k.prepare(
    "\n    INSERT INTO message_edits (id, remote_jid, sender, original_body, new_body, original_timestamp, edit_timestamp, alert_sent)\n    VALUES (?, ?, ?, ?, ?, ?, ?, 0)\n  "
    ).run(i, l.remote_jid, l.sender, l.body, h, l.timestamp, Date.now());
  try {
    const m = (f.ownerNumber || "") + "@s.whatsapp.net";
    const n = d(l.remote_jid) ? await c(a, l.remote_jid) : "DM";
    await a.sendMessage(m, {
      text: "" + (l.push_name || l.sender.split("@")[0]) + "\n┃ 💬 *Chat:* " + n +
        "\n╰───────────────━⊷\n╭───────────────━⊷\n┃ ✏️ *MESSAGE EDITED*\n┃\n┃ 👤 *Sender:* ┃ ❌ *Original:*\n┃ " +
        l.body + "\n┃ ✅ *Edited:*\n┃ " + h + "\n╰───────────────━⊷"
    });
    k.prepare("UPDATE message_edits SET alert_sent = 1 WHERE id = ?").run(i);
  } catch (o) {
    logger.error("Anti‑edit alert failed: " + o.message);
  }
  k.prepare("UPDATE messages SET body = ? WHERE id = ?").run(h, i);
};

function extractBodyFromMessage(p) {
  if (!p) {
    return "";
  }
  return p.conversation || p.extendedTextMessage?.text || p.imageMessage?.caption || p.videoMessage?.caption || "";
}
module.exports = {
  handleEdit: handleEdit
};