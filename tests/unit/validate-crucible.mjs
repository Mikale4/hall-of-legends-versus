import { compileChar, validate } from '../../js/engine.js';
import { CRUCIBLE } from '../../js/crucible.js';
const v = validate('crucible', CRUCIBLE);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('crucible', CRUCIBLE);
console.log('moves', Object.keys(c.moves).length);
