import * as I from '../../js/input.js';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const f = n => n / 60;
// build a history from a script: list of [frame, numpad dir (facing right)] and buttons [frame, 'A'] / [frame, '-A'] release
function H(dirs, btns, face = 1) {
  const h = I.makeHistory(); h.face = face; h.prevF = face;
  const evs = [];
  for (const [t, d] of dirs) { const x = ((d - 1) % 3) - 1, y = Math.floor((d - 1) / 3) - 1; evs.push([t, 'd', x * face, y]); }
  for (const [t, b] of btns) evs.push([t, 'b', b]);
  evs.sort((a, b) => a[0] - b[0] || (a[1] === 'd' ? -1 : 1));
  let last = null;
  for (const e of evs) { if (e[1] === 'd') I.pushDir(h, f(e[0]), e[2], e[3]); else { const up = e[2][0] === '-'; last = I.pushBtn(h, f(e[0]), up ? e[2].slice(1) : e[2], up); } }
  return { h, e: last };
}
const M = (cmd, dirs, btns, face = 1) => { const { h, e } = H(dirs, btns, face); return I.cmdMatch(h, I.parseCmd(cmd), e, face); };
// numpad: 1=(-1,-1) ... with y: (d-1)/3 floor -1 => 1,2,3 -> -1 ; 4,5,6 -> 0; 7,8,9 -> 1
ok(M('236A', [[0, 2], [3, 3], [6, 6]], [[8, 'A']]), '236A basic');
ok(!M('236A', [[0, 2], [3, 3], [6, 6]], [[8, 'B']]), '236A wrong button');
ok(!M('236A', [[0, 2], [3, 3], [6, 6], [10, 5]], [[30, 'A']]), '236A too late');
ok(M('236A', [[0, 2], [3, 3], [6, 6], [9, 5]], [[12, 'A']]), '236A released just before press (within gap)');
ok(!M('236A', [[0, 2], [5, 5], [20, 3], [30, 6]], [[31, 'A']]), '236A too slow'); ok(M('236A', [[0, 2], [20, 3], [26, 6]], [[27, 'A']]), '236A after holding down');
ok(M('236A', [[0, 2], [3, 3], [6, 6]], [[8, 'A']], -1), '236A facing left');
ok(!M('236A', [[0, 2], [3, 1], [6, 4]], [[8, 'A']], 1), '214 is not 236');
ok(M('214B', [[0, 2], [3, 1], [6, 4]], [[8, 'B']]), '214B');
ok(M('623C', [[0, 6], [3, 2], [6, 3]], [[8, 'C']]), '623C');
ok(M('623C', [[0, 3], [3, 2], [6, 3]], [[8, 'C']]), '623C crouch shortcut 323');
ok(!M('623C', [[0, 2], [3, 3], [6, 6]], [[8, 'C']]), '236 is not 623');
// forward-walk correction: walking forward into 236 is the fireball; a quick 6 first, or ending on 3, is the uppercut
ok(!M('623C', [[0, 6], [12, 2], [14, 3], [16, 6]], [[18, 'C']]), 'walk forward into 236: not 623');
ok(M('236C', [[0, 6], [12, 2], [14, 3], [16, 6]], [[18, 'C']]), 'walk forward into 236: 236');
ok(M('623C', [[0, 6], [12, 2], [14, 3]], [[16, 'C']]), 'walk forward into 623 (ends on 3): 623');
ok(M('623C', [[0, 6], [3, 2], [5, 3], [7, 6]], [[9, 'C']]), 'quick 6236: still 623');
// and from down-forward (a 236 rolled out of a 3B): 3-2-3-6 is the fireball; the 3-2-3 shortcut and 6-3-2-3-6 are not
ok(!M('623C', [[0, 3], [6, 5], [10, 2], [12, 3], [14, 6]], [[16, 'C']]), '3B then 236: not 623');
ok(M('236C', [[0, 3], [6, 5], [10, 2], [12, 3], [14, 6]], [[16, 'C']]), '3B then 236: 236');
ok(!M('623C', [[0, 3], [4, 2], [6, 3], [8, 6]], [[10, 'C']]), '3236 rolled: not 623');
ok(M('623C', [[0, 3], [3, 2], [5, 3]], [[7, 'C']]), '323 shortcut pressed on 3: 623');
ok(M('623C', [[0, 6], [2, 3], [4, 2], [6, 3], [8, 6]], [[10, 'C']]), '63236: still 623');
ok(M('41236C', [[0, 4], [3, 1], [6, 2], [9, 3], [12, 6]], [[13, 'C']]), '41236C');
// a motion's steps at most STEP (10) frames apart: a 4 held for a 4C, a pause, then 236C is the 236C, not a 41236C
ok(!M('41236C', [[0, 4], [4, 5], [20, 2], [22, 3], [24, 6]], [[26, 'C']]), '4C, a pause, 236C: not 41236C');
ok(M('236C', [[0, 4], [4, 5], [20, 2], [22, 3], [24, 6]], [[26, 'C']]), '4C, a pause, 236C: 236C');
ok(M('41236C', [[0, 4], [3, 5], [6, 2], [9, 3], [12, 6]], [[13, 'C']]), '41236C through neutral (a short pause)');
ok(M('632146C', [[0, 6], [3, 3], [6, 2], [9, 1], [12, 4], [15, 5], [17, 6]], [[18, 'C']]), '632146C');
ok(M('236A', [[0, 6], [3, 3], [6, 2], [9, 1], [12, 4], [15, 5], [17, 6]], [[18, 'A']]) === false, '632146 does not read as 236 (no 3 after 2)');
ok(M('236236C', [[0, 2], [3, 3], [6, 6], [9, 2], [12, 3], [15, 6]], [[16, 'C']]), '236236C');
ok(!M('236236C', [[0, 2], [3, 3], [6, 6]], [[8, 'C']]), '236 is not 236236');
ok(M('22B', [[0, 2], [3, 5], [6, 2]], [[7, 'B']]), '22B');
ok(!M('22B', [[0, 2]], [[7, 'B']]), 'held 2 is not 22');
// a down held for a normal is not the first tap of a 22 (2A, release, 2B is 2B)
ok(!M('22B', [[0, 2], [6, 5], [9, 2]], [[2, 'A'], [5, '-A'], [10, 'B']]), '2A, release, 2B is not 22B');
ok(!M('22B', [[0, 2], [6, 5], [9, 2]], [[0, 'A'], [3, '-A'], [10, 'B']]), '2A pressed on the frame down came is not 22B either');
ok(M('22B', [[0, 2], [3, 5], [6, 2]], [[1, '-A'], [7, 'B']]), 'a release during the first tap does not spoil 22B');
ok(M('22B', [[0, 2], [4, 5], [8, 2], [11, 5], [14, 2]], [[2, 'A'], [6, '-A'], [15, 'B']]), '2A, then a fresh 2,5,2 + B is 22B');
ok(M('22A+C', [[0, 2], [4, 5], [8, 2]], [[9, 'A'], [9, 'C']]), '22A+C');
ok(M('[4]6B', [[0, 4], [35, 6]], [[36, 'B']]), '[4]6 charge');
ok(!M('[4]6B', [[0, 4], [20, 6]], [[21, 'B']]), '[4]6 not enough charge');
ok(M('[4]6B', [[0, 1], [10, 4], [35, 6]], [[36, 'B']]), '[4]6 charge across 1 and 4');
ok(M('[2]8C', [[0, 2], [40, 8]], [[41, 'C']]), '[2]8 charge');
ok(!M('[2]8C', [[0, 2], [40, 5], [60, 8]], [[61, 'C']]), '[2]8 release too long ago');
ok(M('360C', [[0, 6], [3, 3], [6, 2], [9, 1], [12, 4], [15, 7], [18, 8]], [[19, 'C']]), '360');
ok(!M('360C', [[0, 6], [3, 3], [6, 2], [9, 1], [12, 4]], [[19, 'C']]), '270 without up is not 360');
ok(M('720C', [[0, 6], [3, 2], [6, 4], [9, 8], [12, 6], [15, 2], [18, 4], [21, 8]], [[22, 'C']]), '720');
ok(!M('720C', [[0, 6], [3, 2], [6, 4], [9, 8]], [[22, 'C']]), '360 is not 720');
ok(M('B+C', [], [[0, 'B'], [2, 'C']]), 'B+C chord');
ok(!M('B+C', [], [[0, 'B'], [6, 'C']]), 'B then C late is not a chord');
ok(M('236A+C', [[0, 2], [3, 3], [6, 6]], [[8, 'A'], [9, 'C']]), 'EX 236A+C');
ok(M('A+B+C', [], [[0, 'A'], [1, 'B'], [2, 'C']]), 'A+B+C');
ok(M('236]C[', [[0, 2], [3, 3], [6, 6]], [[-20, 'C'], [8, '-C']]), 'release command');
ok(!M('236C', [[0, 2], [3, 3], [6, 6]], [[-20, 'C'], [8, '-C']]), 'release does not fire a press command');
ok(M('5[C]', [], [[0, 'C']]), 'hold command fires on press');
// 222: three taps down; it outranks 22, and two taps are not 222
ok(M('222C', [[0, 2], [3, 5], [6, 2], [9, 5], [12, 2]], [[13, 'C']]), '222C');
ok(!M('222C', [[0, 2], [3, 5], [6, 2]], [[7, 'C']]), '22C is not 222C');
ok(M('22C', [[0, 2], [3, 5], [6, 2], [9, 5], [12, 2]], [[13, 'C']]), '222C also spells 22C (score decides)');
ok(I.parseCmd('222C').score > I.parseCmd('22C').score, '222 outranks 22');
// button sequences (the ascetic's ultimate): every step, in order, within the window
const SQ = 'A>4A>6>B>C';
ok(M(SQ, [[8, 4], [14, 6]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'A>4A>6>B>C');
ok(M(SQ, [[8, 4], [14, 6], [17, 5]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'the 6 step may be let go before B');
ok(!M(SQ, [[8, 4], [14, 5]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'without the 6 it is not the sequence');
ok(!M(SQ, [[14, 6]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'a plain A where 4A belongs is not the sequence');
ok(!M(SQ, [[8, 4], [14, 6]], [[10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'the first A missing');
ok(!M(SQ, [[8, 4], [14, 6]], [[10, 'A'], [12, '-A'], [18, 'A'], [19, '-A'], [26, 'C']]), 'a jab chain (A, 4A, A, C) is not the sequence');
ok(!M(SQ, [[48, 4], [54, 6]], [[0, 'A'], [3, '-A'], [50, 'A'], [52, '-A'], [58, 'B'], [60, '-B'], [66, 'C']]), 'too slow: outside the 60-frame window');
ok(M(SQ, [[8, 4], [14, 6]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']], -1), 'the sequence facing left');
ok(M('A>4A>6B>C', [[8, 4], [14, 6]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), 'the short form A>4A>6B>C');
ok(!M('A>4A>6B>C', [[8, 4], [14, 6], [17, 5]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'C']]), '6B means B pressed with 6 held');
ok(!M(SQ, [[8, 4], [14, 6]], [[0, 'A'], [3, '-A'], [10, 'A'], [12, '-A'], [18, 'B'], [20, '-B'], [26, 'B']]), 'the wrong last button');
{ const q = I.parseCmd('A>4A>6>B>C/40'); ok(q.motion.type === 'btnseq' && q.motion.win === 40 && q.btns[0] === 'C' && q.motion.steps.length === 5, 'parse a sequence and its window'); }
{ let bad = false; try { I.parseCmd('A>6'); } catch (e) { bad = true; } ok(bad, 'a sequence must end with a button'); }
// parse
const p = I.parseCmd('j.2C'); ok(p.air && p.dir === 2 && p.btns[0] === 'C', 'parse j.2C');
const q = I.parseCmd('c.5C'); ok(q.prox === 'c' && q.dir === 5, 'parse c.5C');
ok(I.parseCmd('632146A').score > I.parseCmd('236A').score, 'priority 632146 > 236');
ok(I.parseCmd('623A').score > I.parseCmd('236A').score, 'priority 623 > 236');
ok(I.parseCmd('720C').score > I.parseCmd('360C').score, 'priority 720 > 360');
ok(I.parseCmd('236A+C').score > I.parseCmd('236A').score, 'priority EX > plain');
let threw = false; try { I.parseCmd('2X'); } catch (e) { threw = true; } ok(threw, 'bad command throws');
// cross-up protection
{
  const { h, e } = H([[0, 2], [3, 3], [6, 6]], [[8, 'A']], 1);
  I.noteFacing(h, f(7), -1);   // sides switched a frame before the press
  ok(I.cmdMatch(h, I.parseCmd('236A'), e, -1), 'cross-up protection keeps 236');
}
{
  const { h, e } = H([[0, 2], [3, 3], [6, 6]], [[30, 'A']], 1);
  I.noteFacing(h, f(5), -1);
  ok(!I.cmdMatch(h, I.parseCmd('236A'), e, -1), 'no protection long after the switch');
}
// double tap and up edge
{
  const h = I.makeHistory();
  I.pushDir(h, f(0), 1, 0); I.pushDir(h, f(4), 0, 0); I.pushDir(h, f(8), 1, 0);
  ok(I.doubleTap(h, f(8)) === 1, '66 double tap');
  const g = I.makeHistory();
  I.pushDir(g, f(0), 1, 0); I.pushDir(g, f(20), 0, 0); I.pushDir(g, f(40), 1, 0);
  ok(I.doubleTap(g, f(40)) === 0, 'slow taps are walking');
  const u = I.makeHistory();
  I.pushDir(u, f(0), 0, -1); I.pushDir(u, f(4), 0, 1);
  ok(I.upEdge(u, f(4)).sup === true, 'super jump 2 then 8');
  const v = I.makeHistory();
  I.pushDir(v, f(0), 0, 1);
  ok(I.upEdge(v, f(0)).sup === false, 'plain jump');
  // 22 with no button (a fast fall in the air)
  const d = I.makeHistory();
  I.pushDir(d, f(0), 0, -1); I.pushDir(d, f(4), 0, 0); I.pushDir(d, f(8), 0, -1);
  ok(I.downTap(d, f(8)), '22 down tap');
  const e2 = I.makeHistory();
  I.pushDir(e2, f(0), 0, -1); I.pushDir(e2, f(20), 0, 0); I.pushDir(e2, f(40), 0, -1);
  ok(!I.downTap(e2, f(40)), 'slow downs are not 22');
  const e3 = I.makeHistory();
  I.pushDir(e3, f(0), 0, -1); I.pushDir(e3, f(4), 0, 0); I.pushDir(e3, f(8), 0, -1);
  ok(!I.downTap(e3, f(9)), '22 counts only on the frame it lands');
}
ok(Math.abs(I.chargeTime((() => { const h = I.makeHistory(); I.pushDir(h, 0, -1, 0); return h; })(), 0.5, '147', 1) - 0.5) < 1e-9, 'charge time');
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
