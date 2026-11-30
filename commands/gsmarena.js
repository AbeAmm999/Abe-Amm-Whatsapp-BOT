'use strict';

const https = require("https");
const fetchJson = a => {
  return new Promise((b, c) => {
    https.get(a, {
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    }, d => {
      let e = "";
      d.on("data", f => {
        e += f;
      });
      d.on("end", () => {
        try {
          b(JSON.parse(e));
        } catch (g) {
          c(g);
        }
      });
    }).on("error", c);
  });
};
const getSectionEmoji = h => {
  const i = {
    Display: "📱",
    Platform: "🧠",
    Memory: "💾",
    "Main Camera": "📷",
    Battery: "🔋",
    Sound: "🔊",
    Comms: "🌐",
    Features: "✨",
    Selfie: "🤳",
    Body: "🪶",
    Network: "📡"
  };
  return i[h] || "📌";
};
const formatQuickSpecs = (j = []) => {
  if (!Array.isArray(j) || !j.length) {
    return "";
  }
  return j.slice(0, 5).map(k => "• " + k).join("\n");
};
const formatSpecs = (l = []) => {
  const m = [];
  for (const n of l) {
    if (!n?.category || !Array.isArray(n.items)) {
      continue;
    }
    const o = getSectionEmoji(n.category);
    m.push(o + " " + n.category);
    for (const p of n.items) {
      if (!p?.label || !p?.value) {
        continue;
      }
      m.push("• " + p.label + ": " + p.value);
    }
    m.push("");
  }
  return m.join("\n").trim();
};
module.exports = async q => {
  const {
    sock: r,
    jid: s,
    msg: t,
    args: u,
    reply: v
  } = q;
  const w = u.join(" ").trim();
  if (!w) {
    return v("📱 GSMarena Command\n\nUsage:\n.gsmarena <phone name>\n\nExample:\n.gsmarena iPhone 15 Pro Max");
  }
  const x = "https://eliteprotech-apis.zone.id/gsmarena?q=" + encodeURIComponent(w);
  let y;
  try {
    y = await fetchJson(x);
  } catch (ah) {
    console.error("[GSM] API Error:", ah);
    return v("❌ Failed to fetch GSM data");
  }
  if (!y?.status || !y?.result) {
    return v("❌ Device not found");
  }
  const z = y.result;
  const aa = z.name || w;
  const ab = z.image;
  const ac = z.url || x;
  const ad = formatQuickSpecs(z.quickSpecs);
  const ae = formatSpecs(z.specs);
  const af = "📱 " + aa + "\n\n" + (ad || "• No quick specs available");
  try {
    if (ab) {
      await r.sendMessage(s, {
        image: {
          url: ab
        },
        caption: af
      }, {
        quoted: t
      });
    }
  } catch (ai) {
    console.error("[GSM] Image Send Error:", ai);
  }
  const ag = "📱 " + aa + "\n\n" + ("🔗 Source:\n" + ac + "\n\n") + (ad ? "⚡ Quick Specs\n" + ad + "\n\n" : "") + (
    ae ? "📋 Full Specs\n\n" + ae + "\n\n" : "") + "✅ Done";
  return r.sendMessage(s, {
    text: ag
  }, {
    quoted: t
  });
};