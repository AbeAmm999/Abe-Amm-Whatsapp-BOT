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
  if (["3", "5", "9"].includes(key)) {
    // Slots 3 and 5 are the daytime pair; Slot 9 is the closing state.
    const side = nextEnabled ? (key === "9" ? "closing" : "daytime") : "off";
    data.slots["3"].enabled = side === "daytime";
    data.slots["5"].enabled = side === "daytime";
    data.slots["9"].enabled = side === "closing";
    data.manualScheduleOverride = { side, until: getNextScheduleBoundary(Date.now()) };
  } else {
    data.slots[key].enabled = nextEnabled;
  }

  write(data);
  return true;
}

const WEEKLY_AUTO_SCHEDULE = {
  // Values use Brunei local time (Asia/Brunei), in minutes after midnight.
  monday:    { daytimeStart: 360, closingStart: 1020 },
  tuesday:   { daytimeStart: 360, closingStart: 1020 },
  wednesday: { daytimeStart: 360, closingStart: 1020 },
  thursday:  { daytimeStart: 360, closingStart: 1020 },
  friday:    { daytimeStart: 360, closingStart: 1020 },
  saturday:  { daytimeStart: 360, closingStart: 1020 },
  sunday:    { daytimeStart: 360, closingStart: 1020 }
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
  if (!data.slots?.["3"] || !data.slots?.["5"] || !data.slots?.["9"]) return false;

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
    data.slots["3"].enabled !== daytime ||
    data.slots["5"].enabled !== daytime ||
    data.slots["9"].enabled !== closing;

  data.slots["3"].enabled = daytime;
  data.slots["5"].enabled = daytime;
  data.slots["9"].enabled = closing;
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

function hasIntent(text, patterns) {
  return patterns.some(pattern => pattern.test(text));
}

function greetingType(body) {
  const text = normalizeKeywordMatch(body);
  const muslim = /(^|\s)(ass?alam+ualaikum|ass?alam|ass?lm|aslm|slm|askum|wslm|wsalam|waalaikumsalam|alaikumsalam|waalaikumussalam|wassalamualaikum)(\s|$)/i.test(text) ||
    /السَّلَامُ عَلَيْكُمْ|السلام عليكم/i.test(String(body || ""));
  if (muslim) return "muslim";
  const normal = /(^|\s)(hi+|hai+|hey+|hello+|morning|good morning|good afternoon|good evening|what'?s up|how are you)(\s|$)/i.test(text);
  return normal ? "normal" : null;
}

function detectOpenIntent(text) {
  return hasIntent(text, [
    /\b(are you|is the shop|is your shop|are we|you still|shop still)\b.*\b(open|operating)\b/,
    /\b(open today|open now|still open|have you opened|what time.*open|when.*open)\b/,
    /\b(kedai|kita|kamu|rimba|telisai|nasikatok)\b.*\b(sudah buka|buka sudah|masih buka|masih open|beroperasi|mula buka)\b/,
    /\b(buka sudah|sudah buka|masih buka|masih open|hari ani buka|hari ini buka|pukul berapa mula buka|bila kedai buka|beroperasi kah)\b/,
    /\b(apakah tokonya sudah buka|masih berjualan|kapan mulai buka|jam berapa buka)\b/
  ]);
}

function detectSambalIntent(text) {
  return hasIntent(text, [
    /\b(sambal)\b.*\b(apa|jenis|pilihan|senarai|list|harga|price|available|availability|tersedia|ada|offer|menu|mix)\b/,
    /\b(apa|jenis|pilihan|senarai|list|harga|price|berapa)\b.*\bsambal\b/,
    /\b(what|which|how much|show|see|available)\b.*\bsambal\b/,
    /\b(menu|list|daftar)\b.*\bsambal\b/
  ]);
}

function detectOrderIntent(text) {
  return hasIntent(text, [
    /\b(i want to order|want to order|how can i order|how do i order|place an order|order online|online order|order link|ordering link|can i order|can i book|book online)\b/,
    /\b(kan order|kan membuat order|macam mana kan order|di mana kan order|boleh order|order online|kan tapau|kan booking|pesan makanan|mau pesan|ingin memesan|cara memesan|link pemesanan)\b/
  ]);
}

function detectContactIntent(text) {
  return hasIntent(text, [
    /\b(contact|contact number|contact details|phone number|telephone|whatsapp number|wa number|call number)\b/,
    /\b(nombor telefon|nomor telepon|no telefon|no tel|nombor whatsapp|nomor whatsapp|nombor contact|no contact|hubungi|hubungi kamu)\b/
  ]);
}

function detectPaymentIntent(text) {
  return hasIntent(text, [
    /\b(how can i pay|how to pay|payment method|payment methods|pay by|pay via|bank transfer|online transfer|bank details|bank account|account number|make payment)\b/,
    /\b(macama?na.*bayar|cara pembayaran|kaedah pembayaran|boleh transfer|online transfer|pindahan wang|bayar pakai|bank apa|nombor akaun|nomor rekening|detail bank|maklumat akaun|cara bayar|metode pembayaran)\b/
  ]);
}

function isOrderForm(body, slot2) {
  const text = normalizeKeywordText(body);
  const orderHeader = "newordernasikatok3abdul";
  if (!text.includes(orderHeader)) return false;

  const requiredFields = [
    "nama", "cawangan", "tarikhambil", "waktuambil", "senaraipesanan",
    "subtotal", "catatankhas", "jumlahkeseluruhan", "nopesanan"
  ];
  const matchedFields = requiredFields.filter(field => text.includes(field));
  if (matchedFields.length < 6) return false;
  const customSignatures = Array.isArray(slot2?.keywords)
    ? slot2.keywords.map(normalizeKeywordText).filter(Boolean)
    : [];
  return !customSignatures.length || customSignatures.some(signature => text.includes(signature));
}

function findMatches(data, body) {
  const text = normalizeKeywordMatch(body);
  const paddedText = " " + text + " ";
  const matchesForSlot = (number, intentMatched = false, messageOverride = null, syntheticKey = null) => {
    const slot = data.slots?.[number];
    if (!slot || slot.enabled === false || !isWithinSlotTime(slot.time) ||
        typeof slot.message !== "string" || !slot.message.trim()) return null;
    const keywords = Array.isArray(slot.keywords) ? slot.keywords : [];
    const matchedKeywords = keywords.filter(keyword => {
      if (typeof keyword !== "string" || !keyword.trim()) return false;
      const normalized = normalizeKeywordMatch(keyword);
      return normalized && paddedText.includes(" " + normalized + " ");
    });
    if (!intentMatched && !matchedKeywords.length) return null;
    return {
      number,
      message: messageOverride || slot.message,
      keywords: intentMatched ? [syntheticKey || "__intent_" + number + "__"] : matchedKeywords,
      position: 0
    };
  };

  const matches = [];
  const greeting = greetingType(body);
  const greetingMatch = greeting
    ? matchesForSlot("1", true,
        greeting === "muslim" ? "وَعَلَيْكُمُ السَّلَام" :
          "Hi! Welcome to Nasi Katok 3 Abdul. How can we help you today?",
        "__greeting_" + greeting)
    : matchesForSlot("1");
  if (greetingMatch) matches.push(greetingMatch);

  const orderForm = isOrderForm(body, data.slots?.["2"]);
  const orderMatch = orderForm ? matchesForSlot("2", true, null, "__order_form__") : null;

  // Slot 2 suppresses only Slots 3, 4 and 5. Slots 8, 9 and 10 remain independent.
  if (orderMatch) matches.push(orderMatch);
  else {
    const open = detectOpenIntent(text);
    const sambal = detectSambalIntent(text);
    const order = detectOrderIntent(text);
    const slot3 = matchesForSlot("3", open, null, "__open_intent__");
    const slot4 = matchesForSlot("4", sambal, null, "__sambal_intent__");
    const slot5 = matchesForSlot("5", order, null, "__online_order_intent__");
    if (slot3) matches.push(slot3);
    if (slot4) matches.push(slot4);
    if (slot5) matches.push(slot5);
  }

  const contact = detectContactIntent(text);
  const contactMatch = matchesForSlot("8", contact, null, "__contact_intent__");
  if (contactMatch) matches.push(contactMatch);

  const soldOutMatch = matchesForSlot("9",
    detectOpenIntent(text) || detectOrderIntent(text),
    null, "__closing_intent__");
  if (soldOutMatch) matches.push(soldOutMatch);

  const payment = detectPaymentIntent(text);
  const paymentMatch = matchesForSlot("10", payment, null, "__payment_intent__");
  if (paymentMatch) matches.push(paymentMatch);
  return matches;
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
