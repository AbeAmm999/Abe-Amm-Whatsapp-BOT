const {
  buildMenuPayload
} = require("../lib/menuHelper");
const config = require("../config");
const defaults = require("../defaults");
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    args: e,
    sender: f,
    senderNum: g,
    prefix: h,
    isOwner: i,
    isSudo: j
  } = a;
  const k = e[0] ? parseInt(e[0], 10) : null;
  const l = k && !Number.isNaN(k) ? k : config.menuStyle ?? defaults.menuStyle ?? 1;
  const m = Date.now();
  const n = await b.sendMessage(d, {
    text: "⏳ _Loading Menu..._"
  }, {
    quoted: c
  });

  // Outbound safety may intentionally return null while sending is disabled.
  // Stop cleanly instead of trying to read n.key and throwing a TypeError.
  if (!n?.key?.id) {
    console.warn("[MENU] Loading message was not sent; outbound messaging may be disabled.");
    return;
  }

  try {
    const o = buildMenuPayload(l, {
      sock: b,
      msg: c,
      jid: d,
      sender: f,
      senderNum: g
    }, {
      ping: Date.now() - m
    });
    await b.sendMessage(d, {
      text: "_Loading Menu..._",
      edit: n.key
    }).catch(() => {});
    if (o && o.content) {
      await b.sendMessage(d, o.content, {
        quoted: c,
        ...o.options
      });
    } else {
      await b.sendMessage(d, o, {
        quoted: c
      });
    }
  } catch (p) {
    console.error("[MENU]", p);
    if (n?.key?.id) {
      await b.sendMessage(d, {
        text: "",
        edit: n.key
      }).catch(() => {});
    }
    await b.sendMessage(d, {
      text: "❌ Failed to load menu."
    }, {
      quoted: c
    });
  }
};