const {
  isBotAdmin,
  isSenderAdmin
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
const MAX_BULK = 100;
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    reply: e,
    quoted: f,
    args: g,
    fromGroup: h,
    fromMe: i,
    isSudo: j,
    senderNum: k,
    sender: l,
    mentions: m,
    prefix: n
  } = a;
  const o = (config.mode || defaults.mode || "public").toLowerCase();
  let p = j;
  if (!p && h && o === "public") {
    p = await isSenderAdmin(b, d, l);
  }
  if (!p) {
    return e("❌ Only sudo/owner can use this command!");
  }
  const q = async () => {
    const v = await isBotAdmin(b, d);
    if (!v) {
      await e("❌ I need to be an admin to delete messages!");
      return false;
    }
    return true;
  };
  const r = g[0];
  const s = r && /^\d+$/.test(r) ? parseInt(r) : null;
  const t = async w => {
    try {
      await b.sendMessage(d, {
        delete: w
      });
      return true;
    } catch (x) {
      return false;
    }
  };
  const u = async () => {
    try {
      await b.sendMessage(d, {
        delete: {
          remoteJid: d,
          id: c.key.id,
          fromMe: true
        }
      });
    } catch (y) {}
  };
  if (f && !s) {
    const z = (f.sender || "").replace(/:[0-9]+@/, "@").replace("@s.whatsapp.net", "");
    const aa = z === k;
    if (aa) {
      const ab = await t({
        remoteJid: d,
        id: f.stanzaId,
        fromMe: true,
        participant: f.sender
      });
      if (!ab) {
        await t({
          remoteJid: d,
          id: f.stanzaId,
          fromMe: false,
          participant: f.sender
        });
      }
      await u();
      return;
    }
    if (h) {
      if (!(await q())) {
        return;
      }

      const targetKey = {
        remoteJid: d,
        id: f.stanzaId,
        fromMe: false,
        participant: f.sender
      };

      let deleted = await t(targetKey);

      if (!deleted) {
        deleted = await t({
          remoteJid: d,
          id: f.stanzaId,
          fromMe: false
        });
      }

      if (deleted) {
        await u();
      } else {
        await e("❌ Failed to delete the mentioned member's message. Check that I am a group admin and try again.");
      }
      return;
    }
    await t({
      remoteJid: d,
      id: f.stanzaId,
      fromMe: false
    });
    await u();
    return;
  }
  if (s) {
    if (s > MAX_BULK) {
      return e("❌ Maximum bulk delete is *" + MAX_BULK + "* messages.");
    }
    if (s < 1) {
      return e("❌ Please provide a valid number.");
    }
    if (h) {
      if (!(await q())) {
        return;
      }
    }
    let ag = null;
    if (m?.length) {
      ag = m[0].replace(/:[0-9]+@/, "@").replace("@s.whatsapp.net", "");
    } else if (f?.sender) {
      ag = f.sender.replace(/:[0-9]+@/, "@").replace("@s.whatsapp.net", "");
    }
    const ah = getStoredMessages(d) || [];
    if (!ah.length) {
      return e("⚠️ *NO MESSAGES IN MEMORY*\n_Messages sent before deployment cannot be recovered._");
    }
    const ai = ag ? ah.filter(an => {
      const ao = (an.sender || "").replace(/:[0-9]+@/, "@").replace("@s.whatsapp.net", "");
      return ao === ag;
    }) : ah;
    if (!ai.length) {
      return e("⚠️ *No messages found for that user in memory.*");
    }
    const aj = ai.slice(-s);
    const ak = aj.length;
    let al = 0;
    let am = 0;
    for (const ap of aj) {
      try {
        await b.sendMessage(d, {
          delete: {
            remoteJid: d,
            id: ap.id,
            fromMe: ap.fromMe ?? false,
            participant: ap.sender
          }
        });
        al++;
      } catch (aq) {
        am++;
      }
      await new Promise(ar => setTimeout(ar, 100));
    }
    await u();
    await b.sendMessage(d, {
      text: "🗑️ *BULK DELETE COMPLETE*\n✅ *Deleted:* " + al + "/" + ak + "\n" + (ag ? "👤 *Target:* @" + ag +
        "\n" : "") + (am > 0 ? "⚠️ *Failed:* " + am + " (too old for WhatsApp)\n" : ""),
      mentions: ag ? [ag + "@s.whatsapp.net"] : []
    });
    return;
  }
  await e("🗑️ *DELETE*\n📌 Reply to a message → *" + n + "delete*\n🗑️ Bulk delete last N → *" + n +
    "delete 20*\n👤 Bulk by user → *" + n + "delete 20 @user*\n_Max bulk: " + MAX_BULK + " messages_");
};