import { validate, frameData, compileChar } from '../../js/engine.js';
import { TESTBED } from '../../js/testbed.js';
const v = validate('testbed', TESTBED);
console.log('errors', v.errors); console.log('warnings', v.warnings);
const C = v.C;
for (const m of C.list) { const f = frameData(m); console.log(m.id.padEnd(12), m.kind.padEnd(8), m.cmds.map(c => c.raw).join(',').padEnd(22), String(m.score).padEnd(5), `${f.startup}/${f.active}/${f.recovery}`, 'hit', f.onHit, 'blk', f.onBlock); }
// conflicts are reported
const bad = { ...TESTBED, moves: { ...TESTBED.moves, x: { name: 'x', cmd: '236A', dmg: 1 }, y: { name: 'y', cmd: 'A+B', dmg: 1 }, z: { name: 'z', cmd: 'B', only: 'follow', dmg: 1 } } };
console.log(validate('bad', bad).errors);
