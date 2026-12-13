import { compileChar, validate } from '../../js/engine.js';
import { RUCKUS } from '../../js/ruckus.js';
const v = validate('ruckus', RUCKUS);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('ruckus', RUCKUS);
console.log('moves', Object.keys(c.moves).length);
