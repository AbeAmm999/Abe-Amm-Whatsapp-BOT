const fs = require("fs");
const path = require("path");
const defaults = require("../defaults");

function deepMerge(...a) {
  const b = {};
  for (const c of a) {
    for (const d in c) {
      if (Array.isArray(c[d])) {
        b[d] = [...c[d]];
      } else if (typeof c[d] === "object" && c[d] !== null) {
        b[d] = deepMerge(b[d] || {}, c[d]);
      } else {
        b[d] = c[d];
      }
    }
  }
  return b;
}

function createConfig(e, f = {}) {
  const g = path.join(e, "config.json");
  if (!fs.existsSync(e)) {
    fs.mkdirSync(e, {
      recursive: true
    });
  }
  const h = () => {
    let l = {};
    try {
      if (fs.existsSync(g)) {
        l = JSON.parse(fs.readFileSync(g, "utf8"));
      }
    } catch (m) {
      console.error("⚠️ Failed to load config from", g, m.message);
    }
    return deepMerge(defaults, f, l);
  };
  const i = n => {
    try {
      fs.writeFileSync(g, JSON.stringify(n, null, 2));
    } catch (o) {
      console.error("⚠️ Failed to save config to", g, o.message);
    }
  };
  const isFreshInstall = !fs.existsSync(g);
  const j = h();
  if (isFreshInstall) {
    // Safety-first defaults on a brand-new install. Users can enable these
    // features explicitly later with their commands.
    j.autoReact = "off";
    j.autoReactCustom = [];
    j.autoReactStatus = false;
    j.autoReactStatusEnabledAt = 0;
    j.autoStickerReactStatus = false;
    j.autoViewStatus = false;
    j.autoRead = "off";
    j.autoType = "off";
    j.autoRecord = "off";
    j.autoRecordType = "off";
    j.alwaysOnline = false;
    j.autoSaveStatus = "off";
    j.antidelete = "off";
    j.antideleteCustom = [];
    j.antideleteStatus = false;
    j.antiViewOnce = "off";
    j.chatbotMode = "off";
    j.autoBio = false;
    j.groupevents = "off";
    try {
      fs.writeFileSync(g, JSON.stringify(j, null, 2));
      console.log("📄 Created config:", g);
    } catch (p) {
      console.error("⚠️ Failed to create config:", p.message);
    }
  }
  const k = new Proxy(j, {
    set(q, r, s) {
      q[r] = s;
      i(q);
      return true;
    }
  });
  return k;
}
module.exports = {
  createConfig: createConfig
};