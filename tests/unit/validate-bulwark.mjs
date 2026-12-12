import { validate, frameData } from '../../js/engine.js';
import { BULWARK } from '../../js/bulwark.js';
const r = validate('bulwark', BULWARK);
console.log('errors', r.errors); console.log('warnings', r.warnings);
for (const m of r.C.list) { const f = frameData(m); console.log(m.id.padEnd(14), m.kind.padEnd(8), String(m.score).padEnd(5), m.cmds.map(c=>c.raw).join('/').padEnd(16), `st${f.startup} ac${f.active} rc${f.recovery} blk${f.onBlock} hit${f.onHit}`); }
console.log('kara', r.C.kara && r.C.kara.id);
