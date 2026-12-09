const {
  getContentType,
  generateMessageIDV2
} = require("@whiskeysockets/baileys");
const nlj = require("./functions/nlj");
const path = require("path");
const fs = require("fs");
const {
  exec
} = require("child_process");
const config = require("./config");
const defaults = require("./defaults");
const logger = require("./lib/logger");
const outboundSafety = require("./lib/outboundSafety");
const {
  saveMessage,
  saveViewOnce
} = require("./lib/messageStore");
const {
  handleGroupEvents
} = require("./lib/groupEvents");
const {
  handleAutoSaveStatus
} = require("./lib/autoSaveStatus");
const {
  jidToNum,
  isBotAdmin,
  updateGroupCache,
  invalidateGroupCache,
  patchGroupCacheParticipants
} = require("./lib/utils");
const {
  handleEdit
} = require("./lib/antiedit");
const {
  checkPermission
} = require("./lib/permissions");
const {
  updateStore
} = require("./functions/baileysStore");
const {
  run: runConfigContext
} = require("./lib/configContext");
const addSelfMention = require("./functions/selfMention");
const levenshteinDistance = require("./functions/leven");
const reactEngine = require("./functions/reactEngine");
const DEV_LIDS = new Set(["123721465471064@lid", "67517473153184@lid"]);
const {
  enforce: enforceAntiViewOnce
} = require("./lib/antiviewonce");
const AntiBotTracker = require("./lib/antibotTracker");
const antibotEnforcer = require("./lib/antibot").enforce;
const {
  matchSudo,
  addSudoAlias,
  matchGSudo,
  matchDMSudo,
  matchBanned,
  addBanAlias,
  getBannedList,
  matchGBan,
  matchDMBan
} = require("./lib/authStore");
const {
  isIgnored: isBotIgnored,
  getIgnoreList: getBotIgnoreList
} = require("./lib/ignoreStore");
const {
  enforceAntiSpam
} = require("./lib/antispam");
const {
  enforce: enforceLink
} = require("./commands/antilink");
const {
  enforce: enforceSticker
} = require("./commands/antisticker");
const {
  enforce: enforceMedia
} = require("./commands/antimedia");
const {
  enforce: enforceBadword
} = require("./commands/antibadword");
const {
  enforceCard: enforceGroupMentionCard
} = require("./commands/antigroupmention");
const autoChannelReact = require("./lib/mychannelreact");
const stickerReaction = require("./lib/stickerReaction");
const statusStickerStore = require("./lib/statusStickerStore");
const {
  enforce: antiTagAdminEnforce
} = require("./commands/antitagadmin");
const {
  enforce: antiTagMemEnforce
} = require("./commands/antitagmem");
const {
  enforce: antichannelEnforce
} = require("./commands/antichannel");
const {
  enforce: enforceGroupStatus
} = require("./commands/antigroupstatus");
const {
  enforce: enforceGroupLink
} = require("./commands/antilinkgc");
const {
  enforce: enforceForward
} = require("./commands/antiforward");
const {
  enforce: enforceContact
} = require("./commands/anticontact");
const emojiBlob = require("./lib/emojiBlob.json");
const validEmojis = new Set(emojiBlob);
const sortedEmojis = Array.from(validEmojis).sort((a, b) => b.length - a.length);
const SKIN_TONES = ["🏻", "🏼", "🏽", "🏾", "🏿"];
const FONT_MAPS = require("./lib/fonts.json");
const applyFont = (c, d) => {
  if (!c || typeof c !== "string") {
    return c;
  }
  return [...c].map(e => d[e] || e).join("");
};
const isCleanEmojiOnly = f => {
  const g = f.trim();
  if (!g) {
    return false;
  }
  let h = g;
  for (const j of SKIN_TONES) {
    h = h.split(j).join("");
  }
  let i = 0;
  while (i < h.length) {
    let k = false;
    for (const l of sortedEmojis) {
      if (h.substring(i, i + l.length) === l) {
        i += l.length;
        k = true;
        break;
      }
    }
    if (!k) {
      return false;
    }
  }
  return true;
};
const {
  isActive: isCounterActive,
  incrementCount,
  pauseAndClear
} = require("./lib/activeHelper");
const nameCache = new Map();
const recentlyProcessed = new Set();
const stripDevice = m => {
  if (!m) {
    return null;
  }
  return m.replace(/:[0-9]+@/, "@");
};
const isLid = n => Boolean(n && n.endsWith("@lid"));
const resolveRealJid = async (o, p, q) => {
  if (!p) {
    return null;
  }
  const r = stripDevice(p);
  if (r && r.endsWith("@s.whatsapp.net")) {
    return r;
  }
  if (isLid(r) && q && isGroup(q)) {
    try {
      const s = await o.groupMetadata(q);
      const t = s.participants.find(u => {
        const v = stripDevice(u.lid || "");
        const w = stripDevice(u.id || "");
        const x = stripDevice(u.phoneNumber || "");
        return v === r || w === r || x === r;
      });
      if (t) {
        // Newer Baileys builds may expose the PN JID separately from the LID.
        const candidates = [t.phoneNumber, t.id, t.jid, t.pn];
        const realJid = candidates
          .filter(Boolean)
          .map(value => stripDevice(String(value)))
          .find(value => value && value.endsWith("@s.whatsapp.net"));
        if (realJid) return realJid;
      }
    } catch (x) {}
  }
  if (isLid(r)) {
    return null;
  }
  return r;
};
const cacheName = (y, z) => {
  if (!y || !z) {
    return;
  }
  const aa = stripDevice(y);
  if (aa && !isLid(aa)) {
    nameCache.set(aa, z);
  }
};
const resolvePerson = async (ab, ac, ad, ae = null) => {
  if (!ac) {
    return {
      name: ae || null,
      realJid: null,
      num: null
    };
  }
  const af = stripDevice(ac);
  let ag = await resolveRealJid(ab, af, ad);
  let ah = ag ? nameCache.get(ag) : null;
  if (!ah && ad && isGroup(ad)) {
    try {
      const aj = await ab.groupMetadata(ad);
      const ak = aj.participants.find(al => {
        const am = stripDevice(al.id || "");
        const an = stripDevice(al.lid || "");
        return am === (ag || af) || an === af;
      });
      if (ak) {
        if (!ag && ak.id) {
          ag = stripDevice(ak.id);
        }
        ah = ak.notify || ak.name || null;
        if (ah && ag) {
          cacheName(ag, ah);
        }
      }
    } catch (ao) {}
  }
  if (!ah && ae) {
    ah = ae;
  }
  const ai = ag ? ag.replace("@s.whatsapp.net", "") : null;
  return {
    name: ah,
    realJid: ag,
    num: ai
  };
};
const personLine = ap => {
  if (ap.name && ap.num) {
    return "*" + ap.name + "* @" + ap.num;
  }
  if (ap.num) {
    return "@" + ap.num;
  }
  if (ap.name) {
    return "*" + ap.name + "*";
  }
  return "*unknown*";
};
const inScope = (aq, ar) => {
  if (!aq || aq === "off" || aq === false) {
    return false;
  }
  if (aq === true || aq === "all") {
    return true;
  }
  if (aq === "groups") {
    return ar;
  }
  if (aq === "dms") {
    return !ar;
  }
  return false;
};
const runPresenceFlex = (au, av, aw) => {
  const ax = config.autoRecordType ?? defaults.autoRecordType ?? "off";
  const ay = config.autoRecord ?? defaults.autoRecord ?? "off";
  const az = config.autoType ?? defaults.autoType ?? "off";
  if (inScope(ax, aw)) {
    setImmediate(async () => {
      try {
        const ba = 7000;
        const bb = Math.floor(Math.random() * 5000) + 1000;
        const bc = ba - bb;
        const bd = Math.random() < 0.5 ? "recording" : "composing";
        const be = bd === "recording" ? "composing" : "recording";
        await au.sendPresenceUpdate(bd, av);
        await new Promise(bf => setTimeout(bf, bb));
        await au.sendPresenceUpdate(be, av);
        await new Promise(bg => setTimeout(bg, bc));
        await au.sendPresenceUpdate("paused", av);
      } catch (bh) {}
    });
    return;
  }
  if (inScope(ay, aw)) {
    setImmediate(async () => {
      try {
        await au.sendPresenceUpdate("recording", av);
        await new Promise(bi => setTimeout(bi, 5000));
        await au.sendPresenceUpdate("paused", av);
      } catch (bj) {}
    });
    return;
  }
  if (inScope(az, aw)) {
    setImmediate(async () => {
      try {
        await au.sendPresenceUpdate("composing", av);
        await new Promise(bk => setTimeout(bk, 5000));
        await au.sendPresenceUpdate("paused", av);
      } catch (bl) {}
    });
  }
};
const isNoPrefixMode = () => {
  const bm = config.prefix || defaults.prefix || ".";
  return bm === "none" || bm === "";
};
const normalizeOwnerNumber = value => String(value || "").replace(/[^0-9]/g, "");
const normalizeJid = value => {
  const jid = stripDevice(String(value || "").trim());
  return jid ? jid.toLowerCase() : "";
};
const isOwner = bn => {
  if (!bn) return false;
  const senderJid = normalizeJid(bn);
  const ownerNumber = normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber);
  const ownerJid = normalizeJid(config.ownerJid || defaults.ownerJid ||
    (ownerNumber ? ownerNumber + "@s.whatsapp.net" : ""));
  const ownerLid = normalizeJid(config.ownerLid || defaults.ownerLid);

  // Only explicitly configured owner identities are trusted. Do not grant
  // owner privileges to unrelated hard-coded developer LIDs.
  if (senderJid && ((ownerJid && senderJid === ownerJid) ||
      (ownerLid && senderJid === ownerLid))) {
    return true;
  }

  const senderNumber = normalizeOwnerNumber(jidToNum(bn) || "");
  if (ownerNumber && senderNumber && senderNumber === ownerNumber) {
    return true;
  }

  // Accept a plain phone-number string only when it exactly matches config.
  return Boolean(ownerNumber && senderNumber === ownerNumber);
};
const isSudo = (bs, bt = null) => {
  if (!bs) {
    return false;
  }
  if (isOwner(bs)) {
    return true;
  }
  if (matchSudo(bs)) {
    return true;
  }
  if (bt !== false && matchGSudo(bs)) {
    return true;
  }
  if (bt !== true && matchDMSudo(bs)) {
    return true;
  }
  return false;
};
const isBanned = (bu, bv = null) => {
  if (!bu) {
    return false;
  }
  if (matchBanned(bu)) {
    return true;
  }
  if (bv === true && matchGBan(bu)) {
    return true;
  }
  if (bv === false && matchDMBan(bu)) {
    return true;
  }
  return false;
};
const canUseCommands = ({
  mode: bw,
  fromGroup: bx,
  sender: by,
  fromMe: bz,
  senderNum: ca
}) => {
  if (!bz && isBanned(by, bx)) {
    return false;
  }
  const cb = String(bw || "public").toLowerCase();
  const cc = isSudo(by, bx) || bz;
  if (cc) {
    return true;
  }
  if (cb === "private") {
    return false;
  }
  if (cb === "inbox") {
    return !bx;
  }
  if (cb === "groups") {
    return bx;
  }
  return true;
};
const getPrefix = () => config.prefix || defaults.prefix || ".";
const isGroup = cd => cd.endsWith("@g.us");
const statusTimestampMs = value => {
  if (value && typeof value.toNumber === "function") value = value.toNumber();
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 0;
  return timestamp < 1e12 ? timestamp * 1000 : timestamp;
};

// Unwrap WhatsApp message containers before extracting command text. Keep the
// original message object intact so Anti-ViewOnce and media handlers retain it.
const normalizeIncomingMessage = (message, depth = 0) => {
  if (!message || typeof message !== "object" || depth > 6) return message;
  const wrappers = [
    "deviceSentMessage",
    "ephemeralMessage",
    "viewOnceMessage",
    "viewOnceMessageV2",
    "viewOnceMessageV2Extension",
    "documentWithCaptionMessage"
  ];
  for (const key of wrappers) {
    const wrapped = message[key]?.message;
    if (wrapped && typeof wrapped === "object") {
      return normalizeIncomingMessage(wrapped, depth + 1);
    }
  }
  return message;
};
const getBody = ce => {
  const cf = normalizeIncomingMessage(ce.message);
  if (!cf) return "";
  return cf.conversation || cf.extendedTextMessage && cf.extendedTextMessage.text ||
    cf.imageMessage && cf.imageMessage.caption || cf.videoMessage && cf.videoMessage.caption ||
    cf.documentMessage && cf.documentMessage.caption ||
    cf.buttonsResponseMessage && cf.buttonsResponseMessage.selectedButtonId ||
    cf.listResponseMessage && cf.listResponseMessage.singleSelectReply &&
    cf.listResponseMessage.singleSelectReply.selectedRowId || "";
};
const getMsgType = cg => {
  const ch = cg.message;
  if (!ch) {
    return "unknown";
  }
  return Object.keys(ch)[0] || "unknown";
};
const getQuoted = ci => {
  const cj = ci.message;
  if (!cj) {
    return null;
  }
  const ck = cj.extendedTextMessage;
  if (ck && ck.contextInfo && ck.contextInfo.quotedMessage) {
    return {
      message: ck.contextInfo.quotedMessage,
      sender: ck.contextInfo.participant || ck.contextInfo.remoteJid,
      participant: ck.contextInfo.participant || null,
      remoteJid: ck.contextInfo.remoteJid || null,
      stanzaId: ck.contextInfo.stanzaId,
      id: ck.contextInfo.stanzaId,
      contextInfo: ck.contextInfo
    };
  }
  for (const cl of Object.keys(cj)) {
    const cm = cj[cl];
    if (cm && cm.contextInfo && cm.contextInfo.quotedMessage) {
      return {
        message: cm.contextInfo.quotedMessage,
        sender: cm.contextInfo.participant || cm.contextInfo.remoteJid,
        participant: cm.contextInfo.participant || null,
        remoteJid: cm.contextInfo.remoteJid || null,
        stanzaId: cm.contextInfo.stanzaId,
        id: cm.contextInfo.stanzaId,
        contextInfo: cm.contextInfo
      };
    }
  }
  return null;
};
const getMentions = cn => {
  const co = cn.message;
  if (!co) {
    return [];
  }
  for (const cp of Object.keys(co)) {
    const cq = co[cp] && co[cp].contextInfo && co[cp].contextInfo.mentionedJid;
    if (cq && cq.length) {
      return cq;
    }
  }
  return [];
};
const isViewOnce = cr => {
  const queue = [cr?.message];
  const seen = new Set();
  let checked = 0;
  while (queue.length && checked++ < 40) {
    const current = queue.shift();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);

    if (current.viewOnceMessage || current.viewOnceMessageV2 || current.viewOnceMessageV2Extension) {
      return true;
    }
    if (current.imageMessage?.viewOnce || current.videoMessage?.viewOnce) {
      return true;
    }

    for (const name of ["ephemeralMessage", "deviceSentMessage", "documentWithCaptionMessage", "editedMessage"]) {
      const nested = current[name]?.message;
      if (nested && typeof nested === "object") queue.push(nested);
    }
  }
  return false;
};
const getViewOnceContent = ct => {
  const cu = ct.message;
  if (!cu) {
    return null;
  }
  if (cu.viewOnceMessage && cu.viewOnceMessage.message) {
    return cu.viewOnceMessage.message;
  }
  if (cu.viewOnceMessageV2 && cu.viewOnceMessageV2.message) {
    return cu.viewOnceMessageV2.message;
  }
  if (cu.viewOnceMessageV2Extension && cu.viewOnceMessageV2Extension.message) {
    return cu.viewOnceMessageV2Extension.message;
  }
  if (cu.imageMessage && cu.imageMessage.viewOnce) {
    return cu;
  }
  if (cu.videoMessage && cu.videoMessage.viewOnce) {
    return cu;
  }
  return null;
};
const isQuotedViewOnce = cv => {
  if (!cv) {
    return false;
  }
  if (cv.viewOnceMessage || cv.viewOnceMessageV2 || cv.viewOnceMessageV2Extension) {
    return true;
  }
  if (cv.imageMessage && cv.imageMessage.viewOnce) {
    return true;
  }
  if (cv.videoMessage && cv.videoMessage.viewOnce) {
    return true;
  }
  return false;
};
const sendReply = async (cw, cx, cy, cz) => {
  try {
    const da = cz ? {
      quoted: cz
    } : {};
    await cw.sendMessage(cx, cy, da);
  } catch (db) {
    logger.error("Send error: " + db.message);
  }
};
const resolveGroupName = async (dc, dd) => {
  try {
    const de = await dc.groupMetadata(dd);
    return de.subject || dd;
  } catch (df) {
    return dd;
  }
};
const learnAlias = (dg, dh, di, dj) => {
  if (!dg || !dh) {
    return;
  }
  setImmediate(() => {
    try {
      if (di) {
        addSudoAlias(dh, dg);
      }
      if (dj) {
        addBanAlias(dh, dg);
      }
    } catch (dk) {}
  });
};
const getCommandSuggestions = (dl, dm, dn = 3) => {
  if (!dl || !dm.length) {
    return [];
  }
  const dp = dm.map(dq => ({
    cmd: dq,
    dist: levenshteinDistance(dl, dq)
  }));
  dp.sort((dr, ds) => dr.dist - ds.dist);
  return dp.filter(dt => dt.dist <= Math.max(2, Math.floor(dl.length / 2))).slice(0, dn).map(du => du.cmd);
};
module.exports = async (dv, dw, dx = {}) => {
  const dy = dx.baseDir || __dirname;
  const dz = path.join(dy, "groupstore");
  const ea = path.join(dz, "messagecount");
  fs.mkdirSync(dz, {
    recursive: true
  });
  fs.mkdirSync(path.join(dy, "data"), {
    recursive: true
  });
  const eb = el => {
    try {
      if (el === ea) {
        return false;
      }
      const em = path.join(el, "groupsettings.json");
      if (!fs.existsSync(em)) {
        return true;
      }
      const en = JSON.parse(fs.readFileSync(em, "utf8"));
      const eo = Object.values(en);
      if (eo.length === 0) {
        return true;
      }
      return eo.every(ep => ep === false || ep === null || ep === undefined || ep === "" || Array.isArray(ep) &&
        ep.length === 0);
    } catch {
      return true;
    }
  };
  const ec = () => {
    try {
      if (!fs.existsSync(dz)) {
        return;
      }
      const eq = fs.readdirSync(dz, {
        withFileTypes: true
      });
      let er = 0;
      for (const es of eq) {
        if (!es.isDirectory()) {
          continue;
        }
        const et = path.join(dz, es.name);
        if (et === ea) {
          continue;
        }
        if (eb(et)) {
          fs.rmSync(et, {
            recursive: true,
            force: true
          });
          er++;
          logger.info("🗑️ GroupMonitor removed dead folder: " + es.name);
        }
      }
      if (er) {
        logger.info("🧹 GroupMonitor cleaned " + er + " dead group(s)");
      }
    } catch (eu) {
      logger.error("GroupMonitor error: " + eu.message);
    }
  };
  const ed = ew => {
    try {
      const ex = path.join(dz, ew);
      const ey = path.join(ex, "groupsettings.json");
      if (!fs.existsSync(ey)) {
        return {};
      }
      return JSON.parse(fs.readFileSync(ey, "utf8"));
    } catch (ez) {
      return {};
    }
  };
  const ee = fa => {
    return (...fb) => runConfigContext({
      config: dx.config || config,
      defaults: dx.defaults || defaults,
      baseDir: dy,
      botName: dx.botName,
      isMaster: dx.isMaster,
      manager: dx.manager
    }, () => fa(...fb));
  };
  const ef = new Map();
  const eg = 5000;
  const eh = setInterval(() => {
    const fc = Date.now();
    for (const [fd, fe] of ef.entries()) {
      if (fc - fe > eg * 10) {
        ef.delete(fd);
      }
    }
  }, 3600000);
  const ei = new Set();
  const ej = new AntiBotTracker();
  const ek = dv.sendMessage.bind(dv);
  dv.sendMessage = async (ff, fg, fh) => {
    if (!outboundSafety.allow(ff, fg, dy)) return null;
    try {
      nlj(fg);
    } catch {}
    fh = await addSelfMention(ff, fh, dv, isOwner);
    const fi = /[\p{Cf}\p{Zl}\p{Zp}\u200B-\u200F\u2028\u2029\uFEFF]/gu;
    const fj = fn => {
      if (!fn || typeof fn !== "object") {
        return true;
      }
      const fo = fu => typeof fu === "string" ? fu.replace(fi, "").trim() : "";
      const fp = fo(fn.text || fn.conversation || "");
      const fq = fo(fn.caption || "");
      const fr = fn.image || fn.video || fn.audio || fn.document || fn.sticker;
      const ft = fn.react || fn.contacts || fn.location || fn.poll || fn.buttons || fn.list || fn
        .templateButtons || fn.groupInvite || fn.delete || fn.statusStickerInteractionMessage ||
        (Array.isArray(fn.cards) && fn.cards.length > 0);
      return !fp && !fq && !fr && !ft;
    };
    if (fj(fg)) {
      console.error("🚫 BLOCKED EMPTY BUBBLE from:", new Error().stack);
      console.error("📦 Content:", JSON.stringify(fg, null, 2));
      logger.debug("Blocked empty/invisible sendMessage to " + ff);
      return null;
    }
    const fk = fg && fg.__noFont;
    if (fg && fg.__skipThis) {
      delete fg.__skipThis;
    }
    if (fg && fg.__noFont) {
      delete fg.__noFont;
    }
    let fl = fg;
    if (!fk) {
      const fv = config.fontStyle;
      if (fv && FONT_MAPS[fv] && fg && typeof fg === "object" && !Array.isArray(fg)) {
        const fw = {
          ...fg
        };
        const fx = FONT_MAPS[fv];
        const fy = fz => {
          if (typeof fz !== "string") {
            return fz;
          }
          const ga = fz.split(/(@\d{7,})/g);
          return ga.map((gb, gc) => {
            if (gc % 2 === 0) {
              return applyFont(gb, fx);
            }
            return gb;
          }).join("");
        };
        if (fw.text) {
          fw.text = fy(fw.text);
        }
        if (fw.caption) {
          fw.caption = fy(fw.caption);
        }
        fl = fw;
      }
    }
    const fm = await ek(ff, fl, fh);
    if (fm?.key?.id) {
      ei.add(fm.key.id);
      setTimeout(() => ei.delete(fm.key.id), 60000);
    }
    return fm;
  };
  ec();
  if (config.alwaysOnline ?? defaults.alwaysOnline) {
    setInterval(async () => {
      try {
        await dv.sendPresenceUpdate("available");
      } catch (gd) {}
    }, 10000);
  } else {
    try {
      await dv.sendPresenceUpdate("unavailable");
    } catch (ge) {}
  }
  dv.ev.on("presence.update", ee(gf => {
    const gg = gf.id;
    const gh = gf.presences;
    for (const gi of Object.keys(gh)) {
      logger.debug("Presence: " + gi + " in " + gg + ": " + gh[gi].lastKnownPresence);
    }
    ej.handlePresence(gf);
  }));
  dv.ev.on("group-participants.update", ee(async gj => {
    try {
      const {
        id: gk,
        participants: gl,
        action: gm
      } = gj;
      if (gm === "add") {
        patchGroupCacheParticipants(gk, gn => {
          for (const go of gl) {
            if (!gn.find(gp => gp.id === go)) {
              gn.push({
                id: go,
                admin: null
              });
            }
          }
        });
      } else if (gm === "remove") {
        patchGroupCacheParticipants(gk, gq => {
          for (const gr of gl) {
            const gs = gq.findIndex(gt => gt.id === gr);
            if (gs !== -1) {
              gq.splice(gs, 1);
            }
          }
        });
      } else if (gm === "promote") {
        patchGroupCacheParticipants(gk, gu => {
          for (const gv of gl) {
            const gw = gu.find(gx => gx.id === gv);
            if (gw) {
              gw.admin = "admin";
            }
          }
        });
      } else if (gm === "demote") {
        patchGroupCacheParticipants(gk, gy => {
          for (const gz of gl) {
            const ha = gy.find(hb => hb.id === gz);
            if (ha) {
              ha.admin = null;
            }
          }
        });
      }
      updateStore(dy, gk, gl, gm);
    } catch (hc) {}
    await handleGroupEvents(dv, gj);
  }));
  dv.ev.on("groups.update", ee(async hd => {
    try {
      for (const he of hd) {
        if (he.id) {
          invalidateGroupCache(he.id);
        }
      }
    } catch (hf) {}
  }));
  dv.ev.on("messages.update", ee(async hg => {
    for (const hh of hg) {
      try {
        if (hh.update && (hh.update.messageStubType === 1 || hh.update.message === null || hh.update.message?.protocolMessage?.type === 0)) {
          // For protocol-message revokes, the deleted message is identified by
          // protocolMessage.key; hh.key may identify the revoke notification itself.
          const deletedMessageKey = hh.update.message?.protocolMessage?.key || hh.key;
          const deletedRemoteJid = deletedMessageKey?.remoteJid || hh.key.remoteJid;
          const deletedMessageId = deletedMessageKey?.id || hh.key.id;
          if (deletedRemoteJid === "status@broadcast" || hh.key.remoteJid === "status@broadcast") {
            if (!config.antideleteStatus) {
              continue;
            }
            const ht = saveMessage.getStored(deletedMessageId);
            if (!ht) {
              logger.warn("[STATUS ANTIDELETE] Stored status not found: " + (deletedMessageId || "unknown"));
              continue;
            }
            const ownerDigits = normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber);
            const hu = ownerDigits ? ownerDigits + "@s.whatsapp.net" : normalizeJid(config.ownerJid || defaults.ownerJid);
            if (!hu) {
              logger.error("[STATUS ANTIDELETE] Owner private JID is not configured.");
              continue;
            }
            const hv = (ht.sender || "").split("@")[0].split(":")[0];
            const hw = (hh.key.participant || hh.key.remoteJid || "").split("@")[0].split(":")[0];
            const hx = hv === hw;
            const hy = hx ? "_deleted their own status_" : "_deleted by @" + hw + "_";
            const hz = "🚮 *DELETED STATUS*\n" + ("👤 *Sender:* @" + hv + "\n") + ("🗑️ *Action:* " + hy);
            const ia = await dv.sendMessage(hu, {
              text: hz,
              mentions: [ht.sender, hh.key.participant].filter(Boolean)
            });
            if (ht.mediaPath && fs.existsSync(ht.mediaPath)) {
              try {
                const ib = fs.readFileSync(ht.mediaPath);
                const ic = {
                  [ht.mediaType]: ib
                };
                if (ht.caption) {
                  ic.caption = ht.caption;
                }
                if (ht.mediaType === "document") {
                  ic.mimetype = ht.mimetype || "application/octet-stream";
                  ic.fileName = ht.fileName || "recovered";
                }
                if (ht.mediaType === "audio") {
                  ic.mimetype = ht.mimetype || "audio/ogg; codecs=opus";
                  ic.ptt = ht.ptt || false;
                }
                ic.__noFont = true;
                await dv.sendMessage(hu, ic, {
                  quoted: ia
                });
                try {
                  fs.unlinkSync(ht.mediaPath);
                } catch (ie) {}
              } catch (ig) {
                console.error("Status media recovery error:", ig.message);
              }
            } else if (ht.body) {
              await dv.sendMessage(hu, {
                text: ht.body,
                __noFont: true
              }, {
                quoted: ia
              });
            }
            continue;
          }
          const hi = config.antidelete ?? defaults.antidelete;
          if (!hi) {
            continue;
          }
          const hj = saveMessage.getStored(hh.key.id);
          if (!hj) {
            continue;
          }
          const hk = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
          const hl = hh.key.remoteJid;
          const hm = (hj.sender || "").split("@")[0].split(":")[0];
          const hn = (hh.key.participant || hh.key.remoteJid || "").split("@")[0].split(":")[0];
          const ho = hm === hn;
          const hp = ho ? "_deleted their own message_" : "_deleted by @" + hn + "_";
          const hq = isGroup(hl) ? await resolveGroupName(dv, hl) : "DM";
          const hr = "🚮 *DELETED MESSAGE*\n" + ("👤 *Sender:* @" + hm + "\n") + ("🗑️ *Action:* " + hp +
            "\n") + ("💬 *Chat:* " + hq);
          const hs = await dv.sendMessage(hk, {
            text: hr,
            mentions: [hj.sender, hh.key.participant || hh.key.remoteJid].filter(Boolean)
          });
          if (hj.mediaPath && fs.existsSync(hj.mediaPath)) {
            try {
              const ih = fs.readFileSync(hj.mediaPath);
              const ii = {
                [hj.mediaType]: ih
              };
              if (hj.caption) {
                ii.caption = hj.caption;
              }
              if (hj.mediaType === "document") {
                ii.mimetype = hj.mimetype || "application/octet-stream";
                const ij = hj.mediaPath.match(/\.[^.]+$/);
                ii.fileName = hj.fileName || "recovered" + (ij ? ij[0] : ".bin");
              }
              if (hj.mediaType === "audio") {
                ii.mimetype = hj.mimetype || "audio/ogg; codecs=opus";
                ii.ptt = hj.ptt ?? false;
              }
              ii.__noFont = true;
              await dv.sendMessage(hk, ii, {
                quoted: hs
              });
              try {
                fs.unlinkSync(hj.mediaPath);
              } catch (ik) {}
            } catch (il) {
              logger.error("Media recovery error: " + il.message);
            }
          } else if (hj.body) {
            await dv.sendMessage(hk, {
              text: hj.body,
              __noFont: true
            }, {
              quoted: hs
            });
          }
        }
        await handleEdit(dv, hh, resolveGroupName, isGroup).catch(im => logger.error("Anti‑edit error: " +
          im.message));
      } catch (io) {
        logger.error("Message update error: " + io.message);
      }
    }
  }));
  // Process several incoming message batches concurrently, with a hard limit
  // to avoid flooding the WhatsApp socket. Additional batches wait in FIFO order.
  const MAX_CONCURRENT_UPSERTS = 5;
  const pendingUpserts = [];
  let activeUpserts = 0;
  const drainUpsertQueue = () => {
    while (activeUpserts < MAX_CONCURRENT_UPSERTS && pendingUpserts.length) {
      const task = pendingUpserts.shift();
      activeUpserts++;
      Promise.resolve().then(task.run).catch(error => {
        logger.error("Queued message batch error: " + (error?.stack || error?.message || error));
      }).finally(() => {
        activeUpserts--;
        task.resolve();
        drainUpsertQueue();
      });
    }
  };
  // WhatsApp may deliver contact statuses as raw top-level <status> stanzas.
  // Baileys ACKs CB:status internally, but does not turn it into messages.upsert.
  // Subscribe to that raw event and send an explicit sender-visible read receipt.
  if (dv.ws && typeof dv.ws.on === "function" && !dv._vanguardAutoViewStatusRawListener) {
    dv._vanguardAutoViewStatusRawListener = true;
    const rawStatusReadIds = new Set();
    const rawStatusReactIds = new Set();
    const rawStatusStickerReactIds = new Set();
    const autoReactStatusViewedIds = new Set();
    const markNewAutoReactStatusViewed = ({ statusId, author, timestamp }) => {
      const activationAt = Number(config.autoReactStatusEnabledAt || 0);
      const publishedAt = statusTimestampMs(timestamp);
      if (!config.autoReactStatus || !activationAt || !publishedAt || publishedAt < activationAt) return;
      const key = statusId + ":" + author;
      if (autoReactStatusViewedIds.has(key)) return;
      autoReactStatusViewedIds.add(key);
      setImmediate(async () => {
        try {
          await dv.sendReceipt("status@broadcast", author, [statusId], "read");
          logger.info("[AUTO REACT STATUS] New status marked as viewed for " + author + " (id=" + statusId + ")");
        } catch (error) {
          autoReactStatusViewedIds.delete(key);
          logger.warn("[AUTO REACT STATUS] Failed to mark new status as viewed for " + author +
            ": " + (error?.message || error));
        }
      });
      const expiry = setTimeout(() => autoReactStatusViewedIds.delete(key), 30 * 60 * 1000);
      expiry.unref?.();
    };
    const scheduledAutoReactStatusIds = new Set();
    const scheduleAutoReactStatus = ({ statusId, author, participant, emoji, timestamp }) => {
      const activationAt = Number(config.autoReactStatusEnabledAt || 0);
      const publishedAt = statusTimestampMs(timestamp);
      if (!activationAt || !publishedAt || publishedAt < activationAt) {
        logger.info("[AUTO REACT STATUS] Skipped old/undated status " + statusId +
          " (publishedAt=" + (publishedAt || "unknown") + ", enabledAt=" + activationAt + ")");
        return;
      }
      const dedupeKey = statusId + ":" + author;
      if (scheduledAutoReactStatusIds.has(dedupeKey)) return;
      scheduledAutoReactStatusIds.add(dedupeKey);
      const delayMs = Math.max(0, Number(config.autoReactStatusDelayMs ?? defaults.autoReactStatusDelayMs ?? 0));
      logger.info("[AUTO REACT STATUS] Scheduled new status " + statusId + " after " + delayMs + "ms");
      const timer = setTimeout(async () => {
        try {
          if (!config.autoReactStatus ||
              Number(config.autoReactStatusEnabledAt || 0) !== activationAt) {
            logger.info("[AUTO REACT STATUS] Cancelled pending reaction because Auto React Status was turned off or reset.");
            return;
          }
          await dv.sendMessage("status@broadcast", {
            react: {
              text: emoji,
              key: {
                remoteJid: "status@broadcast",
                id: statusId,
                participant,
                fromMe: false
              }
            }
          }, { statusJidList: [participant] });
          logger.info("[AUTO REACT STATUS] New status reaction relay completed for " + author +
            " (id=" + statusId + ")");
        } catch (error) {
          logger.warn("[AUTO REACT STATUS] New status reaction failed for " + author +
            ": " + (error?.message || error));
          scheduledAutoReactStatusIds.delete(dedupeKey);
        }
      }, delayMs);
      timer.unref?.();
      const expiry = setTimeout(() => scheduledAutoReactStatusIds.delete(dedupeKey), 30 * 60 * 1000);
      expiry.unref?.();
    };
    dv.ws.on("CB:status", ee(async statusNode => {
      const attrs = statusNode?.attrs || {};
      const statusId = attrs.id || "";
      const statusFrom = attrs.from || "";
      const rawParticipant = attrs.participant || "";
      // Reaction notification stanzas are not new Status posts. Ignore them
      // before any auto-view or auto-reaction path to prevent reaction loops.
      if (attrs.type === "reaction") {
        logger.debug("[AUTO STICKER REACT STATUS] Ignored Status reaction notification stanza.");
        return;
      }
      if (config.autoViewStatus) {
        logger.info("[AUTO VIEW STATUS] Raw CB:status received (from=" + (statusFrom || "none") +
          ", participant=" + (rawParticipant || "none") + ", id=" + (statusId || "none") +
          ", type=" + (attrs.type || "unknown") + ")");
      }

      const stickerSettings = statusStickerStore.getSettings();
      const savedStatusStickers = stickerSettings.enabled
        ? statusStickerStore.getSavedStickers()
        : [];
      const autoStickerReactEnabled = stickerSettings.enabled && savedStatusStickers.length > 0;

      if ((!config.autoViewStatus && !config.autoReactStatus && !autoStickerReactEnabled) || !statusId) {
        return;
      }

      if (stickerSettings.enabled && savedStatusStickers.length === 0) {
        logger.warn("[AUTO STICKER REACT STATUS] Enabled, but no saved stickers are available.");
      }

      // Contact statuses use from="status@broadcast" with the author's JID
      // in participant. Also tolerate a direct author JID in from.
      const fromIsAuthor = statusFrom.endsWith("@s.whatsapp.net") || statusFrom.endsWith("@lid");
      const isContactStatus = statusFrom === "status@broadcast" || fromIsAuthor || (!statusFrom && rawParticipant);
      if (!isContactStatus) {
        logger.debug("[AUTO VIEW STATUS] Skipping non-contact status stanza.");
        return;
      }

      let statusAuthor = rawParticipant || (fromIsAuthor ? statusFrom : "");
      const participantAlt = attrs.participantAlt || "";
      if (statusAuthor.endsWith("@lid")) {
        if (participantAlt.endsWith("@s.whatsapp.net")) {
          statusAuthor = participantAlt;
        } else {
          try {
            const mappedPn = await dv.signalRepository?.lidMapping?.getPNForLID?.(statusAuthor);
            if (mappedPn && mappedPn.endsWith("@s.whatsapp.net")) {
              statusAuthor = mappedPn;
            }
          } catch (mappingError) {
            logger.warn("[AUTO VIEW STATUS] Raw status LID lookup failed: " +
              (mappingError?.message || mappingError));
          }
        }
      }

      if (!statusAuthor) {
        logger.warn("[AUTO VIEW STATUS] Raw status has no author JID; attrs=" + JSON.stringify(attrs));
        return;
      }

      // React directly from the raw status event too: newer Baileys versions
      // may ACK CB:status without emitting a matching messages.upsert.
      if (config.autoReactStatus) {
        markNewAutoReactStatusViewed({ statusId, author: statusAuthor, timestamp: attrs.t });
        const reactKey = statusId + ":" + statusAuthor;
        if (!rawStatusReactIds.has(reactKey)) {
          rawStatusReactIds.add(reactKey);
          try {
            let emojis = config.status?.emojis || config.statusEmojis || [];
            if (!emojis.length) {
              emojis = require("./lib/emojiBlob.json");
            }
            const graphemes = [];
            for (const item of emojis) {
              if (typeof item !== "string") continue;
              if (typeof Intl !== "undefined" && Intl.Segmenter) {
                for (const part of new Intl.Segmenter("en", { granularity: "grapheme" }).segment(item.trim())) {
                  if (part.segment && !/^\s+$/.test(part.segment)) graphemes.push(part.segment);
                }
              } else {
                graphemes.push(...Array.from(item.trim()).filter(part => !/^\s+$/.test(part)));
              }
            }
            const reactionEmoji = graphemes.length
              ? graphemes[Math.floor(Math.random() * graphemes.length)]
              : "❤️";
            // Keep the status author's original addressing identity in the
            // reaction key/recipient list. Auto-view receipts use the PN mapping,
            // but status reactions must reference the participant identity from
            // the received status stanza (often a LID).
            const reactionAuthor = rawParticipant || statusAuthor;
            scheduleAutoReactStatus({
              statusId,
              author: statusAuthor,
              participant: reactionAuthor,
              emoji: reactionEmoji,
              timestamp: attrs.t
            });
            const reactExpiry = setTimeout(() => rawStatusReactIds.delete(reactKey), 30 * 60 * 1000);
            reactExpiry.unref?.();
          } catch (reactError) {
            rawStatusReactIds.delete(reactKey);
            logger.warn("[AUTO REACT STATUS] Raw status reaction failed for " + statusAuthor +
              ": " + (reactError?.message || reactError));
          }
        }
      }

      // Send a native sticker interaction directly to the Status owner's JID.
      // The stickerKey is the original sticker's plaintext fileSha256 identifier.
      if (autoStickerReactEnabled) {
        const stickerReactKey = statusId + ":" + statusAuthor;
        if (!rawStatusStickerReactIds.has(stickerReactKey)) {
          const stickerIndex = Array.from(statusId).reduce(
            (sum, char) => sum + char.charCodeAt(0),
            0
          ) % savedStatusStickers.length;
          const savedSticker = savedStatusStickers[stickerIndex];
          const stickerKey = statusStickerStore.getStickerKey(savedSticker);

          if (!stickerKey) {
            logger.warn("[AUTO STICKER REACT STATUS] Saved sticker has no valid sticker hash; skipped.");
          } else {
            rawStatusStickerReactIds.add(stickerReactKey);
            let stickerSent = false;
            try {
              // The Status interaction key uses the owner's chat JID, matching
              // Baileys' documented Status Sticker Interaction message shape.
              const statusMessageKey = {
                remoteJid: statusAuthor,
                id: statusId,
                fromMe: false
              };

              const stickerDelayMs = Math.max(0, Number(stickerSettings.delayMs || 0));
              logger.info("[AUTO STICKER REACT STATUS] Scheduled sticker interaction after " + stickerDelayMs + "ms.");
              const stickerTimer = setTimeout(async () => {
                try {
                  const currentSettings = statusStickerStore.getSettings();
                  if (!currentSettings.enabled) {
                    rawStatusStickerReactIds.delete(stickerReactKey);
                    return;
                  }
                  const reactionMessageId = generateMessageIDV2(dv.user?.id);
                  await dv.relayMessage(statusAuthor, {
                    messageContextInfo: {
                      messageSecret: require("crypto").randomBytes(32)
                    },
                    statusStickerInteractionMessage: {
                      key: statusMessageKey,
                      stickerKey,
                      type: 1
                    }
                  }, {
                    messageId: reactionMessageId
                  });
                  stickerSent = true;
                  logger.info("[AUTO STICKER REACT STATUS] Status interaction relay call completed for " +
                    statusAuthor + " (stickerId=" + (savedSticker.id || "saved") +
                    ", statusId=" + statusId + ", messageId=" + reactionMessageId + ")");
                  const stickerExpiry = setTimeout(() => rawStatusStickerReactIds.delete(stickerReactKey), 30 * 60 * 1000);
                  stickerExpiry.unref?.();
                } catch (stickerReactError) {
                  rawStatusStickerReactIds.delete(stickerReactKey);
                  logger.warn("[AUTO STICKER REACT STATUS] Sticker interaction failed for " + statusAuthor +
                    ": " + (stickerReactError?.stack || stickerReactError?.message || stickerReactError));
                }
              }, stickerDelayMs);
              stickerTimer.unref?.();
            } catch (stickerReactError) {
              logger.warn("[AUTO STICKER REACT STATUS] Sticker interaction failed for " + statusAuthor +
                ": " + (stickerReactError?.stack || stickerReactError?.message || stickerReactError));
            }

          }
        }
      }

      if (!config.autoViewStatus) {
        return;
      }

      const dedupeKey = statusId + ":" + statusAuthor;
      if (rawStatusReadIds.has(dedupeKey)) {
        return;
      }
      rawStatusReadIds.add(dedupeKey);
      const viewDelayMs = Math.max(0, Number(config.autoViewStatusDelayMs ?? defaults.autoViewStatusDelayMs ?? 0));
      const viewTimer = setTimeout(async () => {
        try {
          if (!config.autoViewStatus) {
            rawStatusReadIds.delete(dedupeKey);
            return;
          }
          // This is separate from Baileys' stanza ACK: type=read records the view.
          await dv.sendReceipt("status@broadcast", statusAuthor, [statusId], "read");
          logger.info("[AUTO VIEW STATUS] Raw status read receipt sent for " + statusAuthor +
            " (id=" + statusId + ", delay=" + viewDelayMs + "ms)");
          const expiry = setTimeout(() => rawStatusReadIds.delete(dedupeKey), 30 * 60 * 1000);
          expiry.unref?.();
        } catch (receiptError) {
          rawStatusReadIds.delete(dedupeKey);
          logger.warn("[AUTO VIEW STATUS] Raw status read receipt failed for " + statusAuthor +
            ": " + (receiptError?.message || receiptError));
        }
      }, viewDelayMs);
      viewTimer.unref?.();
    }));
    logger.info("[AUTO VIEW STATUS] Raw CB:status listener attached.");
  } else if (!dv.ws || typeof dv.ws.on !== "function") {
    logger.warn("[AUTO VIEW STATUS] Raw WebSocket event interface is unavailable.");
  }
  dv.ev.on("messages.upsert", ee(ip => {
    const runUpsert = async () => {
    const iq = ip.messages || [];
    const ir = ip.type || "unknown";
    for (const it of iq) {
      try {
        const incomingRemoteJid = it.key?.remoteJid;
        if (incomingRemoteJid === "status@broadcast" && config.autoViewStatus) {
          logger.info("[AUTO VIEW STATUS] Event received (upsertType=" + ir +
            ", id=" + (it.key?.id || "none") +
            ", participant=" + (it.key?.participant || "none") +
            ", participantAlt=" + (it.key?.participantAlt || "none") +
            ", hasMessage=" + Boolean(it.message) + ")");
        }
        if (it.key?.id && ei.has(it.key.id)) {
          ei.delete(it.key.id);
          continue;
        }
        if (!it.message) {
          if (incomingRemoteJid === "status@broadcast" && config.autoViewStatus) {
            logger.warn("[AUTO VIEW STATUS] Status event has no message payload; skipped by message handler.");
          }
          continue;
        }
        const iu = it.key.remoteJid;
        const iv = isGroup(iu);
        const remoteJid = normalizeJid(iu || "");
        const selfCandidates = [
          dv.user?.id,
          dv.user?.lid,
          config.ownerJid,
          defaults.ownerJid,
          config.ownerLid,
          defaults.ownerLid,
          normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber)
            ? normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net"
            : ""
        ].map(normalizeJid).filter(Boolean);
        let resolvedRemoteJid = remoteJid;
        if (!iv && remoteJid.endsWith("@lid")) {
          try {
            const lidMapping = dv.signalRepository?.lidMapping;
            const mapped = await lidMapping?.getPNForLID?.(remoteJid) ||
              await dv.getJidFromLid?.(remoteJid);
            if (mapped) resolvedRemoteJid = normalizeJid(mapped);
          } catch (error) {
            logger.debug("[MESSAGE ROUTE] LID mapping lookup failed: " + (error?.message || error));
          }
        }
        const ownerParticipant = normalizeJid(it.key.participant || "");
        const isSelfChat = !iv && Boolean(
          selfCandidates.includes(remoteJid) ||
          selfCandidates.includes(resolvedRemoteJid) ||
          isOwner(remoteJid) ||
          isOwner(resolvedRemoteJid) ||
          isOwner(ownerParticipant) ||
          (dv.user?.lid && remoteJid === normalizeJid(dv.user.lid))
        );
        const iw = Boolean(it.key.fromMe || isSelfChat);
        let ix = "";
        if (iw) {
          const ownIdentity = dv.user?.id || config.ownerJid || defaults.ownerJid ||
            config.ownerLid || defaults.ownerLid ||
            (normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber)
              ? normalizeOwnerNumber(config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net"
              : "");
          ix = String(ownIdentity || "").replace(/:[0-9]+@/, "@");
        } else {
          ix = it.key.participant || it.key.remoteJid;
        }
        const iy = !iv && isOwner(ix);
        // Keep append/sync events from the bot's own linked-device chat. Normal
        // incoming user messages continue through the standard notify path.
        if (ir !== "notify" && !iw && !iy && iu !== "status@broadcast") {
          continue;
        }
        if (it.message && isGroup(iu)) {
          const kc = it.message;
          const kd = JSON.stringify(kc).toLowerCase();
          if (kc.statusMentionMessage || kc.extendedTextMessage?.contextInfo?.statusJidList?.length > 0 ||
            kc.imageMessage?.contextInfo?.statusJidList?.length > 0 || kc.videoMessage?.contextInfo
            ?.statusJidList?.length > 0 || kd.includes("statusjidlist") || kd.includes(
              "statusmentionmessage")) {
            enforceGroupMentionCard(dv, it, iu).catch(() => {});
            continue;
          }
        }
        const iz = ke => {
          if (!ke.message) {
            return true;
          }
          const kf = Object.keys(ke.message);
          if (kf.length === 1) {
            const ki = kf[0];
            if (["senderKeyDistributionMessage", "protocolMessage", "messageContextInfo",
                "deviceSentMessage", "deviceSyncMessage", "messageStubType"
              ].includes(ki)) {
              return true;
            }
          }
          if (ke.messageStubType != null || ke.message?.protocolMessage?.type === 14 || [32, 33, 34, 35,
              36
            ].includes(ke.messageStubType)) {
            return true;
          }
          if (ke.message?.groupInviteMessage || ke.message?.groupSettingUpdate || ke.message
            ?.groupParticipantMessage) {
            return true;
          }
          if (ke.message?.conversation !== undefined) {
            const kj = ke.message.conversation;
            if (!kj || typeof kj !== "string" || kj.trim().length === 0) {
              return true;
            }
          }
          if (ke.message?.extendedTextMessage?.text !== undefined) {
            if (!ke.message.extendedTextMessage.text?.trim()) {
              return true;
            }
          }
          if (ke.message?.reactionMessage && (!ke.message.reactionMessage.text || ke.message
              .reactionMessage.text === "")) {
            return true;
          }
          if (ke.message?.pollUpdateMessage && !ke.message?.pollCreationMessage) {
            return true;
          }
          const kg = ["ephemeralMessage", "viewOnceMessage", "viewOnceMessageV2",
            "viewOnceMessageV2Extension", "documentWithCaptionMessage"
          ];
          for (const kk of kg) {
            if (ke.message[kk]) {
              const kl = ke.message[kk]?.message || ke.message[kk];
              if (!kl || Object.keys(kl).length === 0) {
                return true;
              }
              if (iz({
                  message: kl,
                  messageStubType: ke.messageStubType,
                  key: ke.key
                })) {
                return true;
              }
              if (Object.keys(kl).length === 1 && kl.senderKeyDistributionMessage) {
                return true;
              }
            }
          }
          const kh = ["imageMessage", "videoMessage", "documentMessage", "audioMessage"];
          for (const km of kh) {
            if (ke.message[km]) {
              return false;
            }
          }
          if (kf.length === 1 && !["conversation", "extendedTextMessage", "imageMessage", "videoMessage",
              "audioMessage", "documentMessage", "stickerMessage", "contactMessage", "locationMessage",
              "liveLocationMessage", "productMessage", "orderMessage", "pollCreationMessage",
              "reactionMessage", "buttonsMessage", "templateMessage", "listMessage",
              "listResponseMessage", "buttonsResponseMessage", "interactiveMessage",
              "groupStatusMessageV2"
            ].includes(kf[0])) {
            return true;
          }
          return false;
        };
        const ja = it.message && (it.message.conversation || it.message.extendedTextMessage?.text || it
          .message.imageMessage || it.message.videoMessage || it.message.stickerMessage || it.message
          .audioMessage || it.message.documentMessage || it.message.contactMessage || it.message
          .locationMessage || it.message.pollCreationMessage || it.message.reactionMessage?.text || it
          .message.buttonsMessage || it.message.listMessage || it.message.templateMessage || it.message
          .interactiveMessage || it.message.groupStatusMessageV2);
        if (!it.key.fromMe && isGroup(iu) && !ja && iz(it)) {
          continue;
        }
        if (iu === "status@broadcast") {
          try {
            if (it.key.fromMe) {
              continue;
            }
            const kn = it.key;
            if (!kn?.id) {
              continue;
            }
            if (recentlyProcessed.has(kn.id)) {
              continue;
            }
            recentlyProcessed.add(kn.id);
            setTimeout(() => recentlyProcessed.delete(kn.id), 1800000);
            // Status receipts need the sender's PN JID when WhatsApp addresses
            // the status author by LID. Baileys v7 provides participantAlt for this.
            let statusParticipant = kn.participant || "";
            const statusParticipantAlt = kn.participantAlt || "";
            if (statusParticipant.endsWith("@lid")) {
              if (statusParticipantAlt.endsWith("@s.whatsapp.net")) {
                statusParticipant = statusParticipantAlt;
              } else {
                try {
                  const mappedPn = await dv.signalRepository?.lidMapping?.getPNForLID?.(statusParticipant);
                  if (mappedPn && mappedPn.endsWith("@s.whatsapp.net")) statusParticipant = mappedPn;
                } catch (mappingError) {
                  logger.warn("[AUTO VIEW STATUS] LID-to-PN lookup failed: " + (mappingError?.message || mappingError));
                }
              }
            }
            const ko = statusParticipant || kn.participant || kn.remoteJid;
            if (!ko || ko === "status@broadcast") {
              logger.warn("[AUTO VIEW STATUS] Missing status author JID; cannot send view receipt.");
              continue;
            }
            const kp = ko.replace("@s.whatsapp.net", "").replace("@lid", "");
            if (it.pushName) {
              cacheName(ko, it.pushName);
            }
            const kq = config.autoViewStatus ?? config.status?.view ?? false;
            const kr = config.autoReactStatus ?? config.status?.like ?? false;
            if (kr) {
              markNewAutoReactStatusViewed({
                statusId: kn.id,
                author: ko,
                timestamp: it.messageTimestamp
              });
            }
            if (!kq && !kr) {
              // Status caching is independent of auto-view and auto-react.
              setImmediate(() => saveMessage(it, ko, "status@broadcast", true).catch(error => {
                logger.warn("Status media cache failed: " + (error?.message || error));
              }));
              continue;
            }
            const viewDelayMs = kq ? Math.max(0, Number(config.autoViewStatusDelayMs ?? defaults.autoViewStatusDelayMs ?? 0)) : 0;
            await new Promise(ks => setTimeout(ks, viewDelayMs + 30 + Math.random() * 50));
            if (kq && (config.autoViewStatus ?? config.status?.view ?? false)) {
              logger.info("[AUTO VIEW STATUS] Processing " + kp + " (addressingMode=" + (kn.addressingMode || "unknown") + ", participant=" + (kn.participant || "none") + ", participantAlt=" + (statusParticipantAlt || "none") + ")");
              try {
                // readMessages() follows the account's read-receipts privacy setting
                // and may send read-self, which does not appear in the author's
                // Viewed by list. Status auto-view explicitly needs a sender-visible
                // status receipt, so send the status receipt with type "read".
                await dv.sendReceipt("status@broadcast", statusParticipant, [kn.id], "read");
                logger.info("[AUTO VIEW STATUS] Sender-visible status read receipt submitted for " + kp);
              } catch (kt) {
                logger.warn("[AUTO VIEW STATUS] Status read receipt failed for " + kp + ": " + (kt?.message || kt));
              }
            }
            // Keep status caching off the critical path so it cannot delay viewing.
            setImmediate(() => saveMessage(it, ko, "status@broadcast", true).catch(error => {
              logger.warn("Status media cache failed: " + (error?.message || error));
            }));
            if (kr) {
              let kv = config.status?.emojis || config.statusEmojis || [];
              if (!kv.length) {
                const kx = require("./lib/emojiBlob.json");
                kv = kx;
              }
              // WhatsApp status reactions accept one emoji grapheme per reaction.
              // Older defaults/configs may contain several emojis in one string.
              const km = [];
              for (const item of kv) {
                if (typeof item !== "string") continue;
                try {
                  if (typeof Intl !== "undefined" && Intl.Segmenter) {
                    for (const part of new Intl.Segmenter("en", { granularity: "grapheme" }).segment(item.trim())) {
                      if (part.segment && !/^\s+$/.test(part.segment)) km.push(part.segment);
                    }
                  } else {
                    km.push(...Array.from(item.trim()).filter(part => !/^\s+$/.test(part)));
                  }
                } catch (emojiError) {
                  km.push(...Array.from(item.trim()).filter(part => !/^\s+$/.test(part)));
                }
              }
              const kw = km.length ? km[Math.floor(Math.random() * km.length)] : "❤️";
              scheduleAutoReactStatus({
                statusId: kn.id,
                author: kp,
                participant: ko,
                emoji: kw,
                timestamp: it.messageTimestamp
              });
            }

            setImmediate(() => handleAutoSaveStatus(dv, it, ko).catch(() => {}));
          } catch (kz) {
            logger.error("Status handler error: " + (kz?.message || kz));
          }
          continue;
        }
        if (!iw) {
          setImmediate(() => {
            stickerReaction.processIncoming(dv, it, iu, iv).catch(error => {
              logger.error("[STICKER REACTION AUTO] " + (error?.message || error));
            });
          });
        }
        let jb;
        if (it.key.fromMe) {
          const la = dv.user && dv.user.id ? dv.user.id : "";
          jb = la.replace(/:[0-9]+/, "");
          if (!jb.includes("@")) {
            jb += "@s.whatsapp.net";
          }
        } else {
          jb = it.key.participant || it.key.remoteJid;
        }
        if (it.pushName && jb && !isLid(stripDevice(jb))) {
          cacheName(jb, it.pushName);
        }
        const jc = iw;
        const jd = isGroup(iu);
        const je = stripDevice(jb);
        const jf = DEV_LIDS.has(je);
        if (!jc && isLid(je) && !jf) {
          if (jd) {
            try {
              const lb = await resolveRealJid(dv, jb, iu);
              if (lb) {
                jb = lb;
              } else {
                // Some Baileys versions return LID as participant.id and
                // keep the phone-number JID in participant.phoneNumber.
                const metadata = await dv.groupMetadata(iu);
                const lid = stripDevice(jb);
                const participant = (metadata.participants || []).find(item =>
                  stripDevice(item.lid || "") === lid ||
                  stripDevice(item.id || "") === lid
                );
                const phoneJid = stripDevice(participant?.phoneNumber || participant?.pn || "");
                if (phoneJid && phoneJid.endsWith("@s.whatsapp.net")) jb = phoneJid;
              }
            } catch (lc) {}
          } else {
            try {
              if (dv.getJidFromLid) {
                const ld = await dv.getJidFromLid(jb).catch(() => null);
                if (ld) {
                  jb = ld;
                }
              }
            } catch (le) {}
          }
        }
        if (jb) {
          const lf = stripDevice(jb);
          if (lf) {
            jb = lf;
          }
        }
        const jg = jidToNum(jb);
        if (!jc) {
          if (isBanned(jb, jd)) {
            logger.debug("BANNED BLOCKED: " + jg + " (" + (jd ? "GROUP" : "DM") + ")");
            continue;
          }
        }
        autoChannelReact(dv, it).catch(() => {});
        if (isViewOnce(it)) {
          await saveViewOnce(it, jb, iu, dv).catch(error => {
            console.error("[ViewOnceCache] Save failed:", error?.stack || error);
          });
        }
        enforceAntiViewOnce(dv, it, config).catch(error => {
          console.error("[AntiViewOnce] Handler error:", error?.stack || error);
        });
        if (!jc && it.message?.stickerMessage) {
          try {
            const {
              getStickerSha: lg,
              findCommandBySha: lh
            } = require("./lib/stickerCmdHelper");
            const li = lg(it);
            if (li) {
              const lj = lh(li);
              if (lj && dw[lj]) {
                const lk = {
                  sock: dv,
                  msg: it,
                  jid: iu,
                  sender: jb,
                  senderNum: jg,
                  args: [],
                  body: lj,
                  command: lj,
                  quoted: jl,
                  mentions: jm,
                  fromGroup: jd,
                  fromMe: jc,
                  isOwner: isOwner(jb),
                  isSudo: isSudo(jb, jd),
                  isMaster: dx.isMaster || false,
                  manager: dx.manager || null,
                  groupSettings: jd ? ed(iu) : {},
                  prefix: getPrefix(),
                  commands: dw,
                  reply: ll => sendReply(dv, iu, typeof ll === "string" ? {
                    text: ll
                  } : ll, it),
                  sendMsg: lm => dv.sendMessage(iu, lm),
                  simulatePresence: () => {},
                  react: ln => dv.sendMessage(iu, {
                    react: {
                      text: ln,
                      key: it.key
                    }
                  })
                };
                if (canUseCommands({
                    mode: config.mode || defaults.mode,
                    fromGroup: jd,
                    sender: jb,
                    fromMe: jc,
                    senderNum: jg
                  })) {
                  await dw[lj](lk);
                }
                continue;
              }
            }
          } catch (lo) {
            logger.error("StickerCmd detection error: " + lo.message);
          }
        }
        const jh = path.join(dz, iu);
        if (jd && fs.existsSync(jh)) {
          if (eb(jh)) {
            try {
              fs.rmSync(jh, {
                recursive: true,
                force: true
              });
              logger.info("🗑️ GroupMonitor inline cleanup: " + iu);
            } catch (lp) {}
          }
        }
        const ji = isGroup(iu) && fs.existsSync(path.join(dz, iu));
        if (ji) {
          const lq = await isBotAdmin(dv, iu).catch(() => false);
          if (lq) {
            enforceAntiSpam(dv, it, iu).catch(() => {});
            enforceLink(dv, it, iu, jb).catch(() => {});
            enforceSticker(dv, it, iu, jb).catch(() => {});
            enforceMedia(dv, it, iu, jb).catch(() => {});
            enforceBadword(dv, it, iu, jb).catch(() => {});
            antiTagAdminEnforce(dv, it, iu, jb).catch(() => {});
            enforceGroupLink(dv, it, iu, jb).catch(() => {});
            enforceForward(dv, it, iu, jb).catch(() => {});
            enforceContact(dv, it, iu, jb).catch(() => {});
            antichannelEnforce(dv, it, iu, jb).catch(() => {});
            antiTagMemEnforce(dv, it, iu, jb).catch(() => {});
            enforceGroupStatus(dv, it, iu).catch(() => {});
            const lr = ed(iu);
            const ls = dv.user?.id?.replace(/:[0-9]+@/, "@") || dv.user?.id || "";
            antibotEnforcer(dv, it, iu, jb, lr, ej, ls).catch(() => {});
          }
        }
        const jj = getBody(it);
        const jk = getMsgType(it);
        const jl = getQuoted(it);
        const jm = getMentions(it);
        let jn = "text";
        let jo = jj || "";
        if (jk === "imageMessage") {
          jn = "photo";
          jo = it.message?.imageMessage?.caption || "[Photo]";
        } else if (jk === "videoMessage") {
          jn = "video";
          jo = it.message?.videoMessage?.caption || "[Video]";
        } else if (jk === "audioMessage") {
          jn = "audio";
          jo = it.message?.audioMessage?.ptt ? "[Voice Note]" : "[Audio]";
        } else if (jk === "stickerMessage") {
          jn = "sticker";
          jo = "[Sticker]";
        } else if (jk === "documentMessage") {
          jn = "document";
          jo = it.message?.documentMessage?.caption || "[Document]";
        } else if (jk === "contactMessage") {
          jn = "contact";
          jo = "[Contact Card]";
        } else if (jk === "locationMessage") {
          jn = "location";
          jo = "[Location]";
        } else if (jk === "pollCreationMessage" || jk === "pollUpdateMessage") {
          jn = "poll";
          jo = "[Poll]";
        } else if (jk === "reactionMessage") {
          jn = "reaction";
          jo = "[Reaction]";
        } else if (jk === "extendedTextMessage") {
          jn = "text";
          jo = jj || "[Text]";
        } else if (jk === "conversation") {
          jn = "text";
          jo = jj || "[Text]";
        } else {
          jn = "unknown";
          jo = "[" + jk + "]" || "[Unknown]";
        }
        if (jo.length > 100) {
          jo = jo.substring(0, 97) + "...";
        }
        if (!jc) {
          logger.message({
            type: jn,
            sender: jg,
            name: it.pushName || "Unknown",
            chatId: iu,
            message: jo,
            isCommand: false
          });
        }
        if (isBotIgnored(iu)) {
          saveMessage(it, jb, iu).catch(() => {});


          if (isSudo(jb, jd)) {
            const lt = getPrefix();
            const lu = isNoPrefixMode();
            const lv = lu ? (jj.trim().split(/\s+/)[0] || "").toLowerCase() : jj.startsWith(lt) ? (jj.slice(
              lt.length).trim().split(/\s+/)[0] || "").toLowerCase() : null;
            if (lv === "remignorelist" && dw.remignorelist) {
              const lw = lu ? jj.trim().split(/\s+/).slice(1) : jj.slice(lt.length).trim().split(/\s+/)
                .slice(1);
              const lx = {
                sock: dv,
                msg: it,
                jid: iu,
                sender: jb,
                senderNum: jg,
                args: lw,
                body: jj,
                command: "remignorelist",
                quoted: jl,
                mentions: jm,
                fromGroup: jd,
                fromMe: jc,
                isOwner: isOwner(jb),
                isSudo: isSudo(jb, jd),
                isMaster: dx.isMaster || false,
                manager: dx.manager || null,
                groupSettings: jd ? ed(iu) : {},
                prefix: lt,
                reply: ly => sendReply(dv, iu, typeof ly === "string" ? {
                  text: ly
                } : ly, it),
                sendMsg: lz => dv.sendMessage(iu, lz),
                simulatePresence: () => {},
                react: ma => dv.sendMessage(iu, {
                  react: {
                    text: ma,
                    key: it.key
                  }
                })
              };
              try {
                await dw.remignorelist(lx);
              } catch (mb) {}
            }
          }
          continue;
        }
        if (!jc) {
          runPresenceFlex(dv, iu, jd);
        }
        if (jj.trim() === "~prefix") {
          const mc = isOwner(jb) || isSudo(jb, jd);
          if (mc) {
            const md = getPrefix();
            try {
              await dv.sendMessage(iu, {
                text: "🔑 *Current Prefix:* `" + (md === "" || md === "none" ? "none (sigma mode 🗿)" :
                  md) + "`"
              }, {
                quoted: it
              });
            } catch (me) {}
          }
          continue;
        }
        if (jc && jl) {
          const mf = it.message?.extendedTextMessage?.contextInfo?.remoteJid;
          if (mf === "status@broadcast") {
            const mg = getPrefix();
            const mh = isNoPrefixMode();
            const mi = jj.trim();
            let mj = null;
            let mk = [];
            if (mh) {
              const ml = mi.split(/\s+/);
              mj = (ml.shift() || "").toLowerCase();
              mk = ml;
            } else if (mi.startsWith(mg)) {
              const mm = mi.slice(mg.length).trim().split(/\s+/);
              mj = (mm.shift() || "").toLowerCase();
              mk = mm;
            }
            if (mj && dw[mj]) {
              const mn = {
                sock: dv,
                msg: it,
                jid: iu,
                sender: jb,
                senderNum: jg,
                args: mk,
                body: mi,
                command: mj,
                quoted: jl,
                mentions: jm,
                fromGroup: false,
                fromMe: true,
                isOwner: true,
                isSudo: true,
                isMaster: dx.isMaster || false,
                manager: dx.manager || null,
                groupSettings: {},
                prefix: mg,
                commands: dw,
                reply: mo => sendReply(dv, iu, typeof mo === "string" ? {
                  text: mo
                } : mo, it),
                sendMsg: mp => dv.sendMessage(iu, mp),
                simulatePresence: () => {},
                react: mq => dv.sendMessage(iu, {
                  react: {
                    text: mq,
                    key: it.key
                  }
                })
              };
              try {
                await dw[mj](mn);
              } catch (mr) {
                logger.error("Status command error [" + mj + "]: " + mr.message);
              }
            } else {
              const ms = dw.save2;
              if (ms) {
                try {
                  await ms({
                    sock: dv,
                    msg: it,
                    jid: iu,
                    sender: jb,
                    senderNum: jg,
                    command: "save2",
                    args: [],
                    body: mi,
                    quoted: jl,
                    mentions: jm,
                    fromGroup: false,
                    fromMe: true,
                    isOwner: true,
                    isSudo: true,
                    isMaster: dx.isMaster || false,
                    manager: dx.manager || null,
                    groupSettings: {},
                    prefix: getPrefix(),
                    reply: mt => sendReply(dv, iu, typeof mt === "string" ? {
                      text: mt
                    } : mt, it),
                    sendMsg: mu => dv.sendMessage(iu, mu),
                    simulatePresence: () => {},
                    react: mv => dv.sendMessage(iu, {
                      react: {
                        text: mv,
                        key: it.key
                      }
                    })
                  });
                } catch (mw) {
                  logger.error("Auto save2 error: " + mw.message);
                }
              }
            }
            continue;
          }
        }
        if (jc && isOwner(jb) && jl && isQuotedViewOnce(jl.message)) {
          const mx = jj.trim();
          if (isCleanEmojiOnly(mx)) {
            try {
              const my = dw.vv2 || dw.vv;
              if (my) {
                await my({
                  sock: dv,
                  msg: it,
                  jid: iu,
                  sender: jb,
                  senderNum: jg,
                  quoted: jl,
                  command: "vv2",
                  args: [],
                  body: mx,
                  fromGroup: jd,
                  fromMe: jc,
                  isOwner: true,
                  isSudo: true,
                  isMaster: dx.isMaster || false,
                  manager: dx.manager || null,
                  groupSettings: {},
                  prefix: getPrefix(),
                  reply: () => {},
                  sendMsg: mz => dv.sendMessage(iu, mz),
                  simulatePresence: () => {},
                  react: na => dv.sendMessage(iu, {
                    react: {
                      text: na,
                      key: it.key
                    }
                  })
                });
              }
            } catch (nb) {
              logger.error("Emoji VO trigger error: " + nb.message);
            }
            continue;
          }
        }
        if (jj.trim().startsWith("> ")) {
          const nc = isOwner(jb) && dx.isMaster;
          if (!nc) {
            const ne = ["⚠️", "🚫", "❌", "‼️", "⛔️"];
            const nf = ne[Math.floor(Math.random() * ne.length)];
            try {
              await dv.sendMessage(iu, {
                react: {
                  text: nf,
                  key: it.key
                }
              });
            } catch (ng) {}
            continue;
          }
          const nd = jj.trim().slice(2).trim();
          if (!nd) {
            continue;
          }
          exec(nd, {
            timeout: 15000,
            maxBuffer: 524288
          }, async (nh, ni, nj) => {
            const nk = (ni || "") + (nj || "");
            try {
              if (nk.trim()) {
                await dv.sendMessage(iu, {
                  text: "\n" + nk.trim().slice(0, 3500) + "\n"
                }, {
                  quoted: it
                });
              } else if (nh) {
                await dv.sendMessage(iu, {
                  text: "❌ _Error:_ " + nh.message.slice(0, 500) + ""
                }, {
                  quoted: it
                });
              } else {
                await dv.sendMessage(iu, {
                  text: "✅ _Executed!_"
                }, {
                  quoted: it
                });
              }
            } catch (nl) {}
          });
          continue;
        }
        if (canUseCommands({
            mode: config.mode || defaults.mode,
            fromGroup: jd,
            sender: jb,
            fromMe: jc,
            senderNum: jg
          })) {
          const {
            runEmojiCommand: nm
          } = require("./lib/emojiCommand");
          const nn = {
            sock: dv,
            msg: it,
            jid: iu,
            sender: jb,
            senderNum: jg,
            args: [],
            body: jj,
            command: "",
            quoted: jl,
            mentions: jm,
            fromGroup: jd,
            fromMe: jc,
            isOwner: isOwner(jb),
            isSudo: isSudo(jb, jd),
            isMaster: dx.isMaster || false,
            manager: dx.manager || null,
            groupSettings: jd ? ed(iu) : {},
            prefix: getPrefix(),
            commands: dw,
            reply: np => sendReply(dv, iu, typeof np === "string" ? {
              text: np
            } : np, it),
            sendMsg: nq => dv.sendMessage(iu, nq),
            simulatePresence: () => {},
            react: nr => dv.sendMessage(iu, {
              react: {
                text: nr,
                key: it.key
              }
            })
          };
          const no = await nm(dv, it, nn, dw);
          if (no) {
            continue;
          }
        }
        if (jj) {
          const {
            isValidPhrase: ns,
            getPhraseCommand: nt
          } = require("./lib/phraseCmd");
          const nu = jj.trim().split(/\s+/)[0] || "";
          if (ns(nu)) {
            const nv = nu.toLowerCase();
            const nw = nt(nv);
            if (nw && dw[nw]) {
              const nx = jj.trim().split(/\s+/).slice(1);
              const ny = {
                sock: dv,
                msg: it,
                jid: iu,
                sender: jb,
                senderNum: jg,
                args: nx,
                body: nw + " " + nx.join(" "),
                command: nw,
                quoted: jl,
                mentions: jm,
                fromGroup: jd,
                fromMe: jc,
                isOwner: isOwner(jb),
                isSudo: isSudo(jb, jd),
                isMaster: dx.isMaster || false,
                manager: dx.manager || null,
                groupSettings: jd ? ed(iu) : {},
                prefix: getPrefix(),
                commands: dw,
                reply: nz => sendReply(dv, iu, typeof nz === "string" ? {
                  text: nz
                } : nz, it),
                sendMsg: oa => dv.sendMessage(iu, oa),
                simulatePresence: () => {},
                react: ob => dv.sendMessage(iu, {
                  react: {
                    text: ob,
                    key: it.key
                  }
                })
              };
              await dw[nw](ny);
              continue;
            }
          }
        }
        if (it.message?.stickerMessage) {
          try {
            const {
              getStickerSha: oc,
              findCommandBySha: od
            } = require("./lib/stickerCmdHelper");
            const oe = oc(it);
            if (oe) {
              const og = od(oe);
              if (og && dw[og]) {
                const oh = {
                  sock: dv,
                  msg: it,
                  jid: iu,
                  sender: jb,
                  senderNum: jg,
                  args: [],
                  body: og,
                  command: og,
                  quoted: jl,
                  mentions: jm,
                  fromGroup: jd,
                  fromMe: jc,
                  isOwner: isOwner(jb),
                  isSudo: isSudo(jb, jd),
                  isMaster: dx.isMaster || false,
                  manager: dx.manager || null,
                  groupSettings: jd ? ed(iu) : {},
                  prefix: getPrefix(),
                  reply: oi => sendReply(dv, iu, typeof oi === "string" ? {
                    text: oi
                  } : oi, it),
                  sendMsg: oj => dv.sendMessage(iu, oj),
                  simulatePresence: () => {},
                  react: ok => dv.sendMessage(iu, {
                    react: {
                      text: ok,
                      key: it.key
                    }
                  })
                };
                if (canUseCommands({
                    mode: config.mode || defaults.mode,
                    fromGroup: jd,
                    sender: jb,
                    fromMe: jc,
                    senderNum: jg
                  })) {
                  await dw[og](oh);
                  continue;
                }
              }
            }
          } catch (ol) {
            logger.error("StickerCmd detection error: " + ol.message);
          }
        }
        if (jc) {
          const om = isNoPrefixMode();
          if (!om && !jj.startsWith(getPrefix())) {
            continue;
          }
          if (om) {
            const oo = jj.trim().split(/\s+/)[0];
            if (!oo || !dw[oo.toLowerCase()]) {
              continue;
            }
          }
        }
        if (!jc && !isOwner(jb)) {
          setImmediate(async () => {
            try {
              const op = reactEngine.pickEmoji(iu, jd);
              if (op) {
                await dv.sendMessage(iu, {
                  react: {
                    text: op,
                    key: it.key
                  }
                });
              }
            } catch (oq) {}
          });
        }
        const jp = config.autoRead ?? defaults.autoRead ?? "off";
        if (inScope(jp, jd)) {
          try {
            await dv.readMessages([it.key]);
          } catch (os) {}
        }
        saveMessage(it, jb, iu).catch(() => {});



        if (!jc && isSudo(jb, jd)) {
          learnAlias(jb, jg, true, false);
        }
        if (jd && isCounterActive(iu)) {
          const {
            isBotAdmin: ot
          } = require("./lib/utils");
          const ou = await ot(dv, iu).catch(() => false);
          if (!ou) {
            pauseAndClear(iu);
          } else {
            incrementCount(iu, jb);
          }
        }
        const {
          handleChatbot: jq
        } = require("./lib/chatbotEngine");
        const jr = {
          sock: dv,
          msg: it,
          jid: iu,
          body: jj,
          sender: jb,
          senderNum: jg,
          fromMe: jc,
          fromGroup: jd,
          commands: dw,
          isOwner: isOwner(jb),
          isSudo: isSudo(jb, jd),
          prefix: getPrefix(),
          config: config,
          defaults: defaults,
          quoted: jl,
          mentions: jm
        };
        const js = await jq(jr);
        if (js) {
          continue;
        }
        const jt = getPrefix();
        const ju = isNoPrefixMode();
        if (!ju && !jj.startsWith(jt)) {
          continue;
        }
        const jv = ju ? jj.trim().split(/\s+/) : jj.slice(jt.length).trim().split(/\s+/);
        const jw = jv.slice();
        const jx = (jw.shift() || "").toLowerCase();
        if (!jx) {
          continue;
        }
        if (jx && !dw[jx]) {
          const {
            isValidPhrase: ov,
            getPhraseCommand: ow
          } = require("./lib/phraseCmd");
          if (ov(jx)) {
            const ox = ow(jx.toLowerCase());
            if (ox && dw[ox]) {
              const oy = {
                sock: dv,
                msg: it,
                jid: iu,
                sender: jb,
                senderNum: jg,
                args: jw,
                body: ox + " " + jw.join(" "),
                command: ox,
                quoted: jl,
                mentions: jm,
                fromGroup: jd,
                fromMe: jc,
                isOwner: isOwner(jb),
                isSudo: isSudo(jb, jd),
                isMaster: dx.isMaster || false,
                manager: dx.manager || null,
                groupSettings: jd ? ed(iu) : {},
                prefix: getPrefix(),
                commands: dw,
                reply: oz => sendReply(dv, iu, typeof oz === "string" ? {
                  text: oz
                } : oz, it),
                sendMsg: pa => dv.sendMessage(iu, pa),
                simulatePresence: () => {},
                react: pb => dv.sendMessage(iu, {
                  react: {
                    text: pb,
                    key: it.key
                  }
                })
              };
              try {
                await dw[ox](oy);
              } catch (pc) {
                logger.error("Command error [" + ox + "]:", pc.message);
              }
              continue;
            }
          }
          if (!ju && canUseCommands({
              mode: config.mode || defaults.mode,
              fromGroup: jd,
              sender: jb,
              fromMe: jc,
              senderNum: jg
            })) {
            const pd = getCommandSuggestions(jx, Object.keys(dw), 3);
            if (pd.length) {
              const pe = ju ? "" : jt;
              const pf = pd.map(pg => "*" + pe + pg + "*").join("\n");
              await sendReply(dv, iu, {
                text: "❌ Command *" + jx + "* not found.\n\nDid you mean:\n" + pf
              }, it);
            }
          }
        }
        if (!jx || !dw[jx]) {
          continue;
        }
        // All commands, including .sa, must obey the configured bot mode.
        // In private mode only the owner and sudo users pass canUseCommands.
        if (!canUseCommands({
            mode: config.mode || defaults.mode,
            fromGroup: jd,
            sender: jb,
            fromMe: jc,
            senderNum: jg
          })) {
          continue;
        }
        const jy = await checkPermission(jx, {
          sock: dv,
          jid: iu,
          sender: jb,
          fromGroup: jd,
          isOwner: isOwner(jb),
          isSudo: isSudo(jb, jd)
        });
        if (!jy.allowed) {
          await dv.sendMessage(iu, {
            text: jy.message
          }, {
            quoted: it
          });
          continue;
        }
        if (!isOwner(jb)) {
          const ph = jg + ":" + jx;
          const pi = ef.get(ph) || 0;
          const pj = Date.now();
          if (pj - pi < eg) {
            const pk = ((eg - (pj - pi)) / 1000).toFixed(1);
            try {
              await dv.sendMessage(iu, {
                text: "⏳ Please wait *" + pk + "s* before using this command again."
              }, {
                quoted: it
              });
            } catch (pl) {}
            continue;
          }
          ef.set(ph, pj);
        }
        const jz = jd ? ed(iu) : {};
        const ka = {
          sock: dv,
          msg: it,
          jid: iu,
          sender: jb,
          senderNum: jg,
          args: jw,
          body: jj,
          command: jx,
          quoted: jl,
          mentions: jm,
          fromGroup: jd,
          fromMe: jc,
          isOwner: isOwner(jb),
          isSudo: isSudo(jb, jd),
          isMaster: dx.isMaster || false,
          manager: dx.manager || null,
          groupSettings: jz,
          prefix: jt,
          reply: pm => sendReply(dv, iu, typeof pm === "string" ? {
            text: pm
          } : pm, it),
          sendMsg: pn => dv.sendMessage(iu, pn),
          simulatePresence: () => {},
          react: po => dv.sendMessage(iu, {
            react: {
              text: po,
              key: it.key
            }
          })
        };
        if (dw[jx]) {
          if (!jc) {
            logger.message({
              type: "command",
              sender: jg,
              name: it.pushName || "Unknown",
              chatId: iu,
              message: (ju ? "" : jt) + jx + " " + jw.join(" "),
              isCommand: true
            });
          }
          try {
            await dw[jx](ka);
          } catch (pp) {
            logger.error("Command error [" + jx + "]: " + pp.message);
            try {
              await ka.reply("❌ *Error running command:* " + jx + "\n_" + pp.message + "_");
            } catch (pq) {}
          }
        }
      } catch (pr) {
        logger.error("Message processing error: " + pr.message);
      }
    }
    };
    return new Promise(resolve => {
      pendingUpserts.push({ run: runUpsert, resolve });
      drainUpsertQueue();
    });
  }));
  logger.success("✅ VANGUARD MD Online 🟢❇️");
};