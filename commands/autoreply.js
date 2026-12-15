const store = require("../lib/autoReplyStore");

module.exports = async ctx => {
  const { args = [], body = "", prefix = ".", reply, isOwner, isSudo, jid } = ctx;
  if (!isOwner && !isSudo) return reply("❌ Only owner/sudo can configure Auto Reply.");

  const raw = String(body || "").trim();
  const prefixText = prefix && prefix !== "none" ? prefix : "";
  const commandBody = (prefixText && raw.startsWith(prefixText) ? raw.slice(prefixText.length) : raw).trim();
  const match = commandBody.match(/^autoreply\s+(message|custom|time)(\d+)\s+([\s\S]+)$/i);

  if (match) {
    const kind = match[1].toLowerCase();
    const number = Number(match[2]);
    const value = match[3].trim();
    if (!Number.isSafeInteger(number) || number < 1 || !value) {
      return reply("❌ Provide a valid slot number and content.");
    }
    if (kind === "time") {
      if (!store.setSlotTime(number, value)) return reply("❌ Invalid time. Use AM/PM, for example 9:00 AM - 5:00 PM.");
      return reply("✅ Auto Reply custom" + number + " time saved: " + value + ".");
    }
    if (kind === "message") {
      store.setSlot(number, "message", value);
      return reply("✅ Auto Reply message" + number + " saved.");
    }
    const keywords = value.split(",").map(item => item.trim().toLocaleLowerCase()).filter(Boolean);
    if (!keywords.length) return reply("❌ Add at least one keyword, separated by commas.");
    store.setSlot(number, "keywords", [...new Set(keywords)]);
    return reply("✅ Auto Reply custom" + number + " saved with " + new Set(keywords).size + " keyword(s).");
  }

  const sub = String(args[0] || "").toLowerCase();
  const value = String(args.slice(1).join(" ") || "").trim();
  const data = store.read();

  if (!sub || sub === "settings" || sub === "list") {
    const slots = Object.entries(data.slots).sort((a, b) => Number(a[0]) - Number(b[0]));
    const preview = value => String(value || "").trim().split(/\\s+/).slice(0, 3).join(" ") +
      (String(value || "").trim().split(/\\s+/).length > 3 ? "..." : "");
    const lines = slots.map(([number, slot]) =>
      "• Slot " + number + ": " + (slot.message ? "message: " + preview(slot.message) : "message —") +
      " | " + (slot.keywords?.length ? preview(slot.keywords.join(", ")) : "no keywords") +
      " | Time: " + (slot.time || "24 hours")
    );
    const modeLabel = {
      dms: "DMS (private chats)",
      groups: "GROUPS (group chats)",
      "selected-dms": "SELECTED DMS",
      "selected-groups": "SELECTED GROUPS"
    }[data.mode] || String(data.mode).toUpperCase();
    return reply(
      "🤖 *AUTO REPLY SETTINGS*\\n" +
      "Status: " + (data.enabled ? "ON" : "OFF") + " — " + (data.enabled ? "Auto Reply active" : "Auto Reply inactive") + "\\n" +
      "Mode: " + modeLabel + "\\n" +
      "_Status is the main ON/OFF switch. Mode chooses where replies work._\\n\\n" +
      (lines.length ? lines.join("\\n") : "No slots configured.") +
      "\\n\\nCommands:\\n" +
      "• " + prefix + "autoreply on / off\n" +
      "• " + prefix + "autoreply message1 <text>\n" +
      "• " + prefix + "autoreply custom1 <keyword, keyword>\n" +
      "• " + prefix + "autoreply time1 9:00 AM - 5:00 PM\n" +
      "• " + prefix + "autoreply delete1\n" +
      "• " + prefix + "autoreply dms / groups\n" +
      "• " + prefix + "autoreply selecteddms / selectedgroups\n" +
      "• " + prefix + "autoreply add [jid] / remove [jid] / chats"
    );
  }

  if (sub === "on" || sub === "off") {
    store.update({ enabled: sub === "on" });
    return reply("✅ Auto Reply " + (sub === "on" ? "ON" : "OFF") + ".");
  }
  if (["dms", "groups", "selecteddms", "selectedgroups"].includes(sub)) {
    const mode = sub === "selecteddms" ? "selected-dms" :
      sub === "selectedgroups" ? "selected-groups" : sub;
    store.update({ mode });
    return reply("✅ Auto Reply mode: " + mode.toUpperCase());
  }
  const deleteMatch = sub.match(/^delete(\d+)$/);
  if (deleteMatch) {
    const deleted = store.deleteSlot(Number(deleteMatch[1]));
    return reply(deleted ? "✅ Slot deleted." : "⚠️ Slot not found.");
  }
  if (sub === "add" || sub === "remove") {
    const chat = value || jid;
    if (!chat || !chat.includes("@")) return reply("❌ Provide a valid chat JID or run this in the target chat.");
    const current = store.read();
    const selectedChats = new Set(current.selectedChats);
    if (sub === "add") selectedChats.add(chat);
    else selectedChats.delete(chat);
    store.update({ selectedChats: [...selectedChats] });
    return reply("✅ Chat " + (sub === "add" ? "added to" : "removed from") + " selected list.");
  }
  if (sub === "chats") {
    const chats = store.read().selectedChats;
    return reply(chats.length ? "📋 Selected chats:\n" + chats.join("\n") : "No selected chats.");
  }

  return reply("❌ Unknown Auto Reply command. Use " + prefix + "autoreply settings.");
};
