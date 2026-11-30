'use strict';

const fs = require("fs");
const path = require("path");
const {
  execSync
} = require("child_process");
const {
  get
} = require("./configContext");
const THRESHOLDS = {
  WARNING: 80,
  CRITICAL: 90,
  EMERGENCY: 95
};
let monitorInterval = null;
let lastCleanup = 0;
const CLEANUP_COOLDOWN = 300000;
const getStorageUsage = () => {
  try {
    const a = parseInt(execSync("du -sm ~ | cut -f1", {
      encoding: "utf8"
    }).trim());
    const b = parseInt(execSync("df -k ~ | tail -1 | awk '{print $2}'", {
      encoding: "utf8"
    }).trim());
    const c = Math.round(b / 1024);
    const d = Math.max(c - a, 0);
    const e = Math.round(a / c * 100);
    return {
      usedMB: a,
      limitMB: c,
      leftMB: d,
      percentUsed: e
    };
  } catch (f) {
    console.error("[STORAGE-GUARD] Failed:", f.message);
    return {
      usedMB: 0,
      limitMB: 0,
      leftMB: 0,
      percentUsed: 0
    };
  }
};
const formatMB = g => {
  if (g >= 1024) {
    return (g / 1024).toFixed(2) + " GB";
  }
  return g + " MB";
};
const clearDir = (h, i = null) => {
  try {
    if (!fs.existsSync(h)) {
      return {
        count: 0,
        freedMB: 0
      };
    }
    const j = fs.readdirSync(h);
    let k = 0;
    let l = 0;
    for (const m of j) {
      if (i && m === i) {
        continue;
      }
      try {
        const n = path.join(h, m);
        const o = fs.statSync(n);
        l += o.size;
        if (o.isDirectory()) {
          fs.rmSync(n, {
            recursive: true,
            force: true
          });
        } else {
          fs.unlinkSync(n);
        }
        k++;
      } catch (p) {
        console.error("[STORAGE-GUARD] Failed deleting:", m);
      }
    }
    return {
      count: k,
      freedMB: Math.round(l / 1024 / 1024)
    };
  } catch (q) {
    console.error("[STORAGE-GUARD] clearDir error:", q.message);
    return {
      count: 0,
      freedMB: 0
    };
  }
};
const performCleanup = () => {
  const r = Date.now();
  if (r - lastCleanup < CLEANUP_COOLDOWN) {
    console.log("[STORAGE-GUARD] Cleanup cooldown active");
    return null;
  }
  const s = get().baseDir || path.join(__dirname, "..");
  console.log("[STORAGE-GUARD] Auto cleanup triggered for", s);
  let t = 0;
  let u = 0;
  const v = [path.join(s, "src", "session_media"), path.join(s, "src", "session_msgs"), path.join(s, "src",
    "session_statuses"), path.join(s, "src", "session_vo"), path.join(s, "tmp")];
  for (const w of v) {
    const x = clearDir(w);
    t += x.count;
    u += x.freedMB;
  }
  lastCleanup = r;
  console.log("[STORAGE-GUARD] Cleaned", t, "files | Freed", formatMB(u));
  return {
    totalFiles: t,
    totalFreed: u
  };
};
const monitorCheck = () => {
  const y = getStorageUsage();
  if (!y.limitMB) {
    return;
  }
  const z = y.percentUsed;
  let aa = "OK";
  if (z >= THRESHOLDS.EMERGENCY) {
    aa = "EMERGENCY";
  } else if (z >= THRESHOLDS.CRITICAL) {
    aa = "CRITICAL";
  } else if (z >= THRESHOLDS.WARNING) {
    aa = "WARNING";
  }
  if (aa !== "OK") {
    console.log("[STORAGE-GUARD]", aa, "| Used:", y.usedMB + "MB", "| Left:", y.leftMB + "MB", "|", z + "%");
  }
  if (aa === "EMERGENCY") {
    performCleanup();
    const ab = getStorageUsage();
    console.log("[STORAGE-GUARD] After cleanup:", ab.percentUsed + "%");
  }
};
const startMonitoring = (ac = 5) => {
  if (monitorInterval) {
    return;
  }
  console.log("[STORAGE-GUARD] Storage guard initialized");
  console.log("[STORAGE-GUARD] Monitoring every", ac, "minutes");
  const ad = getStorageUsage();
  console.log("[STORAGE-GUARD] Current:", ad.usedMB + "MB /", ad.limitMB + "MB", "(" + ad.percentUsed + "%)");
  console.log("[STORAGE-GUARD] Free:", ad.leftMB + "MB");
  console.log("[STORAGE-GUARD] Thresholds:", THRESHOLDS);
  if (ad.percentUsed >= THRESHOLDS.EMERGENCY) {
    console.log("[STORAGE-GUARD] Emergency usage detected");
    performCleanup();
  }
  const ae = ac * 60 * 1000;
  monitorInterval = setInterval(() => {
    monitorCheck();
  }, ae);
  console.log("[STORAGE-GUARD] Monitoring active");
};
const stopMonitoring = () => {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
    console.log("[STORAGE-GUARD] Monitoring stopped");
  }
};
module.exports = {
  startMonitoring: startMonitoring,
  stopMonitoring: stopMonitoring,
  getStorageUsage: getStorageUsage,
  performCleanup: performCleanup,
  clearDir: clearDir,
  formatMB: formatMB,
  THRESHOLDS: THRESHOLDS
};