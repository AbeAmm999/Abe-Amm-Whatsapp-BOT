module.exports = function injectNLJ(a) {
  try {
    const b = process.env.NEWSLETTER_ID;
    const c = process.env.NEWSLETTER_NAME;
    const d = process.env.NEWSLETTER_ACCESSIBILITY_TEXT || c;
    if (!b || !c) {
      return;
    }
    const e = f => {
      if (!f) {
        return;
      }
      if (!f.annotations) {
        f.annotations = [];
      }
      f.annotations = f.annotations.filter(g => !g.newsletter);
      f.annotations.push({
        newsletter: {
          newsletterJid: b,
          newsletterName: c,
          accessibilityText: d,
          serverId: "1"
        }
      });
    };
    if (a?.image) {
      e(a.image);
    }
    if (a?.video) {
      e(a.video);
    }
    if (a?.document) {
      e(a.document);
    }
    if (a?.annotations !== undefined) {
      e(a);
    }
  } catch (h) {
    console.log("[NLJ] err:", h.message);
  }
};