/* Key and pad bindings: the defaults, the rules for changing them, and names to show them by. Pure logic
   (no DOM): game.js builds the fight's key maps, the menus' keys and the Controls screen from it.

   A binding set:  { key: { 1: { up: [code, code], ... }, 2: {...} }, pad: { 1: { A: 2, ... }, 2: {...} }, names }
   - key: two key slots per action per player, as KeyboardEvent.code values (null = empty). A key belongs
     to at most one slot across both players, so every key means exactly one thing.
   - pad: one button per action per player (standard-mapping button index). In Versus the player-1 layout
     drives the first pad and the player-2 layout the second; in one-player modes every pad uses player 1's.
   - names: what the user's own keyboard prints on a key (code -> label), learned as keys are pressed. */

export const DIRS = ['up', 'down', 'left', 'right'];
export const HOLD = { up: 'U', down: 'D', left: 'L', right: 'R' };   // direction action -> the fight's held key
export const ACTS = [
  ['up', 'Up'], ['down', 'Down'], ['left', 'Left'], ['right', 'Right'],
  ['A', 'A', 'Light'], ['B', 'B', 'Medium'], ['C', 'C', 'Heavy'], ['D', 'D', 'Shield / FD'], ['E', 'E', 'Dust'],
  ['S', 'Assist'], ['rc', 'Roman Cancel', 'A+B+C'], ['burst', 'Burst', 'A+D'], ['kara', 'Kara', 'Hold, then A B C: 6B~'], ['pause', 'Pause'],
].map(([id, name, sub]) => ({ id, name, sub: sub || '', dir: DIRS.includes(id) }));
export const ACT = Object.fromEntries(ACTS.map(a => [a.id, a]));
export const PAD_ACTS = ['A', 'B', 'C', 'D', 'E', 'S', 'rc', 'burst', 'kara'];
export const NEED = ['up', 'down', 'left', 'right', 'A', 'B', 'C', 'D', 'E'];   // a player can't fight without these
export const SLOTS = 2;

const KEY_DEFAULT = {
  1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], A: ['KeyJ'], B: ['KeyK'], C: ['KeyL'], D: ['KeyI'], E: ['KeyO'],
    S: ['KeyU'], rc: ['Space'], burst: ['KeyH'], kara: [], pause: ['KeyP'] },
  2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], A: ['Comma', 'Numpad1'], B: ['Period', 'Numpad2'],
    C: ['Slash', 'Numpad3'], D: ['Semicolon', 'Numpad4'], E: ['Quote', 'Numpad5'], S: ['KeyM', 'Numpad6'], rc: ['BracketLeft', 'Numpad0'],
    burst: ['BracketRight', 'NumpadAdd'], kara: [], pause: [] },
};
// X = A, Y = B, B = C, A = D, RB = E, LB = Assist, RT = Roman Cancel, LT = Burst (Start is always pause); the kara
// shortcut (Bulwark's, optional in his spec) has no key or button until the player gives it one
const PAD_DEFAULT = { A: 2, B: 3, C: 1, D: 0, E: 5, S: 4, rc: 7, burst: 6, kara: null };
export const PAD_OK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11];       // Start (9) pauses; 12-15 are the d-pad
const PAD_NAME = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Back', 9: 'Start', 10: 'L3', 11: 'R3' };

const keySlots = pl => Object.fromEntries(ACTS.map(a => [a.id, Array.from({ length: SLOTS }, (_, i) => KEY_DEFAULT[pl][a.id][i] || null)]));
export const defaultKeys = pl => keySlots(pl);
export const defaultPad = () => ({ ...PAD_DEFAULT });
export const defaults = () => ({ key: { 1: keySlots(1), 2: keySlots(2) }, pad: { 1: defaultPad(), 2: defaultPad() }, names: {} });

// keys that can't be bound: they belong to the browser, the OS or the menus (Esc), or they toggle a lock.
// Ctrl, Alt and the OS key are out because held with another key they fire browser shortcuts (Ctrl+W).
export function reserved(code) {
  return !code || typeof code !== 'string' || !/^[A-Za-z0-9]+$/.test(code) || /^F\d+$/.test(code) ||
    /^(Escape|Tab|Meta|OS|Control|Alt|ContextMenu|CapsLock|NumLock|ScrollLock|Pause|PrintScreen|Fn|Unidentified)/.test(code);
}

// who holds a key: { pl, act, slot } or null
export function keyOwner(B, code) {
  for (const pl of [1, 2]) for (const a of ACTS) { const slot = B.key[pl][a.id].indexOf(code); if (slot >= 0) return { pl, act: a.id, slot }; }
  return null;
}
// put a key in a slot (code null clears it). A key held elsewhere moves here; the result says from where.
export function setKey(B, pl, act, slot, code) {
  if (code != null && reserved(code)) return { error: 'reserved' };
  const was = code == null ? null : keyOwner(B, code);
  if (was && was.pl === pl && was.act === act && was.slot === slot) return { same: true };
  if (was) B.key[was.pl][was.act][was.slot] = null;
  B.key[pl][act][slot] = code;
  return { moved: was };
}
// put a pad button on an action (null clears). A button already on another of this player's actions moves here.
export function setPad(B, pl, act, btn) {
  if (btn != null && !PAD_OK.includes(btn)) return { error: 'reserved' };
  const P = B.pad[pl], was = btn == null ? null : PAD_ACTS.find(a => P[a] === btn) || null;
  if (was === act) return { same: true };
  if (was) P[was] = null;
  P[act] = btn;
  return { moved: was };
}
// back to the defaults for one player. A default key the other player now holds is taken back from them.
export function resetPlayer(B, pl) {
  const taken = [];
  for (const a of ACTS) B.key[pl][a.id] = Array(SLOTS).fill(null);
  const D = keySlots(pl);
  for (const a of ACTS) D[a.id].forEach((code, slot) => { if (!code) return; const r = setKey(B, pl, a.id, slot, code); if (r.moved && r.moved.pl !== pl) taken.push({ ...r.moved, code }); });
  B.pad[pl] = defaultPad();
  return taken;
}
// the actions a player has no key for, among those they need to fight
export const missing = (B, pl) => NEED.filter(a => !B.key[pl][a].some(Boolean));
// code -> { pl, act }: the lookup the fight and the menus use
export function keyMap(B) {
  const m = {};
  for (const pl of [1, 2]) for (const a of ACTS) for (const code of B.key[pl][a.id]) if (code) m[code] = { pl, act: a.id };
  return m;
}
// a binding set from saved data: anything unreadable falls back to the default, and a key claimed twice
// keeps its first claim
export function sanitize(raw) {
  const B = defaults();
  if (!raw || typeof raw !== 'object') return B;
  const seen = new Set();
  for (const pl of [1, 2]) {
    const K = raw.key && raw.key[pl];
    if (K && typeof K === 'object') for (const a of ACTS) {
      const src = Array.isArray(K[a.id]) ? K[a.id] : [];
      B.key[pl][a.id] = Array.from({ length: SLOTS }, (_, i) => {
        const c = src[i];
        if (c == null || reserved(c) || seen.has(c)) return null;
        seen.add(c); return c;
      });
    } else for (const a of ACTS) B.key[pl][a.id] = B.key[pl][a.id].map(c => (c && !seen.has(c) ? (seen.add(c), c) : null));
    const P = raw.pad && raw.pad[pl];
    if (P && typeof P === 'object') {
      const used = new Set();
      for (const a of PAD_ACTS) {
        const j = P[a];
        B.pad[pl][a] = Number.isInteger(j) && PAD_OK.includes(j) && !used.has(j) ? j : null;
        if (B.pad[pl][a] != null) used.add(j);
      }
    }
  }
  if (raw.names && typeof raw.names === 'object') for (const [c, n] of Object.entries(raw.names)) if (!reserved(c) && typeof n === 'string' && [...n].length === 1) B.names[c] = n;
  return B;
}

// what to call a key: the label the user's keyboard printed for it (learned), else the US layout's
const LABEL = {
  Space: 'Space', Enter: 'Enter', Backspace: 'Backspace', Delete: 'Del', Insert: 'Ins', Home: 'Home', End: 'End', PageUp: 'PgUp',
  PageDown: 'PgDn', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'L Shift', ShiftRight: 'R Shift',
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-',
  Equal: '=', Backquote: '`', IntlBackslash: '\\', IntlRo: 'Ro', IntlYen: '¥', NumpadAdd: 'Num +', NumpadSubtract: 'Num −',
  NumpadMultiply: 'Num ×', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter', NumpadEqual: 'Num =',
};
// keys whose label depends on the keyboard layout; the rest are named by position
export const LEARNS = /^(Key[A-Z]|Digit\d|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote|IntlBackslash)$/;
export function keyName(code, names = {}) {
  if (!code) return '';
  if (names[code] && LEARNS.test(code)) return names[code];
  if (LABEL[code]) return LABEL[code];
  let m;
  if ((m = /^Key([A-Z])$/.exec(code)) || (m = /^Digit(\d)$/.exec(code))) return m[1];
  if ((m = /^Numpad(\d)$/.exec(code))) return 'Num ' + m[1];
  return code.replace(/([a-z])([A-Z0-9])/g, '$1 $2');
}
export const padName = j => (j == null ? '' : PAD_NAME[j] || 'Button ' + j);
