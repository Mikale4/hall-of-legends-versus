import { compileChar, validate } from '../../js/engine.js';
import { MYRIAD } from '../../js/myriad.js';
const v = validate('myriad', MYRIAD);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('myriad', MYRIAD);
console.log('moves', Object.keys(c.moves).length, 'beasts', Object.keys(c.beasts).length);
