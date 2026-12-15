const fs = require("fs");
const path = require("path");
const readline = require("readline");
const pino = require("pino");
const NodeCache = require("node-cache");
const chalk = require("chalk");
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
const SESSION_DIR = path.join(__dirname, "..", "session");
const SESSIONS_DIR = path.join(__dirname, "..", "sessions");
const CONFIG_FILE = path.join(__dirname, "..", "data", "config.json");
const STARTUP_IMAGE = path.join(__dirname, "..", "assets", "backup", "botimage.jpg");
const BOT_GROUP = "https://chat.whatsapp.com/IsVD8tBoIsH4es4nq8moNv?mode=hq2tcli";
const GROUP_INVITE = "IsVD8tBoIsH4es4nq8moNv";
if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, {
    recursive: true
  });
}
if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, {
    recursive: true
  });
}
const hasTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const rl = hasTTY ? readline.createInterface({
  input: process.stdin,
  output: process.stdout
}) : null;
const question = a => rl ? new Promise(b => rl.question(a, b)) : Promise.resolve("");
const cleanPhone = c => String(c || "").replace(/[^0-9]/g, "").trim();
const hasExistingSession = () => {
  try {
    const d = fs.readdirSync(SESSION_DIR);
    if (!d.includes("creds.json")) {
      return false;
    }
    const e = d.filter(f => f.startsWith("app-state-sync-key-") || f.startsWith("app-state-sync-version-") || f
      .startsWith("sender-key-") || f.startsWith("session-") || f.startsWith("pre-key-"));
    return e.length >= 2;
  } catch {
    return false;
  }
};
const loadSessionFromId = async g => {
  if (!g.startsWith("VANGUARD-MD;")) {
    throw new Error("Invalid format");
  }
  const h = g.replace("VANGUARD-MD;", "");
  if (!h || h.length < 100) {
    throw new Error("Session data too short");
  }
  const i = Buffer.from(h, "base64");
  const j = JSON.parse(i.toString("utf8"));
  if (!j || !j.me || !j.me.id) {
    throw new Error("Invalid creds.json structure");
  }
  fs.rmSync(SESSION_DIR, {
    recursive: true,
    force: true
  });
  fs.mkdirSync(SESSION_DIR, {
    recursive: true
  });
  fs.writeFileSync(path.join(SESSION_DIR, "creds.json"), i);
};
const getEnvPhone = () => cleanPhone(process.env.PHONE_NUMBER || process.env.PHONE || "");
const resolvePhone = async (k = "") => {
  const l = cleanPhone(k);
  if (l) {
    return l;
  }
  const m = getEnvPhone();
  if (m) {
    return m;
  }
  if (rl) {
    console.log(chalk.white("\n  Enter WhatsApp number with country code"));
    console.log(chalk.gray("  Example: 6738999443\n"));
    const n = await question(chalk.green("  ➤ Number: "));
    const o = cleanPhone(n);
    if (!o || o.length < 7) {
      console.error("Invalid number");
      process.exit(1);
    }
    return o;
  }
  console.error("No PHONE_NUMBER configured");
  process.exit(1);
};
const autoJoinCommunity = async (p, q) => {
  const r = path.join(q, ".joined");
  if (fs.existsSync(r)) {
    return;
  }
  await delay(3000);
  try {
    await p.groupAcceptInvite(GROUP_INVITE);
  } catch (u) {}
  try {
    fs.mkdirSync(q, {
      recursive: true
    });
    fs.writeFileSync(r, new Date().toISOString());
  } catch (v) {}
};
let pairingRequested = false;
let masterReconnectAttempts = 0;
let masterReconnectTimer = null;
const scheduleMasterReconnect = (phone, config, commands, manager, reason) => {
  if (masterReconnectTimer) return;
  masterReconnectAttempts += 1;
  const waitMs = Math.min(5000 * (2 ** (masterReconnectAttempts - 1)), 60000);
  logger.warn("[MASTER] Reconnect scheduled in " + Math.round(waitMs / 1000) +
    "s (attempt " + masterReconnectAttempts + "). Reason: " + (reason || "connection closed"));
  masterReconnectTimer = setTimeout(() => {
    masterReconnectTimer = null;
    startVanguard(phone, config, commands, manager).catch(error => {
      logger.error("[MASTER] Reconnect attempt failed:", error?.message || error);
      scheduleMasterReconnect(phone, config, commands, manager, error?.message);
    });
  }, waitMs);
  if (typeof masterReconnectTimer.unref === "function") masterReconnectTimer.unref();
};
async function startVanguard(w = null, x, y, z = null) {
  try {
    const {
      state: aa,
      saveCreds: ab
    } = await useMultiFileAuthState(SESSION_DIR);
    const {
      version: ac
    } = await fetchLatestBaileysVersion();
    const ad = new NodeCache();
    const ae = hasExistingSession();
    const af = aa.creds?.me?.id ? aa.creds.me.id.split(":")[0].split("@")[0] : null;
    if (af) {
      x.ownerNumber = af;
      x.ownerJid = aa.creds.me.id;
    }
    let ag = "";
    if (!aa.creds.registered) {
      ag = await resolvePhone(w);
      ag = cleanPhone(ag);
      if (!ag || ag.length < 7) {
        process.exit(1);
      }
    }
    const ah = makeWASocket({
      version: ac,
      logger: pino({
        level: "fatal"
      }),
      printQRInTerminal: false,
      browser: ["Ubuntu", "Chrome", "20.0.04"],
      auth: {
        creds: aa.creds,
        keys: makeCacheableSignalKeyStore(aa.keys, pino({
          level: "fatal"
        }))
      },
      markOnlineOnConnect: x.alwaysOnline || defaults.alwaysOnline,
      generateHighQualityLinkPreview: true,
      syncFullHistory: false,
      // Receive messages sent from this linked account as well (self-chat commands).
      emitOwnEvents: true,
      getMessage: async al => undefined,
      msgRetryCounterCache: ad,
      defaultQueryTimeoutMs: 60000,
      connectTimeoutMs: 60000,
      keepAliveIntervalMs: 10000
    });
    // Per-socket lifecycle guards: prevent duplicate initialization/reconnects.
    let reconnectScheduled = false;
    ah._vanguardMainInitialized = false;
    ah.ev.on("creds.update", ab);
    ah.ev.on("creds.update", async () => {
      if (!x.ownerNumber && ah.authState?.creds?.me?.id) {
        x.ownerNumber = ah.authState.creds.me.id.split(":")[0].split("@")[0];
        x.ownerJid = ah.authState.creds.me.id;
      }
    });
    const {
      getContactsDb: ai,
      bulkUpsertContacts: aj
    } = require("../lib/contactsDatabase");
    ai();
    const ak = am => {
      if (am && am.length) {
        try {
          aj(am);
        } catch (an) {}
      }
    };
    ah.ev.on("contacts.upsert", ak);
    ah.ev.on("contacts.update", ak);
    ah.ev.on("messaging-history.set", ({
      contacts: ao
    }) => ak(ao));
    ah.ev.on("connection.update", async ap => {
      const {
        connection: aq,
        lastDisconnect: ar
      } = ap;
      if (aq === "connecting" && !aa.creds.registered && ag && !pairingRequested) {
        pairingRequested = true;
        await delay(5000);
        try {
          let au = await ah.requestPairingCode(ag);
          au = au?.match(/.{1,4}/g)?.join("-") || au;
          console.log(chalk.bgBlack.yellow.bold("  🔑  PAIRING CODE: ") + " " + chalk.bgBlack.green.bold(au));
          console.log(chalk.yellow("\n  👉 WhatsApp → Linked Devices → Link with phone number\n"));
        } catch (av) {
          pairingRequested = false;
        }
      }
      if (aq === "open" && !ah._vanguardMainInitialized) {
        ah._vanguardMainInitialized = true;
        reconnectScheduled = false;
        masterReconnectAttempts = 0;
        if (masterReconnectTimer) {
          clearTimeout(masterReconnectTimer);
          masterReconnectTimer = null;
        }
        if (rl) {
          rl.close();
        }
        pairingRequested = false;
        console.log("✅ Connected master");
        // Group metadata loading must never block registration of message
        // handlers. Run the potentially slow store build and admin cache refresh
        // in the background after the socket is already connected.
        Promise.resolve().then(async () => {
          try {
            const groupData = await buildAllStores(ah, SESSION_DIR);
            if (groupData) {
              const { updateGroupCache, sleep } = require("../lib/utils");
              for (const [groupJid, groupInfo] of Object.entries(groupData)) {
                try {
                  const botJid = ah.user?.id || "";
                  const botNumber = botJid.split(":")[0].split("@")[0];
                  const botPn = botNumber + "@s.whatsapp.net";
                  const botIsAdmin = groupInfo.participants?.some(participant => {
                    const participantId = participant.id || participant.lid || "";
                    return (participantId === botPn || participantId.split(":")[0].split("@")[0] === botNumber) &&
                      (participant.admin === "admin" || participant.admin === "superadmin");
                  });
                  if (botIsAdmin) updateGroupCache(groupJid, groupInfo);
                } catch (cacheError) {
                  logger.warn("[MASTER] Group cache update skipped: " + (cacheError?.message || cacheError));
                }
                await sleep(1000);
              }
            }
          } catch (storeError) {
            logger.warn("[MASTER] Background group-store build failed: " + (storeError?.message || storeError));
          }
          try {
            const { updateGroupCache, sleep } = require("../lib/utils");
            const groups = await ah.groupFetchAllParticipating();
            for (const [groupJid, groupInfo] of Object.entries(groups || {})) {
              try {
                const botJid = ah.user?.id || "";
                const botNumber = botJid.split(":")[0].split("@")[0];
                const botPn = botNumber + "@s.whatsapp.net";
                const botIsAdmin = groupInfo.participants?.some(participant => {
                  const participantId = participant.id || participant.lid || "";
                  return (participantId === botPn || participantId.split(":")[0].split("@")[0] === botNumber) &&
                    (participant.admin === "admin" || participant.admin === "superadmin");
                });
                if (botIsAdmin) updateGroupCache(groupJid, groupInfo);
              } catch (cacheError) {
                logger.debug("[MASTER] Group admin cache skipped: " + (cacheError?.message || cacheError));
              }
              await sleep(1000);
            }
          } catch (groupError) {
            logger.warn("[MASTER] Background group metadata refresh failed: " + (groupError?.message || groupError));
          }
        });
        try {
          const bb = x.ownerJid || (x.ownerNumber ? x.ownerNumber + "@s.whatsapp.net" : null);
          if (bb && ah.signalRepository?.lidMapping?.getLIDForPN) {
            const bc = await ah.signalRepository.lidMapping.getLIDForPN(bb);
            if (bc) {
              x.ownerLid = bc;
            }
          }
        } catch (bd) {}
        await delay(1000);
        try {
          const bq = (x.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
          const br = x.ownerNumber || defaults.ownerNumber || "Not set";
          const bs = x.botName || defaults.botName || "VANGUARD MD";
          const bt = (x.mode || defaults.mode || "public").toUpperCase();
          const bu = x.prefix || defaults.prefix || ".";
          const bv = bu === "" || bu === "none" ? "[none]" : "[" + bu + "]";
          const bw = Object.keys(y).length;
          const bx = new Date().toLocaleString("en-GB", {
            timeZone: "Asia/Brunei",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
          });
          const by = "🔸 " + bs + " 🔹\n\n" +
            "》Owner : " + br + "\n" +
            "》Mode : " + bt + "\n" +
            "》Prefix : " + bv + "\n" +
            "》Time : " + bx;
          await ah.sendMessage(bq, {
            text: by
          });
        } catch (bz) {}
        const {
          startCleanupScheduler: aw
        } = require("../lib/messageStore");
        aw();
        try {
          const {
            startAutoBio: ca
          } = require("../commands/autobio");
          if (x.autoBio ?? defaults.autoBio ?? false) {
            ca(ah);
          }
        } catch (cb) {}
        autoJoinCommunity(ah, SESSION_DIR).catch(() => {});
        global.__activeBaseDir = SESSION_DIR;
        const az = require("../main");
        await runConfigContext({
          config: x,
          defaults: defaults,
          baseDir: SESSION_DIR,
          botName: "master",
          isMaster: true,
          manager: z
        }, async () => {
          await az(ah, y, {
            config: x,
            defaults: defaults,
            baseDir: SESSION_DIR,
            botName: "master",
            isMaster: true,
            manager: z
          });
        });
      }
      if (aq === "close") {
        if (reconnectScheduled) {
          return;
        }
        reconnectScheduled = true;
        const closeError = ar?.error;
        const cd = closeError?.output?.statusCode ?? closeError?.statusCode;
        const closeMessage = closeError?.message || "No disconnect message supplied";
        const closeDiagnostics = {
          statusCode: cd ?? null,
          errorCode: closeError?.code ?? null,
          message: closeMessage,
          outputPayload: closeError?.output?.payload ?? null,
          causeCode: closeError?.cause?.code ?? null,
          causeMessage: closeError?.cause?.message ?? null,
          data: closeError?.data ?? null
        };
        let closeDiagnosticsText;
        try {
          closeDiagnosticsText = JSON.stringify(closeDiagnostics);
        } catch (_) {
          closeDiagnosticsText = String(closeMessage);
        }
        logger.warn("[MASTER] Connection closed; diagnostics: " + closeDiagnosticsText);
        if (cd === 440) {
          logger.error("[MASTER] Connection conflict (440). Another device or bot process is using this WhatsApp session. Automatic reconnect is paused to prevent a reconnect loop. Stop the other instance, then restart this bot.");
          try { ah.end(new Error("WhatsApp session connection conflict")); } catch (_) {}
          return;
        }
        if (cd === DisconnectReason.loggedOut || cd === 401) {
          logger.error("[MASTER] WhatsApp rejected the saved session (401/loggedOut). Authentication files were preserved. Check Linked Devices; if this entry is stale, remove it and pair the master again using a fresh pairing code. Reason: " + closeMessage);
          try { ah.end(new Error("WhatsApp authentication rejected; manual re-pair required")); } catch (_) {}
          return;
        }
        pairingRequested = false;
        // The closed socket is discarded; reuse the saved auth state on the next attempt.
        scheduleMasterReconnect(w, x, y, z, closeMessage);
      }
    });
    ah.ev.on("call", async ci => {
      try {
        const {
          handleCall: cj
        } = require("../lib/anticallhelper");
        const ck = (x.ownerNumber || defaults.ownerNumber) + "@s.whatsapp.net";
        for (const cl of ci) {
          await cj(ah, cl, ck);
        }
      } catch (cm) {}
    });
    return ah;
  } catch (cn) {
    logger.error("[MASTER] Socket startup failed:", cn?.message || cn);
    scheduleMasterReconnect(w, x, y, z, cn?.message || "socket startup failed");
    return null;
  }
}
async function pairMasterFlow(co, cp) {
  const cq = (process.env.SESSION_ID || "").trim();
  const cr = getEnvPhone();
  if (cq.startsWith("VANGUARD-MD;")) {
    const cv = createConfig(SESSION_DIR, {});
    return await runConfigContext({
      config: cv,
      defaults: defaults,
      baseDir: SESSION_DIR,
      botName: "master",
      isMaster: true,
      manager: cp
    }, async () => {
      await loadSessionFromId(cq);
      return await startVanguard(null, cv, co, cp);
    });
  }
  if (cr) {
    const cw = createConfig(SESSION_DIR, {});
    return await runConfigContext({
      config: cw,
      defaults: defaults,
      baseDir: SESSION_DIR,
      botName: "master",
      isMaster: true,
      manager: cp
    }, async () => {
      return await startVanguard(cr, cw, co, cp);
    });
  }
  if (!hasTTY) {
    console.error("⚠️ Cannot pair master: no PHONE_NUMBER/SESSION_ID env and no interactive terminal.");
    process.exit(1);
  }
  console.log(chalk.cyan("\n🌐 Choose How to Connect 🌐"));
  console.log(chalk.white("1. Phone Number"));
  console.log(chalk.white("2. SESSION_ID"));
  const cs = (await question(chalk.green("  ➤ 1 or 2: "))).trim();
  if (cs === "2") {
    console.log(chalk.white("Paste SESSION_ID:"));
    const cx = (await question(chalk.green("  ➤ Session ID: "))).trim();
    if (!cx.startsWith("VANGUARD-MD;")) {
      console.error("Invalid SESSION_ID format.");
      process.exit(1);
    }
    const cy = createConfig(SESSION_DIR, {});
    return await runConfigContext({
      config: cy,
      defaults: defaults,
      baseDir: SESSION_DIR,
      botName: "master",
      isMaster: true,
      manager: cp
    }, async () => {
      await loadSessionFromId(cx);
      return await startVanguard(null, cy, co, cp);
    });
  }
  const ct = await resolvePhone("");
  const cu = createConfig(SESSION_DIR, {});
  return await runConfigContext({
    config: cu,
    defaults: defaults,
    baseDir: SESSION_DIR,
    botName: "master",
    isMaster: true,
    manager: cp
  }, async () => {
    return await startVanguard(ct, cu, co, cp);
  });
}
async function startMasterSession(cz, da = null) {
  const db = (process.env.SESSION_ID || "").trim();
  const dc = getEnvPhone();
  if (hasExistingSession() || db.startsWith("VANGUARD-MD;") || dc) {
    const de = createConfig(SESSION_DIR, {});
    return await runConfigContext({
      config: de,
      defaults: defaults,
      baseDir: SESSION_DIR,
      botName: "master",
      isMaster: true,
      manager: da
    }, async () => {
      if (db && db.startsWith("VANGUARD-MD;") && !hasExistingSession()) {
        await loadSessionFromId(db);
      }
      const df = dc || "";
      if (hasExistingSession() || db.startsWith("VANGUARD-MD;")) {
        return await startVanguard(df || null, de, cz, da);
      } else if (df) {
        return await startVanguard(df, de, cz, da);
      }
      return null;
    });
  }
  const dd = fs.existsSync(SESSIONS_DIR) ? fs.readdirSync(SESSIONS_DIR, {
    withFileTypes: true
  }).filter(dg => dg.isDirectory()) : [];
  if (dd.length > 0) {
    console.log(chalk.cyan("\n🔹 Sub-Bots Are Already Active But Master Missing 🔹"));
    if (!hasTTY) {
      console.log(chalk.yellow("ℹ️ No interactive input. Continuing with sub-bots only."));
      return null;
    }
    console.log(chalk.yellow("⚠️ Continue Or Pair Master ❓"));
    console.log(chalk.white("1. Pair master"));
    console.log(chalk.white("2. Continue"));
    const dh = (await question(chalk.green("  ➤ 1 or 2: "))).trim();
    if (dh === "2") {
      return null;
    }
    if (dh !== "1") {
      console.log("Invalid choice, continuing with sub-bots.");
      return null;
    }
    return await pairMasterFlow(cz, da);
  }
  if (!hasTTY) {
    console.error("⚠️ No master session, no env credentials, and no sub-bots. Exiting.");
    process.exit(1);
  }
  return await pairMasterFlow(cz, da);
}
module.exports = {
  startMasterSession: startMasterSession
};