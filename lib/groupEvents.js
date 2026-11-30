const fs = require("fs");
const path = require("path");
const config = require("../config");
const defaults = require("../defaults");
const logger = require("./logger");
const {
  jidToNum,
  isBotAdmin,
  getGroupMetaCached,
  patchGroupCacheParticipants
} = require("./utils");
const {
  bulkUpsertContacts
} = require("./contactsDatabase");
const {
  get
} = require("./configContext");
const safeJid = a => {
  if (!a) {
    return "";
  }
  if (typeof a === "string") {
    return a;
  }
  return a.id || a.jid || String(a);
};

function getBaseDir() {
  const b = get();
  return b.baseDir || global.__activeBaseDir || path.join(__dirname, "..");
}
const getGroupSettings = c => {
  try {
    const d = getBaseDir();
    const e = path.join(d, "groupstore", c);
    const f = path.join(e, "groupsettings.json");
    if (!fs.existsSync(f)) {
      return {};
    }
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch {
    return {};
  }
};
const processVars = (g, h) => {
  return g.replace(/\{user\}/g, h.user || "").replace(/\{group\}/g, h.group || "").replace(/\{desc\}/g, h.desc || "")
    .replace(/\{count\}/g, h.count || "");
};
const formatParticipants = i => {
  return i.map(j => "+" + jidToNum(safeJid(j))).join(", ");
};
const handleGroupEvents = async (k, l) => {
  const {
    id: m,
    participants: n,
    action: o
  } = l;
  if (!n || n.length === 0) {
    return;
  }
  if (!m || !m.endsWith("@g.us")) {
    return;
  }
  try {
    if (o === "add") {
      patchGroupCacheParticipants(m, w => {
        for (const x of n) {
          const y = safeJid(x);
          if (!w.find(z => z.id === y)) {
            w.push({
              id: y,
              admin: null
            });
          }
        }
      });
      const v = n.map(aa => ({
        id: safeJid(aa),
        name: null,
        notify: null,
        verifiedName: null,
        status: null,
        isBusiness: false
      }));
      try {
        bulkUpsertContacts(v);
      } catch (ab) {}
    } else if (o === "remove") {
      patchGroupCacheParticipants(m, ac => {
        for (const ad of n) {
          const ae = ac.findIndex(af => af.id === safeJid(ad));
          if (ae !== -1) {
            ac.splice(ae, 1);
          }
        }
      });
    } else if (o === "promote") {
      patchGroupCacheParticipants(m, ag => {
        for (const ah of n) {
          const ai = ag.find(aj => aj.id === safeJid(ah));
          if (ai) {
            ai.admin = "admin";
          }
        }
      });
    } else if (o === "demote") {
      patchGroupCacheParticipants(m, ak => {
        for (const al of n) {
          const am = ak.find(an => an.id === safeJid(al));
          if (am) {
            am.admin = null;
          }
        }
      });
    }
    let p = await getGroupMetaCached(k, m);
    const q = p?.subject || m;
    const r = p?.desc || "";
    const s = getGroupSettings(m);
    const t = jidToNum(k.user.id);
    logger.group("👥 [" + q + "] " + o + " — " + formatParticipants(n));
    const u = await isBotAdmin(k, m);
    if (!u) {
      logger.group("🔇 [" + q + "] " + o + " — bot not admin, skipped");
      return;
    }
    switch (o) {
      case "add": {
        if (!s.welcome) {
          break;
        }
        const ao = n.map(async ap => {
          const aq = safeJid(ap);
          const ar = jidToNum(aq);
          const au = p?.participants?.length || 0;
          const av = s.welcomeMsg || "┃ 📉 @" + (r ? "┃ 📌 *About:* {desc}\n" : "") + "";
          const aw = processVars(av, {
            user: "@" + ar,
            group: q,
            desc: r,
            count: String(au)
          });
          try {
            await k.sendMessage(m, {
              text: aw,
              mentions: [aq]
            });
          } catch (ax) {}
          logger.group("✅ Welcomed " + ar + " to " + q);
        });
        await Promise.all(ao);
        break;
      }
      case "remove": {
        if (!s.goodbye) {
          break;
        }
        for (const ay of n) {
          const az = safeJid(ay);
          const ba = jidToNum(az);
          if (ba === t) {
            logger.warn("⚠️  Bot was removed from group: " + q);
            break;
          }
          const bb = p?.participants?.length || 0;
          const bc = p?.participants?.some(bg => bg.id === az);
          const bd = bc ? Math.max(0, bb - 1) : bb;
          const be = s.goodbyeMsg || "┃ 📉 @";
          const bf = processVars(be, {
            user: "@" + ba,
            group: q,
            desc: r,
            count: String(bd)
          });
          try {
            await k.sendMessage(m, {
              text: bf,
              mentions: [az]
            });
          } catch (bh) {}
          logger.group("👋 " + ba + " left " + q);
        }
        break;
      }
      case "promote": {
        const bi = safeJid(l.author || "");
        const bj = bi ? jidToNum(bi) : "";
        for (const bk of n) {
          const bl = safeJid(bk);
          const bm = jidToNum(bl);
          if (bm === t) {
            logger.success("🌟 Bot promoted to admin in " + q);
            try {
              await k.sendMessage(m, {
                text: "✅ *Thank you for making me admin!*\n_I will now manage the group better._"
              });
            } catch (bp) {}
            break;
          }
          const bn = bi && bi !== bl ? [bl, bi] : [bl];
          const bo = bj ? "┃ 👤 *By:* @" + bj + "\n" : "";
          try {
            await k.sendMessage(m, {
              text: "┃ 📉 @" + bm + " is now an admin!\n" + bo + "",
              mentions: bn
            });
          } catch (bq) {}
          logger.group("⭐ " + bm + " promoted in " + q + (bj ? " by " + bj : ""));
        }
        break;
      }
      case "demote": {
        const br = safeJid(l.author || "");
        const bs = br ? jidToNum(br) : "";
        for (const bt of n) {
          const bu = safeJid(bt);
          const bv = jidToNum(bu);
          if (bv === t) {
            logger.warn("⚠️  Bot demoted in group: " + q);
            const {
              pauseAndClear: by
            } = require("./activeHelper");
            by(m);
            try {
              await k.sendMessage(m, {
                text: "⚠️ *I have been demoted from admin.*\n_Some features will not work._"
              });
            } catch (bz) {}
            break;
          }
          const bw = br && br !== bu ? [bu, br] : [bu];
          const bx = bs ? "┃ 👤 *By:* @" + bs + "\n" : "";
          try {
            await k.sendMessage(m, {
              text: "┃ 📉 @" + bv + " has been demoted.\n" + bx + "",
              mentions: bw
            });
          } catch (ca) {}
          logger.group("🔽 " + bv + " demoted in " + q + (bs ? " by " + bs : ""));
        }
        break;
      }
      default:
        logger.debug("❓ Unknown group action: " + o);
        break;
    }
  } catch (cb) {
    logger.error("👥 Group event error: " + cb.message);
  }
};
module.exports = {
  handleGroupEvents: handleGroupEvents
};