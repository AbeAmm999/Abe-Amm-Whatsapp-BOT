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
  const e = d[0]?.toLowerCase();
  const f = e === "close" || e === "open" ? d[1] : d[0];
  if (!f) {
    return c(
      "Usage:\n.vanguardsend <group_link>               → join + send 3 messages\n.vanguardsend <group_link> | msg1 | msg2 | msg3\n.vanguardsend close <group_link>\n.vanguardsend open <group_link>"
      );
  }
  const g = f.split("chat.whatsapp.com/")[1];
  if (!g) {
    return c("❌ Invalid group link!");
  }
  try {
    const h = await b.groupAcceptInvite(g);
    if (e === "close" || e === "open") {
      await b.groupSettingUpdate(h, e === "close" ? "announcement" : "not_announcement");
      await b.sendMessage(h, {
        text: "⚙️ Group has been " + (e === "close" ? "closed" : "opened") + " by Vanguard MD"
      });
      return c("✅ Group " + e + "ed successfully.");
    }
    const i = d.slice(1).join(" ").split("|");
    let j = i.map(k => k.trim()).filter(l => l).slice(0, 3);
    if (j.length === 0) {
      j = ["🔥 Vanguard MD has entered", "👀 Am Watching ", "⚡ Wassup yall "];
    }
    for (let m = 0; m < j.length; m++) {
      await b.sendMessage(h, {
        text: j[m]
      });
      if (m < j.length - 1) {
        await new Promise(n => setTimeout(n, 900));
      }
    }
    return c("✅ Joined group and sent " + j.length + " messages successfully.");
  } catch (o) {
    return c("❌ Failed: " + o.message);
  }
};