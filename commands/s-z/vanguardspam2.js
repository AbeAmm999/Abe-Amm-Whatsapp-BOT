const {
  isSudo
} = require("../lib/utils");
module.exports = async a => {
  const {
    sock: b,
    reply: c,
    args: d
  } = a;
  if (!a.isSudo) {
    return c("❌ Only owner/sudo can use this command!");
  }
  const e = d[0];
  if (!e) {
    return c(
      "Usage:\n.vanguardspam <group_link> <message>          → spam 1 message 100 times\n.vanguardspam <group_link> | msg1 | msg2 | ...   → send up to 100 different messages"
      );
  }
  const f = e.split("chat.whatsapp.com/")[1]?.trim();
  if (!f || f.length < 20) {
    return c("❌ Invalid group link! Use full chat.whatsapp.com/... link");
  }
  let g;
  try {
    g = await b.groupAcceptInvite(f);
  } catch (l) {
    if (l.message.includes("bad-request") || l.message.includes("already")) {
      try {
        const m = await b.groupGetInviteInfo(f);
        g = m.id;
        c("ℹ️ Already in group — continuing with spam");
      } catch {
        return c("❌ Cannot access group. Link may be invalid/expired.");
      }
    } else {
      return c("❌ Join failed: " + l.message);
    }
  }
  const h = d.slice(1).join(" ");
  let i = h.split("|").map(n => n.trim()).filter(o => o.length > 0);
  if (i.length === 0 && d[1]) {
    i = [d.slice(1).join(" ")];
  }
  if (i.length === 0) {
    i = ["VANGUARD MD SPAM 🔥"];
  }
  const j = Math.min(i.length * 100, 100);
  let k = 0;
  c("🚀 Starting spam to group...\nSending up to 100 messages...");
  for (let p = 0; p < 100; p++) {
    const q = i[p % i.length];
    try {
      await b.sendMessage(g, {
        text: q
      });
      k++;
      await new Promise(r => setTimeout(r, 700 + Math.random() * 600));
    } catch (s) {
      break;
    }
  }
  return c("✅ Vanguard Spam Complete!\n" + ("📨 Messages sent: " + k + "/100\n") + ("🔥 Group: " + g.split("@")[
  0]));
};