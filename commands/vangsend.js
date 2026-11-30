module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    quoted: e,
    isSudo: f,
    args: g
  } = a;
  if (!f) {
    return b.sendMessage(c, {
      text: "❌ Only owner/sudo can use this command!"
    }, {
      quoted: d
    });
  }
  try {
    let h = g.join(" ").trim();
    let i = 3;
    let j = null;
    let k = null;
    if (e?.message) {
      const o = e.message;
      const p = ["imageMessage", "videoMessage", "audioMessage", "stickerMessage", "documentMessage"];
      const q = Object.keys(o)[0];
      if (p.includes(q)) {
        return b.sendMessage(c, {
          text: "❌ Media and stickers are not allowed!\nOnly text messages can be spammed."
        }, {
          quoted: d
        });
      }
      k = o.conversation || o.extendedTextMessage?.text || o.text || null;
      if (!k) {
        return b.sendMessage(c, {
          text: "❌ Quoted message has no text content!"
        }, {
          quoted: d
        });
      }
      if (g.length > 0) {
        const r = parseInt(g[0]);
        if (!isNaN(r) && r > 0 && r <= 100) {
          i = r;
          g.shift();
          h = g.join(" ").trim();
        }
      }
    } else if (g.length > 0) {
      const s = parseInt(g[0]);
      if (!isNaN(s) && s > 0 && s <= 100) {
        i = s;
        g.shift();
        h = g.join(" ").trim();
      }
    }
    const l = h.match(/\d+@g\.us/);
    if (l) {
      j = l[0];
      h = h.replace(j, "").trim();
    }
    if (!j) {
      return b.sendMessage(c, {
        text: "❌ No valid group JID found!\n\nUse .alljid to get the JID of the group you want to target.\n\nUsage:\n.vangsend <number> <group_jid> <message>\n.vangsend <group_jid> <message>\n.vangsend <group_jid>\n\nReply usage:\n[Reply] .vangsend <number> <group_jid>\n[Reply] .vangsend <group_jid>\n\nLimits:\n• Max 100 messages\n• Text only"
      }, {
        quoted: d
      });
    }
    if (!k) {
      k = h.length > 0 ? h : "🗿 Vanguard MD check";
    }
    if (i > 100) {
      return b.sendMessage(c, {
        text: "❌ Maximum 100 messages allowed!"
      }, {
        quoted: d
      });
    }
    if (i < 1) {
      return b.sendMessage(c, {
        text: "❌ Count must be at least 1!"
      }, {
        quoted: d
      });
    }
    await b.sendMessage(c, {
      text: "⏳ Sending " + i + " message(s)...\n📝 \"" + k.substring(0, 50) + (k.length > 50 ? "..." : "") +
        "\""
    }, {
      quoted: d
    });
    let m = 0;
    let n = 0;
    for (let t = 0; t < i; t++) {
      try {
        await b.sendMessage(j, {
          text: k
        });
        m++;
        await new Promise(u => setTimeout(u, 500));
      } catch (v) {
        console.error("[VANGSEND] Failed on message " + (t + 1) + ":", v.message);
        n++;
        if (n >= 5) {
          return b.sendMessage(c, {
            text: "⚠️ Stopped early!\n✅ Sent: " + m + "\n❌ Failed: " + n
          }, {
            quoted: d
          });
        }
      }
    }
    await b.sendMessage(c, {
      text: "✅ Done!\n📊 Sent: " + m + "/" + i + (n > 0 ? "\n❌ Failed: " + n : "")
    }, {
      quoted: d
    });
  } catch (w) {
    console.error("[VANGSEND ERROR]", w);
    await b.sendMessage(c, {
      text: "❌ Failed!\n\nError: " + w.message
    }, {
      quoted: d
    });
  }
};