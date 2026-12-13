/* ============================================================================
   input.js -- the fighting-game input parser. Pure logic: no drawing, no DOM.

   Every fighter keeps a history: the direction they held (stored as absolute
   left/right/up/down, so a motion is read against whichever way they face at
   the time), and every button press and release, all stamped with the game
   clock. Commands are written in numpad notation, as in docs/combat-spec.md:

     5A 2B 6C 3C j.C j.2C c.5C f.5C       normals and command normals
     236A 623C 214B 41236C 632146C 22B     motions (any numpad sequence works)
     [4]6A [2]8C                           charge (a move's `charge` sets its own frames)
     6321463214E                           a full circle then a half-circle back (ultimates)
     360C 720C                             full rotations
     236236C 214214C                       doubles
     B+C 4B+C j.B+C A+C A+B+C              simultaneous buttons (chords)
     5[C]                                  press and hold (the engine reads the release)
     236]C[                                fires on the release
     A>4A>6>B>C                            a sequence of presses and directions, one after another (a
                                           sequential-input ultimate): each step a button (with the direction
                                           held at that press, if written) or a direction alone

   Leniency: a motion's steps need not be adjacent (but at most STEP frames apart:
   a 4 held for a 4C, a pause, then 236C is not a 41236C); the button may come a few
   frames after the last direction; each motion has a whole-motion window.
   Cross-up protection: for a few frames after the sides switch, a motion also
   reads under the old facing.
   ========================================================================== */
export const FPS = 60;
export const fr = n => n / FPS;                 // frames to seconds
export const BUTTONS = ['A', 'B', 'C', 'D', 'E'];
export const SIM = fr(3);                       // presses this close together are one chord
export const GAP = fr(8);                       // the button may come this long after the motion's last step
export const STEP = fr(10);                      // a motion's steps at most this far apart (from one leaving to the next)
export const WALK = fr(8);                      // a forward held this long before a 623 is a walk (see MOTIONS[623])
export const CROSS = fr(8);                     // cross-up protection after the sides switch
export const KEEP = 2.5;                        // seconds of history kept

const S = s => new Set(String(s).split('').map(Number));
// each motion: its steps as sets of numpad directions (facing right), and its window in frames
export const MOTIONS = {
  236: { seq: ['21', '3', '69'], win: 15, score: 40 },
  214: { seq: ['23', '1', '47'], win: 15, score: 40 },
  // walk: forward-walk correction. Walking forward (6 held WALK frames or more) into 236 with the stick back on 6 at
  // the press also reads as 6-2-3; that is the fireball, not this. A quick 6 first (6236) is still the uppercut.
  // The same from down-forward: a 236 rolled from a 3 (after a 3B, say) reads as 3-2-3; with the stick on 6 at the
  // press and no forward before that 3, it is the fireball too. 3-2-3 pressed on 3 (the shortcut) and 6-3-2-3-6 stay 623
  623: { seq: ['639', '21', '3'], win: 15, score: 50, walk: true },
  421: { seq: ['417', '23', '1'], win: 15, score: 50 },
  41236: { seq: ['47', '12', '23', '69'], win: 22, score: 60 },
  63214: { seq: ['69', '32', '21', '47'], win: 22, score: 60 },
  632146: { seq: ['63', '2', '41', '69'], win: 30, score: 75 },
  412364: { seq: ['41', '2', '63', '47'], win: 30, score: 75 },
  6321463214: { seq: ['63', '2', '41', '69', '32', '21', '47'], win: 48, score: 95 },   // a full circle and a half-circle back
  // forward, down, back, forward (Reality Revision): outranks 41236 and 623, whose steps it passes through
  6246: { seq: ['69', '123', '47', '69'], win: 24, score: 62 },
  236236: { seq: ['21', '3', '69', '21', '3', '69'], win: 32, score: 70 },
  214214: { seq: ['23', '1', '47', '23', '1', '47'], win: 32, score: 70 },
  // fresh: the first tap must be its own; a down held for a normal (2A, release, 2B) is not the start of a 22
  22: { seq: ['123', '456789', '123'], win: 15, score: 30, fresh: true },
  // three taps down: outranks 22 (a third tap that completes it is read as 222, never as 22)
  222: { seq: ['123', '456789', '123', '456789', '123'], win: 24, score: 34, fresh: true },
  66: { seq: ['6', '124578', '6'], win: 14, score: 20 },
  44: { seq: ['4', '235689', '4'], win: 14, score: 20 },
};
for (const m of Object.values(MOTIONS)) m.sets = m.seq.map(S);
export const SPIN = { 360: { win: 30, turns: 1, score: 80 }, 720: { win: 54, turns: 2, score: 90 } };
// a sequence of separate presses (A>4A>6>B>C): the whole sequence within this many frames
export const BSEQ = { win: 60, score: 120 };
export const CHARGE = { need: 30, rel: 10, score: 45 };    // frames held (a move may ask for its own), frames from release to the other way;
                                                          // a charge outranks 236/214 (the spec's priority: charge motions over standard specials)

/* ------------------------------------------------------------- history -- */
export function makeHistory() {
  return { dirs: [{ t: -1e9, x: 0, y: 0 }], ev: [], held: {}, face: 1, prevF: 1, flipT: -1e9 };
}
// a fighter's held direction this frame; true if it changed
export function pushDir(h, t, x, y) {
  const last = h.dirs[h.dirs.length - 1];
  if (last.x === x && last.y === y) return false;
  h.dirs.push({ t, x, y });
  if (h.dirs.length > 64 || h.dirs[1].t < t - KEEP) { while (h.dirs.length > 2 && h.dirs[1].t < t - KEEP) h.dirs.shift(); }
  return true;
}
export function pushBtn(h, t, b, up = false) {
  if (up) { if (!(b in h.held)) return null; delete h.held[b]; } else { if (b in h.held) return null; h.held[b] = t; }
  const e = { t, b, up };
  h.ev.push(e);
  while (h.ev.length && h.ev[0].t < t - KEEP) h.ev.shift();
  return e;
}
export function noteFacing(h, t, f) { if (f && f !== h.face) { h.prevF = h.face; h.face = f; h.flipT = t; } }
export function clearHistory(h, t = 0) { const x = makeHistory(); x.face = h.face; x.prevF = h.prevF; x.dirs[0].t = t - KEEP; Object.assign(h, x); }

export const numOf = (e, f) => 5 + e.x * f + 3 * e.y;
export function dirAt(h, t) { const D = h.dirs; for (let i = D.length - 1; i >= 0; i--) if (D[i].t <= t) return D[i]; return D[0]; }
export const numAt = (h, t, f = h.face) => numOf(dirAt(h, t), f);

/* -------------------------------------------------------------- motions -- */
// the latest entry at or before tEnd
function lastIdx(D, tEnd) { let i = D.length - 1; while (i > 0 && D[i].t > tEnd) i--; return i; }
const endOf = (D, i, tEnd) => (i + 1 < D.length && D[i + 1].t <= tEnd ? D[i + 1].t : tEnd);
// a sequence of steps, in order, within the window; the last one held within GAP of tEnd. With `fresh`, no button
// was pressed while the first step was held (that step went to a normal, not to this motion)
function seqMatch(h, sets, f, tEnd, win, gap = GAP, fresh = false, walk = false) {
  const D = h.dirs, t0 = tEnd - win;
  let i = lastIdx(D, tEnd), k = sets.length - 1;
  for (; i >= 0; i--) { if (endOf(D, i, tEnd) < tEnd - gap) return false; if (sets[k].has(numOf(D[i], f))) break; }
  if (i < 0) return false;
  for (k--, i--; k >= 0; k--, i--) {
    const j = i + 1;                                                       // (the next step's entry)
    for (; i >= 0; i--) { if (endOf(D, i, tEnd) < t0) return false; if (sets[k].has(numOf(D[i], f))) break; }
    if (i < 0) return false;
    if (j > i + 1 && D[j].t - D[i + 1].t > STEP + 1e-9) return false;    // too long between two steps
  }
  if (fresh) {
    const a = D[i + 1].t, b = endOf(D, i + 1, tEnd);
    if (h.ev.some(x => !x.up && x.t >= a - 1e-9 && x.t < b - 1e-9)) return false;
  }
  if (walk && numOf(D[lastIdx(D, tEnd)], f) === 6) {
    const first = numOf(D[i + 1], f);
    if (first === 6 && endOf(D, i + 1, tEnd) - D[i + 1].t >= WALK - 1e-9) return false;
    if (first === 3 && !(i >= 0 && [6, 9].includes(numOf(D[i], f)) && endOf(D, i, tEnd) >= t0)) return false;
  }
  return true;
}
// a charge: `from` held for long enough, then `to` within the release window, `to` held within GAP of tEnd
function chargeMatch(h, from, to, f, tEnd, need = fr(CHARGE.need), rel = fr(CHARGE.rel), gap = GAP) {
  const D = h.dirs;
  let i = lastIdx(D, tEnd);
  for (; i >= 0; i--) { if (endOf(D, i, tEnd) < tEnd - gap) return false; if (to.has(numOf(D[i], f))) break; }
  if (i < 1) return false;
  const relAt = D[i].t;
  let j = i - 1;
  for (; j >= 0 && !from.has(numOf(D[j], f)); j--) if (D[j + 1].t < relAt - rel) return false;
  if (j < 0 || D[j + 1].t < relAt - rel) return false;
  const runEnd = D[j + 1].t;
  while (j > 0 && from.has(numOf(D[j - 1], f))) j--;
  return runEnd - D[j].t >= need;
}
// how long a direction class has been held right now (for charge meters and AI)
export function chargeTime(h, t, cls, f = h.face) {
  const D = h.dirs, set = S(cls); let i = lastIdx(D, t);
  if (!set.has(numOf(D[i], f))) return 0;
  while (i > 0 && set.has(numOf(D[i - 1], f))) i--;
  return t - D[i].t;
}
const CARD = { 6: 'R', 9: 'RU', 8: 'U', 7: 'UL', 4: 'L', 1: 'LD', 2: 'D', 3: 'DR' };
// a full rotation (or two): every cardinal direction, in any order, within the window
function spinMatch(h, f, tEnd, win, turns) {
  const D = h.dirs, t0 = tEnd - win, seen = new Set(), visits = [];
  for (let i = lastIdx(D, tEnd); i >= 0; i--) {
    if (endOf(D, i, tEnd) < t0) break;
    for (const c of CARD[numOf(D[i], f)] || '') { seen.add(c); if (visits[visits.length - 1] !== c) visits.push(c); }
  }
  return seen.size === 4 && visits.length >= 4 * turns;
}

/* ------------------------------------------------------------- commands -- */
const CMD_RE = /^(\[[1-9]\][1-9]|[0-9]*)(\[[A-E]\]|\][A-E]\[|[A-E](?:\+[A-E])*)$/;
// a command string to its parts. Throws on a string it can't read (the validator reports it)
export function parseCmd(raw) {
  let r = String(raw).replace(/\s+/g, '');
  if (r.includes('>')) return parseSeq(raw, r);
  const o = { raw, air: false, prox: null, dir: null, motion: null, btns: [], hold: false, rel: false, score: 0 };
  if (r.startsWith('j.')) { o.air = true; r = r.slice(2); }
  else if (/^[cf]\./.test(r)) { o.prox = r[0]; r = r.slice(2); }
  const m = r.match(CMD_RE);
  if (!m) throw new Error(`can't read the command "${raw}"`);
  const [, d, b] = m;
  if (b[0] === '[') { o.hold = true; o.btns = [b[1]]; }
  else if (b[0] === ']') { o.rel = true; o.btns = [b[1]]; }
  else o.btns = b.split('+');
  if (!d) o.dir = null;
  else if (d[0] === '[') { o.motion = { type: 'charge', from: d[1], to: d[3], name: d }; o.score = CHARGE.score; }
  else if (d.length === 1) o.dir = +d;
  else if (SPIN[d]) { o.motion = { type: 'spin', name: d, ...SPIN[d] }; o.score = SPIN[d].score; }
  else if (MOTIONS[d]) { o.motion = { type: 'seq', name: d, sets: MOTIONS[d].sets, win: MOTIONS[d].win, fresh: !!MOTIONS[d].fresh, walk: !!MOTIONS[d].walk }; o.score = MOTIONS[d].score; }
  else { o.motion = { type: 'seq', name: d, sets: d.split('').map(S), win: 8 + 5 * d.length }; o.score = 10 * d.length; }
  o.score += 5 * (o.btns.length - 1);
  return o;
}
// a sequence of presses: 'A>4A>6>B>C' (each step a button with an optional direction, or a direction alone; the
// last step a button). 'A>4A>6>B>C/50' sets its window in frames
const SEQ_STEP = /^([1-9]?)([A-E]?)$/;
function parseSeq(raw, r) {
  let win = BSEQ.win;
  const w = r.match(/\/(\d+)$/); if (w) { win = +w[1]; r = r.slice(0, w.index); }
  const steps = r.split('>').map(t => {
    const m = t.match(SEQ_STEP);
    if (!m || (!m[1] && !m[2])) throw new Error(`can't read the step "${t}" of "${raw}"`);
    return { dir: m[1] ? +m[1] : null, b: m[2] || null };
  });
  if (steps.length < 2 || !steps[steps.length - 1].b) throw new Error(`a sequence must end with a button: "${raw}"`);
  const last = steps[steps.length - 1];
  return { raw, air: false, prox: null, dir: null, hold: false, rel: false, btns: [last.b], score: BSEQ.score + 5 * steps.length,
    motion: { type: 'btnseq', name: r, steps, win } };
}
// a step's direction: back and forward take their upper diagonals (as directional normals do), down all three
const SEQ_DIR = { 4: S('47'), 6: S('69'), 2: S('123'), 8: S('789'), 5: S('5'), 1: S('1'), 3: S('3'), 7: S('7'), 9: S('9') };
// the steps, latest first, each strictly before the next, all within the window. A button step is a press of that
// button (with its direction held then); a direction step is that direction held at some moment between its
// neighbours. The last step is the press that ends it (at tEnd)
function btnSeqMatch(h, steps, f, tEnd, win) {
  const t0 = tEnd - win - 1e-9, D = h.dirs;
  let cur = tEnd + 1e-9;
  for (let k = steps.length - 1; k >= 0; k--) {
    const st = steps[k], set = st.dir ? SEQ_DIR[st.dir] : null;
    if (st.b) {
      let hit = null;
      for (let i = h.ev.length - 1; i >= 0; i--) {
        const e = h.ev[i];
        if (e.t > cur) continue;
        if (e.t < t0) break;
        if (e.up || e.b !== st.b) continue;
        if (k === steps.length - 1 && Math.abs(e.t - tEnd) > 1e-9) return false;     // the last step is this press
        if (set && !set.has(numOf(dirAt(h, e.t), f))) continue;
        hit = e; break;
      }
      if (!hit) return false;
      cur = hit.t - 1e-9;
    } else {
      // the latest moment at or before cur the direction was held
      let i = lastIdx(D, cur), tau = null;
      for (; i >= 0; i--) {
        if (endOf(D, i, cur) < t0) break;
        if (set.has(numOf(D[i], f))) { tau = Math.min(cur, endOf(D, i, cur)); break; }
      }
      if (tau == null || tau < t0) return false;
      cur = tau - 1e-9;
    }
  }
  return true;
}
// the directions a charge's from/to digits stand for
const CHG = { 4: '147', 6: '369', 2: '123', 8: '789', 1: '1', 3: '3', 7: '7', 9: '9' };
export function motionMatch(h, mo, f, t) {
  if (!mo) return true;
  if (mo.type === 'seq') return seqMatch(h, mo.sets, f, t, fr(mo.win), GAP, !!mo.fresh, !!mo.walk);
  if (mo.type === 'charge') return chargeMatch(h, S(CHG[mo.from]), S(CHG[mo.to]), f, t, mo.need ? fr(mo.need) : undefined);
  if (mo.type === 'spin') return spinMatch(h, f, t, fr(mo.win), mo.turns);
  if (mo.type === 'btnseq') return btnSeqMatch(h, mo.steps, f, t, fr(mo.win));
  return false;
}
// did this button event (a press, or a release for ]X[ commands) complete the command?
// The chord's other buttons must have been pressed within SIM of it. Facing f; for a short while after
// the sides switch the old facing is accepted too.
export function cmdMatch(h, cmd, e, f = h.face) {
  if (e.up !== cmd.rel && !(e.up && cmd.neg)) return false;
  if (!cmd.btns.includes(e.b)) return false;
  for (const b of cmd.btns) {
    if (b === e.b) continue;
    if (!h.ev.some(x => x.b === b && !x.up && x.t >= e.t - SIM && x.t <= e.t + 1e-9)) return false;
  }
  if (!cmd.motion) return true;
  if (motionMatch(h, cmd.motion, f, e.t)) return true;
  return e.t - h.flipT <= CROSS && h.prevF !== f && motionMatch(h, cmd.motion, h.prevF, e.t);
}
// the buttons pressed together with e (within SIM before it), e's own included
export function chordAt(h, e) {
  const s = new Set([e.b]);
  for (const x of h.ev) if (!x.up && x.t >= e.t - SIM && x.t <= e.t + 1e-9) s.add(x.b);
  return s;
}
// a double tap on one side: 66 / 44 as absolute left (-1) or right (1), checked when a direction changes
export function doubleTap(h, t) {
  const D = h.dirs, n = D.length; if (n < 3) return 0;
  const a = D[n - 1], b = D[n - 2], c = D[n - 3];
  if (a.t !== t || !a.x || a.y || b.x === a.x || c.x !== a.x || c.y) return 0;
  return b.t >= t - fr(MOTIONS[66].win) ? a.x : 0;     // let go of that side, and back on it, quickly
}
// down was just pressed again after being let go, quickly (22 with no button: a fast fall in the air)
export function downTap(h, t) {
  const D = h.dirs, n = D.length; if (n < 3) return false;
  const a = D[n - 1], b = D[n - 2], c = D[n - 3];
  if (a.t !== t || a.y !== -1 || b.y === -1 || c.y !== -1) return false;
  return b.t >= t - fr(MOTIONS[66].win);
}
// up was just pressed (a jump); super if down was held within 12 frames before
export function upEdge(h, t) {
  const D = h.dirs, n = D.length; if (n < 2) return null;
  const a = D[n - 1], b = D[n - 2]; if (a.t !== t || a.y !== 1 || b.y === 1) return null;
  let sup = false;
  for (let i = n - 2; i >= 0; i--) { if (endOf(D, i, t) < t - fr(12)) break; if (D[i].y === -1) { sup = true; break; } }
  return { sup };
}
// numpad arrows for a direction, for the training input display and the move list
export const ARROW = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '•', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
