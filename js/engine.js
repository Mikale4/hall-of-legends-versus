/* ============================================================================
   engine.js -- move data for the universal combat system (docs/combat-spec.md).
   Characters are written in frames at 60 FPS; this turns them into the moves
   the fight runs (timed in seconds), fills in the universal moves a character
   doesn't define, and checks a character for mistakes (validate).

   A character (roster.js):
     name, title, role, hue, quote, look (whose body to build, default: its key),
     stance (the idle stance and pose set: katana, sword, fists, staff, ...),
     hp (1000 is standard), defMod (damage taken ×, 1 is standard),
     archetype, strengths, weaknesses (text, shown in the move list),
     ai: { style: 'rush' | 'zone' | 'grapple' | 'all' },
     move: movement. walk, back (walk back speed), dash: 'run' | 'step' | 'none',
       runV, dashV, backdash: 'hop' | 'flip' | 'blink' | 'none', jump (take-off
       speed), jumpX (sideways speed), grav, jumps (total, the ground jump included:
       2 = one double jump), airdash (how many per jump), airBack (back air dash
       too), superJump (false to forbid), guard: 'normal' | 'strong'.
     moves: { id: move, ... }
     assist, chase, chases: the assist and its chases (unchanged from before).
     resource: { name, max, start, regen, pause } an optional unique gauge (regen: frames per unit,
       paused in hit/blockstun and for `pause` frames after a spend).
     beasts: { key: creature } independent creatures a 'summon' move lets loose (game.js "creatures"):
       name, model (beasts.js kind, or a group: [[kind, dx, dy, dz], ...]), path ('line' | 'dive' |
       'charge' | 'crawl' | 'hound' | 'burrow' | 'pit'), at: [x, y] (where it appears, from the body),
       emerge (frames before it acts), speed (m/s), vy, rise: [vx, vy] and climb (frames) (a dive's climb),
       hover (frames it waits), wait (frames), hold: { btn, max } (it waits while the summon's button
       stays held), place (metres ahead: a burrow), delay (frames before it erupts), act (active frames),
       leap: { at, t } (a hound's leap: within `at` metres, over `t` frames), box: { w, y0, y1 } (hitbox:
       half-width, height band from its position), hp (hits it takes), life (frames), gap (frames
       between hits), cmd (6E commands it while it waits), keep (stays when the summoner is hit before
       it commits), free (not a projectile: a decoy or anchor that never hits on its own), hit: a move (dmg,
       lv, guard, hits, onHit, ...: compiled like any move).
     Creatures are projectiles: the projectile rule (game.js projMove) lets a fighter have one unresolved
     projectile at a time, whatever its kind.
     size: { h, w } body size against a standard fighter (1, 1): height scales the
       hurtbox, width the hurtbox, pushbox and the reach of throws at them. move also
       takes pre (jump start-up frames), land (landing frames after a jump), bd: { vx,
       vy, inv, dur } (a custom backdash: speeds, invulnerable frames, total frames),
       heavy (big landings and footsteps), gait ('walk' | 'stomp' | 'prowl': how the legs move when
       walking; game.js GAIT), step (metres a walking step covers; the legs cycle with the ground covered).
     techniques: [{ name, cmd, desc }] notes for the move list (kara cancels, ...).
     wrath: a health aura (game.js wrathAura; visual only). awakeStance: the stance once awakened (a 'vigil' move).
     move.bdK: the backdash's speed against the standard (1.1 = 110%). move.dashJump (share of a run's speed a jump
     keeps), move.vxMax (a cap on carried speed), move.upCarry (share of a rise an air leap keeps), move.airDrift
     (air control: how fast a held direction steers the drift, per second; 3 by default, "moderate").
     oh: { max, delay, decay, combo } Overhealth; gauge: { name, max, restore, word } the Gauntlet gauge (game.js).
     blight: { dur, burst, delay: { light, medium, heavy, special } } the Blight status and its burst (a sub-move);
     anchors: { beast, model2, max, life, exLife, yMin, yMax, airY, body } the lantern moths (game.js "the night gardener").
     Moves: blightApply (true or { dur }), blightLast, blight: false, blightScene, blPop (what the burst it sets off does:
     its onHit and onAir, e.g. { launch: [0.3, 8.5], state: 'lift' }), anchor (true or { ex }; a shot),
     travel (metres a shot goes before it ends), tapHold: { at, set, name }, type 'tele' (feint, endAir), at: 'anchor'
     (anchorUse: 'consume' | { age }) or 'sigil' (sigil: { min, max, y, top }), impFx, twi: {...} (the install's
     version), owlStraight, pair: { gap }, grp, place (a pit's metres ahead), sceneClear: 'ents'. Beasts: path 'anchor'
     (free, hp 0) or 'owl' (range), field (a projectile only while it grows), show (seen while it grows), recall: false,
     col (a pit's ripple).

   A move (all times in frames):
     name, cmd: '236A' or a list of commands (see input.js), kind: 'normal' |
       'command' | 'special' | 'ex' | 'super' | 'throw' | 'dust' (set from the
       command when left out).
     st, ac, rc: startup, active, recovery frames. hits: hits spread over ac (carry: a
       rising multi-hit lifts them with it on each hit before the last).
     dmg (per hit), chip (× dmg on block), lv (attack level 0-4), hitstun,
       blockstun, hitstop (frames, override the level's).
     guard: 'mid' | 'high' | 'low' | 'unblockable'. airOK: false = ground normals
       that can't be air-blocked without Faultless Defense (the default for ground
       normals).
     reach, yLo, yHi (hitbox: forward reach and height band, in metres from the
       feet), back (hits behind), both (both sides), rear (where the box starts behind
       the body, default 0.2 m; negative starts it ahead).
     inv: { strike, throw, air, upper, low, proj: [from, to] } invulnerable frames (or inv: n
       for frames 1-n, strike and throw; upper: air attacks and high-reaching hits; low: lows).
       lowProfile: [from, to]. armor: { hits, from, to, lows (false: a low breaks
       through), dmg (damage taken ×, 1 by default: armour doesn't negate damage) }.
       Throws, command grabs, Overdrives, Bursts, armorBreak moves and the hit after
       the last armoured one go through.
     onHit: what a hit does: kd: 'soft' | 'hard' (knockdown), launch: [vx, vy],
       gb (ground bounce), wb (wall bounce), ws (wall splat), crumple (frames),
       state ('launch' | 'lift' | 'down' | 'reel': the chase states), pull, push,
       untech (frames), otg (hits a downed rival). onCH: the same, on a counter
       hit. bigCH: dramatic counter-hit slowdown.
     push (pushback), pro (initial proration), fpro (forced proration, each use),
       wallDmg.
     cancel: { chain, sp, su, jc, dc } (chain, sp, su: true | false | [ids]; jc: 'hit' |
       'contact'), chainIn: false (nothing chains into it; or a list: only those normals chain into it), rapid: n (repeats itself).
     cost, gain (Tension), ultimate (100 Tension, outranks every other command),
       fallback: id (an EX pressed without the Tension does this instead, never a
       throw), type: 'hit' | 'shot' | 'drop' | 'trap' | 'blink' | 'counter' | 'buff' |
       'grab' | 'reflect' (sends shots back on its active frames) | 'summon' (lets loose `beast`, from the
       character's beasts; a resource cost is paid when it appears) | 'command' (sends the waiting creatures
       that answer it) | 'recall' (takes back the creatures that haven't struck yet) | 'brake' (slides to a
       stop), proj ('barrier': tall, slow, hits multi times, eats shots), speed, life,
       n, gap, multi: { hits, gap } (projectiles),
       lunge, vx, rise, dive, hop (movement), leap: { at, vx, vy } (a jump during
       start-up; active until landing, then landRc frames), stopOnHit (a lunge stops
       on contact), airHop (rise a little when an air move comes out), quake: { speed,
       life } (a ground shockwave: unblockable, grounded rivals only, knocks down, no
       damage), airOnly (only connects with airborne rivals), capture (a hit-grab: holds
       them for the hit), ext: { len, from, to } (the hurtbox reaches forward on those
       frames), stretch: { len, max, limb } (the limb extends len metres on the active frames, up
       to max on contact; visual only; its gap filled with the character's stretchLook: the contact rule's answer to a long reach),
       hipsIn (metres the hips may slide forward on contact; visual only), fxHit (an effect run once on contact, at the limb as drawn touching them), area (true: the hit is carried by a drawn field
       that covers its hitbox, such as a pillar of energy round him; no limb is put on them), by ('legR' | 'legL' | 'armR' | 'armL' | 'head' |
       'body': the striking limb contact is measured from; visual only), guardDmg (guard gauge taken on block), noRC (no Roman Cancel out of it once
       it lands), scene ('buster' | 'skyfall' | 'apocalypse': a grab's cinematic), grabAir
       (grabs airborne rivals only), grabY: [lo, hi], comboGrab (grabs rivals in hitstun),
       range (a throw's reach), fd: { onBlock, onHit } (shown frame data, for moves whose
       advantage depends on travel), follow: [ids] (follow-ups, window
       fwin: [from, to]; fcon: true, only once it has hit or been blocked: a target combo), only: 'follow', stance, toStance, hold: { btn, max,
       lv2, at2 }, kara (frames its start-up can be cancelled into specials), karaInto:
       [ids] (which), karaPush (m/s forward the special inherits through its start-up),
       airOnce (true, or a name shared by several moves: once a jump, until landing), airAfter ('acancel' | 'rj' |
       'rise' | 'follow', or a list: an air move allowed only in an airtime begun by a leap cancel, a rocket jump, a
       rising special or a rising launcher's follow), blinkInv (seconds a blink
       leaves them invulnerable; 0.12 by default),
       swallow (a press whose move can't be done for want of a creature or resource is used up, with a
       pop-up saying why, rather than becoming another move), need: 'command' | 'recall' (a creature it can
       act on), cancel.free: [ids] (cancels into these after its start-up, contact or not),
       glide: { dx, from, to, stop, drag, wallRc } (slides dx metres over those frames, through the rival while
       ghostW: [from, to] lasts; stops at the wall; stop: on contact; drag: a hit carries them on in front to the end
       of the travel, and at the wall the move ends with wallRc frames of recovery), fall: [vx, vy] (an air move that drops: fallTo 'behind' lands just behind the
       rival), onLand (its start-up waits for the floor; then it's a ground attack), float (gravity × through its
       start-up and active frames), rcFloat (gravity × through its recovery, in the air), minY (an air move that needs that much height), lowHp (only at or below that
       share of health), awake (only once awakened), prio (added to its priority: one of two moves on a command),
       seqCancel (a button sequence like A>4A>6>B>C cancels the normals it was typed through), hitY: [[lo, hi], ...]
       (each hit's own height band), grabStates: ['crumple', ...] (a grab that takes them out of those states),
       sceneLow, lowAt, lowMul (a low-health version of its scene, and its damage ×), noRC: 'fail' (no Roman Cancel
       unless it hit), type 'move' (movement only, no hitbox) | 'vigil' (a hidden ritual: game.js vigilBegin),
       shots: ang or angs: [deg, ...] (aimed down that many degrees, one per shot of a volley), dur (durability: two
       shots that meet each lose the smaller's; the weaker is gone), boom (bursts on the floor), size, oyAt
       (launch height), multi.stick (a multi-hit shot slows to stay with them); hold.lv: [{ at, set, awake, name }]
       (charge levels: the highest reached applies set; awakeK: the awakened reach them sooner),
       charge (frames a [4]6 command needs), neg (negative edge),
       the cyber bruiser's (game.js "the cyber bruiser"): coolAt: 'commit' (the cooldown starts on its active frame or
       its leap), ohGain (Overhealth on a hit, a share of max health, once a use), empower: id (with the gauge full the
       move becomes that one; empUse: the gauge is spent when it commits), hold.cancel: { btn, rc, cool } (that button
       calls off the charge), travelJc: { win: [from, to], keep } (a jump out of its travel), airCancel: { btn, keep,
       keepY } (a leap called off in the air), wave: id (a leap's landing hit, a sub-move: sub: true, no cmd),
       glide.stop (the glide stops on contact), type 'absorb' (absorb: { cut, perfect, perfK, gain, more, rcOk,
       rcPerfect }; held with holdAc, holdAc.btn the held button), fneed 'absorb' (a follow-up after an absorb), onAir (what a hit does
       to a rival in the air, over onHit), onWall (what a combo hit, not the first, does when it sends them toward a wall
       within onWall.within m, default 2; over onHit and onAir, under onCH; onHit/onWall wbV: [back, up], its own wall
       bounce, default [3.4, 6.8]), perfSt
       (its start-up out of a Perfect absorb), type 'meteor' (meteor: { up, aim, speed, lock, fall, h, yMax, zones, restore,
       rc }), falloff: [from, to, share] (a shot weaker with distance), onHit.wst (frames of wall stagger, once a combo), flash (superflash; on for supers),
       cine (a cinematic scene), wind, pose, alt (animation), fx, arc (slash
       colour), shake, sfx, ai: ['poke', 'antiair', 'launcher', 'ender',
       'reversal', 'zoning', 'mixup', 'approach'].
   ========================================================================== */
import { parseCmd, fr } from './input.js';

// attack levels (frames): hitstop, blockstun, hitstun, air untech time, counter-hit bonuses, pushback
export const LEVELS = [
  { hs: 9, bs: 9, ht: 12, ut: 12, chHs: 0, chHt: 2, push: 0.12 },
  { hs: 10, bs: 11, ht: 14, ut: 14, chHs: 2, chHt: 4, push: 0.15 },
  { hs: 11, bs: 13, ht: 16, ut: 16, chHs: 4, chHt: 8, push: 0.2 },
  { hs: 13, bs: 16, ht: 19, ut: 18, chHs: 8, chHt: 12, push: 0.28 },
  { hs: 15, bs: 18, ht: 21, ut: 20, chHs: 12, chHt: 16, push: 0.36 },
];
// damage scaling and the infinite safeguards
export const SCALE = { floor: 0.2, perHit: 0.07, after: 2, repeat: 0.8, rb: 0.9, rbStun: 0.85, rc: 0.8, ch: 1.1, autoTech: 8 };
// Tension: costs and gains (gains per hit unless "per second")
export const TENSION = { rc: 50, super: 50, ex: 25, shieldBs: 25, fd: 12, hit: 3, special: 5, blocked: 1.5, guard: 1, taken: 1, forward: 2.4, positive: 2, positiveT: 10 };
// universal timings (frames)
export const UNI = {
  throwRange: 0.95, throwSt: 2, throwAc: 2, throwRc: 25, techWin: 9, throwProt: 6,
  shieldAc: 10, shieldRc: 16, shieldWin: 15, fdBs: 2, fdPush: 1.6,
  prox: 1.25, upgrade: 3, buffer: 9, homing: 24, chargeDust: 20,
  rcFreeze: 14, rcSlow: { red: 42, purple: 18, blue: 48, yellow: 0 }, rcRadius: 3.6,
  riseSuperY: 1.0,     // a super cancelled out of a ground uppercut below this height is the ground super, from the floor
  burstSt: 10, burstAc: 4, burstRc: 34, burstRange: 2.3, superFlash: 24,
};
export const STRENGTH = { A: 1, B: 2, C: 3, E: 4 };
// the spec's command priority: system, follow-ups, (ultimates), EX, Overdrives, specials (command grabs, charge
// and motions by their motion's score), throws, command normals, normals
const KIND_ORDER = { system: 1000, follow: 900, ex: 850, super: 800, special: 600, throw: 500, shield: 400, dust: 150, command: 200, normal: 100 };

// a character's universal moves, built from how they hold themselves (their stance) when they don't
// define their own
function universal(d) {
  const r = d.reach || 1.15, fist = ['fists', 'tanto'].includes(d.stance);
  return {
    throw: { name: 'Throw', cmd: ['B+C', '6B+C'], kind: 'throw', st: UNI.throwSt, ac: UNI.throwAc, rc: UNI.throwRc, dmg: 80, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [6, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Back throw', cmd: '4B+C', kind: 'throw', st: UNI.throwSt, ac: UNI.throwAc, rc: UNI.throwRc, dmg: 80, lv: 3, wind: 'collar', pose: 'collar', behind: true, onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Air throw', cmd: 'j.B+C', kind: 'throw', st: UNI.throwSt, ac: UNI.throwAc, rc: 20, dmg: 75, lv: 3, wind: 'leap', pose: 'chop', airThrow: true, onHit: { kd: 'hard', launch: [1.5, -9] } },
    dust: { name: 'Dust', cmd: '5E', kind: 'dust', st: 22, ac: 4, rc: 24, dmg: 60, lv: 3, guard: 'high', reach: r + 0.2, wind: 'raise', pose: fist ? 'kick' : 'chop', hold: { btn: 'E', max: UNI.chargeDust, lv2: UNI.chargeDust }, homing: true, cancel: { chain: false, sp: false, su: true }, onHit: { launch: [0, 13], untech: 60, state: 'launch' }, onCharged: { guardCrush: true, onHit: { launch: [0, 14], untech: 70, state: 'launch' } }, ai: ['mixup'], shake: 0.2 },
    sweep: { name: 'Sweep', cmd: '2E', kind: 'dust', st: 12, ac: 4, rc: 22, dmg: 55, lv: 3, guard: 'low', reach: r + 0.3, yHi: 0.8, wind: 'crouch', pose: fist ? 'palmLow' : 'low', cancel: { chain: false, sp: true, su: true }, onHit: { kd: 'hard', state: 'down' }, ai: ['ender', 'poke'] },
    airDust: { name: 'Air dust', cmd: 'j.E', kind: 'dust', st: 14, ac: 5, rc: 18, dmg: 55, lv: 3, guard: 'high', reach: r + 0.1, yLo: -0.9, yHi: 1.3, wind: 'leap', pose: fist ? 'kick' : 'chop', cancel: { chain: false, sp: true, su: true }, onHit: { gb: true, state: 'down' }, ai: ['ender'] },
    shield: { name: 'Shield', cmd: ['5D', '6D', '2D', '3D', 'j.D'], kind: 'shield', type: 'shield', st: 1, ac: UNI.shieldAc, rc: UNI.shieldRc, wind: 'bash', pose: 'bash', cancel: { chain: false, sp: false, su: false } },
    shieldCounter: { name: 'Shield counter', cmd: 'D', kind: 'special', only: 'shield', st: 6, ac: 4, rc: 20, dmg: 50, lv: 3, inv: 8, reach: r + 0.25, wind: 'charge', pose: fist ? 'palmUp' : 'slashOut', onHit: { launch: [3, 6.5], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' } },
  };
}

// one move's data to the fight's move: seconds, defaults by kind, the parsed commands
function compileMove(id, s, d) {
  const cmds = (Array.isArray(s.cmd) ? s.cmd : [s.cmd]).filter(Boolean).map(parseCmd);
  if (s.charge) for (const c of cmds) if (c.motion && c.motion.type === 'charge') c.motion = { ...c.motion, need: s.charge };
  const c0 = cmds[0] || {};
  const air = !!c0.air;
  let kind = s.kind;
  if (!kind && s.only === 'follow') kind = 'special';
  if (!kind) {
    if (c0.btns && c0.btns.length > 1 && c0.btns.includes('B') && c0.btns.includes('C') && !c0.motion) kind = 'throw';
    else if (c0.motion) kind = c0.btns.length > 1 ? 'ex' : 'special';
    else if (c0.btns && c0.btns[0] === 'E') kind = 'dust';
    else if (c0.dir && ![5, 2].includes(c0.dir) && !air) kind = 'command';
    else kind = 'normal';
  }
  const btn = c0.btns ? c0.btns[c0.btns.length - 1] : 'A';
  const normalish = kind === 'normal' || kind === 'command' || kind === 'dust';
  const lv = s.lv ?? (normalish ? Math.min(4, (STRENGTH[btn] || 1) - 1 + (kind === 'dust' ? 0 : 0)) : 3);
  const L = LEVELS[Math.max(0, Math.min(4, lv))];
  const cancel = {
    chain: normalish && kind !== 'dust', sp: normalish, su: true, jc: false, dc: false,
    ...(kind === 'special' || kind === 'ex' ? { chain: false, sp: false } : {}),
    ...(kind === 'super' || kind === 'throw' ? { chain: false, sp: false, su: false } : {}),
    ...(s.cancel || {}),
  };
  const guard = s.guard || 'mid';
  const m = {
    ...s, id, cmds, kind, air, btn, lv, L, v2: true, pts: true,
    st: fr(s.st ?? s.startup ?? 6), ac: fr(s.ac ?? s.active ?? 3), rc: fr(s.rc ?? s.recovery ?? 10),
    stF: s.st ?? s.startup ?? 6, acF: s.ac ?? s.active ?? 3, rcF: s.rc ?? s.recovery ?? 10,
    dmg: s.dmg ?? 0, hits: s.hits || 1,
    chip: s.chip ?? (kind === 'super' ? 0.25 : kind === 'special' || kind === 'ex' ? 0.12 : 0),
    hitstunF: s.hitstun ?? L.ht, blockstunF: s.blockstun ?? L.bs, hitstopF: s.hitstop ?? L.hs,
    push: s.push ?? L.push, reach: s.reach ?? (d.reach || 1.15),
    low: guard === 'low', oh: guard === 'high', unblock: guard === 'unblockable',
    airOK: s.airOK ?? !(normalish && !air),
    special: kind === 'special' || kind === 'ex' || kind === 'super',
    heavy: lv >= 3, cancel, pose: s.pose, wind: s.wind, arcCol: s.arc,
    cost: s.cost ?? (s.ultimate ? 100 : kind === 'super' ? TENSION.super : kind === 'ex' ? TENSION.ex : 0),
    flash: s.flash ?? kind === 'super',
    score: (KIND_ORDER[s.only === 'follow' ? 'follow' : kind] || 100) + Math.max(0, ...cmds.map(c => c.score)) + (c0.prox ? 25 : 0) + (c0.dir && c0.dir !== 5 ? 10 : 0) + (s.stance ? 300 : 0) + (s.ultimate ? 400 : 0) + (s.prio || 0),
  };
  if (s.group && !s.beast) m.beast = s.group[0].beast;                     // a call of several: the first names it (AI, move list)
  if (s.tapHold && s.tapHold.set) m.tapHold = { ...s.tapHold, set: subMove(s.tapHold.set, m) };   // (the held version's frames to seconds, like any variant)
  if (typeof s.inv === 'number') m.invW = { strike: [1, s.inv], throw: [1, s.inv] };
  else if (s.inv) m.invW = s.inv;
  delete m.inv;
  if (s.armor) m.armorW = typeof s.armor === 'number' ? { hits: s.armor, from: 1, to: m.stF + m.acF, lows: true, dmg: 1 } : { hits: 1, from: 1, to: m.stF + m.acF, lows: true, dmg: 1, ...s.armor };
  delete m.armor;
  if (m.type === 'shot' && !m.proj) m.proj = 'orb';
  // a move's variants, laid over it when they apply (a charged hold, an energy mode, an install, a volley's last shot):
  // written in frames like the move, kept in the fight's units
  if (s.blast) m.blast = subMove(s.blast, m);
  if (s.bounce && s.bounce.hit) m.bounce = { ...s.bounce, hit: subMove(s.bounce.hit, {}) };   // (a bouncing shot's touch: its own hit)
  if (Array.isArray(s.party)) m.party = s.party.map(q => q.hit ? { ...q, hit: subMove(q.hit, {}) } : q);   // (a party piece's own hit)
  if (s.onCharged) m.onCharged = subMove(s.onCharged, m);
  if (s.modeSet) m.modeSet = Object.fromEntries(Object.entries(s.modeSet).map(([k, v]) => [k, subMove(v, m)]));
  if (s.rush) m.rush = subMove(s.rush, m);
  if (s.twi) m.twi = subMove(s.twi, m);
  if (s.last) m.last = subMove(s.last, m);
  return m;
}
// a variant of a move (the same keys, in frames): to seconds, with the frame counts kept for the frame data
function subMove(v, m) {
  const o = { ...v };
  for (const k of ['st', 'ac', 'rc']) if (v[k] != null) { o[k] = fr(v[k]); o[k + 'F'] = v[k]; }
  if (v.hitstun != null) o.hitstunF = v.hitstun;
  if (v.blockstun != null) o.blockstunF = v.blockstun;
  if (v.hitstop != null) o.hitstopF = v.hitstop;
  if (v.guard) { o.low = v.guard === 'low'; o.oh = v.guard === 'high'; o.unblock = v.guard === 'unblockable'; }
  if (v.lv != null) { o.L = LEVELS[Math.max(0, Math.min(4, v.lv))]; o.heavy = v.lv >= 3; }
  if (typeof v.inv === 'number') o.invW = { strike: [1, v.inv], throw: [1, v.inv] }; else if (v.inv) o.invW = v.inv;
  delete o.inv;
  if (v.cancel) o.cancel = { ...m.cancel, ...v.cancel };
  if (v.blast && v !== m.blast) o.blast = { ...(m.blast || {}), ...subMove(v.blast, {}) };   // (a variant's burst: over the move's own)
  return o;
}

// a character, ready to fight: every move compiled, the universal ones filled in
export function compileChar(key, d) {
  const U = universal(d), src = { ...U, ...(d.moves || {}) };
  // a character who maps something else onto a universal command drops that universal move
  for (const [u, um] of Object.entries(U)) {
    if (d.moves && d.moves[u]) continue;
    const ucmds = new Set([].concat(um.cmd));
    const clash = Object.entries(d.moves || {}).some(([, m]) => [].concat(m.cmd || []).some(c => ucmds.has(c)));
    if (clash && u !== 'shield') delete src[u];
  }
  if (d.noUniversal) for (const u of d.noUniversal) delete src[u];
  const moves = {};
  for (const [id, s] of Object.entries(src)) { moves[id] = compileMove(id, s, d); if (U[id] && !(d.moves && d.moves[id])) moves[id].uni = true; }   // (uni: a universal move, both forms' for the dual-form fighter)
  const list = Object.values(moves).sort((a, b) => b.score - a.score);
  // the creatures: each one's hit is a move like any other (levels, stun, scaling), never pressed
  const beasts = {};
  for (const [k, b] of Object.entries(d.beasts || {})) {
    beasts[k] = { ...b, key: k, m: compileMove(k + '~hit', { kind: 'special', name: b.name, ...(b.hit || {}), cmd: null }, d) };
    // (a familiar's eruption: its own hit, from def.erupt)
    if (b.erupt) beasts[k].em = compileMove(k + '~erupt', { kind: 'special', name: (b.name || k) + ' (eruption)', ...b.erupt, at: undefined, r: undefined, cmd: null }, d);
  }
  // the move whose start-up can be kara cancelled into specials (a character has at most one)
  const kara = list.find(m => m.kara && m.karaInto) || null;
  return { key, moves, list, kara, beasts };
}

// frame advantage when the first active frame connects (hitstop freezes both, so it doesn't count)
export function frameData(m) {
  const total = m.stF + m.acF + m.rcF, after = m.acF - 1 + m.rcF;
  const hs = m.onHit && (m.onHit.kd || m.onHit.launch || m.onHit.gb || m.onHit.crumple) ? null : m.hitstunF - after;
  const o = { startup: m.stF, active: m.acF, recovery: m.rcF, total, onHit: hs, onBlock: m.unblock || m.kind === 'throw' || m.type === 'grab' ? null : m.blockstunF - after };
  // a leap, a shot or a long dash: the advantage depends on where it connects, so the data says it
  if (m.fd) { if ('onBlock' in m.fd) o.onBlock = m.fd.onBlock; if ('onHit' in m.fd) o.onHit = m.fd.onHit; }
  if (m.type === 'reflect' || m.type === 'brake' || m.type === 'shot') { if (!m.fd || !('onBlock' in m.fd)) o.onBlock = m.type === 'shot' ? o.onBlock : null; }
  return o;
}

// chords the system keeps for itself (a move can only use them if it is the universal one)
const RESERVED = { 'A+B': 'Dash', 'B+C': 'Throw', 'A+B+C': 'Roman Cancel', 'A+D': 'Burst' };
const IS_UNI = new Set(['throw', 'backThrow', 'airThrow', 'airBackThrow', 'dust', 'sweep', 'airDust', 'shield', 'shieldCounter']);
// a character's mistakes: commands that don't parse, two moves on one command, chords the system uses,
// follow-ups and chains that point nowhere, moves that can never be done
export function validate(key, d) {
  const errors = [], warnings = [];
  let C;
  try { C = compileChar(key, d); } catch (e) { return { errors: [String(e.message || e)], warnings }; }
  const seen = new Map(), parents = {};
  for (const m of C.list) for (const f of [].concat(m.follow || [])) (parents[f] = parents[f] || []).push(m.id);
  for (const m of C.list) {
    for (const c of m.cmds) {
      const btns = c.btns.slice().sort().join('+');
      if (RESERVED[btns] && !IS_UNI.has(m.id) && !c.motion && m.only !== 'follow' && !(m.altForm && m.kind === 'throw' && RESERVED[btns] === 'Throw') && !(m.fromDash && RESERVED[btns] === 'Dash')) errors.push(`${m.id}: ${c.raw} is the ${RESERVED[btns]} command`);
      // follow-ups only clash with follow-ups of the same move
      const ctx = m.only === 'follow' ? (parents[m.id] || []).sort().join(',') : m.only || '';
      const sig = [c.air, c.prox, c.dir, c.motion && c.motion.name, btns, c.hold, c.rel, ctx, m.stance || '', m.awake ? 'awake' : '', m.lowHp || '', m.form || '', m.wallOnly ? 'wall' : '', m.altForm ? 'alt' : '', m.mode || '', [].concat(m.airAfter || []).join(','), m.repOf || '', m.needFam ? 'fam' : ''].join('|');   // (repOf: one rival's copy; needFam: with the familiar out)
      if (seen.has(sig) && seen.get(sig) !== m.id) errors.push(`${m.id} and ${seen.get(sig)} share the command ${c.raw}`);
      seen.set(sig, m.id);
      if (c.btns.some(b => !'ABCDE'.includes(b))) errors.push(`${m.id}: ${c.raw} uses a button that doesn't exist`);
    }
    for (const f of (m.follow === true ? [] : [].concat(m.follow || []))) if (!C.moves[f]) errors.push(`${m.id}: follow-up ${f} doesn't exist`);
    if (Array.isArray(m.cancel.chain)) for (const f of m.cancel.chain) if (!C.moves[f]) errors.push(`${m.id}: chains into ${f}, which doesn't exist`);
    if (m.only === 'follow' && !C.list.some(x => [].concat(x.follow || []).includes(m.id))) errors.push(`${m.id} is a follow-up that nothing leads to`);
    for (const k of [].concat(m.karaInto || [])) { if (!C.moves[k]) errors.push(`${m.id}: kara into ${k}, which doesn't exist`); else if (!C.moves[k].special && C.moves[k].type !== 'grab') errors.push(`${m.id}: kara into ${k}, which isn't a special`); }
    if (m.karaInto && !m.kara) errors.push(`${m.id}: karaInto without a kara window`);
    if (m.fallback && !C.moves[m.fallback]) errors.push(`${m.id}: fallback ${m.fallback} doesn't exist`);
    if (m.type === 'summon' && !(C.beasts && C.beasts[m.beast])) errors.push(`${m.id}: summons ${m.beast}, which isn't in beasts`);
    for (const g of m.group || []) if (!(C.beasts && C.beasts[g.beast])) errors.push(`${m.id}: calls ${g.beast}, which isn't in beasts`);
    for (const k of ['sp', 'su']) if (Array.isArray(m.cancel[k])) for (const f of m.cancel[k]) if (!C.moves[f]) errors.push(`${m.id}: cancels into ${f}, which doesn't exist`);
    if (m.charge && !m.cmds.some(c => c.motion && c.motion.type === 'charge')) warnings.push(`${m.id}: charge frames on a move with no charge command`);
    if (m.ultimate && m.cost !== 100) warnings.push(`${m.id}: an ultimate that doesn't cost 100`);
    // installs with their own move table (type 'form'), cooldowns and Streaks (game.js "cooldowns, streaks, installs")
    if (m.form && !C.list.some(x => x.type === 'form' && x.formStart && x.formStart.kind === m.form)) errors.push(`${m.id}: belongs to install ${m.form}, which no move starts`);
    if (m.type === 'form' && !(m.formStart && m.formStart.kind && m.formStart.dur > 0)) errors.push(`${m.id}: a form install needs formStart { kind, dur }`);
    if (m.formEnd && !m.form) errors.push(`${m.id}: formEnd on a move outside an install`);
    if (m.streak && !(d.streak && d.resource)) errors.push(`${m.id}: a Streak needs the character's streak limits and resource`);
    if (m.cool != null && !(m.cool > 0)) errors.push(`${m.id}: cool must be a positive number of frames`);
    if (m.type === 'form') for (const f of m.formStart.off || []) if (!C.moves[f]) errors.push(`${m.id}: replaces ${f}, which doesn't exist`);
    // the cyber bruiser (game.js "the cyber bruiser"): empowered moves, sub-moves (a leap's wave), absorb, the meteor
    if (m.empower && !(C.moves[m.empower] && C.moves[m.empower].empUse)) errors.push(`${m.id}: empower ${m.empower} must exist and have empUse`);
    if (m.wave && !(C.moves[m.wave] && C.moves[m.wave].sub)) errors.push(`${m.id}: wave ${m.wave} must exist and be a sub-move`);
    if (m.coolAt && !m.cool) errors.push(`${m.id}: coolAt without a cooldown`);
    if (m.type === 'absorb' && !(m.absorb && m.holdAc)) errors.push(`${m.id}: an absorb stance needs absorb {} and holdAc`);
    if (m.type === 'meteor' && !(m.meteor && Array.isArray(m.meteor.zones) && m.meteor.zones.length)) errors.push(`${m.id}: a meteor needs meteor.zones`);
    if (m.hold && m.hold.cancel && m.hold.cancel.btn === m.hold.btn) errors.push(`${m.id}: hold.cancel can't be the held button`);
    // the trap zoner (game.js "the trap zoner"): energy modes, the Excitement install, traps, bursts, beams, leaps
    if (m.mode && !(d.modes && (d.modes.list || ['rapid', 'heavy']).includes(m.mode))) errors.push(`${m.id}: mode ${m.mode} isn't one of the character's modes`);
    if (m.modeSet && !d.modes) errors.push(`${m.id}: modeSet on a character without modes`);
    if (m.type === 'emode' && !d.modes) errors.push(`${m.id}: a mode switch on a character without modes`);
    if (m.xcNeed && !d.excite) errors.push(`${m.id}: xcNeed on a character without the Excitement gauge`);
    if (m.blast && !(m.blast.r > 0)) errors.push(`${m.id}: a burst needs a radius (blast.r)`);
    if (m.bounce && !m.blast) errors.push(`${m.id}: a bouncing shot needs a burst (blast) for its last bounce`);
    if (m.beam && m.type !== 'shot') errors.push(`${m.id}: a beam is a shot (type 'shot')`);
    if (m.places && m.type !== 'summon') errors.push(`${m.id}: places on a move that isn't a summon`);
    if (m.hopOut && !Array.isArray(m.hopOut.v)) errors.push(`${m.id}: hopOut needs v: [vx, vy]`);
    // the night gardener (game.js "the night gardener"): Blight, moths, owls, passages, sigils
    if ((m.blightApply || m.blightScene) && !d.blight) errors.push(`${m.id}: Blight on a character without the blight settings`);
    if (m.anchor && !(d.anchors && C.beasts && C.beasts[d.anchors.beast])) errors.push(`${m.id}: anchor on a character without anchors (and their creature)`);
    if (m.anchor && m.type !== 'shot') errors.push(`${m.id}: only a shot leaves a moth (anchor)`);
    if (m.at === 'anchor' && !d.anchors) errors.push(`${m.id}: at 'anchor' on a character without anchors`);
    if (m.at === 'sigil' && !m.sigil) errors.push(`${m.id}: at 'sigil' needs sigil: { min, max, y }`);
    if (m.type === 'tele' && !d.anchors) errors.push(`${m.id}: a passage (type 'tele') needs anchors`);
    if (m.tapHold && !(m.tapHold.at > 0 && m.tapHold.at < m.stF && m.tapHold.set)) errors.push(`${m.id}: tapHold needs at (a start-up frame) and set`);
    if (m.sub && m.cmds.length) errors.push(`${m.id}: a sub-move is never pressed (no cmd)`);
    if (!m.cmds.length && !m.sub) errors.push(`${m.id} has no command`);
    if (m.cost < 0 || m.cost > 100) errors.push(`${m.id}: cost ${m.cost} is outside 0-100`);
    if (m.stF < 1) errors.push(`${m.id}: startup must be at least 1 frame`);
    if ((m.type || 'hit') === 'hit' && m.kind !== 'shield' && !m.dmg) warnings.push(`${m.id} does no damage`);
  }
  for (const b of Object.values(C.beasts || {})) {
    if (!b.box) errors.push(`beast ${b.key}: no hitbox (box)`);
    if (b.path === 'trap' && !(b.arm > 0 && b.life > 0)) errors.push(`beast ${b.key}: a trap needs arm and life (frames)`);
    if (b.stock && !(d.resource && d.resource.trap)) errors.push(`beast ${b.key}: a stock trap needs a trap resource`);
    if (!b.m.dmg && b.path !== 'none' && b.path !== 'anchor' && !b.waves) warnings.push(`beast ${b.key} does no damage`);
    if (b.path === 'anchor' && !(b.free && b.hp === 0)) errors.push(`beast ${b.key}: an anchor is free (not a projectile) and can't be hit (hp 0)`);
  }
  return { errors, warnings, C };
}
