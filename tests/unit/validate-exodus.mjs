import { compileChar, validate } from '../../js/engine.js';
import { EXODUS } from '../../js/exodus.js';
const v = validate('exodus', EXODUS);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('exodus', EXODUS);
console.log('moves', Object.keys(c.moves).length);
