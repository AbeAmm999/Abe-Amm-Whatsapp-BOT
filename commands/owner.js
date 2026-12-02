const fs = require("fs");
const path = require("path");
const {
  get
} = require("../lib/configContext");
const config = require("../config");

function getBaseDir() {
  const a = get();
  return a.baseDir || path.join(__dirname, "..");
}
module.exports = async b => {
  const {
    sock: c,
    jid: d,
    msg: e
  } = b;
  let f = config.MyName || config.ownerName || "";
  let g = config.ownerNumber || "";
  const h = path.join(getBaseDir(), "data", "config.json");
  try {
    const l = JSON.parse(fs.readFileSync(h, "utf8"));
    if (!f) {
      f = l.MyName || l.ownerName || "";
    }
    if (!g) {
      g = l.MyNum || l.ownerNumber || "";
    }
  } catch (m) {}
  if (!f) {
    f = "Not Set";
  }
  if (!g) {
    g = "254000000000";
  }
  const i = g.replace(/[^0-9]/g, "");
  const j = g.startsWith("+") ? g : "+" + g;
  const k = "BEGIN:VCARD\nVERSION:3.0\n" + ("N:;" + f + ";\n") + ("FN:" + f + "\n") + (
    "TEL;type=CELL;type=VOICE;waid=" + i + ":" + j + "\n") + "END:VCARD";
  await c.sendMessage(d, {
    contacts: {
      displayName: f,
      contacts: [{
        vcard: k
      }]
    }
  }, {
    quoted: e
  });
};