'use strict';

const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const STATUS_BG = "#1E90FF";
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    fromGroup: e,
    reply: f,
    args: g,
    react: h,
    isSudo: i
  } = a;
  if (!i) {
    return f("❌ Only sudo/owner can use this command.");
  }
  let j = e ? d : null;
  let k = [...g];
  if (g.length > 0 && /^\d{10,}@g\.us$/.test(g[0])) {
    j = g[0];
    k = g.slice(1);
  }
  if (!j || !j.endsWith("@g.us")) {
    if (e) {
      return f(
        "📢 *GStatus*\n\nTarget a group with `.gstatus [groupJid] [caption]`\nExample: `.gstatus 120363…@g.us Hello`\n\n_Cross‑group status scoping is supported._Reply to media or provide text to post a status scoped to this group.\n\n• `.gstatus [caption]` — scoped text status\n• Reply to image/video/audio/sticker + `.gstatus [caption]`\n• `.gstatus [groupJid] [caption]` — target another group\n\n_Visible only to members of the target group._Provide a valid group JID + reply to media or provide text to post a scoped status.\n\n• `.gstatus [groupJid] [caption]` — scoped text status\n_Get group JIDs with `.alljid`_"
        );
    } else {
      return f(
        "❌ A valid group JID is required to post a scoped status.\n\n• `.gstatus [groupJid] [caption]` — post scoped text status\n• Reply to media + `.gstatus [groupJid] [caption]`\n\n💡 Get your group JIDs with `.alljid`"
        );
    }
  }
  const l = k.join(" ").trim();
  console.log("[GSTATUS] Target group: " + j);
  let m = [];
  try {
    const s = await b.groupMetadata(j);
    m = (s.participants || []).map(t => t.id).filter(u => u !== b.user?.id);
    if (m.length === 0) {
      throw new Error("No other members in group");
    }
    console.log("[GSTATUS] Scoping to " + m.length + " members");
  } catch (v) {
    return f("❌ Failed to fetch group: " + v.message);
  }
  const n = c.message?.extendedTextMessage?.contextInfo || c.message?.imageMessage?.contextInfo || c.message
    ?.videoMessage?.contextInfo || c.message?.audioMessage?.contextInfo || c.message?.stickerMessage?.contextInfo ||
    c.message?.documentMessage?.contextInfo;
  const o = n?.quotedMessage;
  const p = !!o;
  if (!p && !l) {
    if (e) {
      return f(
        "📢 *GStatus*\n\nTarget a group with `.gstatus [groupJid] [caption]`\nExample: `.gstatus 120363…@g.us Hello`\n\n_Cross‑group status scoping is supported._Reply to media or provide text to post a status scoped to this group.\n\n• `.gstatus [caption]` — scoped text status\n• Reply to image/video/audio/sticker + `.gstatus [caption]`\n• `.gstatus [groupJid] [caption]` — target another group\n\n_Visible only to members of the target group._Provide a valid group JID + reply to media or provide text to post a scoped status.\n\n• `.gstatus [groupJid] [caption]` — scoped text status\n_Get group JIDs with `.alljid`_"
        );
    } else {
      return f(
        "📢 *GStatus*\n\nTarget a group with `.gstatus [groupJid] [caption]`\nExample: `.gstatus 120363…@g.us Hello`\n\n_Cross‑group status scoping is supported._Reply to media or provide text to post a status scoped to this group.\n\n• `.gstatus [caption]` — scoped text status\n• Reply to image/video/audio/sticker + `.gstatus [caption]`\n• `.gstatus [groupJid] [caption]` — target another group\n\n_Visible only to members of the target group._Provide a valid group JID + reply to media or provide text to post a scoped status.\n\n• `.gstatus [groupJid] [caption]` — scoped text status\n_Get group JIDs with `.alljid`_"
        );
    }
  }
  await h("⏳");
  if (!p && l) {
    try {
      await b.sendMessage("status@broadcast", {
        text: l,
        backgroundColor: STATUS_BG,
        font: 2,
        statusJidList: m,
        broadcast: true
      });
    } catch (w) {
      await h("❌");
      return f("❌ Failed to post scoped status: " + w.message);
    }
    await h("✅");
    setTimeout(() => b.sendMessage(d, {
      react: {
        text: "",
        key: c.key
      }
    }).catch(() => {}), 3000);
    return f("✅ Scoped status posted successfully.");
  }
  const q = Object.keys(o)[0] || "";
  console.log("[GSTATUS] Quoted type: " + q);
  let r;
  try {
    r = await downloadMediaMessage({
      key: {
        remoteJid: n.participant || d,
        id: n.stanzaId,
        fromMe: false
      },
      message: o
    }, "buffer", {}, {
      logger: b.logger || console,
      reuploadRequest: b.updateMediaMessage
    });
  } catch (x) {
    console.error("[GSTATUS] Download failed:", x.message);
    await h("❌");
    return f("❌ Failed to download quoted media: " + x.message);
  }
  if (!r || r.length === 0) {
    await h("❌");
    return f("❌ Downloaded media buffer is empty.");
  }
  console.log("[GSTATUS] Buffer: " + r.length + " bytes, type: " + q);
  try {
    const y = l || "_Vanguard Md is On Fire 🔥_";
    if (/image/i.test(q)) {
      await b.sendMessage("status@broadcast", {
        image: r,
        caption: y,
        statusJidList: m,
        broadcast: true
      });
    } else if (/video/i.test(q)) {
      await b.sendMessage("status@broadcast", {
        video: r,
        caption: y,
        statusJidList: m,
        broadcast: true
      });
    } else if (/audio/i.test(q)) {
      await b.sendMessage("status@broadcast", {
        audio: r,
        ptt: true,
        statusJidList: m,
        broadcast: true
      });
    } else if (/sticker/i.test(q)) {
      await b.sendMessage("status@broadcast", {
        sticker: r,
        statusJidList: m,
        broadcast: true
      });
    } else if (/document/i.test(q)) {
      await b.sendMessage("status@broadcast", {
        document: r,
        mimetype: o.documentMessage?.mimetype || "application/octet-stream",
        fileName: o.documentMessage?.fileName || "file",
        caption: y,
        statusJidList: m,
        broadcast: true
      });
    } else {
      await h("❌");
      return f("❌ Unsupported media type: `" + q + "`");
    }
  } catch (z) {
    console.error("[GSTATUS] Send failed for " + j + ":", z.message);
    await h("❌");
    return f("❌ Scoped status push failed: " + z.message);
  }
  await h("✅");
  setTimeout(() => b.sendMessage(d, {
    react: {
      text: "",
      key: c.key
    }
  }).catch(() => {}), 3000);
  return f("✅ Scoped status posted successfully.");
};