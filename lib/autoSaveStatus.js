const {
  downloadMediaMessage
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const path = require("path");
const fs = require("fs");
const config = require("../config");
const defaults = require("../defaults");
const {
  get
} = require("./configContext");
const logger = require("./logger");
const RATE_LIMIT_MS = 30000;
const recentlySentStore = new Map();

function getRecentlySentMap() {
  const a = get().baseDir || path.join(__dirname, "..");
  if (!recentlySentStore.has(a)) {
    recentlySentStore.set(a, new Map());
  }
  return recentlySentStore.get(a);
}
const extractBody = b => {
  const c = b.message;
  if (!c) {
    return "";
  }
  return c.conversation || c.extendedTextMessage?.text || c.imageMessage?.caption || c.videoMessage?.caption || c
    .documentMessage?.caption || "";
};
const getMediaType = d => {
  const e = d.message;
  if (!e) {
    return null;
  }
  if (e.imageMessage) {
    return "image";
  }
  if (e.videoMessage) {
    return "video";
  }
  if (e.audioMessage) {
    return "audio";
  }
  if (e.stickerMessage) {
    return "sticker";
  }
  return null;
};
const passesFilter = (f, g, h, i) => {
  const j = f.replace("@s.whatsapp.net", "").replace("@lid", "").replace(/:[0-9]+@/, "").trim();
  switch (h) {
    case "all":
      return true;
    case "contacts":
      return !!g;
    case "group":
      return false;
    case "numbers": {
      if (!i || !i.length) {
        return false;
      }
      return i.some(k => k.replace(/[^0-9]/g, "") === j.replace(/[^0-9]/g, ""));
    }
    default:
      return false;
  }
};
const handleAutoSaveStatus = async (l, m, n) => {
  try {
    const o = config.autoSaveStatus ?? defaults.autoSaveStatus ?? "off";
    const p = config.autoSaveStatusNumbers ?? defaults.autoSaveStatusNumbers ?? [];
    if (!o || o === "off") {
      return;
    }
    const q = m.pushName || null;
    const r = n.replace("@s.whatsapp.net", "").replace("@lid", "").replace(/:[0-9]+@/, "").trim();
    if (!passesFilter(n, q, o, p)) {
      return;
    }
    const s = getRecentlySentMap();
    const t = s.get(r) || 0;
    if (Date.now() - t < RATE_LIMIT_MS) {
      return;
    }
    s.set(r, Date.now());
    const u = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
    const v = config.botName || defaults.botName || "VANGUARD MD";
    const w = getMediaType(m);
    const x = extractBody(m);
    const y = new Date((m.messageTimestamp || Date.now() / 1000) * 1000).toLocaleString("en-GB", {
      timeZone: "Asia/Brunei",
      hour12: true
    });
    const z = "" + v +
      " 🤖*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ *🤖 ┃ 📸 *AUTO SAVED STATUS*\n┃\n┃ 👤 *From:* " + (q ? "*" +
        q + "* " : "") + "+" + r + "\n┃ 🕐 *Time:* " + y + "\n" + (x ? "┃ 💬 *Caption:* " + x + "\n" : "") +
      "╰───────────────━⊷";
    if (!w) {
      if (!x) {
        return;
      }
      await l.sendMessage(u, {
        text: z
      });
      logger.info("📸 AutoSave: text status from " + r);
      return;
    }
    const aa = await downloadMediaMessage(m, "buffer", {}, {
      logger: pino({
        level: "silent"
      })
    });
    if (!aa || !aa.length) {
      return;
    }
    await l.sendMessage(u, {
      text: z
    });
    const ab = {
      [w]: aa
    };
    if (x) {
      ab.caption = x;
    }
    if (w === "audio") {
      ab.ptt = false;
    }
    await l.sendMessage(u, ab);
    logger.info("📸 AutoSave: " + w + " status from " + r + " (" + (aa.length / 1024).toFixed(1) + " KB)");
  } catch (ac) {
    logger.error("📸 AutoSave error: " + ac.message);
  }
};
const handleGroupStatusSave = async (ad, ae, af) => {
  try {
    const ag = config.autoSaveStatus ?? defaults.autoSaveStatus ?? "off";
    if (ag !== "group" && ag !== "all") {
      return;
    }
    const ah = af.replace("@s.whatsapp.net", "").replace("@lid", "").replace(/:[0-9]+@/, "").trim();
    const ai = getRecentlySentMap();
    const aj = ai.get("group_" + ah) || 0;
    if (Date.now() - aj < RATE_LIMIT_MS) {
      return;
    }
    ai.set("group_" + ah, Date.now());
    const ak = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
    const al = config.botName || defaults.botName || "VANGUARD MD";
    const am = new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Brunei",
      hour12: true
    });
    await ad.sendMessage(ak, {
      text: "" + al +
        " 🤖*\n╰───────────────━⊷\n╭───────────────━⊷\n┃ *🤖 ┃ 👥 *GROUP STATUS MENTION*\n┃\n┃ 👤 *From:* +" +
        ah + "\n┃ 🕐 *Time:* " + am + "\n╰───────────────━⊷"
    });
    logger.info("📸 AutoSave: group mention from " + ah);
  } catch (an) {
    logger.error("📸 AutoSave group error: " + an.message);
  }
};
setInterval(() => {
  const ao = Date.now();
  for (const ap of recentlySentStore.values()) {
    for (const [aq, ar] of ap.entries()) {
      if (ao - ar > RATE_LIMIT_MS * 2) {
        ap.delete(aq);
      }
    }
  }
}, 3600000);
module.exports = {
  handleAutoSaveStatus: handleAutoSaveStatus,
  handleGroupStatusSave: handleGroupStatusSave
};