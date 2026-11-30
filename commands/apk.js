const axios = require("axios");
const pkg = require("api-qasim");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    args: e,
    prefix: f,
    command: g,
    reply: h
  } = a;
  const i = e.join(" ").trim();
  if (!i) {
    return h("\n📱 *VANGUARD APK DL*\n\n" + ("*Usage:* `" + f + g + " <app_name>`\n") + ("*Example:* `" + f + g +
      " Telegram`\n") + "");
  }
  await h("🔎 *Scanning servers for APK files...*");
  try {
    const j = await pkg.apksearch(i);
    if (!j?.data || j.data.length === 0) {
      return h("❌ *Error:* No APKs found for that query.");
    }
    const k = j.data;
    const l = k[0];
    let m = "\n";
    m += "📱 *APK SEARCH RESULTS*\n";
    m += "\n";
    m += "🎯 *Query:* " + i + "\n";
    m += "💡 *Action:* Reply with a number (1-" + k.length + ")\n";
    m += "\n";
    k.forEach((q, r) => {
      m += "*" + (r + 1) + ".* " + q.judul + "\n";
      m += "└ 👨‍💻 *Dev:* " + q.dev + " | ⭐ " + q.rating + "\n";
    });
    m += "> _VANGUARD MD Archive_";
    const n = await b.sendMessage(c, {
      image: {
        url: l.thumb
      },
      caption: m
    }, {
      quoted: d
    });
    const o = setTimeout(async () => {
      b.ev.off("messages.upsert", p);
    }, 300000);
    const p = async ({
      messages: s
    }) => {
      const t = s[0];
      if (!t?.message || t.key.remoteJid !== c) {
        return;
      }
      const u = t.message?.extendedTextMessage?.contextInfo;
      if (!u?.stanzaId || u.stanzaId !== n.key.id) {
        return;
      }
      const v = t.message.conversation || t.message.extendedTextMessage?.text || "";
      const w = parseInt(v.trim());
      if (isNaN(w) || w < 1 || w > k.length) {
        return;
      }
      clearTimeout(o);
      b.ev.off("messages.upsert", p);
      const x = k[w - 1];
      await h("⬇️ *Downloading:* " + x.judul + "\n*Status:* Please wait...");
      try {
        const y = "https://discardapi.dpdns.org/api/apk/dl/android1?apikey=guru&url=" + encodeURIComponent(x
          .link);
        const z = await axios.get(y);
        const aa = z.data?.result;
        if (!aa?.url) {
          throw new Error("Download link expired or invalid.");
        }
        const ab = aa.name.replace(/[^\w.-]/g, "_");
        const ac = "\n📦 *APK DOWNLOAD READY*\n\n" + ("📛 *Name:* " + aa.name + "\n") + ("⚖️ *Size:* " + aa
          .size + "\n") + ("📱 *Req:* " + aa.requirement + "\n") + "\n> _VANGUARD MD Reality_";
        await b.sendMessage(c, {
          document: {
            url: aa.url
          },
          fileName: ab + ".apk",
          mimetype: "application/vnd.android.package-archive",
          caption: ac
        }, {
          quoted: t
        });
      } catch (ad) {
        await h("❌ *Download Failed:* " + ad.message);
      }
    };
    b.ev.on("messages.upsert", p);
  } catch (ae) {
    console.error("APK Plugin Error:", ae);
    await h("❌ *System Error:* Failed to process APK request.");
  }
};