"use strict";

// Conservative outbound safety gate for Vanguard MD.
// Sending is BLOCKED unless explicitly enabled by the host environment.
// Create data/OUTBOUND_DISABLED at any time to force an emergency stop.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const WINDOW_MS = 60 * 1000;
const CHAT_GAP_MS = 5000;
const DUPLICATE_WINDOW_MS = 30 * 1000;
const MAX_GLOBAL_PER_WINDOW = 10;

const globalSends = [];
const lastByChat = new Map();
const recentPayloads = new Map();

function payloadHash(content) {
  try {
    return crypto.createHash("sha256")
      .update(JSON.stringify(content))
      .digest("hex");
  } catch {
    return null;
  }
}

function allow(jid, content, baseDir = process.cwd()) {
  // Outbound is enabled by default; set VANGUARD_OUTBOUND_ENABLED=false to disable.
  if (process.env.VANGUARD_OUTBOUND_ENABLED === "false") return false;

  // Emergency stop file takes precedence over the environment switch.
  const stopFile = path.join(baseDir, "data", "OUTBOUND_DISABLED");
  try {
    if (fs.existsSync(stopFile)) return false;
  } catch {
    return false;
  }

  const now = Date.now();
  while (globalSends.length && now - globalSends[0] >= WINDOW_MS) {
    globalSends.shift();
  }
  if (globalSends.length >= MAX_GLOBAL_PER_WINDOW) return false;

  const chat = String(jid || "");
  if (!chat) return false;
  const last = lastByChat.get(chat) || 0;
  if (now - last < CHAT_GAP_MS) return false;

  const hash = payloadHash(content);
  if (hash) {
    const previous = recentPayloads.get(chat + ":" + hash) || 0;
    if (now - previous < DUPLICATE_WINDOW_MS) return false;
    recentPayloads.set(chat + ":" + hash, now);
  }

  globalSends.push(now);
  lastByChat.set(chat, now);

  // Bound in-memory state.
  if (lastByChat.size > 2000) {
    for (const [key, time] of lastByChat) {
      if (now - time > WINDOW_MS) lastByChat.delete(key);
    }
  }
  if (recentPayloads.size > 4000) {
    for (const [key, time] of recentPayloads) {
      if (now - time > DUPLICATE_WINDOW_MS) recentPayloads.delete(key);
    }
  }
  return true;
}

module.exports = { allow };
