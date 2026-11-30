module.exports = async a => {
  const {
    reply: b,
    args: c
  } = a;
  const d = c[0]?.toLowerCase();
  const e = c.slice(1).join(" ");
  if (!d || !e) {
    return b("🔒 *BASE64*\n❌ Usage:\n• *.base64 encode <text>*\n• *.base64 decode <text>*\n");
  }
  if (d === "encode") {
    const f = Buffer.from(e, "utf8").toString("base64");
    await b("🔒 *BASE64 ENCODE*\n📥 *Input:* _" + e + "_\n📤 *Encoded:*\n`" + f + "`\n");
  } else if (d === "decode") {
    try {
      const g = Buffer.from(e, "base64").toString("utf8");
      await b("🔓 *BASE64 DECODE*\n" + e + "_\n📤 *Decoded:*\n`" + g + "`\n");
    } catch (h) {
      await b("❌ Invalid Base64 string!");
    }
  } else {
    await b("❌ Mode must be *encode* or *decode*\n_Example: .base64 encode Hello World_");
  }
};