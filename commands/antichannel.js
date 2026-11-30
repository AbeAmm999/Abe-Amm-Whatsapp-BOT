'use strict';

const {
  isBotAdmin,
  isSenderAdmin,
  getGroupSettings,
  saveGroupSettings,
  addWarn,
  resetWarns,
  jidToNum
} = require("../lib/utils");
const {
  parseEnforcerArgs
} = require("../functions/enforce");
const getNewsletterJidFromMsg = a => {
  if (!a?.message) {
    return null;
  }
  const b = a.message.extendedTextMessage?.contextInfo || a.message.imageMessage?.contextInfo || a.message
    .videoMessage?.contextInfo || a.message.audioMessage?.contextInfo || a.message.documentMessage?.contextInfo;
  return b?.forwardedNewsletterMessageInfo?.newsletterJid || null;
};
const extractJidFromArg = c => {
  if (/^\d+@newsletter$/.test(c)) {
    return c;
  }
  const d = c.match(/whatsapp\.com\/channel\/(\d+)/);
  if (d) {
    return d[1] + "@newsletter";
  } else {
    return null;
  }
};
const fetchChannelName = async (e, f) => {
  try {
    const g = f.split("@")[0];
    const h = await e.newsletterMetadata("invite", g);
    return h?.name?.text || h?.thread_metadata?.name?.text || null;
  } catch (i) {
    return null;
  }
};
const normaliseWhitelist = j => {
  if (!Array.isArray(j)) {
    return [];
  }
  return j.map(k => {
    if (typeof k === "string") {
      return {
        jid: k,
        name: null
      };
    }
    if (k && typeof k === "object" && k.jid) {
      return k;
    }
    return null;
  }).filter(Boolean);
};
module.exports = async l => {
  const {
    sock: m,
    jid: n,
    fromGroup: o,
    args: p,
    isSudo: q,
    reply: r,
    msg: s
  } = l;
  if (!o) {
    return r("❌ This command only works in groups.");
  }
  if (!q) {
    return r("❌ Only sudo/owner can use this command.");
  }
  const t = await isBotAdmin(m, n);
  if (!t) {
    return r("❌ *I need to be an admin first!*");
  }
  const u = p[0]?.toLowerCase();
  const v = getGroupSettings(n);
  const w = normaliseWhitelist(v.antichannelWhitelist || []);
  const x = v.antichannelAction || "delete";
  if (u === "ignore") {
    let z = null;
    if (s?.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
      const ac = s.message.extendedTextMessage.contextInfo.quotedMessage;
      const ad = getNewsletterJidFromMsg({
        message: ac
      });
      if (ad) {
        z = ad;
      }
    }
    if (!z && p[1]) {
      z = extractJidFromArg(p.slice(1).join(" "));
    }
    if (!z) {
      return r("❌ Please provide a channel JID / link, or reply to a channel‑forwarded message.");
    }
    const aa = w.find(ae => ae.jid === z);
    if (aa) {
      return r("⚠️ That channel is already whitelisted.");
    }
    const ab = (await fetchChannelName(m, z)) || z;
    w.push({
      jid: z,
      name: ab
    });
    saveGroupSettings(n, {
      antichannelWhitelist: w
    });
    return r("✅ Whitelisted *" + ab + "*");
  }
  if (u === "rem") {
    const af = p[1];
    if (!af) {
      return r("❌ Provide a channel JID or link to remove.");
    }
    const ag = extractJidFromArg(af) || af;
    const ah = w.findIndex(aj => aj.jid === ag);
    if (ah === -1) {
      return r("⚠️ That channel is not in the whitelist.");
    }
    const ai = w[ah].name || w[ah].jid;
    w.splice(ah, 1);
    saveGroupSettings(n, {
      antichannelWhitelist: w
    });
    return r("✅ Removed *" + ai + "* from whitelist.");
  }
  if (u === "list") {
    if (w.length === 0) {
      return r("📋 Whitelist is empty.");
    }
    const ak = w.map(al => "• *" + (al.name || al.jid) + "*\n  `" + al.jid + "`");
    return r("📋 *Whitelisted Channels:*\n\n" + ak.join("\n"));
  }
  if (u === "clear") {
    saveGroupSettings(n, {
      antichannelWhitelist: []
    });
    return r("✅ Whitelist cleared.");
  }
  const y = parseEnforcerArgs(p, v, "antichannel");
  if (y.error) {
    return r("📢 *ANTI-CHANNEL*\n\n" + y.replyText +
      "\n\n*Actions:*\n• `delete` — Silent delete\n• `warn`   — Delete + warn (3 = kick)\n• `kick`   — Delete + silent kick\n• `remove` — Delete + kick + reason\n\n━━━━━━━━━━━━━━━━━━━━\n" +
      ("📍 *Status:* " + (v.antichannel ? "✅ ON" : "❌ OFF") + "\n") + ("⚙️ *Action:* `" + x + "`\n\n") +
      "*Whitelist commands:*\n• `.antichannel ignore <jid/link/reply>`\n• `.antichannel rem <jid>`\n• `.antichannel list`\n• `.antichannel clear`\n_Example: .antichannel kick | .antichannel off_"
      );
  }
  saveGroupSettings(n, {
    antichannel: y.enabled,
    antichannelAction: y.action
  });
  await r("📢 *ANTI-CHANNEL* " + (y.enabled ? "✅ ENABLED" : "❌ DISABLED") + "\n" + ("⚙️ Action: *" + y.action
    .toUpperCase() + "*"));
};
module.exports.enforce = async (am, an, ao, ap) => {
  try {
    if (!ao?.endsWith("@g.us")) {
      return;
    }
    const aq = getGroupSettings(ao);
    if (!aq.antichannel) {
      return;
    }
    const ar = getNewsletterJidFromMsg(an);
    if (!ar) {
      return;
    }
    const au = normaliseWhitelist(aq.antichannelWhitelist || []);
    if (au.some(ba => ba.jid === ar)) {
      return;
    }
    const av = jidToNum(ap);
    if (!av) {
      return;
    }
    const aw = await isSenderAdmin(am, ao, ap);
    if (aw) {
      return;
    }
    const ax = await isBotAdmin(am, ao);
    if (!ax) {
      return;
    }
    const ay = aq.antichannelAction || "delete";
    const az = ap.endsWith("@lid") ? ap : av + "@s.whatsapp.net";
    try {
      await am.sendMessage(ao, {
        delete: an.key
      });
    } catch (bb) {}
    if (ay === "delete") {} else if (ay === "warn") {
      const bc = addWarn(ao, av, "antichannel");
      if (bc >= 3) {
        resetWarns(ao, av);
        await am.groupParticipantsUpdate(ao, [az], "remove");
        await am.sendMessage(ao, {
          text: "🚨 @" + av + " removed after 3 warnings for channel forwards.",
          mentions: [az]
        });
      } else {
        await am.sendMessage(ao, {
          text: "⚠️ *Warning " + bc + "/3* — @" + av + "\nChannel forwards are not allowed!" + (bc === 2 ?
            "\n\n🚨 One more = removal!" : ""),
          mentions: [az]
        });
      }
    } else if (ay === "kick") {
      await am.groupParticipantsUpdate(ao, [az], "remove");
    } else if (ay === "remove") {
      await am.groupParticipantsUpdate(ao, [az], "remove");
      await am.sendMessage(ao, {
        text: "🚫 @" + av + " has been removed for forwarding a channel post.",
        mentions: [az]
      });
    }
  } catch (bd) {}
};