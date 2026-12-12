import * as K from '../../js/binds.js';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b));

let B = K.defaults();
const M = K.keyMap(B);
eq(M.KeyW, { pl: 1, act: 'up' }, 'P1 up W');
eq(M.Numpad1, { pl: 2, act: 'A' }, 'P2 A alt Num1');
eq(M.KeyP, { pl: 1, act: 'pause' }, 'P1 pause P');
ok(!M.Escape, 'Esc unbound');
eq(Object.keys(M).length, 13 + 20, 'default key count');
// unique ownership in defaults
const all = []; for (const pl of [1, 2]) for (const a of K.ACTS) for (const c of B.key[pl][a.id]) if (c) all.push(c);
eq(all.length, new Set(all).size, 'defaults unique');
eq(K.missing(B, 1), [], 'P1 complete'); eq(K.missing(B, 2), [], 'P2 complete');

// move within a player
let r = K.setKey(B, 1, 'A', 0, 'KeyK');
eq(r.moved, { pl: 1, act: 'B', slot: 0 }, 'K moved from B');
eq(B.key[1].A, ['KeyK', null], 'A now K'); eq(B.key[1].B, [null, null], 'B empty');
eq(K.missing(B, 1), ['B'], 'B missing');
// move across players
r = K.setKey(B, 1, 'B', 1, 'Comma');
eq(r.moved, { pl: 2, act: 'A', slot: 0 }, 'Comma taken from P2');
eq(B.key[2].A, [null, 'Numpad1'], 'P2 A keeps Num1'); eq(K.missing(B, 2), [], 'P2 still has an A');
eq(K.keyMap(B).Comma, { pl: 1, act: 'B' }, 'map follows');
// same slot no-op
eq(K.setKey(B, 1, 'B', 1, 'Comma'), { same: true }, 'same');
// reserved
for (const c of ['Escape', 'Tab', 'F5', 'F12', 'ControlLeft', 'AltRight', 'MetaLeft', 'OSLeft', 'CapsLock', 'NumLock', 'ContextMenu', '', null, 'Key-W'])
  ok(K.reserved(c), 'reserved ' + c);
for (const c of ['KeyQ', 'Digit1', 'ShiftLeft', 'Numpad5', 'Enter', 'Backspace', 'ArrowUp', 'Space', 'IntlBackslash'])
  ok(!K.reserved(c), 'allowed ' + c);
eq(K.setKey(B, 1, 'A', 0, 'Escape'), { error: 'reserved' }, 'Esc refused');
eq(B.key[1].A[0], 'KeyK', 'unchanged after refusal');
// clear
K.setKey(B, 1, 'A', 0, null); eq(B.key[1].A, [null, null], 'cleared');
// reset P1: takes Comma? no: P1 defaults don't include Comma. But give P2 the W key first
K.setKey(B, 2, 'up', 1, 'KeyW');
const taken = K.resetPlayer(B, 1);
eq(taken.map(t => [t.pl, t.act, t.code]), [[2, 'up', 'KeyW']], 'reset took W back from P2');
eq(B.key[1].up, ['KeyW', null], 'P1 up back'); eq(B.key[2].up, ['ArrowUp', null], 'P2 keeps arrow');
eq(B.key[1].B, ['KeyK', null], 'P1 B back'); ok(!B.key[1].B.includes('Comma'), 'Comma gone from P1');
eq(K.keyOwner(B, 'Comma'), null, 'Comma now free (P1 reset dropped it)');

// pad
B = K.defaults();
eq(K.setPad(B, 1, 'A', 0), { moved: 'D' }, 'pad A takes D button');
eq(B.pad[1].A, 0); eq(B.pad[1].D, null, 'D lost its button'); eq(B.pad[2].A, 2, 'P2 pad untouched');
eq(K.setPad(B, 1, 'A', 9), { error: 'reserved' }, 'Start refused'); eq(K.setPad(B, 1, 'A', 12), { error: 'reserved' }, 'dpad refused');
eq(K.setPad(B, 1, 'A', 0), { same: true }, 'pad same');

// sanitize
eq(K.sanitize(null), K.defaults(), 'null -> defaults');
eq(K.sanitize({ key: 'x', pad: 5 }), K.defaults(), 'junk -> defaults');
let S = K.sanitize({ key: { 1: { up: ['KeyQ', 'Escape'], A: ['KeyQ'] }, 2: { up: ['KeyQ', 'ArrowUp'] } }, pad: { 1: { A: 9, B: 3, C: 3 } }, names: { KeyQ: 'A', KeyW: 'ZZ', Escape: 'x' } });
eq(S.key[1].up, ['KeyQ', null], 'P1 up Q, Esc dropped'); eq(S.key[1].A, [null, null], 'dup Q dropped');
eq(S.key[1].B, [null, null], 'P1 missing act -> empty (saved as unbound)');
eq(S.key[2].up, [null, 'ArrowUp'], 'P2 dup Q dropped');
eq(S.pad[1].A, null, 'Start dropped'); eq(S.pad[1].B, 3); eq(S.pad[1].C, null, 'dup pad dropped'); eq(S.pad[2], K.defaultPad(), 'P2 pad default');
eq(S.names, { KeyQ: 'A' }, 'names filtered');
// saved P1 only, P2 missing: P2 defaults minus keys P1 took
S = K.sanitize({ key: { 1: { ...K.defaults().key[1], up: ['ArrowUp', null] } } });
eq(S.key[2].up, [null, null], 'P2 default arrow dropped, P1 has it'); eq(S.key[1].up, ['ArrowUp', null]);
// round trip
B = K.defaults(); K.setKey(B, 2, 'S', 0, 'KeyN'); B.names.KeyN = 'N';
eq(K.sanitize(JSON.parse(JSON.stringify(B))), B, 'round trip');

// names
eq(K.keyName('KeyQ'), 'Q'); eq(K.keyName('KeyQ', { KeyQ: 'A' }), 'A', 'learned (AZERTY)'); eq(K.keyName('Numpad1', { Numpad1: '1' }), 'Num 1', 'numpad not relabelled');
eq(K.keyName('Digit7'), '7'); eq(K.keyName('ArrowLeft'), '←'); eq(K.keyName('ShiftRight'), 'R Shift'); eq(K.keyName('Comma'), ',');
eq(K.keyName('NumpadAdd'), 'Num +'); eq(K.keyName('Space'), 'Space'); eq(K.keyName('AudioVolumeUp'), 'Audio Volume Up'); eq(K.keyName('F13x'), 'F13x');
eq(K.padName(2), 'X'); eq(K.padName(7), 'RT'); eq(K.padName(null), '');
console.log(`binds: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
