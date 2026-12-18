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
  // Friday and Sunday have earlier closing times; all other days stay unchanged.
  monday:    { daytimeStart: 360, closingStart: 1020 },
  tuesday:   { daytimeStart: 360, closingStart: 1020 },
  wednesday: { daytimeStart: 360, closingStart: 1020 },
  thursday:  { daytimeStart: 360, closingStart: 1020 },
  friday:    { daytimeStart: 360, closingStart: 670 },
  saturday:  { daytimeStart: 360, closingStart: 1020 },
  sunday:    { daytimeStart: 360, closingStart: 760 }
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
  const raw = String(body || "");
  const text = normalizeKeywordMatch(raw);
  const muslim = /(^|\s)(salam|slm|aslm|askum|asalam|assalam|ass?alam+ualaikum|ass?alamm?ualaikum|ass?alamualaikum|ass?al?am|ass?lm|wslm|wsalam|waalaikumsalam|alaikumsalam|waalaikumussalam|wassalamualaikum)(\s|$)/i.test(text) ||
    /السلام عليكم|السَّلَامُ عَلَيْكُمْ|وعليكم السلام/i.test(raw);
  if (muslim) return "muslim";
  const normal = /(^|\s)(hi+|hai+|hey+|hello+|helo+|morning|good morning|good afternoon|good evening|good day|what'?s up|how are you|apa khabar|apa kabar|selamat pagi|selamat petang|selamat malam|bonjour|hola|你好|こんにちは)(\s|$)/i.test(text);
  return normal ? "normal" : null;
}

function detectOpenIntent(text) {
  // A door/gate instruction is not a business-hours question.
  if (/\b(buka|bukakan|membuka|open|unlock)\b.*\b(pintu|door|gate|gerbang|jendela|window)\b|\b(pintu|door|gate|gerbang|jendela|window)\b.*\b(buka|bukakan|membuka|open|unlock)\b/.test(text)) return false;
  return hasIntent(text, [
    /\b(are you|is the shop|is your shop|is this shop|you guys|you still|shop still|are we)\b.*\b(open|operating|selling)\b/,
    /\b(open today|open now|still open|opened yet|have you opened|what time.*open|when.*open|opening hours|business hours)\b/,
    /\b(kedai|kita|kamu|biskita|rimba|telisai|nasikatok|nasi katok)\b.*\b(sudah buka|buka sudah|masih buka|masih open|beroperasi|mula buka|mulai buka)\b/,
    /\b(buka kah|masih buka kah|kedai buka kah|buka sudah|sudah buka|masih buka|masih open|hari ani buka|hari ini buka|hari ini beroperasi|pukul berapa mula buka|bila kedai buka|bila buka|beroperasi kah|masih berjualan|sudah berjualan)\b/,
    /\b(apakah tokonya sudah buka|hari ini buka tidak|masih buka sekarang|kapan mulai buka|jam berapa buka|toko buka|kedai buka)\b/,
    /\b(is the restaurant open|is nasi katok open|are you open today|are you open now|are you still open)\b/
  ]);
}

function detectSambalIntent(text) {
  return hasIntent(text, [
    /\b(sambal)\b.*\b(apa|jenis|pilihan|senarai|list|harga|price|available|availability|tersedia|ada|offer|menu|mix|berapa|cost)\b/,
    /\b(apa|jenis|pilihan|senarai|list|harga|price|berapa|daftar|menu)\b.*\bsambal\b/,
    /\b(what|which|how much|show|see|available|availability|price|prices|cost|options|kind|type|types)\b.*\bsambal\b/,
    /\b(sambal)\b.*\b(what|which|available|price|prices|cost|options|kind|type|types)\b/,
    /\b(menu|list|daftar|senarai)\b.*\bsambal\b/,
    /\b(ada sambal apa|sambal apa saja|sambal apa sahaja|sambal apa yang ada|sambal mana ada|mau lihat list sambal|boleh lihat menu sambal)\b/
  ]);
}

function editDistanceWithin(left, right, limit) {
  if (Math.abs(left.length - right.length) > limit) return false;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= right.length; j++) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > limit) return false;
    previous = current;
  }
  return previous[right.length] <= limit;
}

function fuzzyIntentTokenMatch(token, candidates) {
  if (!token) return false;
  const compact = token.replace(/(.)\1+/g, "$1");
  if (candidates.includes(token) || candidates.includes(compact)) return true;
  if (token.length < 4) return false;
  return candidates.some(candidate => {
    if (candidate.length < 4) return false;
    const limit = Math.min(token.length, candidate.length) >= 7 ? 2 : 1;
    return editDistanceWithin(compact, candidate, limit);
  });
}

function detectOrderIntent(text) {
  const exactPhrase = hasIntent(text, [
    /\b(i want to order|i would like to order|want to order|how can i order|how do i order|place an order|make an order|order online|online order|order link|ordering link|can i order|can we order|can i book|book online|food order|order food)\b/,
    /\b(kan order|kan membuat order|macam mana kan order|di mana kan order|di mana nak order|boleh order|order online|kan tapau|kan booking|pesan makanan|mau pesan|ingin memesan|cara memesan|cara order|buat pesanan|membuat pesanan|pautan pesanan|link pemesanan|pesan online|bisa pesan|boleh pesan)\b/,
    /\b(order|ordering|booking)\b.*\b(link|online|food|makanan|nasi katok|menu)\b/,
    /\b(link|website|web|pautan)\b.*\b(order|ordering|pesan|booking|pemesanan)\b/,
    /\b(mau|mahu|mo|kan|nk|ingin|hendak|hndak)\b.*\b(order|book|booking|pesan|psn|tempah|beli|bali|tapau|tapaw|pickup|ambil|bungkus)\b/,
    /\b(pickup|pick up|self collection|collect|takeaway|take away|tapau|tapaw|bungkus|pesanan|tempahan)\b/
  ]);
  if (exactPhrase) return true;

  const tokens = String(text || "").split(/\s+/).filter(Boolean);
  const strongTerms = [
    "order", "ordering", "ordar", "oder", "ordr", "odr", "pesan", "pesanan", "pesen", "psn", "psan", "pessan",
    "book", "booking", "buking", "boking", "bking", "bkin", "bukin", "bukng", "bokng", "tempah", "tempahan", "tmpah", "tmph",
    "reserve", "reservation", "beli", "bali", "bli", "buy", "purchase",
    "tapau", "tapaw", "tpau", "tapo", "bungkus", "bungkuz", "takeaway", "takeout",
    "pickup", "pikap", "collect", "collection"
  ];
  if (tokens.some(token => fuzzyIntentTokenMatch(token, strongTerms))) return true;

  const actionWords = ["mau", "mahu", "mo", "kan", "nk", "ingin", "hendak", "hndak", "boleh", "dapat"];
  const collectionWords = ["pickup", "pikap", "collect", "collection", "ambil", "bungkus", "takeaway"];
  return tokens.some(token => actionWords.includes(token)) &&
    tokens.some(token => fuzzyIntentTokenMatch(token, collectionWords));
}

function detectContactIntent(text) {
  return hasIntent(text, [
    /\b(contact|contact number|contact details|phone number|telephone|whatsapp number|whatsapp contact|wa number|call number|contact info|how to contact)\b/,
    /\b(nombor telefon|nomor telepon|no telefon|no tel|nombor whatsapp|nomor whatsapp|nombor contact|no contact|nombor untuk dihubungi|nombor cawangan|contact cawangan|hubungi|hubungi kamu|hubungi biskita)\b/,
    /\b(number for telisai|number for rimba|telisai number|rimba number|event contact|pop up contact)\b/
  ]);
}

function detectPaymentIntent(text) {
  return hasIntent(text, [
    /\b(how can i pay|how do i pay|how to pay|where can i pay|payment method|payment methods|method of payment|pay by|pay via|pay with|bank transfer|online transfer|bank details|bank account|account number|make payment|payment options|payment info|payment information|do you accept.*(cash|card|transfer|bank)|can i pay.*(cash|card|transfer|bank))\b/,
    /\b(payment|pay|paying|transfer|transper|banking|bank in|bank-in|bank account|account details|bank details)\b/,
    /\b(macama?na.*bayar|macam mana.*membayar|cara pembayaran|kaedah pembayaran|cara bayar|bagaimana bayar|bagaimana cara bayar|boleh transfer|online transfer|pindahan wang|bayar pakai|bayar guna|bayar melalui|bank apa|nombor akaun|nomor rekening|detail bank|maklumat akaun|metode pembayaran|cara pembayarannya|bisa transfer|bisa bayar|boleh bayar|bayaran macam mana|kan bayar|kan membuat bayaran|minta detail bank|minta nombor akaun)\b/,
    /\b(bibd|baiduri|bank transfer|bank account|rekening)\b.*\b(bayar|payment|pay|transfer|account|akaun)\b/
  ]);
}

function isOrderForm(body) {
  const text = normalizeKeywordText(body);
  const orderHeader = "newordernasikatok3abdul";
  if (!text.includes(orderHeader)) return false;

  // Existing form detector: keep its original required fields and signature.
  const requiredFields = [
    "nama", "cawangan", "tarikhambil", "waktuambil", "senaraipesanan",
    "subtotal", "catatankhas", "jumlahkeseluruhan", "nopesanan"
  ];
  const matchedFields = requiredFields.filter(field => text.includes(field));
  const existingFormMatched = matchedFields.length >= 6;

  // Second online-booking form: NAMA, JAM, TOTAL and ORDER.
  // NFKC normalization above converts its decorative mathematical letters
  // into ordinary Latin text before these labels are checked.
  const secondFormText = String(body || "").normalize("NFKC").toLocaleLowerCase();
  const secondFormFields = ["nama", "jam", "total", "order"];
  const secondFormMatched = secondFormFields.every(field => {
    const fieldLine = new RegExp("(^|\\n)\\s*[>›»-]*\\s*" + field + "\\s*:");
    return fieldLine.test(secondFormText);
  });

  return existingFormMatched || secondFormMatched;
}

function findMatches(data, body) {
  const text = normalizeKeywordMatch(body);
  const paddedText = " " + text + " ";
  const matchesForSlot = (number, intentMatched = false, messageOverride = null, syntheticKey = null) => {
    const slot = data.slots?.[number];
    if (!slot || slot.enabled === false || !isWithinSlotTime(slot.time) ||
        typeof slot.message !== "string" || !slot.message.trim()) return null;
    const configuredKeywords = Array.isArray(slot.keywords) ? slot.keywords : [];
    const matchedKeywords = configuredKeywords.filter(keyword => {
      if (typeof keyword !== "string" || !keyword.trim()) return false;
      const normalized = normalizeKeywordMatch(keyword);
      return normalized && paddedText.includes(" " + normalized + " ");
    });
    if (!intentMatched && !matchedKeywords.length) return null;
    return {
      number,
      message: messageOverride || slot.message,
      keywords: [...(intentMatched ? [syntheticKey || "__intent_" + number + "__"] : []), ...matchedKeywords],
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

  // Slot 2 is the structured completed-order-form detector, not a generic
  // "how to order" detector. General ordering questions belong to Slot 5.
  const orderForm = isOrderForm(body);
  const orderMatch = orderForm ? matchesForSlot("2", true, null, "__order_form__") : null;

  // Slot 2 suppresses only Slots 3, 4 and 5. Slots 8, 9 and 10 stay independent.
  if (orderMatch) matches.push(orderMatch);
  else {
    const slot3 = matchesForSlot("3", detectOpenIntent(text), null, "__open_intent__");
    const slot4 = matchesForSlot("4", detectSambalIntent(text), null, "__sambal_intent__");
    const slot5 = matchesForSlot("5", detectOrderIntent(text), null, "__online_order_intent__");
    if (slot3) matches.push(slot3);
    if (slot4) matches.push(slot4);
    if (slot5) matches.push(slot5);
  }

  const contactMatch = matchesForSlot("8", detectContactIntent(text), null, "__contact_intent__");
  if (contactMatch) matches.push(contactMatch);

  // Slot 9 is deliberately restricted to its explicitly configured keywords.
  // Do not reuse broad open/order intent detectors here; this prevents unrelated
  // messages from triggering the sold-out/closing reply.
  const soldOutMatch = matchesForSlot("9");
  if (soldOutMatch) matches.push(soldOutMatch);

  const paymentMatch = matchesForSlot("10", detectPaymentIntent(text), null, "__payment_intent__");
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
    const isSlot9 = String(match.number) === "9";
    // Slot 9 is limited once per chat (not once per sender) each Brunei day.
    const counterKey = isSlot9
      ? "slot9:" + chatId
      : senderKey + ":" + match.keywords[0];
    const limit = isSlot9 ? 1 : 5;
    return Number(data.dailyKeywordCounts[counterKey] || 0) < limit
      ? { ...match, counterKey, isSlot9, eligibleKeywords: match.keywords }
      : null;
  }).filter(Boolean);
  if (!matches.length) return false;

  // Reserve Slot 9 before any await so simultaneous messages in the same chat
  // cannot trigger more than one response during the same Brunei calendar day.
  const slot9Reservations = matches.filter(match => match.isSlot9);
  if (slot9Reservations.length) {
    const latest = read();
    if (latest.dailyCountDate !== today) {
      latest.dailyCountDate = today;
      latest.dailyKeywordCounts = {};
    }
    latest.dailyKeywordCounts = latest.dailyKeywordCounts || {};
    for (const match of slot9Reservations) {
      latest.dailyKeywordCounts[match.counterKey] = 1;
    }
    write(latest);
  }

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
    if (!match.isSlot9) {
      for (const keyword of match.eligibleKeywords) {
        const key = senderKey + ":" + keyword;
        latest.dailyKeywordCounts[key] = Math.min(5, Number(latest.dailyKeywordCounts[key] || 0) + 1);
      }
      write(latest);
    }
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
