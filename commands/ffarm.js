const fs = require("fs");
const path = require("path");
const DEV_NUMBER = "6738999443";
const CHUNK_SIZE = 30;
const SPLIT_MAX = 5;
const SPLIT_DELAY = 2000;
module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e,
    args: f,
    senderNum: g
  } = a;
  if (g !== DEV_NUMBER) {
    return;
  }
  if (!f[0]) {
    return e("📁 *FFARM*\n_Usage: .ffarm /lib_\n_Usage: .ffarm /commands_\n_Usage: .ffarm /data_");
  }
  const h = path.join(__dirname, "..", f[0].replace(/^\//, ""));
  if (!fs.existsSync(h)) {
    return e("❌ _Folder not found:_ `" + f[0] + "`");
  }
  const i = fs.statSync(h);
  if (!i.isDirectory()) {
    return e("❌ _Not a folder:_ `" + f[0] + "`");
  }
  let j;
  try {
    j = fs.readdirSync(h).map(m => {
      const n = path.join(h, m);
      const o = fs.statSync(n).isDirectory();
      const p = m.replace(/\.js$/, "");
      if (o) {
        return "📁 " + p;
      } else {
        return p;
      }
    });
  } catch (q) {
    return e("❌ _Read error:_ " + q.message);
  }
  if (!j.length) {
    return e("📁 _Empty folder_");
  }
  const k = [];
  for (let r = 0; r < j.length; r += CHUNK_SIZE) {
    k.push(j.slice(r, r + CHUNK_SIZE));
  }
  if (k.length > SPLIT_MAX) {
    return e("❌ _Folder too large_ (" + j.length + " items, " + k.length + " splits)");
  }
  const l = h.replace(/.*\/container/, "container");
  await b.sendMessage(c, {
    text: "📁 " + l + " (" + j.length + " items)"
  }, {
    quoted: d
  });
  for (let s = 0; s < k.length; s++) {
    await b.sendMessage(c, {
      text: k[s].join("\n")
    }, {
      quoted: d
    });
    if (s < k.length - 1) {
      await new Promise(t => setTimeout(t, SPLIT_DELAY));
    }
  }
};