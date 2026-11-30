class AntiBotTracker {
  constructor() {
    this.participants = new Map();
  }
  handlePresence(a) {
    const b = a.presences;
    if (!b) {
      return;
    }
    for (const [c, d] of Object.entries(b)) {
      const e = d.lastKnownPresence;
      const f = Date.now();
      let g = this.participants.get(c);
      if (!g) {
        g = {
          typingStart: 0,
          recordingStart: 0,
          ghostStrikes: 0
        };
        this.participants.set(c, g);
      }
      if (e === "composing") {
        g.typingStart = f;
      } else if (e === "recording") {
        g.recordingStart = f;
      } else if (e === "paused") {} else {
        g.typingStart = 0;
        g.recordingStart = 0;
      }
    }
  }
  getStatus(h) {
    const i = this.participants.get(h);
    if (!i) {
      return {
        typing: false,
        recording: false,
        ghostStrikes: 0
      };
    }
    const j = Date.now();
    const k = i.typingStart > 0 && j - i.typingStart < 10000;
    const l = i.recordingStart > 0 && j - i.recordingStart < 10000;
    return {
      typing: k,
      recording: l,
      ghostStrikes: i.ghostStrikes
    };
  }
  addGhostStrike(m) {
    let n = this.participants.get(m);
    if (!n) {
      n = {
        typingStart: 0,
        recordingStart: 0,
        ghostStrikes: 1
      };
      this.participants.set(m, n);
    } else {
      n.ghostStrikes++;
    }
    return n.ghostStrikes;
  }
  resetGhostStrikes(o) {
    const p = this.participants.get(o);
    if (p) {
      p.ghostStrikes = 0;
    }
  }
}
module.exports = AntiBotTracker;