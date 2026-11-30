'use strict';

const {
  addWarn,
  resetWarns,
  jidToNum
} = require("./utils");
const emojiBlob = require("./emojiBlob.json");
const SKIN_TONES = ["🏻", "🏼", "🏽", "🏾", "🏿"];
const INVISIBLE_RE = /[\u200B-\u200D\u2060\uFEFF\u180E]/g;
const EMOJI_LIST = Array.isArray(emojiBlob) ? [...new Set(emojiBlob)].filter(Boolean) : [];
EMOJI_LIST.sort((a, b) => String(b).length - String(a).length);

function normalizeJid(c) {
  if (!c || typeof c !== "string") {
    return "";
  }
  return c.replace(/:[0-9]+@/, "@").trim();
}

function stripSkinTones(d) {
  let e = d || "";
  for (const f of SKIN_TONES) {
    e = e.split(f).join("");
  }
  return e;
}

function stripInvisible(g) {
  return (g || "").replace(INVISIBLE_RE, "");
}

function stripKnownEmojis(h) {
  let i = h || "";
  for (const j of EMOJI_LIST) {
    if (j && i.includes(j)) {
      i = i.split(j).join("");
    }
  }
  return i;
}

function sanitizeText(k) {
  if (!k || typeof k !== "string") {
    return "";
  }
  let l = k.normalize("NFKC");
  l = stripSkinTones(l);
  l = stripInvisible(l);
  l = stripKnownEmojis(l);
  l = l.replace(/\s+/g, " ").trim();
  return l;
}

function extractAllText(m) {
  if (!m || typeof m !== "object") {
    return "";
  }
  const n = [];

  function o(p) {
    if (!p || typeof p !== "object") {
      return;
    }
    if (typeof p.conversation === "string") {
      n.push(p.conversation);
    }
    if (typeof p.text === "string") {
      n.push(p.text);
    }
    if (typeof p.caption === "string") {
      n.push(p.caption);
    }
    if (p.extendedTextMessage?.text) {
      n.push(p.extendedTextMessage.text);
    }
    if (p.imageMessage?.caption) {
      n.push(p.imageMessage.caption);
    }
    if (p.videoMessage?.caption) {
      n.push(p.videoMessage.caption);
    }
    if (p.documentMessage?.caption) {
      n.push(p.documentMessage.caption);
    }
    if (p.buttonsResponseMessage?.selectedButtonId) {
      n.push(p.buttonsResponseMessage.selectedButtonId);
    }
    if (p.listResponseMessage?.singleSelectReply?.selectedRowId) {
      n.push(p.listResponseMessage.singleSelectReply.selectedRowId);
    }
    for (const [q, r] of Object.entries(p)) {
      if (q === "quotedMessage") {
        continue;
      }
      if (r && typeof r === "object" && !Array.isArray(r)) {
        o(r);
      }
    }
  }
  o(m);
  return n.join(" ");
}

function filterByParticipants(s, t) {
  if (!Array.isArray(t) || !t.length) {
    return s;
  }
  const u = new Set(t.map(normalizeJid).filter(Boolean));
  return s.filter(v => u.has(normalizeJid(v)));
}

function extractMentions(w, x = [], y = []) {
  const z = new Set();
  if (Array.isArray(x)) {
    for (const ac of x) {
      if (typeof ac === "string" && ac.includes("@")) {
        z.add(normalizeJid(ac));
      }
    }
  }
  try {
    const ad = [...(w?.message?.extendedTextMessage?.contextInfo?.mentionedJid || []), ...(w?.message?.imageMessage
      ?.contextInfo?.mentionedJid || []), ...(w?.message?.videoMessage?.contextInfo?.mentionedJid || []), ...(w
      ?.message?.documentMessage?.contextInfo?.mentionedJid || []), ...(w?.message?.buttonsResponseMessage
      ?.contextInfo?.mentionedJid || []), ...(w?.message?.listResponseMessage?.contextInfo?.mentionedJid || [])];
    for (const ae of ad) {
      if (typeof ae === "string" && ae.includes("@")) {
        z.add(normalizeJid(ae));
      }
    }
  } catch (af) {}
  const aa = extractAllText(w?.message || {});
  const ab = sanitizeText(aa);
  if (ab) {
    const ag = /@(\d{7,15})\b/g;
    let ah;
    while ((ah = ag.exec(ab)) !== null) {
      z.add(normalizeJid(ah[1] + "@s.whatsapp.net"));
    }
    const ai = /@(\d{7,15}@s\.whatsapp\.net)/g;
    while ((ah = ai.exec(ab)) !== null) {
      z.add(normalizeJid(ah[1]));
    }
    const aj = /@(lid:[a-zA-Z0-9_-]+@lid\.whatsapp\.net)/g;
    while ((ah = aj.exec(ab)) !== null) {
      z.add(normalizeJid(ah[1]));
    }
    const ak = /\b(lid:[a-zA-Z0-9_-]+)\b/g;
    while ((ah = ak.exec(ab)) !== null) {
      z.add(normalizeJid(ah[1] + "@lid.whatsapp.net"));
    }
  }
  return filterByParticipants(Array.from(z), y);
}
async function punishTagger({
  sock: al,
  jid: am,
  msg: an,
  sender: ao,
  action: ap,
  violationType: aq
}) {
  const ar = jidToNum(ao);
  try {
    await al.sendMessage(am, {
      delete: an.key
    });
  } catch (aw) {}
  if (ap === "delete") {
    return;
  }
  if (ap === "kick" || ap === "remove") {
    try {
      await al.groupParticipantsUpdate(am, [ao], "remove");
    } catch (ax) {
      return;
    }
    if (ap === "remove") {
      const ay = aq === "antitagadmin" ? "tagging admins" : "tagging members";
      try {
        await al.sendMessage(am, {
          text: "🚫 @" + ar + " removed for " + ay + ".",
          mentions: [ao]
        });
      } catch (az) {}
    }
    return;
  }
  const au = addWarn(am, ar, aq);
  if (au >= 3) {
    resetWarns(am, ar);
    try {
      await al.groupParticipantsUpdate(am, [ao], "remove");
      await al.sendMessage(am, {
        text: "🚨 @" + ar + " removed after 3 warnings!",
        mentions: [ao]
      });
    } catch (ba) {}
    return;
  }
  const av = aq === "antitagadmin" ? "Do not tag admins!" : "Do not tag members!";
  try {
    await al.sendMessage(am, {
      text: "⚠️ *Warning " + au + "/3* — @" + ar + "\n" + av,
      mentions: [ao]
    });
  } catch (bb) {}
}
module.exports = {
  extractMentions: extractMentions,
  punishTagger: punishTagger,
  sanitizeText: sanitizeText,
  normalizeJid: normalizeJid,
  stripSkinTones: stripSkinTones,
  stripInvisible: stripInvisible,
  stripKnownEmojis: stripKnownEmojis,
  filterByParticipants: filterByParticipants,
  extractAllText: extractAllText
};