const fs = require("fs");
const path = require("path");
const { get } = require("./configContext");

function filePath() {
  const context = get();
  const baseDir = context.baseDir || path.join(__dirname, "..");
  return path.join(baseDir, "data", "autoreply.json");
}

function defaults() {
  return { enabled: false, mode: "dms", initialDelaySeconds: 10, delaySeconds: 5, selectedChats: [], slots: {}, lastSent: {} };
}

function read() {
  try {
    const file = filePath();
    // Keep per-session settings when present. If a session folder is recreated
    // during reinstall, restore the saved baseline from the repository's data folder.
    const repositoryFile = path.join(__dirname, "..", "data", "autoreply.json");
    const source = fs.existsSync(file)
      ? file
      : (fs.existsSync(repositoryFile) ? repositoryFile : null);
    if (!source) return defaults();

    const parsed = JSON.parse(fs.readFileSync(source, "utf8"));
    return {
      ...defaults(),
      ...parsed,
      slots: parsed.slots && typeof parsed.slots === "object" ? parsed.slots : {},
      selectedChats: Array.isArray(parsed.selectedChats) ? parsed.selectedChats : [],
      lastSent: parsed.lastSent && typeof parsed.lastSent === "object" ? parsed.lastSent : {}
    };
  } catch (_) {
    return defaults();
  }
}

function write(data) {
  const file = filePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function setSlot(number, field, value) {
  const data = read();
  const key = String(number);
  data.slots[key] = data.slots[key] || { message: "", keywords: [], time: "", enabled: true };
  data.slots[key][field] = value;
  write(data);
  return data.slots[key];
}

function setSlotEnabled(number, enabled) {
  const data = read();
  const key = String(number);
  if (!data.slots[key]) return false;
  data.slots[key].enabled = Boolean(enabled);
  write(data);
  return true;
}

function parseAmPmRange(value) {
  const match = String(value || "").trim().match(/^(\d{1,2})(?:(?::|\.)(\d{1,2}))?\s*(AM|PM)\s*-\s*(\d{1,2})(?:(?::|\.)(\d{1,2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  const toMinutes = (hourText, minuteText, meridiem) => {
    const hour = Number(hourText);
    const minute = Number(minuteText || 0);
    if (hour < 1 || hour > 12 || minute > 59) return null;
    return ((hour % 12) + (meridiem.toUpperCase() === "PM" ? 12 : 0)) * 60 + minute;
  };
  const start = toMinutes(match[1], match[2], match[3]);
  const end = toMinutes(match[4], match[5], match[6]);
  return start === null || end === null ? null : { start, end };
}

function setSlotTime(number, value) {
  if (!parseAmPmRange(value)) return false;
  const data = read();
  const key = String(number);
  data.slots[key] = data.slots[key] || { message: "", keywords: [], time: "" };
  data.slots[key].time = String(value).trim().replace(/\s+/g, " ");
  write(data);
  return true;
}

function isWithinSlotTime(time, now = new Date()) {
  if (!time) return true;
  const range = parseAmPmRange(time);
  if (!range) return false;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Brunei",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const part = type => Number(parts.find(item => item.type === type)?.value || 0);
  const current = part("hour") * 60 + part("minute");
  const { start, end } = range;
  if (start === end) return true;
  return start < end
    ? current >= start && current < end
    : current >= start || current < end;
}

function deleteSlot(number) {
  const data = read();
  const key = String(number);
  if (!data.slots[key]) return false;
  delete data.slots[key];
  write(data);
  return true;
}

function update(patch) {
  const data = read();
  Object.assign(data, patch);
  write(data);
  return data;
}

function resetAll() {
  const data = defaults();
  write(data);
  // Also clear the repository's local baseline so a local reinstall does not
  // restore the slots that were just erased. This does not push to GitHub.
  const repositoryFile = path.join(__dirname, "..", "data", "autoreply.json");
  const activeFile = filePath();
  if (path.resolve(repositoryFile) !== path.resolve(activeFile)) {
    fs.mkdirSync(path.dirname(repositoryFile), { recursive: true });
    fs.writeFileSync(repositoryFile, JSON.stringify(data, null, 2), "utf8");
  }
  return data;
}

function findMatches(data, body) {
  const text = String(body).toLocaleLowerCase();
  return Object.entries(data.slots || {})
    .map(([number, slot]) => {
      if (!slot || slot.enabled === false || !isWithinSlotTime(slot.time) ||
          typeof slot.message !== "string" || !slot.message.trim() ||
          !Array.isArray(slot.keywords)) return null;
      const positions = slot.keywords
        .filter(keyword => typeof keyword === "string" && keyword.trim())
        .map(keyword => text.indexOf(keyword.toLocaleLowerCase()))
        .filter(index => index >= 0);
      if (!positions.length) return null;
      return { number, message: slot.message, position: Math.min(...positions) };
    })
    .filter(Boolean)
    .sort((a, b) => a.position - b.position || Number(a.number) - Number(b.number))
    .map(({ number, message }) => ({ number, message }));
}

function isAllowedChat(data, chatId, isGroup) {
  if (data.mode === "dms") return !isGroup;
  if (data.mode === "groups") return isGroup;
  if (data.mode === "selected-dms") return !isGroup && data.selectedChats.includes(chatId);
  if (data.mode === "selected-groups") return isGroup && data.selectedChats.includes(chatId);
  return false;
}

async function handleIncoming(sock, chatId, body, isGroup, fromMe) {
  if (fromMe || !body || !chatId) return false;
  const data = read();
  if (!data.enabled || !isAllowedChat(data, chatId, isGroup)) return false;

  const matches = findMatches(data, body);
  if (!matches.length) return false;

  const eligible = matches.filter(match => {
    const cooldownKey = chatId + ":" + match.number;
    const last = Number(data.lastSent[cooldownKey] || 0);
    return !(last && Date.now() - last < 24 * 60 * 60 * 1000);
  });
  if (!eligible.length) return false;

  const initialDelay = Math.max(0, Math.min(120, Number(data.initialDelaySeconds) || 0));
  const delaySeconds = Math.max(0, Math.min(60, Number(data.delaySeconds) || 0));
  if (initialDelay > 0) {
    await new Promise(resolve => setTimeout(resolve, initialDelay * 1000));
  }

  let sentAny = false;
  for (let index = 0; index < eligible.length; index++) {
    const match = eligible[index];
    if (index > 0 && delaySeconds > 0) {
      await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
    }
    await sock.sendMessage(chatId, { text: match.message });
    const latest = read();
    latest.lastSent[chatId + ":" + match.number] = Date.now();
    write(latest);
    sentAny = true;
  }
  return sentAny;
}

module.exports = { read, setSlot, setSlotTime, setSlotEnabled, deleteSlot, update, resetAll, handleIncoming };
