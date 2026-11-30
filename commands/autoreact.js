'use strict';

const reactEngine = require("../functions/reactEngine");
const SCOPE_ALIASES = {
  gc: "groups",
  group: "groups",
  groups: "groups",
  dm: "dms",
  dms: "dms",
  all: "all",
  off: "off"
};
module.exports = async a => {
  const {
    reply: b,
    args: c,
    jid: d,
    isOwner: e,
    isSudo: f
  } = a;
  if (!e && !f) {
    return b("❌ *Owner/Sudo only*");
  }
  const g = (c[0] || "").toLowerCase();
  const h = c.slice(1);
  if (SCOPE_ALIASES[g]) {
    const j = SCOPE_ALIASES[g];
    reactEngine.setMode(j);
    const k = {
      off: "Auto-react disabled",
      dms: "Reacting in DMs only",
      groups: "Reacting in groups only",
      all: "Reacting everywhere"
    };
    return b("✅ " + k[j]);
  }
  if (g === "custom") {
    const l = h.join(" ").trim();
    if (!l) {
      return b("❌ Provide emojis: .autoreact custom 😂 🔥 🗿");
    }
    const m = reactEngine.extractEmojis(l);
    const {
      valid: n,
      invalid: o
    } = reactEngine.validateEmojis(m);
    if (!n.length) {
      return b("❌ No valid emojis found in your input.");
    }
    if (o.length) {
      return b("❌ Invalid emojis ignored: " + o.join(" "));
    }
    reactEngine.setGlobalEmojis(n);
    return b("✅ Global pool set (" + n.length + " emojis)");
  }
  if (g === "add") {
    const p = h[0] && h[0].includes("@") ? h[0] : d;
    const q = reactEngine.addCustomChat(p);
    if (!q) {
      return b("⚠️ Chat already in custom list");
    }
    return b("✅ Chat added to auto-react list");
  }
  if (g === "rem" || g === "remove") {
    const r = h[0] && h[0].includes("@") ? h[0] : d;
    const s = reactEngine.removeCustomChat(r);
    if (!s) {
      return b("⚠️ Chat not in custom list");
    }
    return b("✅ Chat removed from auto-react list");
  }
  if (g === "list") {
    const t = reactEngine.listCustomChats();
    if (!t.length) {
      return b("No custom chats");
    }
    return b(t.map((u, v) => v + 1 + ". " + u).join("\n"));
  }
  if (g === "clear") {
    reactEngine.clearCustomChats();
    return b("✅ Custom chats cleared");
  }
  if (g === "on") {
    if (!reactEngine.listCustomChats().includes(d)) {
      return b("❌ This chat is not in custom list. Use .autoreact add first.");
    }
    const w = h.join(" ").trim();
    if (!w) {
      return b("❌ Provide emojis: .autoreact on 😂 🔥");
    }
    const x = reactEngine.extractEmojis(w);
    const {
      valid: y,
      invalid: z
    } = reactEngine.validateEmojis(x);
    if (!y.length) {
      return b("❌ No valid emojis found.");
    }
    if (z.length) {
      return b("❌ Invalid emojis ignored: " + z.join(" "));
    }
    const aa = reactEngine.setChatEmojis(d, y);
    if (!aa) {
      return b("❌ Failed to set emojis for this chat");
    }
    return b("✅ Custom emojis set for this chat (" + y.length + ")");
  }
  if (g === "reset") {
    reactEngine.resetChatEmojis();
    return b("✅ Custom chat emojis reset to default pool");
  }
  const i = reactEngine.getState();
  return b("Mode: " + i.mode + "\n" + ("Custom chats: " + i.customChats.length + "\n") + ("Global emojis: " + (i
      .globalEmojis.length || "default blob") + "\n\n") +
    "Usage:\noff | dms | groups | all\ncustom 😂 🔥 🗿 → Set the global emoji pool\nadd [jid] → Add a chat to the custom list\nrem [jid] → Remove a chat from the custom list\nlist → Show custom chats\nclear → Clear all custom chats\non 😂 🔥 → Set emojis for this custom chat\nreset → Reset custom chat emojis to default pool"
    );
};