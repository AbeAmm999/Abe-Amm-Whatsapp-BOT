const fs = require("fs");
const path = require("path");
function filePath() {
  // AutoReply uses one shared repository-level settings file for every session.
  return path.join(__dirname, "..", "data", "autoreply.json");
}

function defaults() {
  return { enabled: false, mode: "dms", initialDelaySeconds: 10, delaySeconds: 5, selectedChats: [], slots: {}, lastSent: {} };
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

function isValidSlotTime(value) {
  return Boolean(parseAmPmRange(value));
}

function setSlotConfig(number, patch) {
  const data = read();
  const key = String(number);
  const slot = data.slots[key] || { message: "", keywords: [], time: "", enabled: true };
  if (Object.prototype.hasOwnProperty.call(patch, "time") && !isValidSlotTime(patch.time)) {
    return false;
  }
  data.slots[key] = { ...slot, ...patch };
  write(data);
  return true;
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

  const nextEnabled = Boolean(enabled);
  if (["2", "5", "3"].includes(key)) {
    // Manual changes to any scheduled slot control the complete service state.
    // Slot 2 and 5 are the daytime pair; Slot 3 is the closing/sold-out state.
    const side = nextEnabled ? (key === "3" ? "closing" : "daytime") : "off";
    data.slots["2"].enabled = side === "daytime";
    data.slots["5"].enabled = side === "daytime";
    data.slots["3"].enabled = side === "closing";
    data.manualScheduleOverride = {
      side,
      until: getNextScheduleBoundary(Date.now())
    };
  } else {
    data.slots[key].enabled = nextEnabled;
  }

  write(data);
  return true;
}

const WEEKLY_AUTO_SCHEDULE = {
  // Values use Brunei local time (Asia/Brunei), in minutes after midnight.
  monday:    { daytimeStart: 360, closingStart: 960 },
  tuesday:   { daytimeStart: 360, closingStart: 960 },
  wednesday: { daytimeStart: 360, closingStart: 960 },
  thursday:  { daytimeStart: 360, closingStart: 960 },
  friday:    { daytimeStart: 360, closingStart: 690 },
  saturday:  { daytimeStart: 360, closingStart: 960 },
  sunday:    { daytimeStart: 360, closingStart: 810 }
};

function bruneiWeekdayMinute(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Brunei",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type)?.value;
  return {
    weekday: String(get("weekday") || "").toLocaleLowerCase(),
    minute: Number(get("hour") || 0) * 60 + Number(get("minute") || 0)
  };
}

function scheduledSideAt(date = new Date()) {
  const { weekday, minute } = bruneiWeekdayMinute(date);
  const schedule = WEEKLY_AUTO_SCHEDULE[weekday];
  if (!schedule) return "off";
  return minute >= schedule.daytimeStart && minute < schedule.closingStart
    ? "daytime"
    : "closing";
}

function getNextScheduleBoundary(fromTime = Date.now()) {
  const currentSide = scheduledSideAt(new Date(fromTime));
  // Find the next minute when the weekly schedule changes side.
  for (let minute = 1; minute <= 2880; minute++) {
    const candidate = new Date(fromTime + minute * 60000);
    if (scheduledSideAt(candidate) !== currentSide) return candidate.getTime();
  }
  return fromTime + 24 * 60 * 60000;
}

function applyScheduledSlots(data, now = Date.now()) {
  if (!data.slots?.["2"] || !data.slots?.["3"] || !data.slots?.["5"]) return false;

  let side = scheduledSideAt(new Date(now));
  const override = data.manualScheduleOverride;
  if (override && Number(override.until) > now &&
      ["daytime", "closing", "off"].includes(override.side)) {
    side = override.side;
  } else if (override) {
    delete data.manualScheduleOverride;
  }

  const daytime = side === "daytime";
  const closing = side === "closing";
  const changed =
    data.slots["2"].enabled !== daytime ||
    data.slots["5"].enabled !== daytime ||
    data.slots["3"].enabled !== closing;

  data.slots["2"].enabled = daytime;
  data.slots["5"].enabled = daytime;
  data.slots["3"].enabled = closing;
  if (changed || !override) write(data);
  return changed;
}

function parseAmPmRange(value) {
  const normalized = String(value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
  if (/^24\s*hours?$/.test(normalized)) return { start: 0, end: 0 };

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
  return data;
}

function normalizeKeywordText(value) {
  // Ignore punctuation, symbols and emoji so "open", "open?" and "Open ?"
  // all produce the same searchable text. This also handles symbols between letters.
  return String(value || "")
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[\p{P}\p{S}\s]+/gu, "");
}

function normalizeKeywordMatch(value) {
  // Preserve word boundaries so "buka" never matches inside "bukan".
  // Punctuation and symbols act as separators, allowing "buka?" and phrases
  // such as "masih buka" to match without matching parts of longer words.
  return String(value || "")
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[\p{P}\p{S}\s]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function isOrderForm(body, slot1) {
  const text = normalizeKeywordText(body);
  const orderHeader = "newordernasikatok3abdul";
  if (!text.includes(orderHeader)) return false;

  const requiredFields = [
    "nama",
    "cawangan",
    "tarikhambil",
    "waktuambil",
    "senaraipesanan",
    "subtotal",
    "catatankhas",
    "jumlahkeseluruhan",
    "nopesanan"
  ];
  const matchedFields = requiredFields.filter(field => text.includes(field));
  if (matchedFields.length < 6) return false;

  // Slot 1 custom keywords define the extra order-form signature.
  const customSignatures = Array.isArray(slot1?.keywords)
    ? slot1.keywords.map(normalizeKeywordText).filter(Boolean)
    : [];
  return !customSignatures.length || customSignatures.some(signature => text.includes(signature));
}

function findMatches(data, body) {
  const text = normalizeKeywordMatch(body);
  const paddedText = " " + text + " ";

  // A complete Nasi Katok 3 Abdul order form always takes priority.
  // It triggers Slot 1 only, regardless of other keywords in the form.
  if (isOrderForm(body, data.slots?.["1"])) {
    const slot = data.slots?.["1"];
    if (slot && slot.enabled !== false && isWithinSlotTime(slot.time) &&
        typeof slot.message === "string" && slot.message.trim()) {
      return [{
        number: "1",
        message: slot.message,
        keywords: ["__order_form__"],
        position: 0
      }];
    }
    return [];
  }

  const matchedSlots = Object.entries(data.slots || {})
    .map(([number, slot]) => {
      // Slot 1 is reserved exclusively for complete order-form detection.
      if (number === "1") return null;
      const scheduledSlot = ["2", "3", "5"].includes(number);
      if (!slot || slot.enabled === false ||
          (!scheduledSlot && !isWithinSlotTime(slot.time)) ||
          typeof slot.message !== "string" || !slot.message.trim() ||
          !Array.isArray(slot.keywords)) return null;
      const uniqueKeywords = [...new Set(
        slot.keywords
          .filter(keyword => typeof keyword === "string" && keyword.trim())
          .map(keyword => keyword.trim().toLocaleLowerCase())
      )];
      const matchedKeywords = uniqueKeywords.filter(keyword => {
        const normalizedKeyword = normalizeKeywordMatch(keyword);
        return normalizedKeyword && paddedText.includes(" " + normalizedKeyword + " ");
      });
      if (!matchedKeywords.length) return null;
      const positions = matchedKeywords.map(keyword =>
        paddedText.indexOf(" " + normalizeKeywordMatch(keyword) + " ")
      );
      return {
        number,
        message: slot.message,
        keywords: matchedKeywords,
        position: Math.min(...positions)
      };
    })
    .filter(Boolean);

  // When Slot 3 (sold out) is enabled and matches this message, it becomes
  // the closing-mode response pair: Slot 4 first, then Slot 3 only.
  // Slots 5 and 2 must not respond in this mode.
  const slot3Matched = matchedSlots.some(match => match.number === "3");
  if (data.slots?.["3"]?.enabled !== false && slot3Matched) {
    return matchedSlots
      .filter(match => match.number === "4" || match.number === "3")
      .sort((a, b) => (a.number === "4" ? 0 : 1) - (b.number === "4" ? 0 : 1));
  }

  // Daytime mode: Slot 4, then Slot 5, then Slot 2.
  const priority = { "4": 0, "5": 1, "2": 2 };
  return matchedSlots.sort((a, b) => {
    const rankA = priority[a.number] ?? (100 + Number(a.number));
    const rankB = priority[b.number] ?? (100 + Number(b.number));
    return rankA - rankB;
  });
}

function bruneiDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Brunei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const part = type => parts.find(item => item.type === type)?.value || "";
  return part("year") + "-" + part("month") + "-" + part("day");
}

function normalizeSenderKey(senderJid, chatId) {
  const source = String(senderJid || chatId || "").replace(/:[0-9]+@/, "@");
  const user = source.split("@")[0].replace(/[^0-9A-Za-z_-]/g, "");
  return user || source || "unknown";
}

function isAllowedChat(data, chatId, isGroup) {
  if (data.mode === "dms") return !isGroup;
  if (data.mode === "groups") return isGroup;
  if (data.mode === "selected-dms") return !isGroup && data.selectedChats.includes(chatId);
  if (data.mode === "selected-groups") return isGroup && data.selectedChats.includes(chatId);
  return false;
}

async function handleIncoming(sock, chatId, body, isGroup, fromMe, senderJid) {
  if (fromMe || !body || !chatId) return false;
  const data = read();
  applyScheduledSlots(data);
  if (!data.enabled || !isAllowedChat(data, chatId, isGroup)) return false;

  const today = bruneiDateKey();
  if (data.dailyCountDate !== today) {
    data.dailyCountDate = today;
    data.dailyKeywordCounts = {};
    write(data);
  }
  if (!data.dailyKeywordCounts || typeof data.dailyKeywordCounts !== "object") {
    data.dailyKeywordCounts = {};
  }

  const senderKey = normalizeSenderKey(senderJid, chatId);
  const matches = findMatches(data, body).map(match => {
    const eligibleKeywords = match.keywords.filter(keyword => {
      const key = senderKey + ":" + keyword;
      return Number(data.dailyKeywordCounts[key] || 0) < 5;
    });
    return eligibleKeywords.length ? { ...match, eligibleKeywords } : null;
  }).filter(Boolean);
  if (!matches.length) return false;

  const initialDelay = Math.max(0, Math.min(120, Number(data.initialDelaySeconds) || 0));
  const delaySeconds = Math.max(0, Math.min(60, Number(data.delaySeconds) || 0));
  if (initialDelay > 0) {
    await new Promise(resolve => setTimeout(resolve, initialDelay * 1000));
  }

  let sentAny = false;
  for (let index = 0; index < matches.length; index++) {
    const match = matches[index];
    if (index > 0 && delaySeconds > 0) {
      await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
    }
    await sock.sendMessage(chatId, { text: match.message });
    const latest = read();
    if (latest.dailyCountDate !== today) {
      latest.dailyCountDate = today;
      latest.dailyKeywordCounts = {};
    }
    latest.dailyKeywordCounts = latest.dailyKeywordCounts || {};
    for (const keyword of match.eligibleKeywords) {
      const key = senderKey + ":" + keyword;
      latest.dailyKeywordCounts[key] = Math.min(5, Number(latest.dailyKeywordCounts[key] || 0) + 1);
    }
    write(latest);
    sentAny = true;
  }
  return sentAny;
}

// Keep slot states synchronized even when no customer message arrives at the
// exact schedule boundary. The timer is unref'ed so it cannot keep Node alive.
function startWeeklyScheduleSync() {
  try {
    applyScheduledSlots(read());
  } catch (error) {
    console.error("[AUTO REPLY] Initial weekly schedule sync failed:", error?.message || error);
  }
  const timer = setInterval(() => {
    try {
      applyScheduledSlots(read());
    } catch (error) {
      console.error("[AUTO REPLY] Weekly schedule sync failed:", error?.message || error);
    }
  }, 30000);
  if (typeof timer.unref === "function") timer.unref();
  return timer;
}

startWeeklyScheduleSync();

module.exports = { read, setSlot, setSlotConfig, isValidSlotTime, setSlotTime, setSlotEnabled, deleteSlot, update, resetAll, handleIncoming, applyScheduledSlots, scheduledSideAt };
