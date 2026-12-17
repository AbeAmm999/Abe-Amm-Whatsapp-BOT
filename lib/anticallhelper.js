const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");
const DEFAULT_CONFIG = {
  anticall: {
    enabled: true,
    mode: "msg",
    dmsMode: "msg",
    groupsMode: "msg",
    message: "Hey! {Caller}, I’m currently unable to take your {calltype} at {Time}. Please message me instead of calling, and I’ll get back to you as soon as I’m available. I’m a little busy at the moment. Thank you for your understanding! 😊🙏🏻📵",
    customMessageTemplate: "Hey! {Caller}, I’m currently unable to take your {calltype} at {Time}. Please message me instead of calling, and I’ll get back to you as soon as I’m available. I’m a little busy at the moment. Thank you for your understanding! 😊🙏🏻📵",
    useCustomMessage: true,
    notifyOwner: true,
    blockReason: "Auto-blocked by anti-call system"
  }
};
const safeJid = a => {
  if (!a) {
    return "";
  }
  if (typeof a === "string") {
    return a;
  }
  return a.id || a.jid || String(a);
};
const jidToNum = b => {
  if (!b) {
    return "";
  }
  const c = safeJid(b);
  return c.split("@")[0].replace(/[^0-9]/g, "");
};

function getConfigFilePath() {
  const d = get().baseDir || path.join(__dirname, "..");
  return path.join(d, "data", "config.json");
}
const ensureDir = e => {
  if (!fs.existsSync(e)) {
    fs.mkdirSync(e, {
      recursive: true
    });
  }
};
const readConfig = () => {
  try {
    const f = getConfigFilePath();
    ensureDir(path.dirname(f));
    if (!fs.existsSync(f)) {
      fs.writeFileSync(f, JSON.stringify(DEFAULT_CONFIG, null, 2));
      return DEFAULT_CONFIG;
    }
    const g = fs.readFileSync(f, "utf8");
    const h = JSON.parse(g);
    return {
      ...DEFAULT_CONFIG,
      ...h,
      anticall: {
        ...DEFAULT_CONFIG.anticall,
        ...(h.anticall || {})
      }
    };
  } catch (i) {
    console.error("[anticallhelper] Error reading config:", i.message);
    return DEFAULT_CONFIG;
  }
};
const writeConfig = j => {
  try {
    const k = getConfigFilePath();
    ensureDir(path.dirname(k));
    fs.writeFileSync(k, JSON.stringify(j, null, 2));
    return true;
  } catch (l) {
    console.error("[anticallhelper] Error writing config:", l.message);
    return false;
  }
};
const getAntiCallConfig = () => {
  const m = readConfig();
  return m.anticall || DEFAULT_CONFIG.anticall;
};
const saveAntiCallConfig = n => {
  const o = readConfig();
  o.anticall = {
    ...o.anticall,
    ...n
  };
  return writeConfig(o);
};
const setMode = p => {
  const q = ["msg", "decline", "block", "off"];
  if (!q.includes(p)) {
    return false;
  }
  const r = getAntiCallConfig();
  r.mode = p;
  r.dmsMode = p;
  r.groupsMode = p;
  r.enabled = p !== "off";
  return saveAntiCallConfig(r);
};
const getMode = () => {
  const s = getAntiCallConfig();
  return s.mode || "msg";
};
const setScopeMode = (scope, value) => {
  if (!["dms", "groups", "both"].includes(scope) || !["msg", "decline", "block", "off"].includes(value)) return false;
  const config = getAntiCallConfig();
  if (scope === "both") {
    config.dmsMode = value;
    config.groupsMode = value;
  } else {
    config[scope === "dms" ? "dmsMode" : "groupsMode"] = value;
  }
  config.enabled = config.mode !== "off" || config.dmsMode !== "off" || config.groupsMode !== "off";
  return saveAntiCallConfig(config);
};
const getScopeMode = (config, scope) => {
  const value = scope === "groups" ? config.groupsMode : config.dmsMode;
  return value || config.mode || "off";
};
const isEnabled = () => {
  const t = getAntiCallConfig();
  return t.enabled && t.mode !== "off";
};
const setCustomMessage = u => {
  const v = getAntiCallConfig();
  v.customMessageTemplate = u;
  v.useCustomMessage = true;
  return saveAntiCallConfig(v);
};
const resetMessage = () => {
  const w = getAntiCallConfig();
  w.message = DEFAULT_CONFIG.anticall.message;
  w.customMessageTemplate = DEFAULT_CONFIG.anticall.customMessageTemplate;
  w.useCustomMessage = false;
  return saveAntiCallConfig(w);
};
const getMessage = () => {
  const x = getAntiCallConfig();
  if (x.useCustomMessage) {
    return x.customMessageTemplate;
  } else {
    return x.message;
  }
};
const formatMessage = (y, z) => {
  let aa = y;
  for (const [ab, ac] of Object.entries(z)) {
    aa = aa.replace(new RegExp("{" + ab + "}", "gi"), ac);
  }
  return aa;
};
const handleCall = async (ad, ae, af) => {
  const ag = getAntiCallConfig();
  const {
    id: ah,
    from: ai,
    status: aj
  } = ae;
  if (aj !== "offer") {
    return {
      action: "ignored"
    };
  }
  const scope = String(ai || "").endsWith("@g.us") ? "groups" : "dms";
  const callMode = getScopeMode(ag, scope);
  if (!ag.enabled || callMode === "off") {
    return {
      action: "ignored"
    };
  }
  const ak = ae.isVideo ? "video" : "voice";
  const al = ad.user?.name || "VANGUARD MD";
  const am = jidToNum(ai);
  try {
    await ad.rejectCall(ah, ai);
    if (callMode === "decline") {
      return {
        action: "declined",
        caller: ai
      };
    }
    if (callMode === "block") {
      try {
        await ad.updateBlockStatus(ai, "block");
        await ad.sendMessage(ai, {
          text: "🚫 *CALL BLOCKED*\n\nYour " + ak +
            " call was declined and you've been blocked.\n_Contact owner if this is a mistake._"
        });
        if (ag.notifyOwner && af) {
          const ap = [ai];
          await ad.sendMessage(af, {
            text: "🚫 *Anti-Call Block*\n\nBlocked: @" + am + "\nType: " + ak + " call\nTime: " + new Date()
              .toLocaleString("en-GB", {
                timeZone: "Asia/Brunei"
              }),
            mentions: ap
          });
        }
        return {
          action: "blocked",
          caller: ai
        };
      } catch (aq) {
        console.error("Block failed:", aq.message);
      }
    }
    let an;
    if (ag.useCustomMessage && ag.customMessageTemplate) {
      an = formatMessage(ag.customMessageTemplate, {
        caller: "@" + am,
        me: al,
        calltype: ak,
        time: new Date().toLocaleString("en-GB", {
          timeZone: "Asia/Brunei",
          hour12: true
        })
      });
    } else {
      an = ag.message;
    }
    const ao = [ai];
    await ad.sendMessage(ai, {
      text: an,
      mentions: ao
    });
    return {
      action: "declined_with_msg",
      caller: ai
    };
  } catch (ar) {
    console.error("[anticallhelper] Handle call error:", ar.message);
    return {
      action: "error",
      error: ar.message
    };
  }
};
const getStatus = () => {
  const au = getAntiCallConfig();
  return {
    enabled: au.enabled,
    mode: au.mode,
    useCustomMessage: au.useCustomMessage,
    currentMessage: getMessage(),
    notifyOwner: au.notifyOwner
  };
};
module.exports = {
  getAntiCallConfig: getAntiCallConfig,
  saveAntiCallConfig: saveAntiCallConfig,
  setMode: setMode,
  getMode: getMode,
  setScopeMode: setScopeMode,
  getScopeMode: getScopeMode,
  isEnabled: isEnabled,
  setCustomMessage: setCustomMessage,
  resetMessage: resetMessage,
  getMessage: getMessage,
  formatMessage: formatMessage,
  handleCall: handleCall,
  getStatus: getStatus,
  DEFAULT_CONFIG: DEFAULT_CONFIG,
  VALID_MODES: ["msg", "decline", "block", "off"]
};