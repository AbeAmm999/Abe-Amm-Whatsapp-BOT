const axios = require("axios");
const path = require("path");
const fs = require("fs");
const formatDate = a => {
  const b = new Date(a);
  const c = d => d.toString().padStart(2, "0");
  return c(b.getDate()) + "/" + c(b.getMonth() + 1) + "/" + b.getFullYear().toString().slice(2) + " - " + c(b
    .getHours()) + ":" + c(b.getMinutes()) + ":" + c(b.getSeconds());
};
module.exports = async e => {
  const {
    sock: f,
    msg: g,
    jid: h,
    reply: i
  } = e;
  try {
    const {
      data: j
    } = await axios.get("https://api.github.com/repos/mradminblue/vanguardmd", {
      headers: {
        "User-Agent": "VanguardBot/2.0"
      },
      timeout: 10000
    });
    const k = j.size;
    const l = k > 1024 ? (k / 1024).toFixed(2) + " MB" : k + " KB";
    const m = j.html_url + "/fork";
    let n = "┃ _Repository data temporarily unavailable_\n┃ _Please try again later_\n╰───────────────━⊷";
    n += "┃ 🤖 *VANGUARD MD*\n";
    n += "";
    n += "┃ _Repository data temporarily unavailable_\n┃ _Please try again later_\n╰───────────────━⊷";
    n += "┃ ✩ *Name*     : " + j.name + "\n";
    n += "┃ ✩ *Watchers* : " + (j.subscribers_count || 0) + "\n";
    n += "┃ ✩ *Size*     : " + k + " KB\n";
    n += "┃ ✩ *Updated*  : " + formatDate(j.updated_at) + "\n";
    n += "┃ ✩ *Forks*    : " + j.forks_count + "\n";
    n += "┃ ✩ *Stars*    : " + j.stargazers_count + "\n";
    n += "";
    n += "┃ _Repository data temporarily unavailable_\n┃ _Please try again later_\n╰───────────────━⊷";
    n += "┃ 🔗 *Fork and Star The Repo*\n";
    n += "┃ 🖇️ *Repo:* " + m + "\n";
    n += "";
    n += "💥 *Vanguard MD* 💥 ";
    try {
      const o = path.join(__dirname, "..", "assets", "backup", "botimage.jpg");
      if (fs.existsSync(o)) {
        const p = fs.readFileSync(o);
        await f.sendMessage(h, {
          image: p,
          caption: n
        }, {
          quoted: g
        });
      } else {
        await i(n);
      }
    } catch (q) {
      await i(n);
    }
  } catch (r) {
    await i("┃ _Repository data temporarily unavailable_\n┃ _Please try again later_\n╰───────────────━⊷");
  }
};