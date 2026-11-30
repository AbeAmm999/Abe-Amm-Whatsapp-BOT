const {
  loadCustomChats,
  addCustomChat,
  removeCustomChat,
  clearCustomChats
} = require("../lib/chatbotSettings");
const config = require("../config");
module.exports = async a => {
  const {
    reply: b,
    args: c,
    prefix: d,
    isSudo: e,
    isOwner: f,
    jid: g
  } = a;
  if (!e && !f) {
    return b("❌ Only sudo/owner can use this command.");
  }
  const h = c[0]?.toLowerCase();
  if (!h) {
    const i = config.chatbotMode || (config.chatbot ? "dms" : "off");
    const j = loadCustomChats();
    return b("🤖 *CHATBOT MODE*\n\n" + ("• `" + d + "chatbot off` – disable globally\n") + ("• `" + d +
      "chatbot dms` – only private chats\n") + ("• `" + d + "chatbot gc` – only groups\n") + ("• `" + d +
      "chatbot all` – everywhere\n") + ("• `" + d + "chatbot add <jid>` – add custom chat\n") + ("• `" + d +
      "chatbot rem <jid>` – remove custom chat\n") + ("• `" + d + "chatbot list` – show custom chats\n") + (
      "• `" + d + "chatbot clear` – clear custom chats\n\n") + ("📍 *Mode:* " + i.toUpperCase() + "\n") + (
      "📋 *Custom chats:* " + (j.length || "0")));
  }
  if (["off", "dms", "gc", "group", "all"].includes(h)) {
    const k = h === "gc" ? "groups" : h;
    config.chatbotMode = k;
    config.chatbot = k !== "off";
    return b("✅ Chatbot mode set to *" + k.toUpperCase() + "*");
  }
  if (h === "add" || h === "on") {
    let l = c[1]?.trim();
    if (!l) {
      l = g;
    }
    if (!l.includes("@")) {
      return b("❌ Invalid JID. Provide a full JID like `123456789@lid` or a group JID.");
    }
    const m = addCustomChat(l);
    if (!m) {
      return b("⚠️ That chat is already in the custom list.");
    }
    const n = l.endsWith("@g.us") ? "Group" : "chat";
    return b("✅ Added *" + l + "* to chatbot list. Chatbot now active in this " + n + ".");
  }
  if (h === "rem") {
    let o = c[1]?.trim();
    if (!o) {
      o = g;
    }
    if (!o.includes("@")) {
      return b("❌ Provide a valid JID.");
    }
    const p = removeCustomChat(o);
    if (!p) {
      return b("⚠️ That chat was not in the custom list.");
    }
    return b("✅ Removed *" + o + "* from chatbot list.");
  }
  if (h === "list") {
    const q = loadCustomChats();
    if (!q.length) {
      return b("📋 No custom chats configured.");
    }
    return b("📋 *Custom Chatbot Chats:*\n" + q.map(r => "• " + r).join("\n"));
  }
  if (h === "clear") {
    clearCustomChats();
    return b("✅ All custom chats cleared.");
  }
  return b("❌ Unknown sub‑command. Use `.chatbot` for help.");
};