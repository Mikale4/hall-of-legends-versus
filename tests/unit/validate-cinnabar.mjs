import { compileChar, validate } from '../../js/engine.js';
import { CINNABAR } from '../../js/cinnabar.js';
const v = validate('cinnabar', CINNABAR);
console.log(JSON.stringify(v, null, 1).slice(0, 4000));
const c = compileChar('cinnabar', CINNABAR);
console.log('moves', Object.keys(c.moves).length);
