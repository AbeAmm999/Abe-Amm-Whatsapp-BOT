const {
  registerSticker,
  removeMapping,
  listMappings,
  getStickerSha,
  findCommandBySha,
  commandExists
} = require("../lib/stickerCmdHelper");
module.exports = async a => {
  const {
    reply: b,
    isSudo: c,
    args: d,
    msg: e,
    sock: f,
    prefix: g
  } = a;
  if (!c) {
    return b("❌ Only sudo/owner can manage sticker commands.");
  }
  const h = d[0]?.toLowerCase();
  const i = d.slice(1).join(" ").trim();
  if (!h || !["set", "del", "list"].includes(h)) {
    return b("🎯 *Sticker Command Manager*\n\nUsage:\n" + ("• `" + g +
        "stickercmd set <command>` — map a quoted sticker to a command\n") + ("• `" + g +
        "stickercmd del <command>` — remove a mapping\n") + "  (or reply to a sticker to delete its mapping)\n" +
      ("• `" + g + "stickercmd list` — show all mapped commands\n\n") +
      "⚠️ Stickers don't support arguments — they run the command directly.");
  }
  if (h === "list") {
    const j = listMappings();
    if (!j.length) {
      return b("📋 No sticker commands registered.");
    }
    const k = j.map(l => "• *" + l.command + "*").join("\n");
    return b("📋 *Registered Sticker Commands:*\n\n" + k);
  }
  if (h === "set") {
    if (!i) {
      return b("❌ Provide a command name to map the sticker to.");
    }
    const m = i.toLowerCase();
    if (!commandExists(m)) {
      return b("❌ Command *" + m + "* does not exist.");
    }
    const n = e.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!n || !n.stickerMessage) {
      return b("❌ Please reply to a sticker message to map it.");
    }
    const o = await registerSticker(f, {
      message: n
    }, m);
    if (o.error) {
      return b("❌ " + o.error);
    }
    return b("✅ Sticker registered!\nCommand: *" + o.command + "*");
  }
  if (h === "del") {
    let p = null;
    let q = false;
    if (i) {
      const s = i.toLowerCase();
      const t = listMappings();
      const u = t.find(v => v.command === s);
      if (!u) {
        return b("❌ No sticker command named *" + s + "* found.");
      }
      p = s;
    } else {
      const w = e.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (w && w.stickerMessage) {
        const x = getStickerSha({
          message: w
        });
        const y = findCommandBySha(x);
        if (!y) {
          return b("❌ That sticker is not mapped to any command.");
        }
        p = x;
        q = true;
      } else {
        return b("❌ Provide a command name to delete, or reply to a sticker.");
      }
    }
    const r = removeMapping(p);
    if (!r) {
      return b("❌ Failed to remove mapping.");
    }
    return b("✅ Sticker mapping removed.");
  }
};