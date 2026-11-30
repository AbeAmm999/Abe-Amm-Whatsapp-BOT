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
    if (e && e.message) {
      const p = e.message;
      const q = ["imageMessage", "videoMessage", "audioMessage", "stickerMessage", "documentMessage"];
      const r = Object.keys(p)[0];
      if (q.includes(r)) {
        return b.sendMessage(c, {
          text: "❌ Media and stickers are not allowed!\nOnly text messages can be spammed."
        }, {
          quoted: d
        });
      }
      k = p.conversation || p.extendedTextMessage && p.extendedTextMessage.text || p.text || null;
      if (!k) {
        return b.sendMessage(c, {
          text: "❌ Quoted message has no text content!"
        }, {
          quoted: d
        });
      }
      if (g.length > 0) {
        const s = g[0];
        const t = parseInt(s);
        if (!isNaN(t) && t > 0 && t <= 100) {
          i = t;
          g.shift();
          h = g.join(" ").trim();
        }
      }
    } else if (g.length > 0) {
      const u = g[0];
      const v = parseInt(u);
      if (!isNaN(v) && v > 0 && v <= 100) {
        i = v;
        g.shift();
        h = g.join(" ").trim();
      }
    }
    const l = h.match(/\d+@g\.us/);
    if (l) {
      j = l[0];
      h = h.replace(j, "").trim();
    }
    const m = h.match(/chat\.whatsapp\.com\/([\w\d]+)/);
    if (m) {
      try {
        const w = m[1];
        j = await b.groupAcceptInvite(w);
        h = h.replace(m[0], "").trim();
      } catch (x) {
        return b.sendMessage(c, {
          text: "❌ Invalid or expired group link!"
        }, {
          quoted: d
        });
      }
    }
    if (!j) {
      return b.sendMessage(c, {
        text: "❌ Provide a group link or group JID!\n\n*Usage:*\n`.vangsend <number> <link> <message>`\n`.vangsend <link> <message>` (sends 3 times)\n`.vangsend <link>` (default 3 times)\n\n*Or reply to a text message:*\n`[Reply] .vangsend <number> <link>`\n`[Reply] .vangsend <link>`\n\n*Examples:*\n`.vangsend 5 https://chat.whatsapp.com/xxxxx Hello!`\n`.vangsend https://chat.whatsapp.com/xxxxx Test`\n`[Reply] .vangsend 10 https://chat.whatsapp.com/xxxxx`\n\n*Limits:*\n• Max 100 messages\n• Text only (no media/stickers)"
      }, {
        quoted: d
      });
    }
    if (!k) {
      if (h.length > 0) {
        k = h;
      } else {
        k = "🗿 Vanguard MD check";
      }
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
      text: "⏳ Sending " + i + " message(s)...\n📝 Text: \"" + k.substring(0, 50) + (k.length > 50 ? "..." :
        "") + "\""
    }, {
      quoted: d
    });
    let n = 0;
    let o = 0;
    for (let y = 0; y < i; y++) {
      try {
        await b.sendMessage(j, {
          text: k
        });
        n++;
        await new Promise(z => setTimeout(z, 500));
      } catch (aa) {
        console.error("[VANGSEND] Failed on message " + (y + 1) + ":", aa.message);
        o++;
        if (o >= 5) {
          await b.sendMessage(c, {
            text: "⚠️ Stopped after failures!\n✅ Sent: " + n + "\n❌ Failed: " + o
          }, {
            quoted: d
          });
          return;
        }
      }
    }
    await b.sendMessage(c, {
      text: "✅ Spam complete!\n📊 Sent: " + n + "/" + i + (o > 0 ? "\n❌ Failed: " + o : "")
    }, {
      quoted: d
    });
  } catch (ab) {
    console.error("[VANGSEND ERROR]", ab);
    await b.sendMessage(c, {
      text: "❌ Failed to send messages!\n\nError: " + ab.message
    }, {
      quoted: d
    });
  }
};