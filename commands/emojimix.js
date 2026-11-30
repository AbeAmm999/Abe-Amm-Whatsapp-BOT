const axios = require("axios");
const fs = require("fs");
const path = require("path");
const {
  exec
} = require("child_process");
const {
  tmpdir
} = require("os");
const TENOR_KEY = "AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ";
module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    args: e,
    reply: f
  } = a;
  const g = e.join(" ").trim();
  if (!g) {
    return f(
      "🎴 *EMOJIMIX*\n_Usage: .emojimix 😎+🥰_\n_Separate emojis with a + sign_\n✳️ Separate emojis with a *+* sign\n_Example: .emojimix 😎+🥰_\n❌ Please provide two emojis!\n❌ Failed to mix emojis!\n_Make sure you are using valid emojis_\n"
      );
  }
  if (!g.includes("+")) {
    return f(
      "🎴 *EMOJIMIX*\n_Usage: .emojimix 😎+🥰_\n_Separate emojis with a + sign_\n✳️ Separate emojis with a *+* sign\n_Example: .emojimix 😎+🥰_\n❌ Please provide two emojis!\n❌ Failed to mix emojis!\n_Make sure you are using valid emojis_\n"
      );
  }
  const [h, i] = g.split("+").map(m => m.trim());
  if (!h || !i) {
    return f(
      "🎴 *EMOJIMIX*\n_Usage: .emojimix 😎+🥰_\n_Separate emojis with a + sign_\n✳️ Separate emojis with a *+* sign\n_Example: .emojimix 😎+🥰_\n❌ Please provide two emojis!\n❌ Failed to mix emojis!\n_Make sure you are using valid emojis_\n"
      );
  }
  const j = Date.now();
  const k = path.join(tmpdir(), "vanguard_emojimix_" + j + ".png");
  const l = path.join(tmpdir(), "vanguard_emojimix_" + j + ".webp");
  try {
    const {
      data: n
    } = await axios.get("https://tenor.googleapis.com/v2/featured?key=" + TENOR_KEY +
      "&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5" + (
        "&q=" + encodeURIComponent(h) + "_" + encodeURIComponent(i)), {
        timeout: 15000
      });
    if (!n.results?.length) {
      return f("❌ These emojis cannot be mixed! Try different ones. 🎴");
    }
    const o = n.results[0].url;
    const {
      data: p
    } = await axios.get(o, {
      responseType: "arraybuffer",
      timeout: 15000
    });
    fs.writeFileSync(k, Buffer.from(p));
    await new Promise((r, s) => {
      exec("ffmpeg -y -i \"" + k +
        "\" -vf \"scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000\" \"" +
        l + "\"", t => t ? s(t) : r());
    });
    const q = fs.readFileSync(l);
    await b.sendMessage(d, {
      sticker: q
    }, {
      quoted: c
    });
  } catch (u) {
    await f(
      "🎴 *EMOJIMIX*\n_Usage: .emojimix 😎+🥰_\n_Separate emojis with a + sign_\n✳️ Separate emojis with a *+* sign\n_Example: .emojimix 😎+🥰_\n❌ Please provide two emojis!\n❌ Failed to mix emojis!\n_Make sure you are using valid emojis_\n"
      );
  } finally {
    try {
      fs.unlinkSync(k);
    } catch (v) {}
    try {
      fs.unlinkSync(l);
    } catch (w) {}
  }
};