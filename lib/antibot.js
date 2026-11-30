'use strict';

const {
  isBotAdmin,
  isSenderAdmin,
  getGroupSettings,
  addWarn,
  resetWarns,
  jidToNum
} = require("./utils");
const {
  get
} = require("./configContext");
const BOT_WORDS = /\b(sudo|pong|ms\b|uptime|mode|alive|status|menu|owner|version|creator|developer|ping|tag|tagall)\b/i;
const BOT_COMMANDS = new Set(["ping", "menu", "uptime", "status", "mode", "alive", "owner", "version", "about", "help",
  "commands", "dev", "creator", "tag", "tagall"
]);

function hasRepeatedChar(a) {
  return /(.)\1{6,}/.test(a);
}

function hasSuspiciousLines(b) {
  const c = b.split("\n");
  if (c.length <= 3) {
    return false;
  }
  let d = 0;
  let e = 0;
  let f = 0;
  let g = 0;
  for (const h of c) {
    const i = h.trim();
    if (!i) {
      continue;
    }
    if (i.length <= 10 && /\s/.test(i) === false) {
      d++;
    }
    if (/^@\d+$/.test(i)) {
      e++;
    }
    if (/^\.{3,}$/.test(i.replace(/\s/g, ""))) {
      f++;
    }
    if (/^@\d*$/.test(i)) {
      g++;
    }
  }
  return d >= 5 || e >= 3 || f >= 3 || g >= 4;
}

function isForwardedOrNewsletter(j) {
  const k = j.message?.extendedTextMessage?.contextInfo || j.message?.imageMessage?.contextInfo || j.message
    ?.videoMessage?.contextInfo || j.message?.documentMessage?.contextInfo || j.message?.audioMessage?.contextInfo || j
    .message?.stickerMessage?.contextInfo;
  if (!k) {
    return false;
  }
  return k.isForwarded || !!k.forwardedNewsletterMessageInfo;
}

function isNonLetterPrefix(l) {
  return /^[.,?!;:'"#@$%^&*()\-_=+[\]{}|\\<>~`]\w+/.test(l);
}

function getQuotedInfo(m) {
  const n = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo || m.message
    ?.videoMessage?.contextInfo || m.message?.documentMessage?.contextInfo || m.message?.audioMessage?.contextInfo || m
    .message?.stickerMessage?.contextInfo;
  if (!n || !n.quotedMessage) {
    return null;
  }
  return {
    stanzaId: n.stanzaId,
    sender: n.participant || n.remoteJid
  };
}
const instances = new Map();

function getBaseDir() {
  const o = get();
  return o.baseDir || "default";
}

function getInstance() {
  const p = getBaseDir();
  if (!instances.has(p)) {
    instances.set(p, new AntiBot());
  }
  return instances.get(p);
}
class AntiBot {
  constructor() {
    this.userLastMsgTime = new Map();
    this.botWordTimer = new Map();
    this.msgTimestamps = new Map();
    this.userHistory = new Map();
    this.recentlyNuked = new Set();
    this._startIntervals();
  }
  _startIntervals() {
    setInterval(() => {
      const q = Date.now() - 10000;
      for (const [r, s] of this.msgTimestamps) {
        if (s < q) {
          this.msgTimestamps.delete(r);
        }
      }
    }, 300000);
    setInterval(() => {
      const t = Date.now() - 15000;
      for (const [u, v] of this.userHistory.entries()) {
        const w = v.filter(x => x.time > t);
        if (w.length === 0) {
          this.userHistory.delete(u);
        } else {
          this.userHistory.set(u, w);
        }
      }
    }, 60000);
    setInterval(() => this.recentlyNuked.clear(), 300000);
  }
  async enforce(y, z, aa, ab, ac) {
    try {
      if (!(await isBotAdmin(y, aa))) {
        return;
      }
      const ad = getGroupSettings(aa);
      if (!ad.antibot) {
        return;
      }
      if (z.key.fromMe) {
        return;
      }
      if (await isSenderAdmin(y, aa, ab)) {
        return;
      }
      const ae = ad.antibotAction || "warn";
      if (!["warn", "delete", "kick", "remove"].includes(ae)) {
        return;
      }
      const af = jidToNum(ab);
      if (this.recentlyNuked.has(ab)) {
        return;
      }
      const ag = Date.now();
      const ah = (z.message?.conversation || z.message?.extendedTextMessage?.text || z.message?.imageMessage
        ?.caption || z.message?.videoMessage?.caption || z.message?.documentMessage?.caption || z.message
        ?.audioMessage?.caption || "").trim();
      const ai = ac.getStatus(ab);
      const aj = this.userLastMsgTime.get(ab) || 0;
      this.userLastMsgTime.set(ab, ag);
      const ak = getQuotedInfo(z);
      const al = y.user?.id?.replace(/:[0-9]+@/, "@") || y.user?.id || "";
      const am = ak?.sender ? (ak.sender || "").replace(/:[0-9]+@/, "@") === al : false;
      let an = false;
      if (ak?.stanzaId) {
        const ao = this.msgTimestamps.get(ak.stanzaId);
        if (ao && ag - ao < 1000) {
          an = true;
        }
      }
      this.msgTimestamps.set(z.key.id, ag);
      if (!an) {
        if (ag - aj < 1000) {
          an = true;
        }
        if (!an && ah.length > 50 && !ai.typing && !ai.recording) {
          an = true;
        }
        if (!an && am && ah.length < 200 && BOT_WORDS.test(ah)) {
          an = true;
        }
        if (!an && am && ah.length <= 20 && BOT_COMMANDS.has(ah.toLowerCase())) {
          an = true;
        }
        if (!an && hasRepeatedChar(ah)) {
          an = true;
        }
        if (!an && hasSuspiciousLines(ah)) {
          an = true;
        }
        if (!an && isNonLetterPrefix(ah) && !ai.typing) {
          an = true;
        }
        if (!an && !ai.typing && !ai.recording && ah.length > 10) {
          const ap = ac.addGhostStrike(ab);
          if (ap >= 3) {
            an = true;
          }
        }
        if (!an && isForwardedOrNewsletter(z)) {
          if (ah.length > 50 || hasRepeatedChar(ah) || hasSuspiciousLines(ah) || BOT_WORDS.test(ah) ||
            isNonLetterPrefix(ah)) {
            an = true;
          }
        }
        if (!an && ah && ah.length > 50 && !ai.typing && !ai.recording) {
          const aq = Object.keys(z.message || {})[0];
          const ar = ["imageMessage", "videoMessage", "documentMessage", "audioMessage", "stickerMessage"];
          if (ar.includes(aq)) {
            an = true;
          }
        }
        if (!an) {
          const au = ak?.sender || null;
          const av = this.botWordTimer.get(ab);
          const aw = au ? this.botWordTimer.get(au) : null;
          if (av && ag - av < 1000 || aw && ag - aw < 1000) {
            an = true;
          }
          if (BOT_WORDS.test(ah)) {
            this.botWordTimer.set(ab, ag);
            if (au) {
              this.botWordTimer.set(au, ag);
            }
          }
        }
      }
      if (!an) {
        let ax = this.userHistory.get(ab) || [];
        ax.push({
          time: ag,
          text: ah
        });
        ax = ax.filter(ay => ag - ay.time < 15000);
        this.userHistory.set(ab, ax);
        if (ax.length >= 3) {
          let az = 0;
          for (let bb = 1; bb < ax.length; bb++) {
            az += ax[bb].time - ax[bb - 1].time;
          }
          const ba = az / (ax.length - 1);
          if (ba < 2000) {
            an = true;
          }
        }
      }
      if (!an) {
        return;
      }
      this.recentlyNuked.add(ab);
      this.userHistory.delete(ab);
      try {
        await y.sendMessage(aa, {
          delete: z.key
        });
      } catch (bc) {}
      if (ae === "delete") {
        return;
      }
      if (ae === "kick") {
        try {
          await y.groupParticipantsUpdate(aa, [ab], "remove");
        } catch (bd) {}
        return;
      }
      if (ae === "remove") {
        try {
          await y.groupParticipantsUpdate(aa, [ab], "remove");
          await y.sendMessage(aa, {
            text: "🤖 @" + af + " removed — suspected bot",
            mentions: [ab]
          });
        } catch (be) {}
        return;
      }
      if (ae === "warn") {
        const bf = addWarn(aa, af, "antibot");
        if (bf >= 3) {
          resetWarns(aa, af);
          try {
            await y.groupParticipantsUpdate(aa, [ab], "remove");
            await y.sendMessage(aa, {
              text: "🚨 @" + af + " removed after *3 warnings!* (bot detection)",
              mentions: [ab]
            });
          } catch (bg) {}
        } else {
          await y.sendMessage(aa, {
            text: "⚠️ *Warning " + bf + "/3* — @" + af + "\nBot detected",
            mentions: [ab]
          });
        }
      }
    } catch (bh) {}
  }
}
module.exports = {
  enforce: (bi, bj, bk, bl, bm) => getInstance().enforce(bi, bj, bk, bl, bm)
};