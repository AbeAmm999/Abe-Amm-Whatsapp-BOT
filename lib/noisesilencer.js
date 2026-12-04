const CRYPTO_PATTERNS = [/chainKey\s*:/, /ephemeralKeyPair\s*:/, /pubKey\s*:\s*<Buffer/, /privKey\s*:\s*<Buffer/,
  /rootKey\s*:\s*<Buffer/, /baseKey\s*:\s*<Buffer/, /lastRemoteEphemeralKey\s*:/, /registrationId\s*:/,
  /currentRatchet\s*:/, /indexInfo\s*:/, /previousCounter\s*:/, /remoteIdentityKey\s*:/, /baseKeyType\s*:/,
  /<Buffer\s+[0-9a-f\s]{20,}>/, /messageKeys\s*:/, /used\s*:\s*\d{10,}/, /created\s*:\s*\d{10,}/
];
// Libsignal prints normal session-rotation housekeeping to stdout. These are
// not WhatsApp socket disconnects; suppress only these noisy lines while
// keeping the bot's explicit [MASTER] connection-close diagnostics visible.
const SESSION_MAINTENANCE_PATTERNS = [
  /Closing session\\b/i,
  /Closing open session\\b/i,
  /Closing stale open session\\b/i,
  /Removing old closed session\\b/i
];
const isCryptoNoise = a => {
  if (!a) {
    return false;
  }
  const b = a.toString();
  return CRYPTO_PATTERNS.some(c => c.test(b)) || SESSION_MAINTENANCE_PATTERNS.some(c => c.test(b));
};
const originalStdoutWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = function(d, e, f) {
  if (isCryptoNoise(d)) {
    if (typeof e === "function") {
      e();
    } else if (typeof f === "function") {
      f();
    }
    return true;
  }
  return originalStdoutWrite.call(process.stdout, d, e, f);
};
const originalStderrWrite = process.stderr.write.bind(process.stderr);
process.stderr.write = function(g, h, i) {
  if (isCryptoNoise(g)) {
    if (typeof h === "function") {
      h();
    } else if (typeof i === "function") {
      i();
    }
    return true;
  }
  return originalStderrWrite.call(process.stderr, g, h, i);
};
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;
const sanitizeArgs = j => {
  return j.map(k => {
    if (k && typeof k === "object") {
      try {
        const l = JSON.stringify(k);
        if (l.includes("chainKey") || l.includes("ephemeralKeyPair") || l.includes("pubKey")) {
          return "[Object]";
        }
      } catch (m) {
        return "[Circular]";
      }
    }
    return k;
  });
};
console.log = (...n) => originalConsoleLog.apply(console, sanitizeArgs(n));
console.error = (...o) => originalConsoleError.apply(console, sanitizeArgs(o));
console.warn = (...p) => originalConsoleWarn.apply(console, sanitizeArgs(p));
module.exports = {
  active: true
};
console.log("🔇 Noise silencer activated");