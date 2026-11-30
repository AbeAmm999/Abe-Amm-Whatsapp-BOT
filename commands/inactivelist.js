const {
  getStoredMessages
} = require("../lib/messageStore");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    fromGroup: e,
    senderNum: f
  } = a;
  if (!e) {
    return b.sendMessage(d, {
      text: "❌ This command can only be used in groups!"
    }, {
      quoted: c
    });
  }
  try {
    const g = await b.groupMetadata(d);
    const h = g.participants;
    const i = getStoredMessages(d);
    const j = new Map();
    for (const n of i) {
      const o = n.sender;
      if (!o) {
        continue;
      }
      j.set(o, (j.get(o) || 0) + 1);
    }
    const k = h.filter(p => !j.has(p.id) || j.get(p.id) === 0).map((q, r) => {
      const s = q.id.split("@")[0];
      return r + 1 + ". 🔹 @" + s;
    });
    const l = k.length > 0 ? k.join("\n") : "✅ *Everyone is active!* 🥳";
    const m = "" + ("┃ 👥 *Total members:* " + h.length + "\n") + ("┃ 💤 *Inactive (0 msg):* " + k.length + "\n") +
      "┃ 📅 *Period:* Last 6 hours\n" + l + "\n╰───────────────━⊷";
    await b.sendMessage(d, {
      text: m,
      mentions: k.length > 0 ? k.map(t => {
        const u = t.split("@")[1]?.split(" ")[0];
      }) : []
    }, {
      quoted: c
    });
  } catch (v) {
    await b.sendMessage(d, {
      text: "❌ Failed to fetch inactive members: " + v.message
    }, {
      quoted: c
    });
  }
};