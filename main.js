const {
  getContentType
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
  const cs = cr.message;
  if (!cs) {
    return false;
  }
  if (cs.viewOnceMessage || cs.viewOnceMessageV2 || cs.viewOnceMessageV2Extension) {
    return true;
  }
  if (cs.imageMessage && cs.imageMessage.viewOnce) {
    return true;
  }
  if (cs.videoMessage && cs.videoMessage.viewOnce) {
    return true;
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
        .templateButtons || fn.groupInvite || fn.delete;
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
        if (hh.update && (hh.update.messageStubType === 1 || hh.update.message === null)) {
          if (hh.key.remoteJid === "status@broadcast") {
            if (!config.antideleteStatus) {
              continue;
            }
            const ht = saveMessage.getStored(hh.key.id);
            if (!ht) {
              continue;
            }
            const hu = (config.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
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
  dv.ev.on("messages.upsert", ee(ip => {
    const runUpsert = async () => {
    const iq = ip.messages || [];
    const ir = ip.type || "unknown";
    for (const it of iq) {
      try {
        if (it.key?.id && ei.has(it.key.id)) {
          ei.delete(it.key.id);
          continue;
        }
        if (!it.message) {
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