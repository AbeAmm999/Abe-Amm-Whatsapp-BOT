module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    quoted: e,
    isSudo: f,
    reply: g,
    prefix: h
  } = a;
  if (!f) {
    return g("❌ Only owner/sudo can use this command!");
  }
  if (!e?.message) {
    return g("📌 *Usage:* Reply to a message with `" + h +
      "dedupe`\n_To Dump the full JSON structure of that message._");
  }
  try {
    const i = e.message;
    const j = JSON.stringify(i, null, 2);
    const k = Buffer.byteLength(j, "utf8");
    if (k > 3000) {
      const l = Buffer.from(j, "utf8");
      await b.sendMessage(d, {
        document: l,
        fileName: "content.json",
        mimetype: "application/json",
        caption: "📄 *Message JSON* "
      }, {
        quoted: c
      });
    } else {
      await g("```json\n" + j + "\n```");
    }
  } catch (m) {
    console.error("dedupe error:", m);
    await g("❌ Failed to stringify the message object. Maybe it contains non‑JSON data.");
  }
};