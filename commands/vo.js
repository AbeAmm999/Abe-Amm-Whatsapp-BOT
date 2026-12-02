const fs = require("fs");
const path = require("path");
const {
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
const {
  jidToNum
} = require("../lib/utils");
const getConfig = () => {
  try {
    const a = path.join(__dirname, "..", "data", "config.json");
    const b = fs.readFileSync(a, "utf8");
    return JSON.parse(b);
  } catch {
    return {};
  }
};
const getBotName = () => {
  const c = getConfig();
  return c.botName && String(c.botName).trim() || "VANGUARD MD";
};
const getOwner = () => {
  const d = getConfig();
  return d.ownerNumber && String(d.ownerNumber).trim() || "";
};
const downloadVO = async (e, f) => {
  const g = await downloadContentFromMessage(e, f);
  let h = Buffer.from([]);
  for await (const i of g) {
    h = Buffer.concat([h, i]);
  }
  return h;
};
module.exports = async j => {
  const {
    reply: k,
    sock: l,
    jid: m,
    msg: n,
    quoted: o,
    command: p,
    isSudo: q,
    sender: r
  } = j;
  if (!q) {
    return k("❌ Only owner/sudo can use this command!");
  }
  if (!o) {
    return k(p === "vv2" ? "❌ Reply to a view-once message!\nUsage: .vv2 (reply to view-once)" :
      "❌ Reply to a view-once message!\nUsage: .vv (reply to view-once)");
  }
  const s = o.message;
  const t = s?.viewOnceMessage?.message || s?.viewOnceMessageV2?.message || s?.viewOnceMessageV2Extension
    ?.message || s;
  const u = t?.imageMessage;
  const v = t?.videoMessage;
  const w = s?.viewOnceMessage || s?.viewOnceMessageV2 || s?.viewOnceMessageV2Extension || u?.viewOnce || v
    ?.viewOnce;
  if (!w) {
    return k("❌ The replied message is not a view-once message!");
  }
  if (p === "vv") {
    await k("⏳ Revealing view-once...");
  }
  const x = getBotName();
  const y = getOwner() + "@s.whatsapp.net";
  const z = p === "vv2" ? y : m;
  try {
    if (u) {
      const aa = await downloadVO(u, "image");
      if (p === "vv2") {
        await l.sendMessage(z, {
          text: "VIEW ONCE FORWARDED\nFrom: +" + jidToNum(r) + "\nChat: " + m
        });
      }
      await l.sendMessage(z, {
        image: aa,
        caption: u.caption || "Powered by " + x + " 🔥",
        mimetype: "image/jpeg"
      }, {
        quoted: p === "vv" ? n : undefined
      });
    } else if (v) {
      const ab = await downloadVO(v, "video");
      if (p === "vv2") {
        await l.sendMessage(z, {
          text: "VIEW ONCE FORWARDED\nFrom: +" + jidToNum(r) + "\n" + m
        });
      }
      await l.sendMessage(z, {
        video: ab,
        caption: v.caption || "Powered by " + x + " 🔥",
        mimetype: "video/mp4"
      }, {
        quoted: p === "vv" ? n : undefined
      });
    } else {
      await k("❌ Could not extract media from view-once message!");
    }
  } catch (ac) {
    await k("❌ Failed to reveal: " + ac.message);
  }
};