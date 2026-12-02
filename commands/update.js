"use strict";

const https = require("https");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");
const { promisify } = require("util");
const execFileAsync = promisify(execFile);

const OWNER = "AbeAmm999";
const REPO = "Abe-Amm-Whatsapp-BOT";
const BRANCH = "main";
const RAW_GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_PAT || process.env.GH_PAT || process.env.GITHUB_ACCESS_TOKEN || process.env.GIT_ACCESS_TOKEN || "";
const GITHUB_TOKEN = String(RAW_GITHUB_TOKEN).trim().replace(/^Bearer\s+/i, "").replace(/^["\']|["\']$/g, "");
const ROOT = path.resolve(__dirname, "..");
const MARKER = path.join(ROOT, ".vanguard-update.json");

// Preserve panel credentials, WhatsApp sessions, databases, user settings and installed modules.
const PROTECTED_ROOTS = new Set([
  ".env", ".env.local", ".env.production",
  "config.js", "config.json", "data", "database", "databases",
  "session", "sessions", "auth_info", "auth_info_baileys",
  "node_modules", "assets", "logs", "tmp", "temp",
  ".vanguard-update.json"
]);

module.exports = async function updateCommand(ctx) {
  const { sock, msg, jid, reply, isSudo, isMaster } = ctx;
  if (!isMaster) return reply("❌ *Master Bot Only:* Update is restricted to the master bot.");
  if (!isSudo) return reply("❌ Command restricted to Owner/Sudo only!");

  const status = await sock.sendMessage(jid, { text: "⏳ Checking GitHub for Vanguard MD updates..." }, { quoted: msg });
  const edit = async text => sock.sendMessage(jid, { text, edit: status.key });

  let workDir;
  try {
    if (!GITHUB_TOKEN) throw new Error("No GitHub token was found. Add a read-only token as GITHUB_TOKEN or GH_TOKEN in your panel environment, then restart the bot.");
    const latest = await fetchJSON("https://api.github.com/repos/" + OWNER + "/" + REPO + "/commits/" + BRANCH);
    const latestSha = latest && latest.sha;
    if (!latestSha) throw new Error("GitHub did not return the latest commit.");

    let installedSha = null;
    try { installedSha = JSON.parse(fs.readFileSync(MARKER, "utf8")).sha || null; } catch (_) {}

    if (installedSha === latestSha) return edit("✅ Vanguard MD is already up to date.");

    await edit("⬇️ New GitHub update found. Downloading files...");
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "vanguard-update-"));
    const archive = path.join(workDir, "source.tar.gz");
    const extractDir = path.join(workDir, "source");
    fs.mkdirSync(extractDir);

    await downloadFile("https://codeload.github.com/" + OWNER + "/" + REPO + "/tar.gz/" + latestSha, archive);
    await execFileAsync("tar", ["-xzf", archive, "-C", extractDir, "--strip-components=1"], { timeout: 120000 });

    const oldPackage = readFileIfExists(path.join(ROOT, "package.json"));
    const newPackage = readFileIfExists(path.join(extractDir, "package.json"));
    if (!newPackage) throw new Error("Downloaded source is missing package.json.");

    copyUpdatedTree(extractDir, ROOT);

    if (oldPackage !== newPackage) {
      await edit("📦 Source updated. Installing changed dependencies; this may take a few minutes...");
      await execFileAsync("npm", ["install", "--omit=dev", "--no-audit", "--no-fund", "--legacy-peer-deps"], {
        cwd: ROOT,
        timeout: 600000,
        maxBuffer: 10 * 1024 * 1024
      });
    }

    fs.writeFileSync(MARKER, JSON.stringify({
      sha: latestSha,
      updatedAt: new Date().toISOString(),
      repository: OWNER + "/" + REPO,
      branch: BRANCH
    }, null, 2));

    await edit("✅ Vanguard MD files updated from GitHub.\n♻️ Restarting now to load the new version...\n\nYour panel session and local configuration were preserved.");
    setTimeout(() => process.exit(1), 3000);
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    await edit("❌ Update failed: " + message + "\n\nNo new session ID is needed. Check the panel console before trying again.");
  } finally {
    if (workDir) {
      try { fs.rmSync(workDir, { recursive: true, force: true }); } catch (_) {}
    }
  }
};

function copyUpdatedTree(source, destination) {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const name = entry.name;
    if (PROTECTED_ROOTS.has(name) || name === ".git" || name === ".github") continue;
    const src = path.join(source, name);
    const dest = path.join(destination, name);
    if (entry.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      copyUpdatedTree(src, dest);
    } else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  }
}

function readFileIfExists(file) {
  try { return fs.readFileSync(file, "utf8"); } catch (_) { return null; }
}

function githubHeaders(url) {
  const hostname = new URL(url).hostname;
  const headers = { "User-Agent": "VanguardMD-Updater" };
  if (hostname === "api.github.com") headers.Accept = "application/vnd.github+json";
  if (GITHUB_TOKEN && (hostname === "api.github.com" || hostname === "codeload.github.com")) {
    headers.Authorization = "Bearer " + GITHUB_TOKEN;
  }
  return headers;
}

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: githubHeaders(url)
    }, response => {
      if (response.statusCode !== 200) {
        const code = response.statusCode;
        let errorBody = "";
        response.setEncoding("utf8");
        response.on("data", chunk => errorBody += chunk);
        response.on("end", () => {
          let detail = "";
          try { detail = JSON.parse(errorBody).message || ""; } catch (_) {}
          if (code === 404) {
            return reject(new Error("GitHub returned HTTP 404. The repository is private, and the token configured in the panel may be invalid, expired, or missing access to " + OWNER + "/" + REPO + ". Check that the panel token has read access to this repository and is stored without the word Bearer."));
          }
          reject(new Error("GitHub API returned HTTP " + code + (detail ? ": " + detail : "") + "."));
        });
        return;
      }
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("end", () => {
        try { resolve(JSON.parse(body)); }
        catch (_) { reject(new Error("GitHub returned invalid JSON.")); }
      });
    }).on("error", reject);
  });
}

function downloadFile(url, destination, redirects = 5) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: githubHeaders(url) }, response => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
        response.resume();
        if (redirects <= 0) return reject(new Error("Too many GitHub download redirects."));
        return downloadFile(response.headers.location, destination, redirects - 1).then(resolve, reject);
      }
      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error("GitHub download returned HTTP " + response.statusCode + "."));
      }
      const output = fs.createWriteStream(destination);
      response.pipe(output);
      output.on("finish", () => output.close(resolve));
      output.on("error", reject);
    }).on("error", reject);
  });
}
