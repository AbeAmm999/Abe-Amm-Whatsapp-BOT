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
const http = require("http");

// Render Web Service health endpoint; exposes no bot credentials or controls.
const healthPort = Number(process.env.PORT || 3000);
const healthServer = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ status: "ok", service: "vanguard-md" }));
    return;
  }
  res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ status: "not_found" }));
});
healthServer.listen(healthPort, "0.0.0.0", () => {
  logger.info("[HEALTH] HTTP health endpoint listening on port " + healthPort);
});
healthServer.on("error", error => {
  logger.error("[HEALTH] HTTP server error:", error.message);
});
const myTmp = path.join(__dirname, "tmp");
if (!fs.existsSync(myTmp)) {
  fs.mkdirSync(myTmp, {
    recursive: true
  });
}
process.env.TMPDIR = myTmp;
process.env.TEMP = myTmp;
process.env.TMP = myTmp;
setInterval(() => {
  const g = process.env.TMPDIR;
  fs.readdirSync(g).forEach(h => {
    const i = path.join(g, h);
    const j = fs.statSync(i);
    if (Date.now() - j.mtimeMs > 600000) {
      try {
        fs.unlinkSync(i);
      } catch (k) {}
    }
  });
}, 7200000);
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
// Recursively discover command modules. This supports categorized subfolders
// and avoids hosting-panel file-list limits on a single large directory.
function discoverCommandFiles(dir) {
  const discovered = [];
  for ( (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) discovered.push(...discoverCommandFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".js")) discovered.push(fullPath);
  }
  return discovered.sort((a, b) => a.localeCompare(b));
}
const commandFiles = discoverCommandFiles(commandsPath);
for (const fullPath of commandFiles) {
  const file = path.relative(commandsPath, fullPath);
  const commandName = path.basename(file, ".js");
  try {
    const plugin = require(fullPath);
    commands[commandName] = plugin;
    logger.info("Loaded: " + commandName + " (" + file + ")");
  } catch (s) {
    logger.error("SKIP: Failed to load " + file);
    logger.error("Path: " + fullPath);
    logger.error(s.stack);
  }
}
logger.info("Command loader finished: " + Object.keys(commands).length + " command modules discovered.");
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