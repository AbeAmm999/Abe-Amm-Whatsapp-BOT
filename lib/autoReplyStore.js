const fs = require("fs");
const path = require("path");
const { get } = require("./configContext");

function filePath() {
  const context = get();
  const baseDir = context.baseDir || path.join(__dirname, "..");
  return path.join(baseDir, "data", "autoreply.json");
}

function defaults() {
  return { enabled: false, mode: "dms", selectedChats: [], slots: {}, lastSent: {} };
}

function read() {
  try {
    const file = filePath();
    if (!fs.existsSync(file)) return defaults();
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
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
  data.slots[key] = data.slots[key] || { message: "", keywords: [], time: "" };
  data.slots[key][field] = value;
  write(data);
  return data.slots[key];
}

function setSlotTime(number, value) {
  const match = String(value || "").trim().match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
  if (!match) return false;
  const [, sh, sm, eh, em] = match;
  const startHour = Number(sh), startMinute = Number(sm);
  const endHour = Number(eh), endMinute = Number(em);
  if (startHour > 23 || endHour > 23 || startMinute > 59 || endMinute > 59) return false;
  const data = read();
  const key = String(number);
  data.slots[key] = data.slots[key] || { message: "", keywords: [], time: "" };
  data.slots[key].time = String(value).trim();
  write(data);
  return true;
}

function isWithinSlotTime(time, now = new Date()) {
  if (!time) return true;
  const match = String(time).match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
  if (!match) return false;
  const [, sh, sm, eh, em] = match;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Brunei",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const part = type => Number(parts.find(item => item.type === type)?.value || 0);
  const current = part("hour") * 60 + part("minute");
  const start = Number(sh) * 60 + Number(sm);
  const end = Number(eh) * 60 + Number(em);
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

function findMatches(data, body) {
  const text = String(body).toLocaleLowerCase();
  return Object.entries(data.slots || {})
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .filter(([, slot]) => slot && isWithinSlotTime(slot.time) && typeof slot.message === "string" && slot.message.trim() &&
      Array.isArray(slot.keywords) && slot.keywords.some(keyword =>
        typeof keyword === "string" && keyword && text.includes(keyword.toLocaleLowerCase())
      ))
    .map(([number, slot]) => ({ number, message: slot.message }));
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

  let sentAny = false;
  for (const match of matches) {
    const cooldownKey = chatId + ":" + match.number;
    const last = Number(data.lastSent[cooldownKey] || 0);
    if (last && Date.now() - last < 24 * 60 * 60 * 1000) continue;
    await sock.sendMessage(chatId, { text: match.message });
    const latest = read();
    latest.lastSent[cooldownKey] = Date.now();
    write(latest);
    sentAny = true;
  }
  return sentAny;
}

module.exports = { read, setSlot, setSlotTime, deleteSlot, update, handleIncoming };
