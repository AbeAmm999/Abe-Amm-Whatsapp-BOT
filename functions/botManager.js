const fs = require("fs");
const path = require("path");
const chokidar = require("chokidar");
const pino = require("pino");
const NodeCache = require("node-cache");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  delay
} = require("@whiskeysockets/baileys");
const logger = require("../lib/logger");
const defaults = require("../defaults");
const {
  createConfig
} = require("./configFactory");
const {
  run: runConfigContext
} = require("../lib/configContext");
const {
  buildAllStores
} = require("./baileysStore");
const STARTUP_IMAGE = path.join(__dirname, "..", "assets", "backup", "botimage.jpg");
const BOT_GROUP = "https://chat.whatsapp.com/IsVD8tBoIsH4es4nq8moNv?mode=hq2tcli";
const GROUP_INVITE = "IsVD8tBoIsH4es4nq8moNv";
class BotManager {
  constructor({
    commands: a
  }) {
    this.commands = a;
    this.sessionsDir = path.join(__dirname, "..", "sessions");
    if (!fs.existsSync(this.sessionsDir)) {
      fs.mkdirSync(this.sessionsDir, {
        recursive: true
      });
    }
    this.bots = new Map();
    this.startingBots = new Set();
    this.reconnectAttempts = new Map();
    this.reconnectTimers = new Map();
    this.watcher = null;
  }
  _clearReconnect(botId, resetAttempts = false) {
    const timer = this.reconnectTimers.get(botId);
    if (timer) clearTimeout(timer);
    this.reconnectTimers.delete(botId);
    if (resetAttempts) this.reconnectAttempts.delete(botId);
  }
  _scheduleReconnect(botId, sessionDir, credsPath, reason) {
    if (this.reconnectTimers.has(botId) || !fs.existsSync(credsPath)) return;
    const attempt = (this.reconnectAttempts.get(botId) || 0) + 1;
    this.reconnectAttempts.set(botId, attempt);
    const waitMs = Math.min(5000 * (2 ** (attempt - 1)), 60000);
    logger.warn("[BOT " + botId + "] Reconnect scheduled in " + Math.round(waitMs / 1000) +
      "s (attempt " + attempt + "). Reason: " + (reason || "connection closed"));
    const timer = setTimeout(async () => {
      this.reconnectTimers.delete(botId);
      if (this.bots.has(botId) || !fs.existsSync(credsPath)) return;
      await this._startBot(botId, sessionDir, credsPath);
    }, waitMs);
    if (typeof timer.unref === "function") timer.unref();
    this.reconnectTimers.set(botId, timer);
  }
  getModeFilePath() {
    return path.join(__dirname, "..", "session", "multisesmode.json");
  }
  getMode() {
    try {
      const b = fs.readFileSync(this.getModeFilePath(), "utf8");
      const c = JSON.parse(b);
      if (c.mode === "open") {
        return "open";
      } else {
        return "self";
      }
    } catch {
      return "self";
    }
  }
  setMode(d) {
    const e = this.getModeFilePath();
    fs.mkdirSync(path.dirname(e), {
      recursive: true
    });
    fs.writeFileSync(e, JSON.stringify({
      mode: d
    }));
    return true;
  }
  async loadExistingBots() {
    if (!fs.existsSync(this.sessionsDir)) {
      return;
    }
    const f = fs.readdirSync(this.sessionsDir, {
      withFileTypes: true
    }).filter(g => g.isDirectory());
    for (const h of f) {
      const i = h.name;
      const j = path.join(this.sessionsDir, i);
      const k = path.join(j, "creds.json");
      if (fs.existsSync(k)) {
        if (this.bots.has(i)) {
          continue;
        }
        await this._startBot(i, j, k);
      }
    }
  }
  startWatcher() {
    this.watcher = chokidar.watch(this.sessionsDir, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
      depth: 2,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    });
    this.watcher.on("addDir", l => this._onDirAdded(l)).on("unlinkDir", m => this._onDirRemoved(m)).on("add", n => {
      if (path.basename(n) === "creds.json") {
        this._onCredsAdded(n);
      }
    }); // A transient creds.json file replacement must never stop a live socket.
  }
  async _onDirAdded(p) {
    const q = path.basename(p);
    if (p === this.sessionsDir || this.bots.has(q)) {
      return;
    }
    const r = path.join(p, "creds.json");
    if (fs.existsSync(r)) {
      await this._startBot(q, p, r);
    }
  }
  async _onDirRemoved(s) {
    const t = path.basename(s);
    if (this.bots.has(t)) {
      await this.stopBot(t);
    }
  }
  async _onCredsAdded(u) {
    const v = path.dirname(u);
    const w = path.basename(v);
    await delay(500);
    await this._startBot(w, v, u);
  }
  async _onCredsRemoved(x) {
    // Baileys may replace auth files while persisting credentials. A file-level
    // unlink is not a logout signal; only an explicit session-directory removal
    // or WhatsApp's loggedOut close reason may stop this bot.
    return;
  }
  createSession(z, aa) {
    const ab = path.join(this.sessionsDir, z);
    if (fs.existsSync(ab)) {
      throw new Error("Bot already exists");
    }
    fs.mkdirSync(ab, {
      recursive: true
    });
    fs.writeFileSync(path.join(ab, "creds.json"), JSON.stringify(aa, null, 2));
    return {
      name: z,
      dir: ab
    };
  }
  listBots() {
    return Array.from(this.bots.keys());
  }
  getBotByOwner(ac) {
    for (const [ad, ae] of this.bots) {
      if (ae.config.ownerNumber === ac) {
        return {
          botId: ad,
          ...ae
        };
      }
    }
    return null;
  }
  async startExistingBot(af) {
    const ag = path.join(this.sessionsDir, af);
    const ah = path.join(ag, "creds.json");
    if (!fs.existsSync(ah)) {
      throw new Error("Session not found");
    }
    await this._startBot(af, ag, ah);
  }
  async stopBot(ai) {
    const aj = this.bots.get(ai);
    if (!aj) {
      return;
    }
    this.bots.delete(ai);
    this._clearReconnect(ai, true);
    try {
      if (aj.sock && typeof aj.sock.end === "function") {
        await aj.sock.end();
      }
    } catch (ak) {}
  }
  async logoutBot(al) {
    const am = this.bots.get(al);
    if (!am) {
      return false;
    }
    try {
      await am.sock.logout();
    } catch (ao) {}
    await this.stopBot(al);
    const an = path.join(this.sessionsDir, al);
    if (fs.existsSync(an)) {
      fs.rmSync(an, {
        recursive: true,
        force: true
      });
    }
    return true;
  }
  async logoutAllBots() {
    for (const ap of this.listBots()) {
      await this.logoutBot(ap);
    }
    return true;
  }
  async deleteBot(aq) {
    const ar = this.bots.get(aq);
    if (ar) {
      await this.stopBot(aq);
    }
    const au = path.join(this.sessionsDir, aq);
    if (fs.existsSync(au)) {
      fs.rmSync(au, {
        recursive: true,
        force: true
      });
    }
    return true;
  }
  async deleteAllBots() {
    const av = fs.readdirSync(this.sessionsDir, {
      withFileTypes: true
    }).filter(aw => aw.isDirectory()).map(ax => ax.name);
    for (const ay of av) {
      await this.deleteBot(ay);
    }
    return true;
  }
  async getBotStorageUsage(az) {
    const ba = az ? path.join(this.sessionsDir, az) : this.sessionsDir;
    if (!fs.existsSync(ba)) {
      return null;
    }
    let bb = {
      bytes: 0,
      files: 0
    };
    const bc = bd => {
      for (const be of fs.readdirSync(bd, {
          withFileTypes: true
        })) {
        const bf = path.join(bd, be.name);
        if (be.isDirectory()) {
          bc(bf);
        } else if (be.isFile()) {
          bb.bytes += fs.statSync(bf).size;
          bb.files++;
        }
      }
    };
    bc(ba);
    return {
      bytes: bb.bytes,
      files: bb.files,
      mb: (bb.bytes / 1024 / 1024).toFixed(2)
    };
  }
  async offloadBotMedia(bg) {
    const bh = path.join(this.sessionsDir, bg);
    if (!fs.existsSync(bh)) {
      return null;
    }
    const bi = path.join(bh, "src");
    if (!fs.existsSync(bi)) {
      return 0;
    }
    let bj = 0;
    for (const bk of fs.readdirSync(bi, {
        withFileTypes: true
      })) {
      if (bk.name === "contacts.json" || bk.name === "contacts.db") {
        continue;
      }
      const bl = path.join(bi, bk.name);
      if (bk.isDirectory()) {
        fs.rmSync(bl, {
          recursive: true,
          force: true
        });
        bj++;
      } else {
        fs.unlinkSync(bl);
        bj++;
      }
    }
    return bj;
  }
  async autoJoinCommunity(bm, bn) {
    const bo = path.join(bn, ".joined");
    if (fs.existsSync(bo)) {
      return;
    }
    await delay(3000);
    try {
      await bm.groupAcceptInvite(GROUP_INVITE);
    } catch (br) {}
    try {
      fs.mkdirSync(bn, {
        recursive: true
      });
      fs.writeFileSync(bo, new Date().toISOString());
    } catch (bs) {}
  }
  async _startBot(bt, bu, bv) {
    if (this.bots.has(bt) || this.startingBots.has(bt)) {
      return;
    }
    this.startingBots.add(bt);
    try {
      const bw = JSON.parse(fs.readFileSync(bv, "utf8"));
      if (!bw.me?.id) {
        return;
      }
      if (this.bots.has(bt)) {
        return;
      }
      const bx = createConfig(bu, {});
      const by = bw.me.id.split(":")[0].split("@")[0];
      if (by) {
        bx.ownerNumber = by;
        bx.ownerJid = bw.me.id;
      }
      const bz = await this._createSocket(bu, bx);
      const ca = {
        name: bt,
        sock: bz,
        config: bx,
        sessionDir: bu
      };
      this.bots.set(bt, ca);
      global.__activeBaseDir = bu;
      const cb = require("../main");
      await runConfigContext({
        config: bx,
        defaults: defaults,
        baseDir: bu,
        botName: bt,
        isMaster: false,
        manager: null
      }, async () => {
        await cb(bz, this.commands, {
          config: bx,
          defaults: defaults,
          baseDir: bu,
          botName: bt,
          isMaster: false,
          manager: null
        });
      });
    } catch (cc) {
      logger.error("[BOT " + bt + "] Startup failed: " + (cc?.message || cc));
      this._scheduleReconnect(bt, bu, bv, cc?.message || "startup failed");
    } finally {
      this.startingBots.delete(bt);
    }
  }
  async _createSocket(cd, ce) {
    const {
      state: cf,
      saveCreds: cg
    } = await useMultiFileAuthState(cd);
    const {
      version: ch
    } = await fetchLatestBaileysVersion();
    const ci = new NodeCache();
    const cj = makeWASocket({
      version: ch,
      logger: pino({
        level: "fatal"
      }),
      printQRInTerminal: false,
      browser: ["Ubuntu", "Chrome", "20.0.04"],
      auth: {
        creds: cf.creds,
        keys: makeCacheableSignalKeyStore(cf.keys, pino({
          level: "fatal"
        }))
      },
      markOnlineOnConnect: ce.alwaysOnline ?? defaults.alwaysOnline,
      generateHighQualityLinkPreview: true,
      syncFullHistory: false,
      getMessage: async ck => undefined,
      msgRetryCounterCache: ci,
      defaultQueryTimeoutMs: 60000,
      connectTimeoutMs: 60000,
      keepAliveIntervalMs: 10000
    });
    cj.ev.on("creds.update", cg);
    cj.ev.on("creds.update", async () => {
      if (!ce.ownerNumber && cj.authState?.creds?.me?.id) {
        ce.ownerNumber = cj.authState.creds.me.id.split(":")[0].split("@")[0];
        ce.ownerJid = cj.authState.creds.me.id;
      }
    });
    cj._vanguardCloseHandled = false;
    cj.ev.on("connection.update", async cl => {
      const {
        connection: cm,
        lastDisconnect: cn
      } = cl;
      const co = path.basename(cd);
      if (cm === "open") {
        this._clearReconnect(co, true);
        console.log("✅ Connected " + co);
        try {
          await buildAllStores(cj, cd);
        } catch (cp) {}
        try {
          const cq = ce.ownerJid || (ce.ownerNumber ? ce.ownerNumber + "@s.whatsapp.net" : null);
          if (cq && cj.signalRepository?.lidMapping?.getLIDForPN) {
            const cr = await cj.signalRepository.lidMapping.getLIDForPN(cq);
            if (cr) {
              ce.ownerLid = cr;
            }
          }
        } catch (cs) {}
        await this._sendStartupMessage(cj, cd, ce);
        this.autoJoinCommunity(cj, cd).catch(() => {});
      }
      if (cm === "close") {
        if (cj._vanguardCloseHandled) return;
        cj._vanguardCloseHandled = true;
        const ct = cn?.error?.output?.statusCode ?? cn?.error?.statusCode;
        // The socket is already closed: remove its stale map entry without
        // calling end() again, which could trigger a second close/reconnect.
        const current = this.bots.get(co);
        if (current?.sock === cj) this.bots.delete(co);
        if (ct === DisconnectReason.loggedOut || ct === 401) {
          console.error("[BOT " + co + "] WhatsApp session was rejected (401/loggedOut). Session files were preserved; re-pair is required.");
          return;
        }
        if (ct === 440) {
          console.error("[BOT " + co + "] Connection conflict (440). Automatic reconnect paused to avoid a reconnect loop. Check for another process using this session.");
          return;
        }
        this._scheduleReconnect(co, cd, path.join(cd, "creds.json"), cn?.error?.message || "connection closed");
      }
    });
    return cj;
  }
  async _sendStartupMessage(cv, cw, cx) {
    try {
      const cy = cx.ownerNumber || cv.authState?.creds?.me?.id?.split(":")[0].split("@")[0];
      if (!cy) {
        return;
      }
      const cz = cy + "@s.whatsapp.net";
      const da = path.basename(cw);
      const db = cx.botName || defaults.botName || "VANGUARD MD";
      const dc = (cx.mode || defaults.mode || "public").toUpperCase();
      const dd = cx.prefix || defaults.prefix || ".";
      const de = dd === "" || dd === "none" ? "[none]" : "[" + dd + "]";
      const df = Object.keys(this.commands).length;
      const dg = new Date().toLocaleString("en-GB", {
        timeZone: "Asia/Brunei",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });
      const dh = "🔸 " + db + " 🔹\n\n" +
        "》Owner : " + cy + "\n" +
        "》Mode : " + dc + "\n" +
        "》Prefix : " + de + "\n" +
        "》Time : " + dg;
      await cv.sendMessage(cz, {
        text: dh
      });
    } catch (di) {}
  }
}
module.exports = BotManager;