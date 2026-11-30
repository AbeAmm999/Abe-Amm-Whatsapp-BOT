const axios = require("axios");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    prefix: d,
    command: e
  } = a;
  const f = c.join(" ");
  if (!f) {
    return b("\n✝️ *VANGUARD BIBLE*\n\n" + ("*Usage:* `" + d + e + " <book chapter:verse>`\n") + ("*Example:* `" +
      d + e + " John 3:16`\n") + "");
  }
  await b("📖 *Opening the Scriptures...*");
  try {
    const g = "https://bible-api.com/" + encodeURIComponent(f);
    const h = await axios.get(g);
    const i = h.data;
    const j = "\n📖 *THE HOLY BIBLE*\n\n" + ("📍 *Ref:* " + i.reference + "\n") + ("📜 *Ver:* " + i.verses.length +
        " verse(s)\n") + ("🌐 *Trans:* " + i.translation_name + "\n") + "\n\n" + (i.text.trim() + "\n") +
      "\n\n> _VANGUARD MD Spiritual Core_";
    await b(j);
  } catch (k) {
    console.error("Bible command error:", k);
    await b("❌ *Error:* Could not find that reference. Ensure it is correct (e.g., Genesis 1:1).");
  }
};