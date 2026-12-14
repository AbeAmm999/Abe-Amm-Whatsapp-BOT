"use strict";
const fs = require("fs");
const path = require("path");
const logger = require("./logger");
const stoppedBots = new Map();
const processedMessages = new Map();
const failureStates = new Map();
const MESSAGE_TTL_MS = 30 * 60 * 1000;
const MAX_DEDUPE_ENTRIES = 20000;
const FAILURE_LIMIT = 3;
const CIRCUIT_COOLDOWN_MS = 60 * 1000;
const botKey = value => String(value || "default");
const isStopped = botId => stoppedBots.has(botKey(botId));
const record = (botId, event, details = {}) => {
  const id = botKey(botId);
  const safeDetails = {};
  for (const [key, value] of Object.entries(details || {})) {
    if (["chat", "pending", "feature", "count", "reason", "errorCode"].includes(key)) {
      safeDetails[key] = typeof value === "string" ? value.slice(0, 120) : value;
    }
  }
  const entry = { time: new Date().toISOString(), bot: id, event, details: safeDetails };
  logger.warn("[PROTECTION] " + JSON.stringify(entry));
  try {
    const baseDir = global.__activeBaseDir || path.join(__dirname, "..");
    const dir = path.join(baseDir, "data");
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, "protection-events.log"), JSON.stringify(entry) + "\n", "utf8");
  } catch (error) {
    logger.error("[PROTECTION] Activity log write failed: " + (error?.message || error));
  }
};
const stop = (botId, actor) => {
  const id = botKey(botId);
  stoppedBots.set(id, { since: Date.now(), actor: String(actor || "owner").slice(0, 80) });
  record(id, "emergency-stop", { reason: "owner activated" });
  return getStatus(id);
};
const resume = (botId, actor) => {
  const id = botKey(botId);
  stoppedBots.delete(id);
  record(id, "emergency-resume", { reason: "owner resumed" });
  return getStatus(id);
};
const getStatus = botId => {
  const state = stoppedBots.get(botKey(botId));
  return { stopped: Boolean(state), since: state?.since || null, actor: state?.actor || null };
};
const claimMessage = (botId, key) => {
  const id = key?.id;
  const chat = key?.remoteJid;
  if (!id || !chat) return true;
  const now = Date.now();
  for (const [entry, expiry] of processedMessages) {
    if (expiry <= now) processedMessages.delete(entry);
  }
  const dedupeKey = botKey(botId) + "|" + chat + "|" + (key.participant || "") + "|" + id;
  if (processedMessages.has(dedupeKey)) return false;
  if (processedMessages.size >= MAX_DEDUPE_ENTRIES) {
    const oldest = processedMessages.keys().next().value;
    if (oldest) processedMessages.delete(oldest);
  }
  processedMessages.set(dedupeKey, now + MESSAGE_TTL_MS);
  return true;
};
const runAutomatic = async (botId, feature, action) => {
  if (isStopped(botId)) return false;
  const id = botKey(botId);
  const key = id + "|" + feature;
  const state = failureStates.get(key) || { failures: 0, blockedUntil: 0 };
  if (state.blockedUntil > Date.now()) return false;
  try {
    await action();
    state.failures = 0;
    state.blockedUntil = 0;
    failureStates.set(key, state);
    return true;
  } catch (error) {
    state.failures += 1;
    if (state.failures >= FAILURE_LIMIT) {
      state.blockedUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
      record(id, "circuit-open", { feature, count: state.failures, reason: error?.message || "repeated failure" });
    } else {
      record(id, "automatic-error", { feature, count: state.failures, reason: error?.message || "unknown error" });
    }
    failureStates.set(key, state);
    return false;
  }
};
module.exports = { isStopped, stop, resume, getStatus, claimMessage, runAutomatic, record };
