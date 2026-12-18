const store = require("../lib/autoReplyStore");

module.exports = async ctx => {
  const { args = [], body = "", prefix = ".", reply, isOwner, isSudo, jid } = ctx;
  if (!isOwner && !isSudo) return reply("❌ Only owner/sudo can configure Auto Reply.");

  const raw = String(body || "").trim();
  const prefixText = prefix && prefix !== "none" ? prefix : "";
  const commandBody = (prefixText && raw.startsWith(prefixText) ? raw.slice(prefixText.length) : raw).trim();
  const slotConfigMatch = commandBody.match(/^autoreply\s+slot(\d+)\s*(?:\r?\n|$)([\s\S]*)$/i);
  if (slotConfigMatch) {
    const number = Number(slotConfigMatch[1]);
    const lines = slotConfigMatch[2].split(/\r?\n/);
    const fields = {};
    let currentField = null;
    for (const line of lines) {
      const fieldMatch = line.match(/^\s*(Message|Keywords|Time)\s*:\s*(.*)$/i);
      if (fieldMatch) {
        currentField = fieldMatch[1].toLowerCase();
        fields[currentField] = fieldMatch[2];
      } else if (currentField) {
        fields[currentField] += (fields[currentField] ? "\n" : "") + line;
      } else if (line.trim()) {
        return reply("❌ Invalid format. Use Message :, Keywords :, and Time : on separate lines.");
      }
    }

    const patch = {};
    if (Object.prototype.hasOwnProperty.call(fields, "message") && fields.message.trim()) {
      patch.message = fields.message.trim();
    }
    if (Object.prototype.hasOwnProperty.call(fields, "keywords") && fields.keywords.trim()) {
      const keywords = fields.keywords.split(",").map(item => item.trim().toLocaleLowerCase()).filter(Boolean);
      if (keywords.length) patch.keywords = [...new Set(keywords)];
    }
    if (Object.prototype.hasOwnProperty.call(fields, "time") && fields.time.trim()) {
      const time = fields.time.trim().replace(/\s+/g, " ");
      if (!store.isValidSlotTime(time)) {
        return reply("❌ Invalid time. Use 24 hours or a range such as 7am-4.30pm.");
      }
      patch.time = time;
    }
    if (!Object.keys(patch).length) {
      return reply("❌ No values provided. Fill in at least one field.");
    }
    if (!store.setSlotConfig(number, patch)) {
      return reply("❌ Could not save slot settings. Check the slot number and time.");
    }
    return reply("✅ Auto Reply Slot " + number + " updated: " + Object.keys(patch).join(", ") + ". Any omitted or blank field was left unchanged.");
  }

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
    const currentSlot = store.read().slots[String(number)] || {};
    const existingKeywords = Array.isArray(currentSlot.keywords) ? currentSlot.keywords : [];
    const mergedKeywords = [...new Set([...existingKeywords, ...keywords])];
    store.setSlot(number, "keywords", mergedKeywords);
    const addedCount = mergedKeywords.length - new Set(existingKeywords).size;
    return reply("✅ Auto Reply custom" + number + " updated. Added " + addedCount + " new keyword(s); existing keywords were kept.");
  }

  const sub = String(args[0] || "").toLowerCase();
  const value = String(args.slice(1).join(" ") || "").trim();
  if (sub === "resetall") {
    store.resetAll();
    return reply("✅ All AutoReply settings have been reset. Status: OFF. All slots, messages, schedules, selected chats and cooldown history were cleared.");
  }

  const data = store.read();

  if (!sub) {
    return reply(
      "🤖 *AUTO REPLY COMMAND GUIDE*\\n\\n" +
      "• " + prefix + "autoreply on — Enable AutoReply\\n" +
      "• " + prefix + "autoreply off — Disable AutoReply\\n" +
      "• " + prefix + "autoreply settings — Show full settings\\n" +
      "• " + prefix + "autoreply slot1 on / off — Toggle a slot\\n" +
      "• " + prefix + "autoreply slot1\\nMessage: <text>\\nKeywords: <keyword, keyword>\\nTime: <6am-5pm / 24 hours> — Configure a slot\\n" +
      "• " + prefix + "autoreply message1 <text> — Set slot message\\n" +
      "• " + prefix + "autoreply custom1 <keyword, keyword> — Add keywords\\n" +
      "• " + prefix + "autoreply time1 <time range> — Set slot time\\n" +
      "• " + prefix + "autoreply delay 5 — Set delay between replies\\n" +
      "• " + prefix + "autoreply wait 10 — Set initial reply wait\\n" +
      "• " + prefix + "autoreply delete1 — Delete a slot\\n" +
      "• " + prefix + "autoreply dms / groups — Set chat mode\\n" +
      "• " + prefix + "autoreply selecteddms / selectedgroups — Set selected-chat mode\\n" +
      "• " + prefix + "autoreply add [jid] / remove [jid] / chats — Manage selected chats\\n" +
      "• " + prefix + "autoreply resetall — Reset all AutoReply settings"
    );
  }

  if (sub === "settings" || sub === "list") {
    const slots = Object.entries(data.slots).sort((a, b) => Number(a[0]) - Number(b[0]));
    const modeLabel = {
      dms: "Private chats",
      groups: "Group chats",
      "selected-dms": "Selected private chats",
      "selected-groups": "Selected groups"
    }[data.mode] || String(data.mode).toUpperCase();
    const lines = slots.map(([number, slot]) =>
      "• Slot " + number + " [" + (slot.enabled === false ? "OFF" : "ON") + "]\\n" +
      "  Message: " + (typeof slot.message === "string" && slot.message.length ? slot.message : "—") + "\\n" +
      "  Keywords: " + (Array.isArray(slot.keywords) && slot.keywords.length ? slot.keywords.join(", ") : "—") + "\\n" +
      "  Time: " + (slot.time || "24 hours")
    );
    const schedule = [
      "Weekly schedule (Brunei time):",
      "Friday — Slots 3 & 5: 6:00 AM–11:10 AM; Slot 9: 11:10 AM–6:00 AM",
      "Sunday — Slots 3 & 5: 6:00 AM–12:40 PM; Slot 9: 12:40 PM–6:00 AM",
      "Monday, Tuesday, Wednesday, Thursday and Saturday — existing schedule unchanged"
    ].join("\\n");
    return reply(
      "🤖 *AUTO REPLY SETTINGS*\\n" +
      "Status: " + (data.enabled ? "ON" : "OFF") + "\\n" +
      "Mode: " + modeLabel + "\\n" +
      "Initial reply wait: " + (Number(data.initialDelaySeconds) || 0) + " sec\\n" +
      "Between replies: " + (Number(data.delaySeconds) || 0) + " sec\\n\\n" +
      schedule + "\\n\\n" +
      (lines.length ? lines.join("\\n\\n") : "No slots configured.")
    );
  }

  const slotToggleMatch = sub.match(/^slot(\d+)$/);
  if (slotToggleMatch && (value.toLowerCase() === "on" || value.toLowerCase() === "off")) {
    const number = Number(slotToggleMatch[1]);
    if (!Number.isSafeInteger(number) || number < 1) return reply("❌ Invalid slot number.");
    const enabled = value.toLowerCase() === "on";
    if (!store.setSlotEnabled(number, enabled)) return reply("⚠️ Slot " + number + " not found. Configure it first.");
    return reply("✅ Auto Reply Slot " + number + " " + (enabled ? "ON" : "OFF") + ".");
  }

  if (sub === "wait") {
    const seconds = Number(value);
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 120) {
      return reply("❌ Initial wait must be 0-120 seconds. Example: " + prefix + "autoreply wait 10");
    }
    store.update({ initialDelaySeconds: seconds });
    return reply("✅ Auto Reply initial wait set to " + seconds + " second(s).");
  }

  if (sub === "delay") {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || !Number.isInteger(seconds) || seconds < 0 || seconds > 60) {
      return reply("❌ Set delay from 0 to 60 seconds. Example: " + prefix + "autoreply delay 2");
    }
    store.update({ delaySeconds: seconds });
    return reply("✅ Auto Reply delay set to " + seconds + " second(s).");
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
