import { compileChar, validate } from '../../js/engine.js';
import { HALCYON } from '../../js/halcyon.js';
const v = validate('halcyon', HALCYON);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('halcyon', HALCYON);
console.log('moves', Object.keys(c.moves).length);
