'use strict';

const fs = require("fs");
const path = require("path");
const util = require("util");
const {
  get
} = require("./configContext");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}

function getLogDir() {
  return path.join(getBaseDir(), "logs");
}

function getLogFile() {
  return path.join(getLogDir(), "message-debug.log");
}
const colors = {
  reset: "[0m",
  bright: "[1m",
  dim: "[2m",
  red: "[31m",
  green: "[32m",
  yellow: "[33m",
  blue: "[34m",
  magenta: "[35m",
  cyan: "[36m",
  white: "[37m"
};
const timestamp = () => {
  const b = new Date();
  return b.toISOString().replace("T", " ").slice(0, -5);
};
const deepInspect = (c, d = 10) => {
  return util.inspect(c, {
    showHidden: false,
    depth: d,
    colors: false,
    maxArrayLength: 50,
    breakLength: 80,
    compact: false
  });
};
const getMessageTypes = e => {
  if (!e) {
    return [];
  }
  const f = [];
  const g = (h, i = "") => {
    if (!h || typeof h !== "object") {
      return;
    }
    Object.keys(h).forEach(j => {
      const k = i ? i + "." + j : j;
      if (j.endsWith("Message") || j.includes("viewOnce") || j.includes("ephemeral")) {
        f.push(k);
      }
      if (typeof h[j] === "object" && h[j] !== null && !Array.isArray(h[j])) {
        g(h[j], k);
      }
    });
  };
  g(e);
  return f;
};
const checkViewOnceIndicators = l => {
  const m = {
    wrappers: [],
    flags: [],
    properties: []
  };
  const n = (o, p = "message") => {
    if (!o || typeof o !== "object") {
      return;
    }
    Object.keys(o).forEach(q => {
      const r = p + "." + q;
      const s = o[q];
      if (q.includes("viewOnce") || q.includes("ViewOnce")) {
        m.wrappers.push({
          path: r,
          key: q,
          type: typeof s,
          hasMessage: s && s.message ? "YES" : "NO"
        });
      }
      if (q === "viewOnce" && typeof s === "boolean") {
        m.flags.push({
          path: r,
          value: s
        });
      }
      if (q.includes("ephemeral") || q.includes("Ephemeral")) {
        m.properties.push({
          path: r,
          key: q
        });
      }
      if (typeof s === "object" && s !== null && !Array.isArray(s)) {
        n(s, r);
      }
    });
  };
  n(l);
  return m;
};
const logMessage = (t, u = "MESSAGE") => {
  const v = timestamp();
  const w = "═".repeat(80);
  const x = "─".repeat(80);
  let y = "\n" + w + "\n";
  y += colors.cyan + "[" + v + "] " + u + colors.reset + "\n";
  y += w + "\n\n";
  y += colors.yellow + "KEY METADATA:" + colors.reset + "\n";
  y += "  Remote JID: " + (t?.key?.remoteJid || "N/A") + "\n";
  y += "  From Me: " + (t?.key?.fromMe || false) + "\n";
  y += "  Participant: " + (t?.key?.participant || "N/A") + "\n";
  y += "  Message ID: " + (t?.key?.id || "N/A") + "\n";
  y += "  Timestamp: " + (t?.messageTimestamp || "N/A") + "\n\n";
  const z = getMessageTypes(t?.message);
  y += colors.yellow + "MESSAGE TYPES DETECTED (" + z.length + "):" + colors.reset + "\n";
  if (z.length > 0) {
    z.forEach(ad => {
      y += "  " + colors.green + "✓" + colors.reset + " " + ad + "\n";
    });
  } else {
    y += "  " + colors.dim + "(none detected)" + colors.reset + "\n";
  }
  y += "\n";
  const aa = checkViewOnceIndicators(t?.message);
  y += colors.yellow + "VIEW-ONCE INDICATORS:" + colors.reset + "\n";
  if (aa.wrappers.length > 0) {
    y += colors.magenta + "  Wrappers Found (" + aa.wrappers.length + "):" + colors.reset + "\n";
    aa.wrappers.forEach(ae => {
      y += "    • " + ae.path + "\n";
      y += "      Type: " + ae.type + ", Has .message: " + ae.hasMessage + "\n";
    });
  } else {
    y += "  " + colors.dim + "No wrapper keys found" + colors.reset + "\n";
  }
  if (aa.flags.length > 0) {
    y += colors.magenta + "  ViewOnce Flags (" + aa.flags.length + "):" + colors.reset + "\n";
    aa.flags.forEach(af => {
      y += "    • " + af.path + " = " + af.value + "\n";
    });
  } else {
    y += "  " + colors.dim + "No viewOnce boolean flags found" + colors.reset + "\n";
  }
  if (aa.properties.length > 0) {
    y += colors.magenta + "  Ephemeral Properties (" + aa.properties.length + "):" + colors.reset + "\n";
    aa.properties.forEach(ag => {
      y += "    • " + ag.path + "\n";
    });
  }
  y += "\n";
  y += colors.yellow + "TOP-LEVEL MESSAGE KEYS:" + colors.reset + "\n";
  if (t?.message) {
    Object.keys(t.message).forEach(ah => {
      const ai = t.message[ah];
      y += "  • " + ah + " (" + (Array.isArray(ai) ? "array" : typeof ai) + ")\n";
    });
  } else {
    y += "  " + colors.dim + "(no message object)" + colors.reset + "\n";
  }
  y += "\n";
  y += colors.yellow + "FULL MESSAGE STRUCTURE:" + colors.reset + "\n";
  y += x + "\n";
  y += deepInspect(t, 15);
  y += "\n" + x + "\n";
  y += w + "\n\n";
  console.log(y);
  const ab = y.replace(/\x1b\[\d+m/g, "");
  const ac = getLogDir();
  if (!fs.existsSync(ac)) {
    fs.mkdirSync(ac, {
      recursive: true
    });
  }
  fs.appendFileSync(getLogFile(), ab, "utf8");
  return y;
};
const logQuick = (aj, ak = "MSG") => {
  const al = getMessageTypes(aj?.message);
  const am = checkViewOnceIndicators(aj?.message);
  const an = am.wrappers.length > 0 || am.flags.length > 0;
  const ao = an ? colors.red + "[VIEW-ONCE]" + colors.reset : "";
  console.log(colors.cyan + "[" + timestamp() + "]" + colors.reset + " " + ak + " " + ao + (" JID: " + (aj?.key
    ?.remoteJid || "N/A")) + (" Types: " + (al.join(", ") || "none")));
};
const clearLog = () => {
  const ap = getLogFile();
  if (!fs.existsSync(ap)) {
    return false;
  }
  fs.unlinkSync(ap);
  console.log(colors.green + "✓" + colors.reset + " Debug log cleared: " + ap);
  return true;
};
module.exports = {
  logMessage: logMessage,
  logQuick: logQuick,
  clearLog: clearLog,
  LOG_FILE: getLogFile()
};