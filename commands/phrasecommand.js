const fs = require("fs");
const path = require("path");
const config = require("../config");
const {
  isValidPhrase,
  addPhrase,
  delPhrase,
  listPhrases,
  clearPhrases,
  FORBIDDEN
} = require("../lib/phraseCmd");
const COMMANDS_DIR = path.join(__dirname, "..", "commands");

function commandExists(a) {
  return fs.existsSync(path.join(COMMANDS_DIR, a + ".js"));
}
module.exports = async b => {
  const {
    reply: c,
    isSudo: d,
    args: e,
    prefix: f
  } = b;
  if (!d) {
    return c("❌ Only owner/sudo can use this command!");
  }
  const g = e[0]?.toLowerCase();
  const h = e[1];
  const i = e[2];
  if (!g || !["set", "del", "list", "clear"].includes(g)) {
    return c("🔤 *Phrase Commands*\n\n" + ("Usage: " + f + "phrasecommand <action>\n\n") +
      "• `set <phrase> <command>` — map a word to a command\n• `del <phrase>` — remove mapping\n• `list` — show all phrases\n• `clear` — wipe all\n\n_Phrases: only A‑Z / a‑z, 1‑10 characters. No numbers or symbols._"
      );
  }
  if (g === "list") {
    const j = listPhrases();
    if (!j.length) {
      return c("📋 No phrase commands registered.");
    }
    const k = j.map(l => "• *" + l.original + "* → " + l.command).join("\n");
    return c("📋 *Registered Phrases:*\n\n" + k);
  }
  if (g === "clear") {
    clearPhrases();
    return c("✅ All phrase commands cleared.");
  }
  if (g === "set") {
    const m = h;
    const n = i;
    if (!m || !n) {
      return c("❌ Usage: " + f + "phrasecommand set <phrase> <command>");
    }
    if (!isValidPhrase(m)) {
      return c("❌ Phrase must be 1‑10 letters (A‑Z, a‑z) only. No numbers, symbols, or fancy fonts.");
    }
    if (commandExists(m.toLowerCase())) {
      return c("❌ Cannot override an existing command `" + m + "`. Choose a different phrase.");
    }
    const o = config.prefix || ".";
    if (m.toLowerCase() === o.toLowerCase()) {
      return c("❌ Collision! Phrase matches the current prefix `" + o + "`.");
    }
    const p = n.toLowerCase();
    if (!commandExists(p)) {
      return c("❌ Command *" + p + "* does not exist.");
    }
    if (FORBIDDEN.includes(p)) {
      return c("❌ Cannot map to setter commands.");
    }
    const q = addPhrase(m, p);
    if (q.error) {
      return c("❌ " + q.error);
    }
    return c("✅ *" + q.original + "* now works as → *" + q.command + "*");
  }
  if (g === "del") {
    const r = h;
    if (!r) {
      return c("❌ Usage: " + f + "phrasecommand del <phrase>");
    }
    const s = delPhrase(r);
    if (!s) {
      return c("❌ Phrase not found.");
    }
    return c("✅ Phrase removed.");
  }
};