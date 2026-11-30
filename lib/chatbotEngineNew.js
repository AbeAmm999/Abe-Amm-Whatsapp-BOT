const axios = require("axios");
const fs = require("fs");
const path = require("path");
const {
  getDb,
  getEngine
} = require("./database");
const {
  get
} = require("./configContext");
const {
  matchIdentity,
  getRandomIdentityReply
} = require("./chatbotPatterns");
const localReplies = require("./chatbotLocal.json");
const config = require("../config");
const defaults = require("../defaults");
const {
  isBotAdmin,
  isSenderAdmin
} = require("./utils");
const PERSONA_PROMPT =
  "You are VANGUARD MD, a warm, witty WhatsApp assistant made by ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿.\nReply naturally – match the user's energy. No intro, no labels.\nIf you see @number, it means a person. You can refer to them using that.\nNever admit you're AI. Keep replies short and human.";
const CHAT_API_ENDPOINTS = [{
  url: "https://api-faa.my.id/faa/claude-ai",
  param: "text",
  parse: a => a.result
}, {
  url: "https://api.nexray.eu.cc/ai/claude",
  param: "text",
  parse: b => b.result
}, {
  url: "https://api-faa.my.id/faa/deep-ai",
  param: "text",
  parse: c => c.result
}, {
  url: "https://api.nexray.eu.cc/ai/copilot",
  param: "text",
  parse: d => d.result
}, {
  url: "https://api-faa.my.id/faa/feloai",
  param: "text",
  parse: e => e.result
}, {
  url: "https://api.nexray.eu.cc/ai/deepsearch",
  param: "text",
  parse: f => f.result
}, {
  url: "https://api-faa.my.id/faa/jeeves-ai",
  param: "text",
  parse: g => g.result
}, {
  url: "https://api.nexray.eu.cc/ai/gpt-3.5-turbo",
  param: "text",
  parse: h => h.result
}, {
  url: "https://api-faa.my.id/faa/powerbrain-ai",
  param: "text",
  parse: i => i.result
}, {
  url: "https://api.nexray.eu.cc/ai/jeeves",
  param: "text",
  parse: j => j.result
}, {
  url: "https://api-faa.my.id/faa/quillbot",
  param: "text",
  parse: k => k.result
}, {
  url: "https://api.nexray.eu.cc/ai/llamacoder",
  param: "text",
  parse: l => l.result
}, {
  url: "https://api.nexray.eu.cc/ai/overchat",
  param: "text",
  parse: m => m.result
}, {
  url: "https://api.nexray.eu.cc/ai/powerbrain",
  param: "text",
  parse: n => n.result
}, {
  url: "https://api.nexray.eu.cc/ai/quillbot",
  param: "text",
  parse: o => o.result
}, {
  url: "https://api.nexray.eu.cc/ai/turboseek",
  param: "text",
  parse: p => p.result
}];
const MAX_MEMORY = 6;
const MAX_AI_RETRIES = 5;
const AI_TIMEOUT = 20000;
const MAX_STORED_LENGTH = 500;
const instances = new Map();

function getBaseDir() {
  const q = get();
  return q.baseDir || path.join(__dirname, "..");
}

function getInstance() {
  const r = getBaseDir();
  if (!instances.has(r)) {
    instances.set(r, new ChatbotEngine(r));
  }
  return instances.get(r);
}
class ChatbotEngine {
  constructor(s) {
    this.baseDir = s;
    this.chatApiIndex = 0;
    this.lastReply = new Map();
    this.mentionCache = new Map();
    this.stickerStreaks = new Map();
    this.memoryBase = path.join(s, "database", "chatbot");
    this.stickerDir = path.join(__dirname, "..", "assets", "stickers");
    this.stickerFiles = [];
    try {
      if (fs.existsSync(this.stickerDir)) {
        this.stickerFiles = fs.readdirSync(this.stickerDir).filter(t => t.endsWith(".webp"));
      }
    } catch (u) {}
  }
  trimForStorage(v) {
    if (!v) {
      return v;
    }
    if (v.length <= MAX_STORED_LENGTH) {
      return v;
    }
    return v.slice(0, MAX_STORED_LENGTH) + "... (#🤖Trimmed)";
  }
  async isBotMentionedOrQuoted(w) {
    const {
      sock: x,
      msg: y
    } = w;
    if (!x?.user?.id) {
      return false;
    }
    const z = x.user.id.split(":")[0] + "@s.whatsapp.net";
    const aa = z.split("@")[0];
    let ab = null;
    try {
      if (x.signalRepository?.lidMapping?.getLIDForPN) {
        ab = await x.signalRepository.lidMapping.getLIDForPN(z);
      }
    } catch (ae) {}
    const ac = ab ? ab.split("@")[0] : null;
    const ad = af => {
      if (!af) {
        return false;
      }
      const ag = af.split("@")[0];
      return ag === aa || ac && ag === ac;
    };
    for (const ah of Object.keys(y.message || {})) {
      const ai = y.message[ah];
      const aj = ai?.contextInfo;
      if (!aj) {
        continue;
      }
      const ak = aj.mentionedJid || [];
      if (ak.some(ad)) {
        return true;
      }
      const al = aj.participant || aj.remoteJid;
      if (ad(al)) {
        return true;
      }
    }
    return false;
  }
  preprocessMentions(am, an) {
    const ao = [];
    for (const ap of Object.keys(an.message || {})) {
      const aq = an.message[ap];
      if (aq?.contextInfo?.mentionedJid?.length) {
        ao.push(...aq.contextInfo.mentionedJid);
      }
    }
    for (const ar of ao) {
      const au = ar.split("@")[0];
      this.mentionCache.set(au, ar);
    }
    return {
      processed: am
    };
  }
  postprocessReply(av) {
    if (!av) {
      return {
        clean: "",
        mentions: []
      };
    }
    let aw = String(av).replace(/[*_~`]/g, "").trim();
    const ax = aw.match(/@(\d+)/g) || [];
    const ay = new Set();
    for (const az of ax) {
      const ba = az.slice(1);
      const bb = this.mentionCache.get(ba);
      if (bb) {
        ay.add(bb);
      }
    }
    return {
      clean: aw,
      mentions: Array.from(ay)
    };
  }
  memoryFilePath(bc, bd) {
    if (bc.endsWith("@g.us")) {
      const be = path.join(this.memoryBase, "group", bc);
      return {
        dir: be,
        file: path.join(be, bd + ".json")
      };
    } else {
      const bf = path.join(this.memoryBase, "inbox");
      return {
        dir: bf,
        file: path.join(bf, bc + ".json")
      };
    }
  }
  loadMemoryFile(bg, bh) {
    const {
      file: bi
    } = this.memoryFilePath(bg, bh);
    try {
      if (fs.existsSync(bi)) {
        return JSON.parse(fs.readFileSync(bi, "utf8"));
      }
    } catch (bj) {
      console.error("[memory] loadMemoryFile error:", bj.message);
    }
    return [];
  }
  saveMemoryFile(bk, bl, bm) {
    const {
      dir: bn,
      file: bo
    } = this.memoryFilePath(bk, bl);
    try {
      if (!fs.existsSync(bn)) {
        fs.mkdirSync(bn, {
          recursive: true
        });
      }
      fs.writeFileSync(bo, JSON.stringify(bm, null, 2));
    } catch (bp) {
      console.error("[memory] saveMemoryFile error:", bp.message);
    }
  }
  saveToMemory(bq, br, bs, bt) {
    const bu = bt.replace(/\$/g, "");
    const bv = getEngine();
    if (bv === "sqlite") {
      const bw = getDb();
      const bx = "mem_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
      bw.prepare(
        "\n        INSERT OR REPLACE INTO chat_memory (id, chat_jid, user_jid, sender, message, timestamp)\n        VALUES (?, ?, ?, ?, ?, ?)\n      "
        ).run(bx, bq, br, bs, bu, Date.now());
      const by = bw.prepare(
        "\n        SELECT id FROM chat_memory\n        WHERE chat_jid = ? AND user_jid = ?\n        ORDER BY timestamp ASC\n      "
        ).all(bq, br);
      if (by.length > MAX_MEMORY) {
        const bz = by.slice(0, by.length - MAX_MEMORY);
        const ca = bw.prepare("DELETE FROM chat_memory WHERE id = ?");
        for (const cb of bz) {
          ca.run(cb.id);
        }
      }
    } else {
      let cc = this.loadMemoryFile(bq, br);
      cc.push({
        sender: bs,
        message: bu,
        timestamp: Date.now()
      });
      if (cc.length > MAX_MEMORY) {
        cc = cc.slice(-MAX_MEMORY);
      }
      this.saveMemoryFile(bq, br, cc);
    }
  }
  getRecentContext(cd, ce, cf = 10) {
    const cg = getEngine();
    if (cg === "sqlite") {
      const ch = getDb();
      return ch.prepare(
        "\n        SELECT sender, message FROM chat_memory\n        WHERE chat_jid = ? AND user_jid = ?\n        ORDER BY timestamp ASC LIMIT ?\n      "
        ).all(cd, ce, cf);
    } else {
      const ci = this.loadMemoryFile(cd, ce);
      return ci.slice(-cf).map(cj => ({
        sender: cj.sender,
        message: cj.message
      }));
    }
  }
  buildPrompt(ck) {
    if (!ck.length) {
      return "";
    }
    return ck.map(cl => (cl.sender === "user" ? "User" : "Bot") + ": " + cl.message).join("\n");
  }
  async trySingleChatAPI(cm, cn, co) {
    const cp = this.chatApiIndex;
    let cq = 0;
    while (cq < MAX_AI_RETRIES) {
      const cr = CHAT_API_ENDPOINTS[(cp + cq) % CHAT_API_ENDPOINTS.length];
      const cs = this.getRecentContext(cm, cn, 10);
      const ct = this.buildPrompt(cs);
      const cu = ct ? PERSONA_PROMPT + "\n\n[Recent conversation]\n" + ct + "\n\nUser: " + co + "\nYou:" :
        PERSONA_PROMPT + "\n\nUser: " + co + "\nYou:";
      try {
        const cv = await axios.get(cr.url, {
          params: {
            [cr.param]: cu
          },
          timeout: AI_TIMEOUT
        });
        if (cv?.data && cr.parse(cv.data)) {
          let cw = cr.parse(cv.data);
          cw = cw.replace(/^You:\s*/i, "").trim();
          if (cw) {
            this.chatApiIndex = (cp + cq + 1) % CHAT_API_ENDPOINTS.length;
            return cw;
          }
        }
        cq++;
      } catch (cx) {
        console.log("[chatbot] API attempt " + (cq + 1) + " failed:", cx.message);
        cq++;
      }
    }
    console.log("[chatbot] All AI API attempts failed.");
    return null;
  }
  isRateLimited(cy) {
    const cz = Date.now();
    const da = this.lastReply.get(cy) || 0;
    if (cz - da < 2000) {
      return true;
    }
    this.lastReply.set(cy, cz);
    return false;
  }
  getRandomSticker() {
    if (!this.stickerFiles.length) {
      return null;
    }
    const db = this.stickerFiles[Math.floor(Math.random() * this.stickerFiles.length)];
    return fs.readFileSync(path.join(this.stickerDir, db));
  }
  async handleStickerReply(dc) {
    const {
      sock: dd,
      msg: de,
      jid: df,
      sender: dg
    } = dc;
    let dh = this.stickerStreaks.get(df);
    if (!dh || dh.sender !== dg) {
      dh = {
        sender: dg,
        count: 0
      };
      this.stickerStreaks.set(df, dh);
    }
    dh.count++;
    if (dh.count > 3) {
      const dj = ["😂", "☺️", "🤣", "😒", "😩", "😌"][Math.floor(Math.random() * 6)];
      await dd.sendMessage(df, {
        react: {
          text: dj,
          key: de.key
        }
      });
      dh.count = 0;
      return;
    }
    const di = this.getRandomSticker();
    if (di) {
      await dd.sendMessage(df, {
        sticker: di
      }, {
        quoted: de
      });
      this.saveToMemory(df, dg, "bot", "[sticker]");
    }
  }
  async handleChatbot(dk) {
    const {
      sock: dl,
      msg: dm,
      jid: dn,
      body: dp,
      sender: dq,
      fromMe: dr,
      fromGroup: ds
    } = dk;
    if (dr) {
      return false;
    }
    const dt = typeof config.chatbotMode === "string" && config.chatbotMode !== "" ? config.chatbotMode : config
      .chatbot ?? defaults.chatbot ? "dms" : "off";
    let du = [];
    try {
      const {
        loadCustomChats: eh
      } = require("./chatbotSettings");
      du = eh();
    } catch (ei) {}
    const dv = du.includes(dn);
    let dw = dv;
    if (!dw) {
      if (dt === "off") {
        dw = false;
      } else if (dt === "dms" && ds) {
        dw = false;
      } else if (dt === "groups" && !ds) {
        dw = false;
      } else {
        dw = true;
      }
    }
    if (!dw) {
      return false;
    }
    if (ds) {
      const ej = await this.isBotMentionedOrQuoted(dk);
      if (!ej) {
        return false;
      }
    }
    const dx = dp && dp.trim().length > 0;
    if (!dx) {
      await this.handleStickerReply(dk);
      dl.sendPresenceUpdate("paused", dn);
      return true;
    }
    const dy = dk.prefix;
    const dz = dp.trim();
    if (dz.startsWith(dy)) {
      return false;
    }
    if (this.isRateLimited(dn)) {
      return false;
    }
    const {
      processed: ea
    } = this.preprocessMentions(dp, dm);
    const eb = this.trimForStorage(ea);
    const ec = eb;
    this.saveToMemory(dn, dq, "user", ec);
    const ed = /^@\d+\s*$/i.test(eb);
    if (ed) {
      const ek = ["yo? 👀", "yes bro what's up", "hm? you called?", "sup 😂", "yeah i'm here", "what's good"];
      const el = ek[Math.floor(Math.random() * ek.length)];
      await dl.sendMessage(dn, {
        text: el
      }, {
        quoted: dm
      });
      this.saveToMemory(dn, dq, "bot", el);
      dl.sendPresenceUpdate("paused", dn);
      return true;
    }
    const ee = dp.toLowerCase();
    if (localReplies[ee]) {
      const em = localReplies[ee];
      await dl.sendMessage(dn, {
        text: em
      }, {
        quoted: dm
      });
      this.saveToMemory(dn, dq, "bot", em);
      dl.sendPresenceUpdate("paused", dn);
      return true;
    }
    if (matchIdentity(dp)) {
      const en = getRandomIdentityReply();
      await new Promise(eo => setTimeout(eo, 2000));
      await dl.sendMessage(dn, {
        text: en
      }, {
        quoted: dm
      });
      this.saveToMemory(dn, dq, "bot", en);
      dl.sendPresenceUpdate("paused", dn);
      return true;
    }
    dl.sendPresenceUpdate("composing", dn);
    const ef = () => dl.sendPresenceUpdate("paused", dn);
    const eg = await this.trySingleChatAPI(dn, dq, eb);
    if (eg) {
      const {
        clean: ep,
        mentions: eq
      } = this.postprocessReply(eg);
      if (ep) {
        await dl.sendMessage(dn, {
          text: ep,
          mentions: eq.length ? eq : undefined
        }, {
          quoted: dm
        });
        const er = this.trimForStorage(ep);
        this.saveToMemory(dn, dq, "bot", er);
      }
    } else {
      const es = "Oops ! My bad something glitched on my end ";
      await dl.sendMessage(dn, {
        text: es
      }, {
        quoted: dm
      });
      this.saveToMemory(dn, dq, "bot", es);
    }
    ef();
    return true;
  }
}
module.exports = {
  handleChatbot: et => getInstance().handleChatbot(et)
};