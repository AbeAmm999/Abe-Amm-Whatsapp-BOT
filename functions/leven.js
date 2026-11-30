'use strict';

function levenshteinDistance(a, b) {
  if (a === b) {
    return 0;
  }
  if (!a.length) {
    return b.length;
  }
  if (!b.length) {
    return a.length;
  }
  const c = Array.from({
    length: a.length + 1
  }, () => []);
  for (let d = 0; d <= a.length; d++) {
    c[d][0] = d;
  }
  for (let e = 0; e <= b.length; e++) {
    c[0][e] = e;
  }
  for (let f = 1; f <= a.length; f++) {
    for (let g = 1; g <= b.length; g++) {
      const h = a[f - 1] === b[g - 1] ? 0 : 1;
      c[f][g] = Math.min(c[f - 1][g] + 1, c[f][g - 1] + 1, c[f - 1][g - 1] + h);
    }
  }
  return c[a.length][b.length];
}
module.exports = levenshteinDistance;