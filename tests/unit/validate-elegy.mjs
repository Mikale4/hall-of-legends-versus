import { compileChar, validate } from '../../js/engine.js';
import { ELEGY } from '../../js/elegy.js';
const v = validate('elegy', ELEGY);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('elegy', ELEGY);
console.log('moves', Object.keys(c.moves).length);
