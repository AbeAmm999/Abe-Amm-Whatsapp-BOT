const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  jidToNum
} = require("../lib/utils");
const config = require("../config");
const defaults = require("../defaults");
const botName = config.botName || defaults.botName || "VANGUARD MD";
const downloadVO = async (a, b) => {
  const c = await downloadContentFromMessage(a, b);
  let d = Buffer.from([]);
  for await (const e of c) {
    d = Buffer.concat([d, e]);
  }
  return d;
};
module.exports = async f => {
  const {
    reply: g,
    sock: h,
    jid: i,
    msg: j,
    quoted: k,
    command: l,
    isSudo: m,
    sender: n
  } = f;
  if (!m) {
    return g("❌ Only owner/sudo can use this command!");
  }
  if (!k) {
    return g(l === "vv2" ? "❌ Reply to a view-once message!\nUsage: .vv2 (reply to view-once)" :
      "❌ Reply to a view-once message!\nUsage: .vv (reply to view-once)");
  }
  const o = k.message;
  const p = o?.viewOnceMessage?.message || o?.viewOnceMessageV2?.message || o?.viewOnceMessageV2Extension
    ?.message || o;
  const q = p?.imageMessage;
  const r = p?.videoMessage;
  const s = o?.viewOnceMessage || o?.viewOnceMessageV2 || o?.viewOnceMessageV2Extension || q?.viewOnce || r
    ?.viewOnce;
  if (!s) {
    return g("❌ The replied message is not a view-once message!");
  }
  if (l === "vv") {
    await g("⏳ Revealing view-once...");
  }
  const t = l === "vv2" ? (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net" : i;
  try {
    if (q) {
      const u = await downloadVO(q, "image");
      if (l === "vv2") {
        await h.sendMessage(t, {
          text: "VIEW ONCE FORWARDED\nFrom: +" + jidToNum(n) + "\nChat: " + i
        });
      }
      await h.sendMessage(t, {
        image: u,
        caption: q.caption || "Powered by " + botName + " 🔥",
        mimetype: "image/jpeg"
      }, {
        quoted: l === "vv" ? j : undefined
      });
    } else if (r) {
      const v = await downloadVO(r, "video");
      if (l === "vv2") {
        await h.sendMessage(t, {
          text: "VIEW ONCE FORWARDED\nFrom: +" + jidToNum(n) + "\n" + i
        });
      }
      await h.sendMessage(t, {
        video: v,
        caption: r.caption || "Powered by " + botName + " 🔥",
        mimetype: "video/mp4"
      }, {
        quoted: l === "vv" ? j : undefined
      });
    } else {
      await g("❌ Could not extract media from view-once message!");
    }
  } catch (w) {
    await g("❌ Failed to reveal: " + w.message);
  }
};