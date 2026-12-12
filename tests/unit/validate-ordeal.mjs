import { compileChar, validate } from '../../js/engine.js';
import { ORDEAL } from '../../js/ordeal.js';
const v = validate('ordeal', ORDEAL);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('ordeal', ORDEAL);
console.log('moves', Object.keys(c.moves).length);
