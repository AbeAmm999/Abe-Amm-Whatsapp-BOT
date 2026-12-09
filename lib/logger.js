const chalk = require("chalk");
const timestamp = () => {
  return new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Brunei",
    hour12: true,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).replace(/,/g, "");
};
const fullMessageTime = () => {
  const a = new Date();
  const b = a.toLocaleString("en-US", {
    weekday: "long",
    timeZone: "Asia/Brunei"
  });
  const c = a.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: "Asia/Brunei"
  });
  return b + ", " + c + " EAT";
};
const typeColors = {
  text: chalk.cyan,
  photo: chalk.magenta,
  video: chalk.red,
  audio: chalk.blue,
  sticker: chalk.green,
  document: chalk.yellow,
  contact: chalk.yellow,
  location: chalk.green,
  poll: chalk.gray,
  reaction: chalk.gray,
  command: chalk.hex("#FF00FF"),
  unknown: chalk.white
};
const typeEmojis = {
  text: "📝",
  photo: "📸",
  video: "🎥",
  audio: "🎵",
  sticker: "🎨",
  document: "📄",
  contact: "👤",
  location: "📍",
  poll: "📊",
  reaction: "👍",
  command: "⚡",
  unknown: "❓"
};
const printMessageBox = d => {
  const e = d.isCommand || d.type === "command";
  const f = e ? "command" : d.type || "unknown";
  const g = typeEmojis[f] || "💬";
  const h = e ? "#FF00FF" : "#00BFFF";
  const i = e ? "#00FFFF" : "#00FFAA";
  const j = typeColors[f] || chalk.white;
  console.log("");
  console.log(chalk.hex(h)(">>".repeat(8)) + chalk.hex("#FFD700")("『 " + g + " VANGUARD MD 』") + chalk.hex(i)("<<"
    .repeat(8)));
  console.log(chalk.yellow(">> Type:      ") + j(f.toUpperCase()) + (e ? chalk.hex("#FF00FF")(" ⚡") : ""));
  console.log(chalk.yellow(">> Time:      ") + chalk.white(fullMessageTime()));
  console.log(chalk.yellow(">> Sender:    ") + chalk.magenta(d.sender || "unknown"));
  console.log(chalk.yellow(">> Name:      ") + chalk.yellow(d.name || "Unknown"));
  console.log(chalk.yellow(">> Chat:      ") + chalk.blue(d.chatId?.includes("@g.us") ? "Group" : "DM"));
  let k = d.message || "N/A";
  if (k.length > 100) {
    k = k.substring(0, 97) + "...";
  }
  console.log(chalk.yellow(">> Preview:   ") + chalk.greenBright(k));
  console.log(chalk.hex(i)("<<".repeat(8)) + chalk.hex("#00FFAA")("『 VANGUARD MD 』") + chalk.hex(h)(">>".repeat(8)));
  console.log("");
};
const hybridLogger = {
  info: l => {
    console.log(chalk.cyan("[" + timestamp() + "]") + chalk.blue(" ℹ️  INFO ") + chalk.white(l));
  },
  success: m => {
    console.log(chalk.cyan("[" + timestamp() + "]") + chalk.green(" ✅ SUCCESS ") + chalk.greenBright(m));
  },
  warn: n => {
    console.log(chalk.cyan("[" + timestamp() + "]") + chalk.yellow(" ⚠️  WARN ") + chalk.yellowBright(n));
  },
  error: o => {
    console.log(chalk.cyan("[" + timestamp() + "]") + chalk.red(" ❌ ERROR ") + chalk.redBright(o));
  },
  cmd: p => {
    const q = p.match(/MSG \[(GROUP|DM)\] (\d+) -> (.+)/);
    if (q) {
      const [, r, s, t] = q;
      printMessageBox({
        type: "command",
        sender: s,
        name: "User",
        chatId: r === "GROUP" ? "group@g.us" : s + "@s.whatsapp.net",
        message: t,
        isCommand: true
      });
    } else {
      console.log(chalk.cyan("[" + timestamp() + "]") + chalk.magenta(" 📨 CMD ") + chalk.magentaBright(p));
    }
  },
  debug: u => {
    if (process.env.DEBUG === "true") {
      console.log(chalk.cyan("[" + timestamp() + "]") + chalk.gray(" 🐛 DEBUG ") + chalk.gray(u));
    }
  },
  group: v => {
    console.log(chalk.cyan("[" + timestamp() + "]") + chalk.blueBright(" 👥 GROUP ") + chalk.white(v));
  },
  // Incoming WhatsApp message previews are disabled to keep the hosting console clean.
  // This does not affect message handling, commands, or bot features.
  message: () => {},
  divider: () => console.log(chalk.gray("━".repeat(60))),
  banner: () => {
    console.log(chalk.greenBright(
      "\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n   ██╗   ██╗ █████╗ ███╗   ██╗ ██████╗ ██╗   ██╗ █████╗ ██████╗ ██████╗ \n   ██║   ██║██╔══██╗████╗  ██║██╔════╝ ██║   ██║██╔══██╗██╔══██╗██╔══██╗\n   ██║   ██║███████║██╔██╗ ██║██║  ███╗██║   ██║███████║██████╔╝██║  ██║\n   ╚██╗ ██╔╝██╔══██║██║╚██╗██║██║   ██║██║   ██║██╔══██╗██╔══██╗██║  ██║\n    ╚████╔╝ ██║  ██║██║ ╚████║╚██████╔╝╚██████╔╝██║  ██║██║  ██║██████╔╝\n     ╚═══╝  ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝  ╚═════╝  ╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ \n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n    "
      ));
  }
};
module.exports = hybridLogger;