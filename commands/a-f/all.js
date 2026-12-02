module.exports = async a => {
  const {
    sock: b,
    jid: c,
    isSudo: d,
    args: e,
    fromGroup: f,
    prefix: g,
    command: h,
    reply: i
  } = a;
  if (!d) {
    return i("❌ *Access Denied:* Only Sudo/Owner.");
  }
  let j = null;
  let k = e.join(" ").trim();
  if (f) {
    j = c;
  } else {
    const m = k.match(/\d+@g\.us/);
    if (m) {
      j = m[0];
      k = k.replace(j, "").trim();
    }
    if (!j) {
      return i("📢 *ALL TAG*\n\n*In Group:*\n" + ("*" + g + h + " [message]*\n") + ("Ex: " + g + h +
        " Hello guys\n\n") + "*In DM:*\n" + ("*" + g + h + " <groupJid> [message]*\n") + ("Ex: " + g + h +
        " ******@g.us Hello guys"));
    }
  }
  let l = k || "Hello @all";
  if (!l.toLowerCase().includes("@all")) {
    l = l + "\n\n@all";
  }
  try {
    await b.sendMessage(j, {
      text: l,
      contextInfo: {
        nonJidMentions: 1
      }
    });
    if (!f) {
      await i("✅ All sent to " + j);
    }
  } catch (n) {
    await i("❌ Failed: " + n.message);
  }
};
module.exports.command = ["all"];