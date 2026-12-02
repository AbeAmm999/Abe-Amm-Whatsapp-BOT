module.exports = async a => {
  const {
    sock: b,
    msg: c,
    jid: d,
    reply: e,
    isOwner: f,
    isSudo: g,
    fromGroup: h
  } = a;
  if (!f && !g) {
    return e("❌ This command is reserved for Owner and Sudo users only.");
  }
  if (!h) {
    return e("❌ This command only works inside a WhatsApp group.\nUse it in the group you want to export.");
  }
  await e("⏳ *Generating VCF file with real numbers…*\n_Extracting clean numbers from LID format…_");
  try {
    const i = await b.groupMetadata(d);
    let j = i.participants || [];
    if (!j.length) {
      return e("❌ No members found in this group.");
    }
    const k = j.map(r => {
      let s = r.id.split("@")[0];
      s = s.split(":")[0];
      return {
        id: r.id,
        rawNumber: s
      };
    }).map(t => {
      let u = t.rawNumber;
      if (t.rawNumber.length > 15) {
        if (t.rawNumber.startsWith("256")) {
          u = t.rawNumber.slice(0, 12);
        } else if (t.rawNumber.startsWith("254")) {
          u = t.rawNumber.slice(0, 12);
        } else if (t.rawNumber.startsWith("234")) {
          u = t.rawNumber.slice(0, 13);
        } else if (t.rawNumber.startsWith("255")) {
          u = t.rawNumber.slice(0, 12);
        } else if (t.rawNumber.startsWith("233")) {
          u = t.rawNumber.slice(0, 12);
        } else if (t.rawNumber.startsWith("27")) {
          u = t.rawNumber.slice(0, 11);
        } else if (t.rawNumber.startsWith("1")) {
          u = t.rawNumber.slice(0, 11);
        } else {
          u = t.rawNumber.slice(0, 13);
        }
      }
      return {
        id: t.id,
        rawNumber: t.rawNumber,
        number: u
      };
    }).filter(v => {
      const w = /^\d{10,15}$/.test(v.number);
      if (!w) {
        console.log("⚠️  Skipped invalid number: " + v.rawNumber + " → " + v.number);
      }
      return w;
    }).sort((x, y) => x.number.localeCompare(y.number, "en", {
      numeric: true
    }));
    if (!k.length) {
      return e(
        "❌ Could not extract any valid phone numbers from this group.\n\n_All participant IDs failed validation._"
        );
    }
    const l = j.length - k.length;
    const m = l > 0 ? "\n⚠️  Skipped " + l + " invalid/bot number(s)" : "";
    let n = "";
    k.forEach((z, aa) => {
      const ab = "💙Vang = " + (aa + 1) + " 🧡";
      const ac = "+" + z.number;
      n += "BEGIN:VCARD\n";
      n += "VERSION:3.0\n";
      n += "FN:" + ab + "\n";
      n += "TEL;type=CELL:" + ac + "\n";
      n += "END:VCARD\n\n";
    });
    const o = Buffer.from(n, "utf-8");
    const p = (i.subject || "Group").replace(/[^a-zA-Z0-9\s\-_]/g, "").trim() || "Group";
    const q = p + "-Vang-Members.vcf";
    await b.sendMessage(d, {
      document: o,
      mimetype: "text/x-vcard",
      fileName: q
    }, {
      quoted: c
    });
    return e("✅ *VCF Generated Successfully!*\n\n📊 *Total Valid Contacts:* " + k.length +
      "\n📛 *Naming:* 💙Vang = 1 🧡 → 💙Vang = " + k.length + " 🧡\n📁 *File:* " + q + m +
      "\n\n_✨ LID-compatible extraction enabled_\n_Import the file directly into your phone contacts._");
  } catch (ad) {
    console.error("VCF Error:", ad);
    return e("❌ Failed to generate VCF:\n`" + ad.message + "`");
  }
};