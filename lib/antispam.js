'use strict';

const {
  jidToNum,
  isBotAdmin,
  isSenderAdmin,
  getGroupSettings
} = require("./utils");
const {
  get
} = require("./configContext");
const WINDOW_MS = 10000;
const MIN_MSGS = 3;
const MIN_GAP_MS = 3000;
const DEFERRED_MSG_DELAY = 4000;
const MEDIA_TYPES = new Set(["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"]);
const isMediaType = (a, b) => {
  if (MEDIA_TYPES.has(a)) {
    return true;
  }
  const c = b?.message?.[a]?.message;
  if (c) {
    return MEDIA_TYPES.has(Object.keys(c)[0]);
  }
  return false;
};
const isStickerType = (d, e) => {
  if (d === "stickerMessage") {
    return true;
  }
  return !!e?.message?.[d]?.message?.stickerMessage;
};
const instances = new Map();

function getBaseDir() {
  const f = get();
  return f.baseDir || "default";
}

function getInstance() {
  const g = getBaseDir();
  if (!instances.has(g)) {
    instances.set(g, new AntiSpam());
  }
  return instances.get(g);
}
class AntiSpam {
  constructor() {
    this.userHistory = new Map();
    this.recentlyNuked = new Set();
    this.nukeQueue = [];
    this._startIntervals();
  }
  _startIntervals() {
    setInterval(() => {
      const h = Date.now();
      for (const [i, j] of this.userHistory.entries()) {
        const k = j.filter(l => h - l.time < WINDOW_MS);
        if (k.length === 0) {
          this.userHistory.delete(i);
        } else {
          this.userHistory.set(i, k);
        }
      }
    }, 60000);
    setInterval(() => this.recentlyNuked.clear(), 300000);
    setInterval(async () => {
      const m = Date.now();
      while (this.nukeQueue.length > 0 && this.nukeQueue[0].sendAt <= m) {
        const {
          sock: n,
          jid: o,
          text: p,
          mentions: q
        } = this.nukeQueue.shift();
        try {
          await n.sendMessage(o, {
            text: p,
            mentions: q
          });
        } catch (r) {}
      }
    }, 1000);
  }
  queueNukeMessage(s, t, u, v) {
    this.nukeQueue.push({
      sock: s,
      jid: t,
      text: u,
      mentions: v,
      sendAt: Date.now() + DEFERRED_MSG_DELAY
    });
    this.nukeQueue.sort((w, x) => w.sendAt - x.sendAt);
  }
  checkSpam(y, z, aa) {
    if (this.recentlyNuked.has(y)) {
      return {
        spam: false,
        type: null
      };
    }
    const ab = Date.now();
    const ac = isStickerType(z, aa) ? "sticker" : isMediaType(z, aa) ? "media" : "text";
    let ad = this.userHistory.get(y) || [];
    ad.push({
      time: ab,
      type: ac
    });
    ad = ad.filter(ah => ab - ah.time < WINDOW_MS);
    this.userHistory.set(y, ad);
    if (ad.length < MIN_MSGS) {
      return {
        spam: false,
        type: null
      };
    }
    let ae = 0;
    for (let ai = 1; ai < ad.length; ai++) {
      ae += ad[ai].time - ad[ai - 1].time;
    }
    const af = ae / (ad.length - 1);
    const ag = af < MIN_GAP_MS;
    if (ag) {
      this.recentlyNuked.add(y);
      const aj = {};
      for (const al of ad) {
        aj[al.type] = (aj[al.type] || 0) + 1;
      }
      const ak = Object.entries(aj).sort((am, an) => an[1] - am[1])[0][0];
      this.userHistory.delete(y);
      return {
        spam: true,
        type: ak
      };
    }
    return {
      spam: false,
      type: null
    };
  }
  async enforceAntiSpam(ao, ap, aq) {
    try {
      const ar = await isBotAdmin(ao, aq);
      if (!ar) {
        return false;
      }
      const au = getGroupSettings(aq);
      if (!au.antispam) {
        return false;
      }
      const av = ap.key.participant || ap.key.remoteJid;
      if (!av) {
        return false;
      }
      if (await isSenderAdmin(ao, aq, av)) {
        return false;
      }
      const aw = Object.keys(ap.message || {})[0];
      if (!aw) {
        return false;
      }
      const {
        spam: ax,
        type: ay
      } = this.checkSpam(av, aw, ap);
      if (!ax) {
        return false;
      }
      const az = jidToNum(av);
      const ba = ay === "sticker" ? "sticker spam" : ay === "media" ? "media spam" : "spam";
      try {
        await ao.groupParticipantsUpdate(aq, [av], "remove");
      } catch (bb) {
        return false;
      }
      this.queueNukeMessage(ao, aq, "🚫 @" + az + " was nuked for " + ba + "!", [av]);
      return true;
    } catch (bc) {
      return false;
    }
  }
}
module.exports = {
  enforceAntiSpam: (bd, be, bf) => getInstance().enforceAntiSpam(bd, be, bf),
  checkSpam: (bg, bh, bi) => getInstance().checkSpam(bg, bh, bi)
};