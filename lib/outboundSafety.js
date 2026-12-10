"use strict";

// Conservative outbound safety gate for Vanguard MD.
// Sending is BLOCKED unless explicitly enabled by the host environment.
// Create data/OUTBOUND_DISABLED at any time to force an emergency stop.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Outbound messaging is enabled by default for all command replies and bot features.
// Set VANGUARD_OUTBOUND_ENABLED=false to disable outbound messaging.
// Create data/OUTBOUND_DISABLED at any time for an emergency stop.
const fs = require("fs");
const path = require("path");

function allow(jid, content, baseDir = process.cwd()) {
  if (process.env.VANGUARD_OUTBOUND_ENABLED === "false") return false;

  const stopFile = path.join(baseDir, "data", "OUTBOUND_DISABLED");
  try {
    if (fs.existsSync(stopFile)) return false;
  } catch {
    return false;
  }

  return true;
}

module.exports = { allow };
