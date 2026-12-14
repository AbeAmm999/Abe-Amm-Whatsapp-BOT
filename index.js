;
(() => {
  const {
    execSync: a
  } = require("child_process");
  const b = require("fs");
  const c = require("path");
  const d = c.join(__dirname, "node_modules", "@whiskeysockets", "baileys");
  if (!b.existsSync(d)) {
    console.log("[36m[VANGUARD MD][0m Dependencies not found. Installing...");
    try {
      a("npm install --legacy-peer-deps", {
        stdio: "inherit",
        cwd: __dirname
      });
      console.log("[32m[✅ DONE][0m Starting bot...\n");
    } catch (e) {
      console.error("[31m[❌ ERROR][0m npm install failed");
      process.exit(1);
    }
  }
})();
try {
  require("dotenv").config();
} catch (f) {}
require("./lib/noisesilencer");
const path = require("path");
const fs = require("fs");
const logger = require("./lib/logger");
const myTmp = path.join(__dirname, "tmp");
if (!fs.existsSync(myTmp)) {
  fs.mkdirSync(myTmp, {
    recursive: true
  });
}
process.env.TMPDIR = myTmp;
process.env.TEMP = myTmp;
process.env.TMP = myTmp;
const TEMP_FILE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const TEMP_CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;
const cleanupTemporaryFiles = () => {
  const root = myTmp;
  const cutoff = Date.now() - TEMP_FILE_MAX_AGE_MS;
  const walk = dir => {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const entry of entries) {
      const target = path.join(dir, entry.name);
      try {
        const stat = fs.lstatSync(target);
        if (stat.isDirectory() && !stat.isSymbolicLink()) {
          walk(target);
          try {
            if (fs.readdirSync(target).length === 0 && stat.mtimeMs < cutoff) {
              fs.rmdirSync(target);
            }
          } catch (_) {}
        } else if (stat.mtimeMs < cutoff) {
          fs.unlinkSync(target);
        }
      } catch (_) {}
    }
  };
  walk(root);
};
cleanupTemporaryFiles();
setInterval(cleanupTemporaryFiles, TEMP_CLEANUP_INTERVAL_MS).unref?.();
const ffmpeg = require("fluent-ffmpeg");
let ffmpegBinary = "ffmpeg";
try {
  ffmpegBinary = require("ffmpeg-static") || ffmpegBinary;
} catch (_) {}
ffmpeg.setFfmpegPath(ffmpegBinary);
// Use the system ffprobe when available; ffmpeg-static does not bundle ffprobe.
ffmpeg.setFfprobePath(process.env.FFPROBE_PATH || "ffprobe");
process.env.NEWSLETTER_ID = "120363401831624774@newsletter";
process.env.NEWSLETTER_NAME = "VANGUARD MD";
process.env.NEWSLETTER_ACCESSIBILITY_TEXT = "@VANGUARDMD";
const originalLog = console.log;
const originalError = console.error;
const originalWarn = console.warn;
const isCryptoDump = l => {
  const m = l.map(n => typeof n === "string" ? n : JSON.stringify(n)).join(" ");
  return m.includes("chainKey") || m.includes("ephemeralKeyPair") || m.includes("registrationId") || m.includes(
    "rootKey") || m.includes("baseKey") || m.includes("currentRatchet") || m.includes("<Buffer") || m.includes(
    "pubKey") && m.includes("privKey");
};
console.log = (...o) => {
  if (isCryptoDump(o)) {
    return;
  }
  originalLog.apply(console, o);
};
console.error = (...p) => {
  if (isCryptoDump(p)) {
    return;
  }
  originalError.apply(console, p);
};
console.warn = (...q) => {
  if (isCryptoDump(q)) {
    return;
  }
  originalWarn.apply(console, q);
};
const commandsPath = path.join(__dirname, "commands");
if (!fs.existsSync(commandsPath)) {
  throw new Error("Commands folder not found: " + commandsPath);
}
const commands = {};
const commandFiles = fs.readdirSync(commandsPath).filter(r => r.endsWith(".js"));
for (const file of commandFiles) {
  const fullPath = path.join(commandsPath, file);
  try {
    const plugin = require(fullPath);
    commands[path.basename(file, ".js")] = plugin;
    logger.info("Loaded: " + path.basename(file, ".js"));
  } catch (s) {
    logger.error("SKIP: Failed to load " + file);
    logger.error("Path: " + fullPath);
    logger.error(s.stack);
  }
}

// Register compact independent status-delay aliases without creating 70 files.
const makeStatusDelayCommand = require("./lib/statusDelayCommand");
for (const feature of ["autoviewstatus", "autosrstatus"]) {
  for (const seconds of [10, 20, 30, 40, 50]) {
    const command = feature + seconds + "s";
    commands[command] = makeStatusDelayCommand(feature, seconds * 1000);
  }
  for (let minutes = 1; minutes <= 30; minutes++) {
    const command = feature + minutes + "m";
    commands[command] = makeStatusDelayCommand(feature, minutes * 60000);
  }
}
// Sticker Reaction aliases all point to the single commands/react.js router.
for (const alias of ["sr","sr1","sr2","sr3","sr4","sr5","sr6","sr7","sr8","sr9","sr10","usr","ssr","lsr","rsr","srm","asr","asr1","asr2","asr3","asr4","asr5","asr6","asr7","asr8","asr9","asr10","src","srcon","srcoff","srcdel","secdelall"]) {
  commands[alias] = commands.react;
}
const BotManager = require("./functions/botManager");
const {
  startMasterSession
} = require("./functions/masterSession");
async function launch() {
  const t = new BotManager({
    commands: commands
  });
  const u = await startMasterSession(commands, t);
  if (u) {
    console.log("✅ Connected master");
  }
  await t.loadExistingBots();
  t.startWatcher();
}
process.on("uncaughtException", v => {
  if (v?.code === "UND_ERR_SOCKET") {
    return;
  }
  if (v?.message === "terminated") {
    return;
  }
  if (v?.message?.includes("other side closed")) {
    return;
  }
  console.error(v);
});
process.on("unhandledRejection", w => {
  if (w?.code === "UND_ERR_SOCKET") {
    return;
  }
  if (w?.message === "terminated") {
    return;
  }
  console.error(w);
});
launch().catch(x => {
  console.error("Fatal error during launch:", x);
  process.exit(1);
});