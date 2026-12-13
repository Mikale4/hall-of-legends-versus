/* ============================================================================
   exodus.js -- Exodus, the Patient Revolution: the owner's seventh fighter
   (spec VIOLET_SOVEREIGN; an original character: the name, the look and the
   move names marked below are ours, the gameplay is the spec's). A dual-form
   stance fighter. In his own body (the Cantor Form) he is a tall mech monk with
   a ringed staff: beads of light on a stock (Rosary Volley), a wall of light
   that stops shots (Sanctum Wall), a sphere that sinks into the floor as a
   heavy field (Sinking Mandala). With 22E he becomes the Colossus: two giant
   arms unfold from the reliquary on his back, and he smites through anything,
   braces behind them and throws people into the floor, while a gauge drains.
   docs/characters/exodus.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's damage percentages are in these
   numbers (Cantor 95%, Colossus 120% of an average fighter's value); nothing
   multiplies them again. Values the spec doesn't give are untuned starting
   values (no balance changes until the owner's group has played the roster).

   Data keys this fighter uses (game.js "the dual-form stance fighter"):
     altForm             the Colossus: its look, stance, size, movement, reach look, guard pose and gauge
     altForm: true       a move of the Colossus's table (a move without it is the Cantor's)
     anyForm: true       a move of both tables
     type 'xform'        22E: change form (tc on a move: it can be transform-cancelled; tcF the cancel's frames)
     type 'dom'          Perpetual Dominion; dom: { add, domT }; domK: a move stronger while it lasts
     type 'bar'          Sanctum Wall (bar: { at, hp, dur, h, ex })
     type 'field'        Sinking Mandala and Event Horizon (field: {...}: game.js fieldOut); projectiles under the rule
     stream              a held volley (Rosary Volley held: a bead a stock while the button stays down)
     pierce              a strike that goes through a decoy to the fighter (Smite)
     cgCost              Colossus gauge spent (Brace's Advance); cg: gauge a hit gives (by class otherwise)
     followMax, fneedSelf  a follow-up into itself n times; a follow-up's own need (Advance needs no absorb)
     formStart kind 'req'  Requiem (the proximity aura ultimate); 'void' The Infinite Void
   ========================================================================== */

const VIO = 0xb27aff, VIO_L = 0xe8d4ff, VIO_D = 0x3a1a66;
const NOFD = { fd: { onBlock: null, onHit: null } };
const C = { altForm: true };                      // a Colossus move
const SMITE = ['smite1', 'smite2', 'smite3', 'smite4', 'smiteB', 'smiteC', 'smiteEX'];

// Rosary Volley (spec S01: Void Accelerator; renamed): beads of light off the staff's loop, a stock a bead. Held, it keeps
// firing (a bead a stock every 6 frames, up to 8 more: 48 frames held, the sequence's longest [P]) until it's let go or the
// stocks run out. One volley is one
// projectile move (the projectile rule)
const BEAD = { type: 'shot', proj: 'orb', size: 0.5, speed: 15, life: 0.9, lv: 1, oyAt: 1.45, push: 0.1, hitstop: 4, tc: 'hit', cancel: { chain: false, sp: false, su: true },
  stream: { gap: 6, max: 8 }, wind: 'palmsTogether', pose: 'exVolley', ai: ['zoning', 'poke'] };
// Sanctum Wall (spec S02: Void Barrier; renamed): A near, B mid, C far
const WALL = { type: 'bar', st: 12, ac: 2, rc: 16, cool: 240, coolKey: 'bar', coolAt: 'commit', cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'cast', pose: 'exWall', ai: ['setup'] };
// Sinking Mandala (spec S03 / NS05: Ravenous Vortex; renamed): A near, B mid, C far; a shared cooldown in both forms
const FIELD = { kind: 'mandala', fly: 14, dur: 150, r: 1.0, tick: 30, gnd: 0.8, air: 1.35, drift: 0.4, noAir: true };
const MAND = { type: 'field', lv: 1, dmg: 8, hitstun: 14, chip: 0.2, push: 0.05, noCH: true, cool: 210, coolKey: 'mand', coolAt: 'commit', st: 14, ac: 2, rc: 18,
  cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'cast', pose: 'exLob', ai: ['setup', 'zoning'] };
// Void Ascension (spec S04): a column of violet light rising in front of him (area: the column is the hitbox)
const ASC = { lv: 3, area: true, tc: 'hit', cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'crouch', pose: 'exRise', fx: 'exColumn', ai: ['antiair', 'launcher'] };
// Smite (spec NS01-NS03: Pummel; renamed): a giant fist and a violet wave beyond it (the fist slides out along a ghost of
// the arm: stretch; contact is the wave). Through a Sanctum Wall or a decoy (pierce), wears down creatures in its path
// (onAir float: a Smite on a rival in the air holds them at fist height instead of the usual float up, so the chain of
// four connects after a launcher: spec 37, 5B > c.C > E > E > E > E [P])
const SM = { ...C, kind: 'special', lv: 3, pierce: true, domK: 1.2, yLo: 0.5, yHi: 2.1, push: 0.35, fx: 'exSmite', onAir: { float: 2.2 }, cancel: { chain: false, sp: true, su: true }, ai: ['poke', 'combo'] };
// the Colossus's giant arms
const GA = (s) => ({ ...C, ...s });

export const EXODUS = {
  name: 'Exodus', title: 'The Patient Revolution', role: 'Stance', hue: '#9a6ae8', look: 'exodus', stance: 'cantor',
  hp: 1100, defMod: 1, atk: 100, def: 40, reach: 1.2,
  archetype: 'Dual-form stance fighter: a monk who zones with beads, walls and gravity, and a giant who breaks guards while his gauge lasts',
  strengths: 'Two complete move sets, a wall that stops shots, gravity fields that slow and pin, huge reach and damage as the Colossus, armour on transforming, a proximity ultimate',
  weaknesses: 'The Colossus runs out; slow, big and easy to hit; few fast moves as the monk; Brace and the transformation lose to throws; demanding to manage',
  quote: 'Patience is a door. I am only holding it open.',
  intro: 'exodusIntro', wins: ['exodusSolemn', 'exodusPeople', 'exodusRise'], winForm: { req: 'exodusRequiem' },   // spec section 42 (game.js SHOW)
  finShow: { endAll: 'exodusRequiem' },
  bio: 'Built to sing in a cathedral that no longer exists, he spent a century listening to his people being told to wait. He stopped waiting. He still prefers to talk first.',
  ai: { style: 'zone' },
  formName: 'Cantor',
  size: { h: 1.06, w: 1.0 },
  // spec 19: the void stocks (here Rosary beads): 12, one back every 20 frames after 30 frames without spending [P];
  // in the Colossus they come back at half speed [P] and can't be used
  resource: { name: 'Beads', max: 12, start: 12, regen: 20, pause: 30, pips: true, col: 'violet', altRegen: 0.5 },
  // the HUD's lamps (spec 46: barrier and vortex indicators)
  lamps: [{ key: 'bar', name: 'Sanctum Wall', s: 'SW' }, { key: 'mand', name: 'Sinking Mandala', s: 'SM' }],
  // spec 7: health 110%; Cantor walk 95%, back 90%, dash 95%, backdash 90%, air dash both ways, double jump, super jump
  move: { walk: 3.135, back: 2.34, dash: 'run', runV: 6.65, dashV: 11.4, backdash: 'hop', bdK: 0.9, jump: 9.6, jumpX: 3.1, grav: 24, jumps: 2, airdash: 1, airBack: true,
    superJump: true, gait: 'walk', step: 0.95 },
  guardPose: 'exGuard',
  stretchLook: { col: 0x4b2a7e, metal: 0.2, rough: 0.6, thick: 0.7, bands: 2, band: 0xd8ae48, glow: VIO },
  // the Colossus Form (spec 8-13): 250 cm, the same health, armour 12% of his health, Colossus walk 105%, back 75%, no air
  // dash, no double jump, a super jump; the gauge (spec 9): 100, starts at 50; 22E needs 40, costs 5, drains 10 a second;
  // a manual return keeps it (60 frames before he can change again); at zero the form ends as soon as he's free
  altForm: {
    name: 'Colossus', look: 'exodusC', stance: 'colossus', size: { h: 1.32, w: 1.45 }, guardPose: 'guardUp',
    move: { walk: 3.465, back: 1.95, dash: 'run', runV: 6.3, dashV: 10.5, backdash: 'hop', bdK: 0.8, jump: 9.0, jumpX: 2.8, grav: 26, jumps: 1, airdash: 0, superJump: true,
      heavy: true, gait: 'stomp', step: 1.35, pre: 5 },
    stretchLook: { col: 0x5a2a9a, metal: 0.2, rough: 0.55, thick: 0.75, bands: 3, band: 0xd8ae48, glow: VIO },
    armor: 0.12,
    gauge: { max: 100, start: 50, min: 40, cost: 5, drain: 10, passive: 3, armorAfter: 300, armorGain: 30, lock: 60, outRc: 20, tcMax: 1, domK: 0.5,
      hit: { light: 2, medium: 4, heavy: 6, special: 5 }, barrier: 3, shield: 8 },
  },
  techniques: [
    { name: 'Two forms', cmd: '22E', desc: 'Cantor (his own body) and Colossus (the giant arms). Health, Tension, Burst, the combo, his stocks, cooldowns and what he has placed are shared; each form has its own moves and movement' },
    { name: 'Colossus gauge', cmd: '', desc: 'Fills in Cantor (hits, Shields, the wall stopping shots, the Mandala catching them, 3 a second on its own). 22E needs 40 and costs 5; it drains 10 a second in Colossus. 22E again goes back and keeps what is left (1 s before he can change again). At zero the Colossus ends as soon as he is free' },
    { name: 'Armour', cmd: '', desc: 'Entering the Colossus: 12% of his health as temporary armour (violet on the health bar, spent first, not hit armour). Full again only after 5 s in Cantor or 30 new gauge; changing straight back gets back only what was left' },
    { name: 'Transform cancel', cmd: '22E', desc: 'Cantor c.C, f.C, 2C, 3C, 6C (on hit), Void Compression, Void Ascension and Rosary Volley (on hit) into the Colossus; Colossus Smite 1 and 2, 5B, c.C and 2E into Cantor. The rival stays in hitstun while he changes. Once a combo' },
    { name: 'Rosary beads', cmd: '', desc: 'The twelve violet pips: Void Pulse one, Rosary Volley 3/5/7, held more, Void Compression six. One back every 20 frames; half as fast in the Colossus, where they can’t be used' },
    { name: 'Smite chain', cmd: 'E, E, E, E', desc: 'Colossus: right, left, advancing, heavy. Goes through a Sanctum Wall or a decoy. The first two cancel into specials' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Void Compression as a sphere of ink (85%)
  replica: { name: 'Compressed Tide', src: 'comp', cat: 'projectile',
    move: { type: 'shot', proj: 'psRep', size: 2.0, speed: 7.5, life: 1.6, st: 22, ac: 2, rc: 30, dmg: 80, lv: 4, oyAt: 1.3, dur: 3, wallDmg: 20,
      onHit: { launch: [6, 4.5], wb: true, state: 'reel' }, ai: ['zoning', 'ender'] },
    ex: { st: 18, dmg: 84, speed: 8.5 },
    desc: 'His Void Compression rewritten: a big slow sphere that bounces them off a wall (80). EX: quicker, faster (84)' },
  moves: {
    /* ================================================== CANTOR (spec 14-20) == */
    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Mechanical Jab', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 21, reach: 0.95, yLo: 0.9, yHi: 1.95, rapid: 2, hipsIn: 0.4, pose: 'swiftFist', by: 'armL', ai: ['poke'] },
    '5B': { name: 'Disciplined Kick', cmd: '5B', st: 7, ac: 3, rc: 13, dmg: 34, reach: 1.3, yLo: 0.5, yHi: 1.4, wind: 'kickWind', hipsIn: 0.54, pose: 'checkKick', by: 'legL', ai: ['poke', 'combo'] },
    cC: { name: 'Ascending Wisdom', cmd: 'c.5C', st: 9, ac: 4, rc: 16, dmg: 53, lv: 3, reach: 1.05, yLo: 0.3, yHi: 2.6, blockstun: 22, onHit: { launch: [0.8, 7], state: 'lift' }, tc: true,
      cancel: { jc: 'hit' }, area: true, wind: 'crouch', pose: 'exArc', fx: 'exArc', ai: ['combo', 'antiair'],
      desc: 'The staff swung up through a violet arc: lifts them a little, plus on block. Jump-cancels on hit; transform-cancels' },
    fC: { name: 'Distant Authority', cmd: 'f.5C', st: 12, ac: 4, rc: 22, dmg: 51, lv: 3, reach: 1.95, yLo: 0.8, yHi: 1.7, bigCH: true, tc: true, area: true,
      wind: 'exDraw', pose: 'exReach', fx: 'exLine', ai: ['poke'], desc: 'A long line of violet energy off the staff. Big counter hit; slow to recover if it misses' },
    pulse: { name: 'Void Pulse', cmd: '5E', kind: 'command', type: 'shot', proj: 'orb', size: 0.7, res: { cost: 1 }, st: 10, ac: 2, rc: 16, dmg: 24, lv: 1, speed: 13, life: 1.4, oyAt: 1.4,
      cancel: { sp: true, su: true }, wind: 'palmsTogether', pose: 'cast', ai: ['zoning', 'poke'], desc: 'A small violet sphere, quick and far. One bead' },
    dust: { name: 'Judgment', cmd: '6E', kind: 'dust', prio: 60, st: 22, ac: 4, rc: 24, dmg: 57, lv: 3, guard: 'high', reach: 1.3, yLo: 0.4, yHi: 2.6,
      hold: { btn: 'E', max: 26, lv2: 26 }, onCharged: { dmg: 76, st: 30, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'axeUp', pose: 'axeDown', by: 'baton', fx: 'exSlam', ai: ['mixup'],
      desc: 'His Dust: the staff brought down overhead. Hold E: Charged Judgment, it launches and he follows them up' },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Lowered Palm', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 19, reach: 0.95, yLo: 0.3, yHi: 1.3, rapid: 2, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '2B': { name: 'Low Decree', cmd: '2B', st: 6, ac: 3, rc: 12, dmg: 30, guard: 'low', reach: 1.2, yHi: 0.5, hipsIn: 0.5, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2C': { name: 'Ascending Void', cmd: '2C', st: 9, ac: 5, rc: 24, dmg: 51, lv: 3, reach: 1.1, yLo: 0.3, yHi: 3.0, onHit: { launch: [0.6, 10.5], state: 'launch' }, tc: 'hit', cancel: { jc: 'hit' },
      area: true, wind: 'crouch', pose: 'exArc', fx: 'exArcBig', ai: ['launcher', 'antiair'], desc: 'A big upward arc: launches; an anti-air. Jump-cancels and transform-cancels on hit' },
    sweep: { name: 'Fallen Kingdom', cmd: '2E', kind: 'dust', st: 12, ac: 4, rc: 22, dmg: 53, lv: 3, guard: 'low', reach: 1.7, yHi: 0.6, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: ['mandA', 'mandB', 'mandC', 'mandEX', 'barA', 'barB', 'barC', 'barEX'], su: true }, wind: 'crouch', hipsIn: 0.85, pose: 'reapSweep', by: 'legR', ai: ['ender', 'poke'] },
    '3B': { name: 'Advancing Discipline', cmd: '3B', st: 10, ac: 5, rc: 18, dmg: 34, guard: 'low', reach: 1.4, yHi: 0.5, lunge: 1.2, lowProfile: [4, 15], cancel: { sp: true, su: true, hitOnly: true },
      hipsIn: 0.8, pose: 'lowPierce', by: 'legR', ai: ['approach', 'poke'], desc: 'A sliding low that moves in under high attacks; punishable' },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Skyward Rejection', cmd: '6A', st: 10, ac: 4, rc: 18, dmg: 40, lv: 2, reach: 1.0, yLo: 0.9, yHi: 3.0, inv: { upper: [4, 14] }, onHit: { launch: [1.2, 6.5], state: 'lift' },
      wind: 'crouch', hipsIn: 0.65, pose: 'ascPalm', by: 'armL', ai: ['antiair'] },
    '6B': { name: 'Pilgrim’s Step', cmd: '6B', st: 12, ac: 3, rc: 15, dmg: 38, reach: 0.95, yLo: 0.6, yHi: 1.6, lunge: 0.9, cancel: { chain: ['cC', 'fC'], sp: true, su: true },
      wind: 'crouch', hipsIn: 0.62, pose: 'kneeUp', by: 'legR', ai: ['approach'] },
    '6C': { name: 'Sovereign’s Reach', cmd: '6C', st: 18, ac: 5, rc: 28, dmg: 72, lv: 4, reach: 2.0, yLo: 0.7, yHi: 1.8, lunge: 1.2, bigCH: true, chainIn: false, tc: 'hit', area: true, wallDmg: 16,
      onHit: { launch: [5, 3], state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'exDraw', pose: 'exReach', fx: 'exLineBig', shake: 0.15, ai: ['poke'],
      desc: 'He steps in behind a long energy strike: carries them. Big counter hit, long recovery; transform-cancels on hit' },
    '4B': { name: 'Measured Retreat', cmd: '4B', st: 9, ac: 3, rc: 14, dmg: 30, reach: 1.15, yLo: 0.5, yHi: 1.5, lunge: -0.6, hipsIn: 0.5, pose: 'retreatKick', by: 'legR', ai: ['poke'] },
    '4C': { name: 'Final Decree', cmd: '4C', st: 22, ac: 4, rc: 30, dmg: 95, lv: 4, reach: 1.35, yLo: 0.4, yHi: 2.4, hitstop: 15, wallDmg: 24, bigCH: true, chainIn: false,
      onCH: { launch: [6, 4], wb: true, state: 'reel' }, cancel: { chain: false, sp: false, su: true }, wind: 'axeUp', pose: 'axeDown', by: 'baton', fx: 'exSlam', shake: 0.25, ai: ['poke'],
      desc: 'Slow, heavy: the staff brought down with everything. A counter hit bounces them off a wall' },
    // (launch [1.0, 9] [P]: close and high, so the jump-cancelled j.A > j.B > j.C and the double jump of spec 36's
    // extended aerial combo stay in reach)
    '3C': { name: 'Gravitational Rise', cmd: '3C', st: 12, ac: 5, rc: 22, dmg: 53, lv: 3, reach: 1.25, yLo: 0.2, yHi: 2.6, area: true, tc: 'hit', onHit: { launch: [1.0, 9], state: 'launch' },
      cancel: { sp: true, su: true, jc: 'hit' }, wind: 'crouch', pose: 'exRise', fx: 'exArc', ai: ['launcher', 'antiair'], desc: 'Gravity turned upward: launches them forward. Transform-cancels on hit' },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Airborne Palm', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 21, reach: 1.0, yLo: -0.3, yHi: 1.6, rapid: 2, cancel: { jc: 'hit' }, hipsIn: 0.9, pose: 'airJab', by: 'armL' },
    jB: { name: 'Floating Kick', cmd: 'j.B', st: 7, ac: 4, rc: 11, dmg: 30, reach: 1.1, yLo: -0.6, yHi: 1.0, cancel: { jc: 'hit' }, hipsIn: 0.55, pose: 'airRound', by: 'legR' },
    // (jump-cancels on hit: spec 36's extended aerial, j.A > j.B > j.C > double jump > j.B > j.C > j.2C)
    jC: { name: 'Descending Authority', cmd: 'j.C', st: 10, ac: 4, rc: 15, dmg: 49, lv: 3, reach: 1.15, yLo: -1.0, yHi: 1.2, blockstun: 20, area: true, cancel: { jc: 'hit' }, pose: 'exAirDown', fx: 'exArcDown' },
    j2C: { name: 'Falling Decree', cmd: 'j.2C', st: 10, ac: 6, rc: 8, dmg: 50, lv: 3, guard: 'high', reach: 0.95, yLo: -1.3, yHi: 0.8, diving: true, dive: [0.6, -11], airOnce: true, landRc: 22,
      area: true, onHit: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, pose: 'exAirDown', fx: 'exArcDown', ai: ['ender'],
      desc: 'Straight down behind the staff: an overhead; they bounce. Once a jump, a long landing on a miss' },
    j6C: { name: 'Aerial Rejection', cmd: 'j.6C', st: 11, ac: 4, rc: 15, dmg: 50, lv: 3, reach: 1.3, yLo: -0.5, yHi: 1.3, wallDmg: 14, area: true, onHit: { launch: [6, 3], wb: true, state: 'reel' },
      cancel: { sp: true }, pose: 'exReach', fx: 'exLine', ai: ['ender'] },
    jPulse: { name: 'Airborne Void Pulse', cmd: 'j.E', kind: 'command', type: 'shot', proj: 'orb', size: 0.7, res: { cost: 1 }, airMax: 2, ang: 35, st: 9, ac: 2, rc: 12, dmg: 24, lv: 1, speed: 13, life: 1.2,
      float: 0.5, landRc: 6, pose: 'cast', ai: ['zoning'], desc: 'Down at an angle; his fall slows a little. Twice a jump, a bead each' },

    /* ------------------------------------------------------------ throws -- */
    throw: { name: 'Expulsion', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 78, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [7.5, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Reversal of Order', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 78, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Gravitational Fall', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 74, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'hard', launch: [1.5, -10] } },
    shieldCounter: { name: 'Palm of Release', cmd: 'D', kind: 'special', only: 'shield', st: 6, ac: 4, rc: 20, dmg: 48, lv: 3, inv: 8, reach: 1.2, wind: 'charge', pose: 'palmUp', by: 'armL',
      onHit: { launch: [3, 6.5], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' } },

    /* ------------------------------------------------- Cantor specials (20) -- */
    volA: { name: 'Rosary Volley (3)', cmd: '236A', ...BEAD, res: { cost: 3 }, n: 3, gap: 0.05, holdAc: { max: 57, rcK: 0 }, st: 12, ac: 9, rc: 14, dmg: 11, hitstun: 16,
      desc: 'Three beads of light off the staff: quick, a combo ender. Hold A: it keeps firing, a bead a bead, until you let go. Three beads' },
    volB: { name: 'Rosary Volley (5)', cmd: '236B', ...BEAD, res: { cost: 5 }, n: 5, gap: 0.05, holdAc: { max: 63, rcK: 0 }, st: 15, ac: 15, rc: 18, dmg: 10, hitstun: 16, desc: 'Five beads. Hold B to keep firing' },
    volC: { name: 'Rosary Volley (7)', cmd: '236C', ...BEAD, res: { cost: 7 }, n: 7, gap: 0.05, holdAc: { max: 69, rcK: 0 }, st: 18, ac: 21, rc: 24, dmg: 9, hitstun: 18, blockstun: 16,
      desc: 'Seven beads: block pressure; a long recovery. Hold C to keep firing' },
    barA: { name: 'Sanctum Wall (near)', cmd: '214A', ...WALL, bar: { at: [1.3], hp: 150, dur: 180, h: 2.6 },
      desc: 'A wall of violet panels close in front: the rival’s shots stop at it (it wears down by their damage), his go through, and bodies, strikes and throws pass. 3 s, or until worn through. One at a time; 4 s cooldown' },
    barB: { name: 'Sanctum Wall', cmd: '214B', ...WALL, bar: { at: [2.4], hp: 150, dur: 180, h: 2.6 }, desc: 'Mid-screen' },
    barC: { name: 'Sanctum Wall (far)', cmd: '214C', ...WALL, bar: { at: [3.6], hp: 150, dur: 180, h: 2.6 }, desc: 'Far' },
    mandA: { name: 'Sinking Mandala (near)', cmd: '22A', ...MAND, cg: 8, field: { ...FIELD, at: [1.4] },
      desc: 'A sphere that sinks into the floor as a slow-turning field: inside it they walk 20% slower, fall harder, steer less and can’t double jump or air dash; a small hit every half second. 2.5 s. 3.5 s cooldown, shared by both forms' },
    mandB: { name: 'Sinking Mandala', cmd: '22B', ...MAND, cg: 8, field: { ...FIELD, at: [2.4] }, desc: 'Mid-screen' },
    mandC: { name: 'Sinking Mandala (far)', cmd: '22C', ...MAND, cg: 8, field: { ...FIELD, at: [3.4] }, desc: 'Far' },
    ascA: { name: 'Void Ascension (light)', cmd: '623A', ...ASC, st: 5, ac: 6, rc: 16, dmg: 57, reach: 0.95, yLo: 0.2, yHi: 2.6, inv: { upper: [3, 9] }, onHit: { launch: [1, 7], state: 'lift' },
      desc: 'A small column of violet light in front of him: fast. The upper body is protected at first. Transform-cancels on hit' },
    ascB: { name: 'Void Ascension', cmd: '623B', ...ASC, st: 7, ac: 8, rc: 20, dmg: 66, reach: 1.15, yLo: 0.2, yHi: 3.0, inv: { upper: [3, 12] }, onHit: { launch: [1.2, 10], state: 'launch' }, fx: 'exColumnBig',
      desc: 'A bigger column: launches. Jump-cancels on hit' },
    ascC: { name: 'Void Ascension (heavy)', cmd: '623C', ...ASC, st: 10, ac: 14, rc: 30, hits: 3, carry: true, dmg: 33, reach: 1.6, yLo: 0.2, yHi: 3.2, inv: { upper: [4, 14] },
      onHit: { launch: [2.4, 10.5], state: 'launch' }, fx: 'exColumnFwd', desc: 'Forward and up, three hits: high damage, a long recovery' },
    disp: { name: 'Gravitational Displacement', cmd: '421A', type: 'move', st: 3, ac: 12, rc: 14, glide: { dx: -2.0, from: 6, to: 15 }, inv: { proj: [1, 12] },
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'exDrift', fx: 'exDrift', ai: ['retreat'],
      desc: 'Held a moment in bent light (shots pass through him; strikes don’t), then a fixed slide backward. No hitbox' },
    adv: { name: 'Gravitational Advance', cmd: '421B', type: 'move', st: 4, ac: 14, rc: 12, glide: { dx: 2.6, from: 4, to: 17 }, ghostW: [4, 17],
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'exDrift', fx: 'exDrift', ai: ['approach'],
      desc: 'A glide forward through the distortion: passes behind a rival close by. Not invulnerable; nothing out of it until it ends' },
    comp: { name: 'Void Compression', cmd: '41236C', type: 'shot', proj: 'orb', size: 2.4, res: { cost: 6 }, st: 22, ac: 2, rc: 30, dmg: 95, lv: 4, speed: 7.5, life: 1.6, oyAt: 1.3, dur: 3,
      wallDmg: 24, onHit: { launch: [6, 4.5], wb: true, state: 'reel' }, tc: 'hit', cancel: { chain: false, sp: false, su: true }, wind: 'orbGather', pose: 'orbPush', ai: ['zoning', 'ender'],
      desc: 'A big sphere squeezed between his hands and pushed out: slow, hard to put out, bounces them off a wall. A long recovery. Six beads' },

    /* --------------------------------------------- Cantor EX (spec 29) -- */
    // (hitstun 40 [P]: 'high hitstun', spec 26; spec 36's projectile extension dashes in for c.C after it)
    volEX: { name: 'Void Tempest', cmd: '236A+C', kind: 'ex', fallback: 'volA', type: 'shot', proj: 'orb', size: 0.75, n: 9, gap: 0.035, st: 12, ac: 18, rc: 22, dmg: 13, lv: 2, speed: 16, life: 1.0,
      oyAt: 1.4, dur: 2, hitstun: 40, push: 0.25, tc: 'hit', cg: 4, cancel: { chain: false, sp: false, su: true }, wind: 'palmsTogether', pose: 'exVolley', ai: ['combo', 'zoning'],
      desc: 'Nine fast, sturdy beads in a broad stream: more hitstun, carries them. No beads needed; some gauge' },
    barEX: { name: 'Absolute Barrier', cmd: '214A+C', kind: 'ex', fallback: 'barB', ...WALL, st: 6, coolFree: true, bar: { at: [2.0], hp: 250, dur: 300, h: 2.9, ex: true },
      desc: 'Faster, sturdier (250) and longer (5 s); replaces the wall up. Works through the cooldown (and starts it again)' },
    mandEX: { name: 'Gravitational Collapse', cmd: '22A+C', kind: 'ex', fallback: 'mandB', anyForm: true, ...MAND, coolFree: true, dmg: 12, hitstun: 22, cg: 8,
      field: { ...FIELD, at: [2.0], r: 1.4, dur: 210, tick: 24, air: 1.6, drift: 0.2 }, desc: 'Both forms: a bigger field, stronger gravity, more hitstun, longer. Works through the cooldown' },
    ascEX: { name: 'Void Eruption', cmd: '623A+C', kind: 'ex', fallback: 'ascA', ...ASC, st: 5, ac: 16, rc: 32, hits: 4, carry: true, dmg: 30, reach: 1.25, yLo: 0, yHi: 3.4, inv: 9,
      onHit: { launch: [1.2, 11], state: 'launch' }, fx: 'exColumnBig', ai: ['reversal', 'antiair'], desc: 'Invulnerable as it starts, four hits rising: his reversal. Very punishable' },
    phase: { name: 'Phase Transition', cmd: '421A+C', kind: 'ex', fallback: 'adv', type: 'move', st: 2, ac: 12, rc: 14, glide: { dx: 3.2, from: 2, to: 13 }, ghostW: [2, 13], inv: { strike: [1, 12], throw: [1, 12], proj: [1, 12] },
      cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'crouch', pose: 'exDrift', fx: 'exPhase', ai: ['approach', 'retreat'],
      desc: 'Gone and back on the other side of them, invulnerable through it; punishable if they wait' },

    /* --------------------------------------------- Cantor supers (spec 30) -- */
    // (wallDmg is per eruption: 12 each, 72 for the six: strong, short of breaking a fresh wall on its own)
    horizon: { name: 'Event Horizon', cmd: '236236A', kind: 'super', type: 'field', st: 14, ac: 2, rc: 36, dmg: 50, lv: 4, scaleOnce: true, wallDmg: 12, cg: 10, push: 0,
      field: { kind: 'horizon', at: 'rival', y: 1.5, r: 1.7, dur: 80, pull: 3.5, erupt: { at: 32, n: 6, gap: 5 } },
      onHit: { launch: [0.4, 3], state: 'lift' }, sceneOnHit: null, lastHit: { launch: [2, 11], state: 'launch', kd: 'hard' },
      ...NOFD, cancel: { chain: false, sp: false, su: false }, wind: 'introClench', pose: 'exHorizon', fx: 'exGrey', ai: ['ender', 'antiair'],
      desc: 'The world loses its colour; a giant violet sphere over where they stood draws them in and erupts: six hits, the last launches. Catches them in the air. Some gauge' },
    void: { name: 'The Infinite Void', cmd: '214214A', kind: 'super', type: 'form', st: 10, ac: 2, rc: 16, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'void', name: 'The Infinite Void', dur: 480, resRate: 2, cdRate: 1.5, cgRate: 1.5, projDur: 2, endOnAlt: true, col: VIO, endWord: 'The Void closes' },
      wind: 'palmsTogether', pose: 'exHorizon', fx: 'exVoid', ai: ['setup'],
      desc: '8 seconds: beads come back twice as fast, his shots are twice as sturdy, the gauge fills half as fast again, the wall and Mandala cool down faster. Ends when he becomes the Colossus' },

    /* ============================================ COLOSSUS (spec 21-26) ===== */
    /* ---------------------------------------------------------- standing -- */
    c5A: GA({ name: 'Iron Rebuke', cmd: '5A', st: 6, ac: 3, rc: 11, dmg: 26, reach: 1.35, yLo: 0.9, yHi: 2.2, rapid: 2, hipsIn: 0.4, pose: 'exJab', by: 'armL', cancel: { chain: ['c5B', 'c2B'] }, ai: ['poke'] }),
    c5B: GA({ name: 'Oppressive Step', cmd: '5B', st: 9, ac: 4, rc: 15, dmg: 43, reach: 1.25, yLo: 0.5, yHi: 2.0, lunge: 0.7, tc: true, hipsIn: 0.8, pose: 'shoulder', by: 'body',
      cancel: { chain: ['ccC', 'cfC', 'c2C', 'c5A'] }, ai: ['poke', 'combo', 'approach'] }),
    // (chains into 3C: spec 38, transformation combo 04, Colossus c.C > 3C > ground bounce > Smite)
    ccC: GA({ name: 'Unrelenting Fury', cmd: 'c.5C', st: 10, ac: 4, rc: 18, dmg: 79, lv: 4, reach: 1.15, yLo: 0.3, yHi: 2.8, blockstun: 26, bigCH: true, tc: true, onHit: { launch: [1, 9], state: 'launch' },
      cancel: { chain: ['c5B', 'c2C', 'c3C'], jc: 'hit' }, wind: 'crouch', hipsIn: 0.6, pose: 'uppercut', by: 'armR', fx: 'exHeavy', ai: ['combo'] }),
    cfC: GA({ name: 'Extended Wrath', cmd: 'f.5C', st: 14, ac: 4, rc: 28, dmg: 74, lv: 3, reach: 2.2, yLo: 0.7, yHi: 2.0, bigCH: true, stretch: { len: 0.6, max: 1.0, limb: 'R' },
      wind: 'straightWind', hipsIn: 0.7, pose: 'straight', by: 'armR', fx: 'exHeavy', ai: ['poke'] }),
    // (prio: his 6E reads as the Dust, never the Smite: the Smite's 5E is a special, and a held 6 also reads as 5)
    cDust: GA({ name: 'Heavy Judgment', cmd: '6E', kind: 'dust', prio: 520, st: 24, ac: 4, rc: 26, dmg: 82, lv: 4, guard: 'high', reach: 1.5, yLo: 0.4, yHi: 2.9, onCH: { gb: true, state: 'down' },
      hold: { btn: 'E', max: 28, lv2: 28 }, onCharged: { dmg: 114, st: 32, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', hipsIn: 0.5, pose: 'hammerDown', by: 'armR', fx: 'exSlamBig', shake: 0.25, ai: ['mixup'],
      desc: 'Both giant fists down overhead: a counter hit bounces them. Hold E: Absolute Judgment, it launches' }),

    /* --------------------------------------------------------- crouching -- */
    c2A: GA({ name: 'Lowered Rebuke', cmd: '2A', st: 6, ac: 2, rc: 10, dmg: 24, reach: 1.15, yLo: 0.3, yHi: 1.4, rapid: 2, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', cancel: { chain: ['c2B', 'c5B'] }, ai: ['poke'] }),
    c2B: GA({ name: 'Crushing Low', cmd: '2B', st: 8, ac: 3, rc: 14, dmg: 38, guard: 'low', reach: 1.45, yHi: 0.55, hipsIn: 0.6, pose: 'exLowFist', by: 'armR', cancel: { chain: ['c2E', 'c2A', 'ccC'] }, ai: ['poke'] }),
    c2C: GA({ name: 'Uprising', cmd: '2C', st: 10, ac: 5, rc: 26, dmg: 70, lv: 3, reach: 1.15, yLo: 0.3, yHi: 3.2, bigCH: true, onHit: { launch: [0.6, 10.5], state: 'launch' }, cancel: { jc: 'hit', sp: true },
      wind: 'crouch', hipsIn: 0.7, pose: 'risingFist', by: 'armR', fx: 'exHeavy', ai: ['launcher', 'antiair'] }),
    c2E: GA({ name: 'Eradication', cmd: '2E', kind: 'dust', st: 14, ac: 4, rc: 26, dmg: 67, lv: 3, guard: 'low', reach: 1.95, yHi: 0.6, tc: true, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: ['mandA', 'mandB', 'mandC', 'mandEX', 'cMandA', 'cMandB', 'cMandC'], su: true }, wind: 'crouch', hipsIn: 0.85, pose: 'exLowSweep', by: 'armR', ai: ['ender', 'poke'] }),
    c3B: GA({ name: 'Advancing Crush', cmd: '3B', st: 12, ac: 5, rc: 20, dmg: 43, guard: 'low', reach: 1.55, yHi: 0.55, lunge: 1.4, cancel: { sp: true, su: true, hitOnly: true },
      hipsIn: 0.8, pose: 'exLowFist', by: 'armR', ai: ['approach', 'poke'] }),

    /* ----------------------------------------------------------- command -- */
    c6A: GA({ name: 'Skyward Wrath', cmd: '6A', st: 11, ac: 4, rc: 20, dmg: 50, lv: 3, reach: 1.15, yLo: 0.9, yHi: 3.3, inv: { upper: [4, 15] }, bigCH: true, onHit: { launch: [1.2, 7], state: 'lift' },
      wind: 'crouch', hipsIn: 0.65, pose: 'ascPalm', by: 'armR', ai: ['antiair'] }),
    c6B: GA({ name: 'Dominating Advance', cmd: '6B', st: 14, ac: 4, rc: 18, dmg: 48, reach: 1.25, yLo: 0.5, yHi: 2.1, lunge: 1.3, armor: { hits: 1, from: 4, to: 17 }, cancel: { chain: ['ccC', 'cfC'], sp: true, su: true },
      wind: 'crouch', hipsIn: 0.6, pose: 'shoulder', by: 'body', ai: ['approach'], desc: 'A shoulder charge: takes one hit through it (not throws or lows); carries them' }),
    c6C: GA({ name: 'Break Their Will', cmd: '6C', st: 20, ac: 5, rc: 30, dmg: 96, lv: 4, reach: 1.6, yLo: 0.6, yHi: 2.1, lunge: 1.5, wallDmg: 26, bigCH: true, chainIn: false,
      onHit: { launch: [7, 3.5], wb: true, state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'breakerWind', hipsIn: 0.7, pose: 'breakerFist', by: 'armR', fx: 'exHeavy', shake: 0.2,
      ai: ['poke'], desc: 'A huge advancing punch: off the wall they come. A long recovery' }),
    c4B: GA({ name: 'Retaliating Force', cmd: '4B', st: 9, ac: 3, rc: 15, dmg: 38, reach: 1.2, yLo: 0.7, yHi: 2.0, lunge: -0.6, cancel: { sp: ['brace', 'braceEX'], su: true }, hipsIn: 0.6, pose: 'exSmiteL', by: 'armL', ai: ['poke'] }),
    // (onCH crumple: spec 37's ground bounce combo starts CH 4C > 3C, a link; frames [P])
    c4C: GA({ name: 'Crushing Authority', cmd: '4C', st: 26, ac: 4, rc: 34, dmg: 132, lv: 4, reach: 1.5, yLo: 0.6, yHi: 2.4, hitstop: 18, wallDmg: 32, guardCrush: true, bigCH: true, chainIn: false, onCH: { crumple: 60 },
      armor: { hits: 1, from: 6, to: 29 }, cancel: { chain: false, sp: false, su: true }, wind: 'breakerWind', hipsIn: 0.7, pose: 'breakerFist', by: 'armR', fx: 'exSlamBig', shake: 0.3, ai: ['poke'],
      desc: 'Slow and enormous: crushes the guard and takes one hit through its start-up' }),
    c3C: GA({ name: 'Ground of Suffering', cmd: '3C', st: 14, ac: 4, rc: 24, dmg: 72, lv: 3, reach: 1.4, yLo: 0, yHi: 1.6, lunge: 0.4, onHit: { gb: true, state: 'down' }, cancel: { sp: true, su: true, hitOnly: true },
      wind: 'hammerUp', hipsIn: 0.9, pose: 'earthPunch', by: 'armR', fx: 'exSlamBig', ai: ['combo'], desc: 'A fist into the floor at their feet: they bounce off it' }),

    /* --------------------------------------------------------------- air -- */
    cjA: GA({ name: 'Airborne Rebuke', cmd: 'j.A', st: 6, ac: 3, rc: 10, dmg: 26, reach: 1.15, yLo: -0.3, yHi: 1.8, rapid: 2, cancel: { jc: 'hit' }, hipsIn: 0.9, pose: 'airJab', by: 'armL' }),
    // (onAir float 1.6 [P]: a heavy body strike that doesn't pop them up, so j.C follows: spec 39's EX combo)
    cjB: GA({ name: 'Flying Mass', cmd: 'j.B', st: 8, ac: 5, rc: 12, dmg: 38, reach: 1.05, yLo: -0.6, yHi: 1.6, blockstun: 20, onAir: { float: 1.6 }, hipsIn: 0.9, pose: 'shoulder', by: 'body' }),
    cjC: GA({ name: 'Descending Tyrant', cmd: 'j.C', st: 11, ac: 4, rc: 16, dmg: 70, lv: 3, reach: 1.3, yLo: -1.1, yHi: 1.3, blockstun: 20, bigCH: true, hipsIn: 0.6, pose: 'hammerDown', by: 'armR', fx: 'exHeavy' }),
    cj2C: GA({ name: 'Violet Cataclysm', cmd: 'j.2C', st: 11, ac: 6, rc: 8, dmg: 64, lv: 3, guard: 'high', reach: 1.1, yLo: -1.4, yHi: 0.8, diving: true, dive: [0.6, -12.5], airOnce: true, landRc: 24,
      onHit: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'hammerUp', hipsIn: 0.6, pose: 'hammerDown', by: 'armR', fx: 'exSlamBig', ai: ['ender'],
      desc: 'Both fists straight down: an overhead, they bounce. A long landing on a miss' }),
    cj6C: GA({ name: 'Aerial Domination', cmd: 'j.6C', st: 12, ac: 4, rc: 16, dmg: 64, lv: 3, reach: 1.45, yLo: -0.5, yHi: 1.5, wallDmg: 18, onHit: { launch: [6, 3], wb: true, state: 'reel' },
      onCH: { launch: [7, 3.5], wb: true, state: 'reel' }, cancel: { sp: true }, hipsIn: 0.6, pose: 'airStraight', by: 'armR', fx: 'exHeavy', ai: ['ender'] }),
    cjE: GA({ name: 'Aerial Smite', cmd: 'j.E', kind: 'special', st: 9, ac: 4, rc: 14, dmg: 46, lv: 3, reach: 1.9, yLo: -1.0, yHi: 1.2, airOnce: true, pierce: true, domK: 1.2,
      stretch: { len: 0.8, max: 1.1, limb: 'R' }, landRc: 8, pose: 'airStraight', by: 'armR', fx: 'exSmite', ai: ['ender'], desc: 'A short diagonal punch and its wave, down from the air. Once a jump' }),

    /* ------------------------------------------------------------ throws -- */
    // (range: "above average": 1.1 m against the standard 0.95 [P])
    cThrow: GA({ name: 'Subjugation', cmd: ['B+C', '6B+C'], kind: 'throw', range: 1.15, st: 2, ac: 2, rc: 26, dmg: 108, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [8, 4.5], state: 'reel' }, ai: ['mixup'] }),
    cBackThrow: GA({ name: 'Rejection', cmd: '4B+C', kind: 'throw', range: 1.15, st: 2, ac: 2, rc: 26, dmg: 100, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 6], state: 'reel' } }),
    cAirThrow: GA({ name: 'Forced Descent', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 22, dmg: 108, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -12] } }),
    cShieldCounter: GA({ name: 'Colossal Retaliation', cmd: 'D', kind: 'special', only: 'shield', st: 7, ac: 4, rc: 22, dmg: 60, lv: 3, inv: 9, reach: 1.4, wind: 'straightWind', pose: 'straight', by: 'armR',
      onHit: { launch: [7, 4], state: 'reel' }, cancel: { chain: false, sp: true, su: true } }),

    /* ---------------------------------------------- Smite chain (NS01-03) -- */
    smite1: { ...SM, name: 'Smite', cmd: ['5E', '236A'], st: 9, ac: 4, rc: 16, dmg: 46, reach: 2.0, tc: true, follow: ['smite2'], stretch: { len: 0.9, max: 1.3, limb: 'R' },
      wind: 'straightWind', pose: 'exSmiteR', by: 'armR', desc: 'A giant fist and the violet wave beyond it: long reach, through a Sanctum Wall or a decoy. E again: the next of the chain (four at most). Transform-cancels' },
    smite2: { ...SM, name: 'Smite (left)', cmd: 'E', only: 'follow', st: 9, ac: 4, rc: 16, dmg: 46, reach: 2.0, tc: true, follow: ['smite3'], stretch: { len: 0.9, max: 1.3, limb: 'L' },
      pose: 'exSmiteL', by: 'armL', desc: 'The left fist. Cancels into specials; transform-cancels' },
    smite3: { ...SM, name: 'Smite (advancing)', cmd: 'E', only: 'follow', st: 11, ac: 4, rc: 18, dmg: 52, reach: 2.0, lunge: 1.0, follow: ['smite4'], stretch: { len: 0.8, max: 1.2, limb: 'R' },
      cancel: { chain: false, sp: false, su: true }, pose: 'exSmiteR', by: 'armR', desc: 'Stepping in behind the right fist' },
    smite4: { ...SM, name: 'Smite (finisher)', cmd: 'E', only: 'follow', st: 16, ac: 5, rc: 28, dmg: 78, lv: 4, reach: 2.1, wallDmg: 26, stretch: { len: 1.0, max: 1.4, limb: 'R' },
      onHit: { kd: 'hard', launch: [7, 4.5], state: 'reel' }, cancel: { chain: false, sp: false, su: true }, wind: 'breakerWind', pose: 'exSmiteBig', by: 'armR', fx: 'exSmiteBig', shake: 0.25,
      desc: 'Both arms behind the last one: knocks them across the stage. Punishable on block' },
    smiteB: { ...SM, name: 'Advancing Smite', cmd: '236B', st: 13, ac: 10, rc: 22, hits: 2, dmg: 40, reach: 1.9, lunge: 1.8, alt: 'exSmiteL', follow: ['smite3'], stretch: { len: 0.7, max: 2.4, limb: 'RL', aim: 30 },
      // (into the Devastating Smite: spec 37's heavy punch combo, c.C > 236B > 236C, and 38's Advancing > Heavy Pummel)
      cancel: { chain: false, sp: ['smiteC'], su: true }, pose: 'exSmiteR', by: 'armR', ai: ['approach', 'combo'], desc: 'He drives forward behind two big punches: carries them. E: the chain’s advancing Smite; 236C: the Devastating Smite' },
    // (rc 27 [P]: 'significant recovery'; spec 37's corner combo 236C > wall bounce > 5B
    // and the Requiem corner route's 236C > wall bounce > 623C link with it)
    smiteC: { ...SM, name: 'Devastating Smite', cmd: '236C', st: 20, ac: 5, rc: 27, dmg: 130, lv: 4, reach: 2.3, wallDmg: 30, guardCrush: true, stretch: { len: 1.2, max: 1.5, limb: 'R' },
      onHit: { launch: [8, 4], wb: true, state: 'reel' }, hold: { btn: 'C', max: 30, lv2: 30 }, onCharged: { dmg: 160, reach: 2.5, rc: 38, wallDmg: 40, guardDmg: 30, stretch: { len: 1.4, max: 1.7, limb: 'R' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'breakerWind', pose: 'exSmiteBig', by: 'armR', fx: 'exSmiteBig', shake: 0.3, ai: ['ender'],
      desc: 'An enormous projection off the fist: bounces them off a wall; crushes the guard on block. Hold C: more damage, reach and wall damage, more recovery' },
    // (wallDmg is per hit: 4 each, 24 for the six)
    smiteEX: { ...SM, onAir: { float: 1.2 }, name: 'Unrelenting Smite', cmd: '236A+C', kind: 'ex', fallback: 'smite1', st: 10, ac: 24, rc: 26, hits: 6, dmg: 30, reach: 1.9, lunge: 2.0, alt: 'exSmiteL', wallDmg: 4, scaleOnce: true,
      stretch: { len: 0.7, max: 2.9, limb: 'RL', aim: 30 }, onHit: { launch: [6, 4], wb: true, state: 'reel' }, cancel: { chain: false, sp: false, su: true }, pose: 'exSmiteR', by: 'armR', fx: 'exSmiteBig',
      ai: ['combo'], desc: 'Six fists in a rush that carries them: the last bounces them off a wall' },

    /* -------------------------------------------------- Brace (NS04) -- */
    brace: GA({ name: 'Brace', cmd: '214D', kind: 'special', type: 'absorb', st: 4, ac: 12, rc: 14, holdAc: { max: 120, btn: 'D', rcK: 0 },
      absorb: { cut: 0.75, walk: 0.35, rcOk: 10 }, follow: ['braceRet', 'braceAdv'], fneed: 'absorb', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'guardUp', pose: 'guardUp', ai: ['absorb'],
      desc: 'Both giant arms across him: hits from the front do 25%, multi-hits included; he can walk, slowly. Hold D, up to 2 s. Not throws, command grabs or anything from behind; no counter of its own' }),
    braceEX: GA({ name: 'Absolute Defense', cmd: '214A+C', kind: 'ex', fallback: 'brace', type: 'absorb', st: 2, ac: 12, rc: 10, holdAc: { max: 120, btn: 'C', rcK: 0 },
      absorb: { cut: 0.9, walk: 0.35, rcOk: 6 }, follow: ['braceRet', 'braceAdv'], fneed: 'absorb', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'guardUp', pose: 'guardUp', ai: ['absorb'],
      desc: 'Faster, hits do 10%, a quicker Retaliation. Hold C. Still loses to throws' }),
    braceRet: GA({ name: 'Retaliation', cmd: 'A', only: 'follow', kind: 'special', st: 7, perfSt: 4, ac: 4, rc: 18, dmg: 50, lv: 3, reach: 1.3, yLo: 0.6, yHi: 2.0, hitstun: 26, push: 0.9,
      cancel: { chain: false, sp: ['smite1', 'smiteB', 'smiteC', 'smiteEX'], su: true }, wind: 'straightWind', pose: 'straight', by: 'armR', fx: 'exHeavy',
      desc: 'After Brace took a hit: a straight punch that pushes them away. Into Smite' }),
    braceAdv: GA({ name: 'Advance', cmd: '6B', only: 'follow', kind: 'special', fneedSelf: null, type: 'absorb', st: 3, ac: 12, rc: 10, holdAc: { max: 12, btn: 'D', rcK: 0 }, cgCost: 5, followMax: 2, glide: { dx: 0.8, from: 3, to: 12 },
      absorb: { cut: 0.5, rcOk: 8 }, follow: ['braceRet', 'braceAdv', 'smite1'], fneed: 'absorb', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'guardUp', pose: 'guardUp',
      desc: 'During Brace: a short step in behind the arms (hits do half). 5 gauge; twice in a row at most. Throwable' }),

    /* ------------------------------------------- Colossus specials (NS05-09) -- */
    cMandA: { ...MAND, ...C, name: 'Sinking Mandala (near)', cmd: '22A', st: 12, hitstun: 20, field: { ...FIELD, at: [1.0] }, pose: 'exJab',
      desc: 'A small cast of the arm: the field closer in, more hitstun for combos, no gauge. The cooldown is shared with the Cantor’s' },
    cMandB: { ...MAND, ...C, name: 'Sinking Mandala', cmd: '22B', st: 12, hitstun: 20, field: { ...FIELD, at: [1.8] }, pose: 'exJab', desc: 'Mid' },
    cMandC: { ...MAND, ...C, name: 'Sinking Mandala (far)', cmd: '22C', st: 12, hitstun: 20, field: { ...FIELD, at: [2.6] }, pose: 'exJab', desc: 'Far' },
    upA: GA({ name: 'Colossus Uppercut (light)', cmd: '623A', st: 5, ac: 6, rc: 18, dmg: 70, lv: 3, reach: 1.05, yLo: 0.4, yHi: 2.9, inv: { upper: [3, 9] }, onHit: { launch: [1.2, 8], state: 'launch' },
      cancel: { chain: false, sp: false, su: true }, wind: 'crouch', hipsIn: 0.7, pose: 'uppercut', by: 'armR', fx: 'exHeavy', ai: ['antiair'], desc: 'Fast and short: an anti-air' }),
    // (onAir: a rival already in the air goes up less, so his jump-cancel reaches them: spec 38, Cantor 2B > 2C >
    // transform cancel > Colossus 623B > aerial combo [P])
    upB: GA({ name: 'Colossus Uppercut', cmd: '623B', st: 8, ac: 8, rc: 22, dmg: 86, lv: 3, reach: 1.1, yLo: 0.4, yHi: 3.3, inv: { upper: [3, 13] }, onHit: { launch: [1.4, 10.5], state: 'launch' }, onAir: { launch: [1.4, 6] },
      cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'crouch', hipsIn: 0.7, pose: 'summit', by: 'armR', fx: 'exHeavy', ai: ['antiair', 'launcher'], desc: 'Big and vertical: launches' }),
    upC: GA({ name: 'Colossus Uppercut (heavy)', cmd: '623C', st: 11, ac: 15, rc: 32, hits: 3, carry: true, dmg: 46, lv: 4, reach: 1.2, yLo: 0.3, yHi: 3.4, alt: 'risingFist', inv: { upper: [4, 16] },
      onHit: { launch: [1.6, 11], state: 'launch' }, cancel: { chain: false, sp: false, su: true }, wind: 'crouch', hipsIn: 0.7, pose: 'uppercut', by: 'armR', fx: 'exHeavy', ai: ['ender'],
      desc: 'Arm after arm: three hits, very high damage, a long recovery' }),
    tyrant: GA({ name: 'Advancing Tyrant', cmd: '214B', kind: 'special', st: 14, ac: 16, rc: 26, dmg: 70, lv: 3, reach: 1.05, yLo: 0.4, yHi: 2.2, glide: { dx: 3.2, from: 14, to: 29, stop: true },
      armor: { hits: 1, from: 6, to: 29 }, wallDmg: 18, onHit: { launch: [6.5, 3.5], state: 'reel' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'guardUp', hipsIn: 0.7, pose: 'shoulder', by: 'body',
      fx: 'exHeavy', ai: ['approach'], desc: 'A charge behind both arms: takes one hit through it, carries them a long way. Loses to throws and multi-hits; punishable on block' }),
    descent: GA({ name: 'Shattering Descent', cmd: '214C', kind: 'special', st: 24, ac: 5, rc: 30, dmg: 98, lv: 4, guard: 'high', reach: 1.5, yLo: 0, yHi: 2.6, wallDmg: 26, onHit: { gb: true, state: 'down' },
      cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', hipsIn: 0.6, pose: 'hammerDown', by: 'armR', fx: 'exShatter', shake: 0.35, ai: ['mixup'],
      desc: 'Both fists down from overhead into the floor: an overhead (the floor wave it sends is part of the same hit); they bounce. Slow' }),
    grasp: GA({ name: 'Suffering Grasp', cmd: '632146B', type: 'grab', st: 6, ac: 3, rc: 44, dmg: 220, reach: 1.0, noRC: 'fail', scene: 'exGrasp', sceneRc: 18, sceneEndPose: 'colossus',
      grabPose: 'gauntletGrip', onHit: { kd: 'hard', state: 'down' }, wind: 'gauntletGrip', pose: 'gauntletGrip', ai: ['mixup'],
      desc: 'One giant hand closes on them, lifts them up in violet light and drives them into the floor. A command grab: not in the air, can’t be teched; a long recovery if it misses' }),
    graspEX: GA({ name: 'Absolute Grasp', cmd: '632146A+C', kind: 'ex', fallback: 'grasp', type: 'grab', st: 6, ac: 3, rc: 44, dmg: 270, reach: 1.3, noRC: 'fail', scene: 'exGraspEX', sceneRc: 18,
      sceneEndPose: 'colossus', grabPose: 'gauntletGrip', onHit: { kd: 'hard', state: 'down' }, wind: 'gauntletGrip', pose: 'gauntletGrip', ai: ['mixup'],
      desc: 'Further, harder, a bigger impact. Can be jumped' }),
    // EX (spec 29)
    upEX: GA({ name: 'Colossus Ascension', cmd: '623A+C', kind: 'ex', fallback: 'upA', st: 5, ac: 16, rc: 30, hits: 4, carry: true, dmg: 34, lv: 4, reach: 1.1, yLo: 0.3, yHi: 3.4, inv: 9, alt: 'risingFist',
      rise: 9, vx: 0.8, landRc: 22, onHit: { launch: [1.4, 11], state: 'launch' }, cancel: { chain: false, sp: false, su: true }, wind: 'crouch', hipsIn: 0.7, pose: 'uppercut', by: 'armR', stretch: { len: 0, max: 1.4, limb: 'R', aim: 110 }, fx: 'exHeavy',
      ai: ['reversal', 'antiair'], desc: 'Invulnerable as it starts: four rising hits. His reversal' }),
    march: GA({ name: 'Tyrant’s March', cmd: '421A+C', kind: 'ex', fallback: 'tyrant', st: 10, ac: 16, rc: 24, dmg: 85, lv: 4, reach: 1.05, yLo: 0.4, yHi: 2.2, glide: { dx: 3.8, from: 10, to: 25, stop: true },
      armor: { hits: 2, from: 4, to: 25 }, wallDmg: 24, onHit: { launch: [7.5, 4], state: 'reel' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'guardUp', hipsIn: 0.7, pose: 'shoulder', by: 'body',
      fx: 'exHeavy', ai: ['approach'], desc: 'Faster, two hits of armour, more carry. Throwable' }),

    /* ---------------------------------------------- Colossus supers (30) -- */
    unbound: GA({ name: 'Colossus Unbound', cmd: '236236C', kind: 'super', st: 12, ac: 6, rc: 34, dmg: 50, lv: 4, reach: 1.5, yLo: 0.4, yHi: 2.2, glide: { dx: 1.2, from: 6, to: 17, stop: true },
      noRC: true, scene: 'exUnbound', sceneDmg: 375, sceneRc: 22, sceneEndPose: 'colossus', scaleOnce: true, wallDmg: 50, domK: 1.2,
      sceneOnHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'exGather', pose: 'exSmiteBig', by: 'armR', fx: 'exSmiteBig', ai: ['ender'],
      desc: 'Fists together, a sphere charged between them: if it lands, up they go, fist after fist, held in violet waves, then both fists down into the floor. The gauge doesn’t drain through it' }),
    // (recovery 6 [P]: spec 38's metered transformation combo, c.C > Dominion > Colossus 5B, has to connect)
    dom: { name: 'Perpetual Dominion', cmd: '214214B', kind: 'super', anyForm: true, type: 'dom', st: 8, ac: 2, rc: 6, swallow: true, dom: { add: 45, domT: 300 }, ...NOFD,
      cancel: { chain: false, sp: false, su: false }, wind: 'introClench', pose: 'willRaise', fx: 'exDom', ai: ['setup'],
      desc: 'Cantor: the gauge fills and he becomes the Colossus (armour if he’s owed it). Colossus: 45 more gauge, half the drain for 5 s, Smite 20% stronger. Not again while it lasts; not in Requiem' },

    /* ---------------------------------------- the ultimate (spec 31-32) -- */
    requiem: { name: 'Requiem', cmd: '214214C', kind: 'super', ultimate: true, anyForm: true, type: 'form', st: 14, ac: 2, rc: 18, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'req', name: 'Requiem', dur: 180, max: 600, r: 1.8, tick: 20, dmg: 8, blk: 0.5, fd: 0.25, inK: 0.3, pen: 30, toAlt: true, armor: 0.06, restore: ['mand'], over: true,
        finOut: true, col: VIO, endWord: 'Requiem ends' },
      wind: 'introClench', pose: 'exHorizon', fx: 'exRequiem', ai: ['setup'],
      desc: 'The Colossus, a ring of violet round him and a tether to them while they’re inside: they lose a little health every third of a second (less blocking, less again with Faultless Defense; no hitstun, no meter). 3 s, draining only a third as fast while they’re in it; 10 s at most. Mandala ready again' },
    endAll: { name: 'End of All Suffering', cmd: '236236E', kind: 'super', ...C, form: 'req', swallow: true, formWhy: 'Only in Requiem', formEnd: true, cost: 0, st: 10, ac: 6, rc: 40, dmg: 40, lv: 4, reach: 2.0, yLo: 0.2, yHi: 2.6, area: true,
      noRC: true, scene: 'exSuffering', sceneDmg: 350, formScale: [200 / 350, 1], sceneRc: 30, sceneEndPose: 'cantor', scaleOnce: true, wallDmg: 40, finWin: true,
      sceneOnHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'exGather', pose: 'exHorizon', fx: 'exWave', ai: ['ender'],
      desc: 'Only in Requiem, and it spends what is left of it: the field folds into a wave round him; if it catches them, they hang in a vast geometric field until it collapses to a point. More damage with more Requiem left. Ends the Colossus' },

    /* ------------------------------------------------- change form (22E) -- */
    xform: { name: 'Transformation', cmd: '22E', kind: 'special', anyForm: true, type: 'xform', swallow: true, prio: 200, st: 11, ac: 1, rc: 8, back: [7, 1, 6], tcF: [4, 1, 4],
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'introClench', pose: 'exChange', poseIn: 'colossus', poseOut: 'cantor', windBack: 'exChange', poseBack: 'cantor', ai: ['setup'],
      desc: 'Cantor: needs 40 gauge, costs 5. Colossus: back to Cantor, the gauge kept (1 s before another change). Out of a move that allows it (transform cancel), once a combo' },
  },
  chase: [{ on: 'reel', name: 'Pursuing Smite', mult: 0.66, hits: 1, to: 'down', move: 'exChase' }],
  assist: { name: 'Sinking Mandala', type: 'rush', lunge: 2, dmg: 0.5, pose: 'castHigh', wind: 'cast', desc: 'He sinks a sphere of gravity where they stand.' },
};
