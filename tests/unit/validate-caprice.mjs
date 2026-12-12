import { compileChar, validate } from '../../js/engine.js';
import { CAPRICE } from '../../js/caprice.js';
const v = validate('caprice', CAPRICE);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('caprice', CAPRICE);
console.log('moves', Object.keys(c.moves).length);
