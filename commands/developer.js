module.exports = async a => {
  const {
    sock: b,
    jid: c,
    msg: d,
    reply: e
  } = a;
  const f = "6738999443";
  const g = "ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿";
  const h = "BEGIN:VCARD\nVERSION:3.0\nFN:" + g + "\nORG:VANGUARD MD;\nTEL;type=CELL;type=VOICE;waid=" + f + ":+" +
    f + "\nEND:VCARD";
  await b.sendMessage(c, {
    contacts: {
      displayName: g,
      contacts: [{
        vcard: h
      }]
    }
  }, {
    quoted: d
  });
  await e("👑 *" + g + "*\n📱 +" + f + "\n`  'The Developer Of Vanguard MD'   `");
};