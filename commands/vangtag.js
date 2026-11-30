const {
  jidNormalizedUser,
  downloadContentFromMessage
} = require("@whiskeysockets/baileys");
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    sender: e,
    quoted: f,
    isSudo: g,
    args: h,
    fromGroup: i
  } = a;
  if (!g) {
    return b.sendMessage(c, {
      text: "❌ Only owner/sudo can use this command!"
    }, {
      quoted: d
    });
  }
  if (i) {
    return b.sendMessage(c, {
      text: "❌ Use this command in bot DM only 🙏"
    }, {
      quoted: d
    });
  }
  try {
    let j = h.join(" ").trim();
    let k = null;
    const l = j.match(/\d+@g\.us/);
    if (l) {
      k = l[0];
      j = j.replace(k, "").trim();
    }
    const m = j.match(/chat\.whatsapp\.com\/([\w\d]+)/);
    if (m) {
      try {
        const v = m[1];
        k = await b.groupAcceptInvite(v);
        j = j.replace(m[0], "").trim();
      } catch (w) {
        return b.sendMessage(c, {
          text: "❌ Invalid or expired group link!"
        }, {
          quoted: d
        });
      }
    }
    if (!k) {
      return b.sendMessage(c, {
        text: "❌ Provide a group link or group JID!\n\n*Usage:*\n`.vangtag [group link/jid] [message]`\n\n*Examples:*\n`.vangtag https://chat.whatsapp.com/xxxxx Hello everyone!`\n`.vangtag 123456@g.us Check this out`\n\n*With numbers:*\n`.vangtag [link] +6738999443 +254110442027 Special mention!`\n\n*Reply to media:*\nReply to an image/video/sticker and use `.vangtag [link]` to send it to the group"
      }, {
        quoted: d
      });
    }
    const n = /\+?\d[\d\s]{7,18}\d/g;
    const o = j.match(n) || [];
    let p = j;
    let q = [];
    for (let x of o) {
      const y = x.replace(/\D/g, "");
      if (y.length < 9 || y.length > 15) {
        continue;
      }
      q.push(y);
      p = p.replace(x, "@" + y);
    }
    q = [...new Set(q)];
    const r = q.map(z => jidNormalizedUser(z + "@s.whatsapp.net"));
    const s = await b.groupMetadata(k);
    const t = s.participants.map(aa => aa.id);
    const u = [...t, ...r];
    if (f?.message) {
      const ab = f.message;
      const ac = {
        stickerMessage: "sticker",
        imageMessage: "image",
        videoMessage: "video",
        audioMessage: "audio",
        documentMessage: "document"
      };
      const ad = Object.keys(ab)[0];
      const ae = ac[ad];
      if (ae && ab[ad]) {
        const af = ab[ad];
        try {
          const ag = await downloadContentFromMessage(af, ae === "sticker" ? "sticker" : ae);
          const ah = [];
          for await (const aj of ag) {
            ah.push(aj);
          }
          const ai = Buffer.concat(ah);
          await b.sendMessage(k, {
            [ae]: ai,
            caption: af.caption || "",
            mentions: u
          });
          if (p) {
            await b.sendMessage(k, {
              text: p,
              mentions: u
            });
          }
          await b.sendMessage(c, {
            text: "✅ Media + text sent to group!\n👥 Tagged: " + t.length + " group members" + (q.length > 0 ?
              " + " + q.length + " numbers" : "")
          }, {
            quoted: d
          });
          return;
        } catch (ak) {
          return b.sendMessage(c, {
            text: "❌ Failed to download media: " + ak.message
          }, {
            quoted: d
          });
        }
      }
    }
    await b.sendMessage(k, {
      text: p || "‎",
      mentions: u
    });
    await b.sendMessage(c, {
      text: "✅ Vangtag sent!\n👥 Tagged: " + t.length + " group members" + (q.length > 0 ?
        "\n📞 Special mentions: " + q.length + " number(s)" : "")
    }, {
      quoted: d
    });
  } catch (al) {
    console.error("[VANGTAG ERROR]", al);
    await b.sendMessage(c, {
      text: "❌ Failed to send megatag!\n\n*Error:* " + al.message
    }, {
      quoted: d
    });
  }
};