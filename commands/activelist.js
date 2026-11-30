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
    for (const q of i) {
      const r = q.sender;
      if (!r) {
        continue;
      }
      j.set(r, (j.get(r) || 0) + 1);
    }
    const k = h.map(s => {
      const t = s.id.split("@")[0];
      const u = j.get(s.id) || 0;
      return {
        jid: s.id,
        num: t,
        count: u
      };
    });
    k.sort((v, w) => w.count - v.count);
    const l = k.map((x, y) => y + 1 + ". 🔹 @" + x.num + " — " + x.count + " msg" + (x.count !== 1 ? "s" : ""))
      .join("\n");
    const m = i.length;
    const n = k.filter(z => z.count > 0).length;
    const o = Math.max(...k.map(aa => aa.num.length));
    const p = "" + ("┃ 👥 *Members:* " + h.length + "\n") + ("┃ 💬 *Total messages:* " + m + "\n") + (
      "┃ 🗣️  *Active users:* " + n + "\n") + "┃ 📅 *Period:* Last 6 hours\n" + l + "\n╰───────────────━⊷";
    await b.sendMessage(d, {
      text: p,
      mentions: k.map(ab => ab.jid)
    }, {
      quoted: c
    });
  } catch (ac) {
    await b.sendMessage(d, {
      text: "❌ Failed to fetch activity: " + ac.message
    }, {
      quoted: c
    });
  }
};