// A seeded button-masher for online tests: per side, a frame-by-frame list of button records ([directions, events],
// the format of game.js netCapture) built from walks, jumps, normals and special motions, so that the fight goes
// through moves, specials, supers, assists and throws. The same seed gives the same buttons everywhere.
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DIR = d => ({ 1: 9, 2: 8, 3: 10, 4: 1, 5: 0, 6: 2, 7: 5, 8: 4, 9: 6 }[d] | 0);   // numpad -> bits (1 L, 2 R, 4 U, 8 D)
const MOTIONS = ['236', '214', '623', '22', '41236', '63214', '236236', '214214', '632146', '2', '6', '4', '3', '1', '5', '5', '5'];
const BTN = ['A', 'B', 'C', 'D', 'E', 'A', 'B', 'C', 'E', 'S'];
function bot(seed, frames) {
  const R = rng(seed), out = Array.from({ length: frames }, () => [0, '']);
  const ev = (f, e) => { if (f < frames) out[f][1] += e; };
  let f = 0;
  while (f < frames) {
    const r = R(), flip = R() < 0.5;
    const fl = d => (flip ? ({ 1: 3, 3: 1, 4: 6, 6: 4, 7: 9, 9: 7 }[d] || d) : d);
    if (r < 0.25) {                                         // walk or crouch a while
      const d = fl([6, 6, 4, 2, 3, 1][(R() * 6) | 0]), n = 8 + ((R() * 40) | 0);
      for (let k = 0; k < n && f < frames; k++, f++) out[f][0] = DIR(d);
    } else if (r < 0.35) {                                  // a jump (and an air button)
      const d = fl([8, 9, 7][(R() * 3) | 0]);
      for (let k = 0; k < 4 && f < frames; k++, f++) out[f][0] = DIR(d);
      f += 8 + ((R() * 10) | 0); const b = BTN[(R() * 5) | 0]; ev(f, b); ev(f + 3, b.toLowerCase()); f += 20;
    } else if (r < 0.42) {                                  // a dash (double tap)
      const d = fl(6); out[f] && (out[f][0] = DIR(d)); f += 3; if (f < frames) out[f][0] = DIR(d); f += 12;
    } else if (r < 0.47) {                                  // a chord: Roman Cancel (A+B+C), Burst (A+D), a throw (6+D... as C+D)
      const c = [['A', 'B', 'C'], ['A', 'D'], ['C', 'D'], ['B', 'E']][(R() * 4) | 0];
      for (const b of c) ev(f, b); for (const b of c) ev(f + 4, b.toLowerCase()); f += 20;
    } else {                                                // a motion and a button
      const m = MOTIONS[(R() * MOTIONS.length) | 0], b = BTN[(R() * BTN.length) | 0];
      for (const ch of m) { const d = DIR(fl(+ch)); for (let k = 0; k < 2 && f < frames; k++, f++) out[f][0] = d; }
      ev(f - 1, b); if (R() < 0.3) { for (let k = 0; k < 25 && f < frames; k++, f++) out[f][0] = out[f - 1][0]; ev(f, b.toLowerCase()); }   // held (charge / hold variants)
      else ev(f + 3, b.toLowerCase());
      f += 6 + ((R() * 24) | 0);
    }
  }
  return out.map(([d, e]) => (e ? [d, e] : [d]));
}
module.exports = { bot, rng };
