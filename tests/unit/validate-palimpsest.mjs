import { compileChar, validate } from '../../js/engine.js';
import { PALIMPSEST } from '../../js/palimpsest.js';
const v = validate('palimpsest', PALIMPSEST);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('palimpsest', PALIMPSEST);
console.log('moves', Object.keys(c.moves).length);
