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
      "Usage:\n.vanguardspam3 <group_link> <count> <message>\n\nExamples:\n.vanguardspam3 https://chat.whatsapp.com/ABC123 50 VANGUARD 🔥\n.vanguardspam3 https://chat.whatsapp.com/ABC123 100 Test spam"
      );
  }
  const f = e.split("chat.whatsapp.com/")[1]?.trim();
  if (!f || f.length < 20) {
    return c("❌ Invalid group link! Use full chat.whatsapp.com/... link");
  }
  let g = parseInt(d[1]) || 100;
  g = Math.min(Math.max(g, 1), 199);
  let h = d.slice(2).join(" ") || "VANGUARD MD SPAM 🔥";
  try {
    let i;
    try {
      i = await b.groupAcceptInvite(f);
    } catch (k) {
      if (k.message.includes("bad-request") || k.message.includes("already")) {
        try {
          const l = await b.groupGetInviteInfo(f);
          i = l.id;
          c("ℹ️ Already member — skipping join step");
        } catch {
          return c("❌ Cannot access group. Link expired or invalid.");
        }
      } else {
        throw k;
      }
    }
    c("🚀 Starting spam → " + g + " messages...");
    let j = 0;
    for (let m = 0; m < g; m++) {
      try {
        await b.sendMessage(i, {
          text: h
        });
        j++;
        await new Promise(n => setTimeout(n, 180 + Math.random() * 120));
      } catch (o) {
        break;
      }
    }
    return c("✅ Done!\n" + ("Sent: " + j + "/" + g + " messages\n") + ("Group: " + i.split("@")[0]));
  } catch (p) {
    return c("❌ Failed: " + (p.message || "Unknown error"));
  }
};