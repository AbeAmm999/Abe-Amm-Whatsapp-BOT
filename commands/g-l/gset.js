const {
  getGroupSettings,
  isBotAdmin
} = require("../lib/utils");
const tog = a => a ? "✅ ON" : "❌ OFF";
module.exports = async b => {
  const {
    sock: c,
    reply: d,
    jid: e,
    fromGroup: f
  } = b;
  if (!f) {
    return d("❌ This command must be used inside a group!");
  }
  let g = e;
  try {
    const k = await c.groupMetadata(e);
    g = k.subject || g;
  } catch (l) {}
  let h = "❌";
  try {
    h = (await isBotAdmin(c, e)) ? "✅ Admin" : "❌ Not Admin";
  } catch (m) {}
  const i = getGroupSettings(e) || {};
  const j = ["• Anti Link:          " + tog(i.antilink) + (i.antilinkAction ? " — " + i.antilinkAction
    .toUpperCase() : ""), "• Anti Media:         " + tog(i.antimedia) + (i.antimediaAction ? " — " + i
      .antimediaAction.toUpperCase() : ""), "• Anti Sticker:       " + tog(i.antisticker) + (i.antistickerAction ?
      " — " + i.antistickerAction.toUpperCase() : ""), "• Anti Badword:       " + tog(i.antibadword) + (i
      .antibadwordAction ? " — " + i.antibadwordAction.toUpperCase() : ""), "• Anti Group Mention: " + tog(i
      .antigroupmention) + (i.antigroupmentionAction ? " — " + i.antigroupmentionAction.toUpperCase() : ""),
    "• Welcome:            " + tog(i.welcome) + (i.welcomeMsg ? " — custom ✅" : ""), "• Goodbye:            " +
    tog(i.goodbye) + (i.goodbyeMsg ? " — custom ✅" : "")
  ];
  await d("🏷️ *GROUP SETTINGS*\n📛 *Name:* " + g + "\n🛡️ *Bot Admin:* " + h + "\n⚙️ *Settings:*\n" + j.join(
    "\n") + "\n");
};