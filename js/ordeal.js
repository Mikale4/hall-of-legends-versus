/* ============================================================================
   ordeal.js -- Ordeal, the Wrath Beneath the Mountain: the owner's third
   fighter (spec WRATHFUL_ASCETIC; an original character: the name, the look,
   the emblem, the awakening ritual, the ultimate's input and the move names
   are ours, the gameplay is the spec's). A glass-cannon martial artist:
   sphere-of-energy zoning, an anti-air uppercut, spinning kicks, a vaulting
   somersault with seven ways down, a ghosting glide with a command grab off
   it, and a hidden ritual. docs/characters/ordeal.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's 110% damage is in these numbers
   (an average fighter's value times 1.1); nothing multiplies them again. Its
   suggested super damages are shares of an average 1000 health. Values the
   spec doesn't give are untuned starting values (no balance changes until
   the owner's group has played the full roster).
   ========================================================================== */

// the Cinder Orb's charge levels (spec 236[A/B/C]): the level reached when the button is let go (auto-release at
// 60 frames). Each strength keeps its speed; awakened, the levels come sooner and burn longer
const ORB_LV = (dmg2, dmg3) => ({ max: 60, lv2: 45, awakeK: 0.6, col: 0xa040ff, lv: [
  { at: 20, name: 'Level 2', set: { dmg: dmg2, multi: { hits: 2, gap: 6, stick: 3 }, dur: 2, blockstun: 18, size: 1.3 }, awake: { dur: 3 } },
  { at: 45, name: 'Level 3', set: { dmg: dmg3, multi: { hits: 3, gap: 6, stick: 3 }, dur: 3, blockstun: 20, size: 1.6, onHit: { kd: 'hard', launch: [4, 4.5], state: 'reel' } }, awake: { dur: 4 } },
] });
const orb = (name, btn, speed, st, rc, dmg, lv2, lv3, extra = {}) => ({
  name, cmd: '236' + btn, type: 'shot', proj: 'cinder', speed, life: 3.0, st, ac: 2, rc, dmg, lv: 2, hold: { btn, ...ORB_LV(lv2, lv3) },
  cancel: { su: true }, wind: 'orbGather', pose: 'orbPush', ai: ['zoning'], ...extra,
});
// the Falling Cinder (j.236): aimed down by strength; once a jump (shared with the vault's shots and the EX)
const AIR_ORB = { type: 'shot', proj: 'cinder', life: 2.0, st: 10, ac: 2, rc: 14, dmg: 48, lv: 2, boom: true, oyAt: 0.9, airOnce: 'cinder', minY: 0.9,
  airHop: 1.6, float: 0.3, landRc: 14, wind: 'orbGather', pose: 'airPush' };
const jOrb = (name, cmd, ang, speed, extra = {}) => ({ name, cmd, ang, speed, ...AIR_ORB, ai: ['zoning'], ...extra });
// the Ridge Vault's follow-ups (spec section 16): one per vault, each in the vault's window
const VAULT = {
  vPalm: { name: 'Vault Palm', cmd: 'j.A', only: 'follow', st: 6, ac: 6, rc: 8, dmg: 50, lv: 3, guard: 'high', reach: 1.0, yLo: -0.9, yHi: 1.3, diving: true, dive: [1.6, -6.5], landRc: 8,
    fd: { onBlock: null, onHit: null }, wind: 'vaultTuck', pose: 'vaultPalm', desc: 'A palm straight down out of the somersault: an overhead that changes the fall' },
  vDive: { name: 'Vault Dive', cmd: 'j.B', only: 'follow', st: 5, ac: 8, rc: 6, dmg: 55, lv: 3, guard: 'high', reach: 1.25, yLo: -1.3, yHi: 0.8, diving: true, dive: [5.5, -12], landRc: 12,
    fd: { onBlock: null, onHit: null }, wind: 'vaultTuck', pose: 'diveKick', desc: 'Dives at their feet: the lower it lands the better it is for him' },
  vHammer: { name: 'Vault Hammer', cmd: 'j.C', only: 'follow', st: 12, ac: 6, rc: 8, dmg: 75, lv: 4, guard: 'high', reach: 1.1, yLo: -1.0, yHi: 1.4, diving: true, dive: [0.8, -9], landRc: 22, bigCH: true,
    onHit: { gb: true, state: 'down' }, fd: { onBlock: null, onHit: null }, wind: 'hammerUp', pose: 'hammerDown', shake: 0.25, desc: 'The slowest: a burning hammer fist that bounces them off the floor' },
  vReaper: { name: 'Vault Reaper', cmd: 'j.E', only: 'follow', onLand: true, st: 4, ac: 4, rc: 24, dmg: 60, lv: 3, guard: 'low', reach: 1.55, yHi: 0.6,
    onHit: { kd: 'hard', state: 'down' }, wind: 'vaultTuck', pose: 'reapSweep', desc: 'Lands and sweeps: a low, against the air follow-ups' },
  vSeize: { name: 'Vault Seizure', cmd: 'j.B+C', only: 'follow', type: 'grab', onLand: true, st: 3, ac: 3, rc: 40, dmg: 120, reach: 1.0, noRC: 'fail', grabPose: 'collar',
    onHit: { kd: 'hard', launch: [2, 6], state: 'down' }, wind: 'vaultTuck', pose: 'collar', desc: 'Comes down on them and throws them into the floor: a command grab, can’t be teched' },
  vOrbA: jOrb('Vault Cinder (steep)', 'j.236A', 60, 9, { only: 'follow' }),
  vOrbB: jOrb('Vault Cinder', 'j.236B', 40, 10, { only: 'follow' }),
  vOrbC: jOrb('Vault Cinder (shallow)', 'j.236C', 22, 12, { only: 'follow' }),
};
// the EX vault's follow-ups: the same, harder
const VX = Object.fromEntries(Object.entries(VAULT).map(([k, v]) => [k + 'X', { ...v, name: v.name + ' (EX)', dmg: Math.round((v.dmg || 0) * 1.2), noList: true }]));   // the EX vault's row names them
const VFOL = Object.keys(VAULT);
const vault = (name, cmd, vx, extra = {}) => ({ name, cmd, type: 'move', st: 8, ac: 2, rc: 2, leap: { at: 6, vx, vy: 8.6 }, landRc: 14, follow: VFOL, fwin: [9, 120],
  cancel: { chain: false, sp: false, su: false }, fd: { onBlock: null, onHit: null }, wind: 'crouch', pose: 'vaultTuck', ai: ['approach', 'mixup'], ...extra });
// the Hollow Drift (spec section 17): he slides low across the floor as a shadow, through anything for a moment
const drift = (name, cmd, dx, to, extra = {}) => ({ name, cmd, type: 'move', st: 6, ac: to - 6, rc: 12, glide: { dx, from: 7, to }, ghostW: [7, to], inv: { strike: [7, to - 2], proj: [7, to - 2] },
  trailCol: [0x140a18, 0x3a1448, 0x6a1a2a], cancel: { chain: false, sp: false, su: false }, fd: { onBlock: null, onHit: null }, wind: 'crouch', pose: 'glide', ...extra });
const cyc = (name, cmd, hits, dmg, lunge, extra = {}) => ({ name, cmd, st: 9, ac: hits * 5, rc: 18, hits, dmg, lv: 3, reach: 1.35, yLo: 0.75, yHi: 2.0, lunge, rise: 2.4, vx: 0, float: 0.12, landRc: 8,
  wind: 'crouch', hipsIn: 0.7, pose: 'cyclone', alt: 'cyclone2', fd: { onBlock: null, onHit: null }, ai: ['ender'], ...extra });
const jCyc = (name, cmd, hits, dmg, lunge, extra = {}) => ({ name, cmd, st: 7, ac: hits * 5, rc: 10, hits, dmg, lv: 3, reach: 1.35, yLo: -0.4, yHi: 1.5, lunge, float: 0.15, airOnce: 'cyclone', landRc: 10,
  wind: 'leap', hipsIn: 0.7, pose: 'cyclone', alt: 'cyclone2', fd: { onBlock: null, onHit: null }, onHit: { launch: [2.5, 4], state: 'reel' }, ...extra });

// target combo continuations rank below every motion special (spec section 34: they are 13th, half-circles 8th,
// quarter-circles 10th), but above the command normals their buttons also spell
const TC = -650;

export const ORDEAL = {
  name: 'Ordeal', title: 'The Wrath Beneath the Mountain', role: 'Martial Artist', hue: '#9a1e2e', look: 'ordeal', stance: 'ascetic',
  hp: 850, defMod: 1, atk: 110, def: 30, reach: 1.2,
  archetype: 'All-range glass cannon: projectiles, anti-airs, mix-ups and devastating damage',
  strengths: 'Charged and aimed spheres of energy, a punishing uppercut, spinning kicks, a vault with seven ways down, a ghosting glide, enormous damage',
  weaknesses: 'The lowest health in the game, punishable reversals, readable glide distances, every mistake costs him',
  quote: 'The mountain does not forgive. Neither do I.',
  bio: 'He walked into the mountain to find the end of strength and came back down with ash in his hair and something burning behind his eyes. He wears seven stones on an iron chain, one for each year he did not speak.',
  ai: { style: 'all' },
  intro: 'ordealIntro', wins: ['ordealTurn', 'ordealFist', 'ordealMeditate'],   // spec section 31 (game.js SHOW)
  // as an assist, called while the rival is lifted: his uppercut sends them high (an engine assist chase; untuned)
  chase: [{ on: 'lift', name: 'Summit Fist', mult: 0.7, hits: 1, to: 'launch', move: 'summitChase' }],
  finShow: { lastOrdeal: 'ordealEmblem' },                                     // the ultimate's own victory (spec section 31)
  wrath: true, awakeStance: 'asceticAwake',                                    // Smouldering Wrath (visual), the awakened stance
  size: { h: 1.02, w: 1.06 },
  // spec section 5: walk 115%, back 110%, dash 115%, backdash 110% of the standard; air dash and double jump
  move: { walk: 3.8, back: 2.86, dash: 'run', runV: 8.05, backdash: 'hop', bdK: 1.1, jump: 9.8, jumpX: 3.2, grav: 24, jumps: 2, airdash: 1, airBack: true, superJump: true,
    gait: 'prowl', step: 0.95 },
  techniques: [
    { name: 'Charged Cinder Orb', cmd: '236[A]', desc: 'Keep the button held: level 2 at 20 frames (two hits, tougher), level 3 at 45 (three hits, knocks down). It goes by itself at 60' },
    { name: 'Ridge Vault follow-ups', cmd: '421A/B/C', desc: 'In the air: A palm, B dive, C hammer (overheads), E sweep on landing (a low), B+C grab on landing, 236A/B/C a shot. Nothing: he lands' },
    { name: 'Hollow Grasp', cmd: '22A/22B, then B+C', desc: 'Out of a forward drift: a command grab. The drift’s invulnerability is gone by then' },
    { name: 'Last Ordeal', cmd: 'A › 4A › 6 › B › C', desc: 'At a quarter health or less, with full Tension: typed through the normals as they come out (also A › 4A › 6B › C, or 6321463214E)' },
    { name: 'Vigil of Seven Stones', cmd: 'Hold 2+D+E', desc: 'Hidden. Hold for a second; he sits for 25 seconds, open to anything. If no one stops him he is awakened for the round. D stands back up' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Cinder Orb (B) in violet ink (85%)
  replica: { name: 'Borrowed Cinder', src: 'orbB', cat: 'projectile',
    move: { type: 'shot', proj: 'psRep', size: 1.0, speed: 8.5, life: 1.8, st: 13, ac: 2, rc: 26, dmg: 47, lv: 2, oyAt: 1.2, ai: ['zoning', 'ender'] },
    ex: { st: 11, speed: 11, dmg: 49, hitstun: 24 },
    desc: 'His Cinder Orb, rewritten: a steady shot across the stage (47). EX: quicker and faster (49)' },
  moves: {
    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Swift Fist', cmd: '5A', st: 4, ac: 2, rc: 8, dmg: 24, reach: 1.05, yLo: 0.9, yHi: 1.9, rapid: 2, pro: 0.85, hipsIn: 0.38, pose: 'swiftFist', by: 'armL', ai: ['poke'] },
    '4A': { name: 'Checking Kick', cmd: '4A', st: 5, ac: 3, rc: 10, dmg: 28, reach: 1.2, yLo: 0.5, yHi: 1.3, hipsIn: 0.54, pose: 'checkKick', by: 'legL', ai: ['poke'] },
    cB: { name: 'Crushing Palm', cmd: 'c.5B', st: 6, ac: 3, rc: 10, dmg: 40, reach: 1.0, yLo: 0.8, yHi: 1.7, follow: ['fang2'], fwin: [7, 18], fcon: true, wind: 'palmWind', pose: 'crushPalm', by: 'armR', ai: ['poke', 'combo'] },
    fB: { name: 'Horizontal Roundhouse', cmd: 'f.5B', st: 8, ac: 4, rc: 14, dmg: 42, reach: 1.55, yLo: 0.8, yHi: 1.6, cancel: { sp: ['orbA', 'orbB', 'orbC', 'cycA', 'cycB', 'cycC', 'kilnA'], su: true },
      wind: 'kickWind', hipsIn: 0.59, pose: 'roundhouse', by: 'legR', ai: ['poke'] },
    '5C': { name: 'Destructive Straight', cmd: '5C', st: 9, ac: 4, rc: 18, dmg: 66, lv: 3, reach: 1.2, yLo: 0.8, yHi: 1.8, hitstop: 15, wallDmg: 16, bigCH: true, follow: ['wrath2'], fwin: [10, 24], fcon: true,
      onCH: { launch: [3, 5], state: 'lift' }, wind: 'straightWind', hipsIn: 0.51, pose: 'destroyer', by: 'armR', fx: 'emberHit', ai: ['poke', 'combo'] },
    '6E': { name: 'Twin Crescent', cmd: '6E', kind: 'command', st: 12, ac: 10, rc: 22, hits: 2, dmg: 36, lv: 3, reach: 1.35, hitY: [[0.6, 1.9], [1.45, 2.4]], hitstun: 36, bigCH: true,
      onCH: { launch: [3.5, 6], state: 'lift' }, cancel: { chain: ['5C'], sp: true, su: true }, wind: 'kickWind', hipsIn: 0.49, pose: 'crescent1', alt: 'crescent2', by: 'legR', ai: ['poke'],
      desc: 'Two high kicks: the second passes over anyone crouching' },
    dust: { name: 'Heaven-Splitting Axe', cmd: '5E', kind: 'dust', st: 20, ac: 4, rc: 22, dmg: 60, lv: 3, guard: 'high', reach: 1.25, yLo: 0.4, yHi: 2.6,
      hold: { btn: 'E', max: 26, lv2: 26 }, onCharged: { dmg: 85, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'axeUp', hipsIn: 0.66, pose: 'axeDown', by: 'legR', shake: 0.2, ai: ['mixup'] },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Crouching Jab', cmd: '2A', st: 4, ac: 2, rc: 8, dmg: 22, reach: 1.0, yLo: 0.3, yHi: 1.3, rapid: 2, pro: 0.85, hipsIn: 0.57, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '1A': { name: 'Low Shin Kick', cmd: '1A', st: 5, ac: 2, rc: 10, dmg: 24, guard: 'low', reach: 1.15, yHi: 0.5, pro: 0.85, cancel: { chain: ['2A', '2B', 'cB', 'fB', '3B', '2C', '5C'], sp: true, su: true },
      hipsIn: 0.52, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2B': { name: 'Crushing Body Blow', cmd: '2B', st: 6, ac: 3, rc: 12, dmg: 37, reach: 1.05, yLo: 0.3, yHi: 1.4, hipsIn: 0.52, pose: 'bodyBlow', by: 'armR', ai: ['poke'] },
    '3B': { name: 'Low Piercing Kick', cmd: '3B', st: 8, ac: 4, rc: 16, dmg: 38, guard: 'low', reach: 1.6, yHi: 0.55, hitstun: 21, lowProfile: [3, 14], hipsIn: 0.85, pose: 'lowPierce', by: 'legR', ai: ['poke'] },
    '2C': { name: 'Rising Iron Fist', cmd: '2C', st: 7, ac: 4, rc: 24, dmg: 58, lv: 3, reach: 1.1, yLo: 0.3, yHi: 2.9, inv: { upper: [3, 10] }, bigCH: true,
      onHit: { launch: [0.6, 10.5], state: 'launch' }, onCH: { launch: [0.6, 12], untech: 70, state: 'launch' }, cancel: { jc: 'hit' }, wind: 'crouch', hipsIn: 0.7, pose: 'risingFist', by: 'armR', ai: ['launcher', 'antiair'] },
    sweep: { name: 'Reaping Sweep', cmd: '2E', kind: 'dust', st: 10, ac: 4, rc: 24, dmg: 60, lv: 3, guard: 'low', reach: 1.6, yHi: 0.6, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: ['orbA', 'orbB', 'orbC', 'cycA', 'cycB', 'cycC', 'vaultA', 'vaultB', 'vaultC'], su: true }, wind: 'crouch', hipsIn: 0.85, pose: 'reapSweep', by: 'legR', ai: ['ender', 'poke'] },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Ascending Palm', cmd: '6A', st: 9, ac: 4, rc: 18, dmg: 44, lv: 2, reach: 1.05, yLo: 0.9, yHi: 2.9, inv: { upper: [4, 13] },
      onHit: { launch: [1.2, 6.5], state: 'lift' }, wind: 'crouch', hipsIn: 0.7, pose: 'ascPalm', by: 'armR', ai: ['antiair'] },
    '6B': { name: 'Crushing Overhead', cmd: '6B', st: 18, ac: 3, rc: 16, dmg: 44, lv: 2, guard: 'high', reach: 1.15, yLo: 0.6, yHi: 2.2, lunge: 0.45, chainIn: false, bigCH: true,
      onCH: { launch: [1.5, 5.5], state: 'lift' }, cancel: { chain: false, sp: true, su: true }, wind: 'raise', hipsIn: 0.7, pose: 'chopDown', by: 'armR', ai: ['mixup'] },
    '6C': { name: 'Avalanche Step', cmd: '6C', st: 14, ac: 4, rc: 22, dmg: 70, lv: 3, reach: 1.2, yLo: 0.7, yHi: 1.8, lunge: 1.2, wallDmg: 18, bigCH: true, follow: ['broken2'], fwin: [15, 30], fcon: true,
      onCH: { launch: [5, 5], state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'straightWind', hipsIn: 0.5, pose: 'avalanche', by: 'armR', fx: 'emberHit', ai: ['poke', 'approach'] },
    '4B': { name: 'Rising Axe Kick', cmd: '4B', st: 8, ac: 8, rc: 16, hits: 2, dmg: 26, reach: 1.1, yLo: 0.5, yHi: 2.7, follow: ['heaven2'], fwin: [9, 26], fcon: true,
      onHit: { launch: [0.8, 5.5], state: 'lift' }, cancel: { sp: true, su: true, jc: 'hit' }, wind: 'kickWind', hipsIn: 0.43, pose: 'axeRise', alt: 'axeFall', by: 'legR', ai: ['antiair', 'combo'] },
    '4C': { name: 'Ironwood Cleaver', cmd: '4C', st: 16, ac: 4, rc: 26, dmg: 80, lv: 4, reach: 1.15, yLo: 0.4, yHi: 2.2, wallDmg: 20, bigCH: true, chainIn: false,
      onCH: { crumple: 55 }, cancel: { chain: false, sp: true, su: true }, wind: 'hammerUp', hipsIn: 0.7, pose: 'cleaver', by: 'armR', shake: 0.2, ai: ['poke'],
      desc: 'A counter hit leaves them crumpling: the one state the Last Ordeal can take them from' },
    '3C': { name: 'Ascending Knee', cmd: '3C', st: 9, ac: 4, rc: 18, dmg: 50, lv: 3, reach: 0.95, yLo: 0.0, yHi: 1.9, lunge: 0.6,
      onHit: { launch: [1.0, 7], state: 'lift' }, cancel: { sp: true, su: true, jc: 'hit' }, wind: 'crouch', hipsIn: 0.66, pose: 'kneeUp', by: 'legR', ai: ['launcher'] },

    /* ----------------------------------------------------- target combos -- */
    fang2: { name: 'Twin Fangs', cmd: 'B', only: 'follow', kind: 'command', prio: TC, st: 8, ac: 3, rc: 16, dmg: 45, lv: 3, reach: 1.15, yLo: 0.8, yHi: 1.8, lunge: 0.25,
      cancel: { chain: false, sp: true, su: true }, wind: 'palmWind', pose: 'destroyer', by: 'armR', desc: 'c.B › B: a second, heavier punch' },
    wrath2: { name: 'Unbroken Wrath', cmd: '6C', only: 'follow', kind: 'command', prio: TC, st: 12, ac: 4, rc: 24, dmg: 70, lv: 4, reach: 1.25, yLo: 0.7, yHi: 1.8, lunge: 1.0, wallDmg: 22,
      onHit: { launch: [6.5, 4], state: 'reel' }, cancel: { chain: false, sp: false, su: ['penances', 'pyre', 'breaker'] }, wind: 'straightWind', pose: 'avalanche', by: 'armR', fx: 'emberHit',
      desc: '5C › 6C: an advancing blow that drives them across the stage' },
    heaven2: { name: 'Heaven and Earth', cmd: '6E', only: 'follow', kind: 'command', prio: TC, st: 10, ac: 10, rc: 26, hits: 2, dmg: 38, lv: 3, reach: 1.35, yLo: 0.6, yHi: 2.6,
      onHit: { launch: [2, 8], state: 'launch' }, cancel: { chain: false, sp: true, su: true }, wind: 'kickWind', pose: 'crescent1', alt: 'crescent2', by: 'legR', desc: '4B › 6E: two revolving kicks that juggle' },
    broken2: { name: 'Broken Spirit', cmd: '4C', only: 'follow', kind: 'command', prio: TC, st: 14, ac: 4, rc: 28, dmg: 80, lv: 4, reach: 1.2, yLo: 0.4, yHi: 2.2, wallDmg: 26, bigCH: true,
      onHit: { launch: [2, 4], state: 'reel' }, onCH: { gb: true, state: 'down' }, cancel: { chain: false, sp: true, su: true }, wind: 'hammerUp', pose: 'cleaver', by: 'armR', shake: 0.25,
      desc: '6C › 4C: a crushing blow down; on a counter hit it bounces them off the floor' },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Air Jab', cmd: 'j.A', st: 4, ac: 3, rc: 8, dmg: 20, reach: 1.0, yLo: -0.3, yHi: 1.6, rapid: 2, cancel: { jc: 'hit' }, hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'L', aim: 30 }, pose: 'airJab', by: 'armL' },
    j4A: { name: 'Air Checking Kick', cmd: 'j.4A', st: 5, ac: 3, rc: 9, dmg: 24, reach: 1.1, yLo: -0.4, yHi: 1.3, pose: 'airCheck', by: 'legL' },
    jB: { name: 'Air Roundhouse', cmd: 'j.B', st: 7, ac: 4, rc: 10, dmg: 32, reach: 1.35, yLo: -0.5, yHi: 1.3, cancel: { jc: 'hit' }, hipsIn: 0.65, pose: 'airRound', by: 'legR' },
    j6B: { name: 'Air Straight', cmd: 'j.6B', st: 7, ac: 3, rc: 12, dmg: 36, reach: 1.2, yLo: -0.1, yHi: 1.7, cancel: { sp: true }, hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'R', aim: 30 }, pose: 'airStraight', by: 'armR' },
    jC: { name: 'Descending Hammer', cmd: 'j.C', st: 9, ac: 4, rc: 14, dmg: 50, lv: 3, reach: 1.1, yLo: -0.9, yHi: 1.4, blockstun: 18, bigCH: true, onCH: { launch: [1, -4], gb: true, state: 'down' },
      wind: 'hammerUp', hipsIn: 0.58, pose: 'hammerDown', by: 'armR' },
    airDust: { name: 'Falling Heel', cmd: 'j.E', kind: 'dust', st: 10, ac: 4, rc: 16, dmg: 55, lv: 3, reach: 1.35, yLo: -0.8, yHi: 1.4, onHit: { launch: [5.5, 3], state: 'reel' },
      cancel: { chain: false, sp: true, su: true }, wind: 'leap', hipsIn: 0.7, pose: 'fallingHeel', by: 'legR', ai: ['ender'] },
    j2C: { name: 'Piercing Dive Kick', cmd: 'j.2C', st: 9, ac: 8, rc: 4, dmg: 48, lv: 3, guard: 'high', reach: 1.25, yLo: -1.3, yHi: 0.7, minY: 1.2, airOnce: true, diving: true, dive: [4.5, -10], landRc: 10,
      fd: { onBlock: null, onHit: null }, wind: 'leap', hipsIn: 0.7, pose: 'diveKick', by: 'legR', ai: ['approach'], desc: 'A diagonal dive. Needs some height; once a jump' },

    /* ------------------------------------------------------------ throws -- */
    throw: { name: 'Shoulder Breaker', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 88, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [6, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Reverse Landslide', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 88, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Falling Judgment', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 82, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -9] } },

    /* ---------------------------------------------------------- specials -- */
    orbA: orb('Cinder Orb (slow)', 'A', 5.5, 13, 22, 50, 34, 30, { desc: 'A sphere of dark energy that drifts: walk in behind it. Hold A to charge it' }),
    orbB: orb('Cinder Orb', 'B', 8.5, 13, 26, 55, 36, 32, { desc: 'Steady speed; the combo ender. Hold B to charge it' }),
    orbC: orb('Cinder Orb (fast)', 'C', 12, 14, 30, 66, 40, 36, { lv: 3, desc: 'Fast and heavy, for long-range punishes. Hold C to charge it' }),
    jOrbA: jOrb('Falling Cinder (steep)', 'j.236A', 60, 9, { desc: 'Straight down at anyone under him. Once a jump, needs height' }),
    jOrbB: jOrb('Falling Cinder', 'j.236B', 40, 10),
    jOrbC: jOrb('Falling Cinder (shallow)', 'j.236C', 22, 12),
    summitA: { name: 'Summit Fist (light)', cmd: '623A', st: 4, ac: 8, rc: 16, dmg: 80, lv: 3, reach: 1.05, yLo: 0.3, yHi: 2.7, inv: { upper: [1, 8] }, rise: 7, vx: 0.8, landRc: 12,
      onHit: { launch: [1.5, 6.5], state: 'launch' }, cancel: { su: true }, wind: 'crouch', hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'R', aim: 40 }, pose: 'summit', by: 'armR', fx: 'emberHit', ai: ['antiair', 'ender'] },
    summitB: { name: 'Summit Fist', cmd: '623B', st: 5, ac: 10, rc: 20, dmg: 100, lv: 3, reach: 1.05, yLo: 0.3, yHi: 2.9, inv: { upper: [1, 12], air: [1, 12] }, rise: 9.5, vx: 1.0, landRc: 16,
      onHit: { launch: [1.5, 9], kd: 'hard', state: 'launch' }, cancel: { su: true }, wind: 'crouch', hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'R', aim: 55 }, pose: 'summit', by: 'armR', fx: 'emberHit', ai: ['antiair'] },
    summitC: { name: 'Summit Fist (heavy)', cmd: '623C', st: 6, ac: 12, rc: 26, hits: 3, dmg: 43, lv: 3, reach: 1.05, yLo: 0.3, yHi: 3.0, inv: { upper: [1, 9] }, rise: 11.5, vx: 1.2, landRc: 22, wallDmg: 16,
      onHit: { launch: [2, 10.5], kd: 'hard', state: 'launch' }, cancel: { su: true }, wind: 'crouch', hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'R', aim: 75 }, pose: 'summit', by: 'armR', fx: 'emberHit', ai: ['antiair', 'ender'] },
    cycA: cyc('Ash Cyclone (light)', '214A', 2, 28, 1.2, { hitY: [[0.75, 2.0], [1.1, 2.2]], rise: 0, onHit: { launch: [1.2, 6.5], state: 'lift' },
      cancel: { sp: ['summitA', 'summitB', 'summitC', 'summitEX'], su: true }, desc: 'Short; pops them up a little for the Summit Fist. The high part passes over a crouch' }),
    cycB: cyc('Ash Cyclone', '214B', 3, 26, 2.2, { rise: 2.8, onHit: { launch: [4, 4], state: 'reel' }, desc: 'Further, three turns; he’s off the floor, over low shots' }),
    cycC: cyc('Ash Cyclone (heavy)', '214C', 5, 24, 3.4, { rc: 26, both: true, wallDmg: 16, onHit: { kd: 'hard', launch: [4.5, 5], state: 'reel' }, desc: 'Longest, five hits, a hard knockdown; very unsafe' }),
    jCycA: jCyc('Air Ash Cyclone (light)', 'j.214A', 2, 24, 1.0),
    jCycB: jCyc('Air Ash Cyclone', 'j.214B', 3, 22, 1.8),
    jCycC: jCyc('Air Ash Cyclone (heavy)', 'j.214C', 4, 22, 2.8, { both: true, onHit: { launch: [4, 4], state: 'reel' }, desc: 'Long and both ways: it can cross them up' }),
    kilnA: { name: 'Kiln Palm (light)', cmd: '41236A', st: 12, ac: 4, rc: 18, dmg: 60, lv: 3, reach: 1.15, yLo: 0.7, yHi: 1.8, lunge: 0.8, follow: ['firing'], fwin: [15, 34],
      onHit: { launch: [3, 3.5], state: 'reel' }, cancel: { su: true }, wind: 'kilnWind', hipsIn: 0.61, pose: 'kilnPalm', by: 'armR', fx: 'kiln', ai: ['poke', 'ender'] },
    kilnB: { name: 'Kiln Palm', cmd: '41236B', st: 15, ac: 4, rc: 20, dmg: 72, lv: 3, reach: 1.15, yLo: 0.7, yHi: 1.8, lunge: 1.3, push: 0.5, follow: ['firing'], fwin: [18, 38],
      onHit: { launch: [4.5, 3.5], state: 'reel' }, cancel: { su: true }, wind: 'kilnWind', hipsIn: 0.6, pose: 'kilnPalm', by: 'armR', fx: 'kiln', ai: ['poke'] },
    kilnC: { name: 'Kiln Palm (heavy)', cmd: '41236C', st: 18, ac: 4, rc: 24, dmg: 95, lv: 4, reach: 1.15, yLo: 0.7, yHi: 1.8, lunge: 2.0, wallDmg: 24, bigCH: true, follow: ['firing'], fwin: [21, 42],
      onHit: { launch: [6, 4], state: 'reel' }, onCH: { launch: [8, 5], wb: true, state: 'reel' }, cancel: { su: true }, wind: 'kilnWind', hipsIn: 0.7, pose: 'kilnPalm', by: 'armR', fx: 'kiln', ai: ['poke'] },
    firing: { name: 'Second Firing', cmd: '6C', only: 'follow', st: 10, ac: 4, rc: 24, dmg: 80, lv: 4, reach: 1.25, yLo: 0.7, yHi: 1.9, lunge: 0.5, wallDmg: 22,
      onHit: { launch: [7.5, 5], wb: true, state: 'reel' }, cancel: { su: true }, wind: 'kilnWind', pose: 'secondFiring', by: 'armL', fx: 'kilnBig', desc: 'The other hand: a bigger burst. Off the wall in the corner. It can wait a little' },
    vaultA: vault('Ridge Vault (short)', '421A', 3.0, { desc: 'A somersault forward with no hitbox; then a follow-up, or none' }),
    vaultB: vault('Ridge Vault', '421B', 4.5),
    vaultC: vault('Ridge Vault (long)', '421C', 6.0, { desc: 'Long enough to land behind them' }),
    ...VAULT,
    driftA: drift('Hollow Drift (short)', '22A', 2.2, 20, { follow: ['grasp'], fwin: [12, 30], ai: ['approach'], desc: 'A short glide forward as a shadow: strikes and shots pass through. Through them if close' }),
    driftB: drift('Hollow Drift (long)', '22B', 4.0, 28, { follow: ['grasp'], fwin: [16, 38], ai: ['approach'], desc: 'A long glide: through them from mid range' }),
    driftC: drift('Hollow Drift (back)', '22C', -3.0, 22, { desc: 'A quick glide back' }),
    grasp: { name: 'Hollow Grasp', cmd: 'B+C', only: 'follow', type: 'grab', st: 4, ac: 3, rc: 36, dmg: 190, reach: 1.0, noRC: 'fail', scene: 'grasp', sceneRc: 18, sceneEndPose: 'ascPalm',
      grabPose: 'reachOut', onHit: { kd: 'hard', state: 'down' }, wind: 'reachOut', pose: 'reachOut', desc: 'Out of a forward drift: he takes their head and drives them into the floor. A command grab; it whiffs on anyone in the air or in stun' },

    /* --------------------------------------------------------------- EX -- */
    orbEX: { name: 'Black Cinder', cmd: '236A+C', kind: 'ex', fallback: 'orbA', type: 'shot', proj: 'cinderBig', size: 0.55, speed: 11, life: 2.6, st: 10, ac: 2, rc: 22, dmg: 30, lv: 3,
      multi: { hits: 4, gap: 5, stick: 3 }, dur: 4, onHit: { kd: 'hard', launch: [4, 5], state: 'reel' }, cancel: { su: true }, wind: 'orbGather', pose: 'orbPush', ai: ['zoning'] },
    jOrbEX: { name: 'Twin Falling Cinders (EX)', cmd: 'j.236A+C', kind: 'ex', fallback: 'jOrbB', ...AIR_ORB, n: 2, gap: 0.08, angs: [26, 52], speed: 11, dmg: 45, lv: 3, ai: ['zoning'],
      desc: 'Two shots on two angles' },
    summitEX: { name: 'Summit Fist (EX)', cmd: '623A+C', kind: 'ex', fallback: 'summitA', st: 4, ac: 14, rc: 30, hits: 5, dmg: 32, lv: 4, reach: 1.05, yLo: 0.2, yHi: 3.2, inv: { strike: [1, 9], throw: [1, 9] },
      rise: 12, vx: 1.2, landRc: 26, noRC: 'fail', wallDmg: 18, onHit: { launch: [1.5, 11], kd: 'hard', state: 'launch' }, wind: 'crouch', hipsIn: 0.7, stretch: { len: 0, max: 0, limb: 'R', aim: 70 }, pose: 'summit', by: 'armR', fx: 'emberHit', ai: ['reversal', 'antiair'],
      desc: 'Invulnerable from the first frame. No Roman Cancel out of it unless it hit' },
    cycEX: cyc('Ash Cyclone (EX)', '214A+C', 6, 24, 3.0, { kind: 'ex', fallback: 'cycA', st: 7, both: true, onHit: { launch: [1.5, 9], state: 'launch' }, ai: ['ender', 'combo'] }),
    jCycEX: jCyc('Air Ash Cyclone (EX)', 'j.214A+C', 5, 22, 3.2, { kind: 'ex', fallback: 'jCycA', both: true, airOnce: 'cycEX' }),
    kilnEX: { name: 'Kiln Palm (EX)', cmd: '41236A+C', kind: 'ex', fallback: 'kilnA', st: 10, ac: 4, rc: 22, dmg: 100, lv: 4, reach: 1.2, yLo: 0.7, yHi: 1.8, lunge: 2.2, wallDmg: 26, blockstun: 22,
      follow: ['firingEX'], fwin: [13, 34], onHit: { launch: [7, 4.5], wb: true, state: 'reel' }, cancel: { su: true }, wind: 'kilnWind', hipsIn: 0.68, pose: 'kilnPalm', by: 'armR', fx: 'kilnBig', ai: ['poke'] },
    firingEX: { name: 'Second Firing (EX)', cmd: '6C', only: 'follow', st: 9, ac: 4, rc: 22, dmg: 95, lv: 4, reach: 1.3, yLo: 0.6, yHi: 2.2, lunge: 0.6, wallDmg: 26,
      onHit: { launch: [2, 10], state: 'launch' }, cancel: { su: true }, wind: 'kilnWind', pose: 'secondFiring', by: 'armL', fx: 'kilnBig' },
    vaultEX: vault('Ridge Vault (EX)', '421A+C', 4.8, { kind: 'ex', fallback: 'vaultA', st: 5, leap: { at: 4, vx: 4.8, vy: 9.4 }, inv: { proj: [1, 30] }, follow: [...VFOL.map(k => k + 'X'), 'vShift'], fwin: [7, 120] }),
    ...VX,
    vShift: { name: 'Vault Shift', cmd: 'j.A+E', only: 'follow', type: 'move', st: 3, ac: 2, rc: 2, fall: [0, -11], fallTo: 'behind', ghostW: [1, 90], diving: true, landRc: 12, trailCol: [0x140a18, 0x3a1448, 0x6a1a2a],
      fd: { onBlock: null, onHit: null }, wind: 'vaultTuck', pose: 'vaultTuck', desc: 'EX vault only: drops straight down behind them. No attack' },
    driftEX: drift('Hollow Drift (EX)', '22A+C', 3.6, 22, { kind: 'ex', fallback: 'driftA', st: 4, rc: 6, glide: { dx: 3.6, from: 5, to: 22 }, ghostW: [5, 22],
      inv: { strike: [1, 22], proj: [1, 22], throw: [5, 20] }, follow: ['grasp'], fwin: [12, 30], ai: ['approach'] }),

    /* -------------------------------------------------------- Overdrives -- */
    pyre: { name: 'Pyre Comet', cmd: '236236A', kind: 'super', type: 'shot', proj: 'cinderBig', speed: 16, life: 1.8, st: 10, ac: 2, rc: 36, dmg: 55, lv: 4, multi: { hits: 5, gap: 5, stick: 2.5 }, dur: 6,
      scaleOnce: true, wallDmg: 20, onHit: { kd: 'hard', launch: [6.5, 5], state: 'reel' }, wind: 'orbGather', pose: 'orbPush', ai: ['zoning', 'ender'],
      desc: 'A great sphere of violet and crimson, very fast, five hits' },
    ashfall: { name: 'Ashfall Rain', cmd: 'j.236236A', kind: 'super', type: 'shot', proj: 'cinder', size: 1.5, speed: 13, life: 2.0, n: 5, gap: 0.07, angs: [20, 32, 44, 56, 68], st: 8, ac: 2, rc: 18,
      dmg: 58, lv: 4, boom: true, oyAt: 1.0, float: 0.2, airHop: 2, landRc: 26, scaleOnce: true, onHit: { kd: 'hard', launch: [2, 4], state: 'down' }, wind: 'orbGather', pose: 'airPush', ai: ['ender'],
      desc: 'Five spheres fanned down from the air; they burst on the floor' },
    breaker: { name: 'Summit Breaker', cmd: '214214B', kind: 'super', st: 6, ac: 6, rc: 40, hits: 5, dmg: 63, lv: 4, reach: 1.35, yLo: 0.3, yHi: 2.6, scaleOnce: true, wallDmg: 24,
      hold: { btn: 'B', max: 24, lv2: 24, col: 0xff3040, lv: [{ at: 12, name: 'Gathered', set: { dmg: 66, onHit: { launch: [7, 8], wb: true, state: 'reel' } } }] },
      onHit: { launch: [2, 12.5], state: 'launch' }, wind: 'breakerWind', hipsIn: 0.63, pose: 'breakerFist', by: 'armR', fx: 'eruption', ai: ['ender'],
      desc: 'Everything in one fist, at close range: up and away. Hold B a moment to gather it and send them back off the wall instead' },
    penances: { name: 'Thousand Penances', cmd: '236236C', kind: 'super', cost: 75, st: 8, ac: 4, rc: 50, dmg: 30, lv: 4, reach: 1.25, yLo: 0.4, yHi: 2.0, lunge: 2.0, inv: { strike: [1, 9], throw: [1, 9] },
      scene: 'penances', sceneLow: 'penancesLow', lowMul: 1.075, sceneDmg: 370, sceneRc: 30, sceneEndPose: 'ascetic', scaleOnce: true, noRC: true, wallDmg: 25,
      sceneOnHit: { kd: 'hard', state: 'down' }, onHit: {}, wind: 'crouch', hipsIn: 0.53, pose: 'kilnPalm', by: 'armR', ai: ['ender'],
      desc: '75 Tension. He closes in; if the first blow lands, a thousand more follow. At a quarter health or less it ends harder' },
    lastOrdeal: { name: 'Last Ordeal', cmd: ['A>4A>6>B>C', 'A>4A>6B>C', '6321463214E'], kind: 'super', ultimate: true, lowHp: 0.25, seqCancel: true, type: 'grab',
      st: 6, ac: 26, rc: 50, dmg: 515, reach: 0.9, glide: { dx: 4.4, from: 6, to: 31 }, grabStates: ['crumple'], inv: { strike: [1, 6] }, noRC: true,
      scene: 'lastOrdeal', scaleOnce: true, sceneRc: 46, sceneEndPose: 'emblemBack', grabPose: 'reachOut', onHit: { kd: 'hard', state: 'down' }, sceneOnHit: { kd: 'hard', state: 'down' }, finWin: true,
      trailCol: [0x000000, 0x1a0c22, 0x9a1e2e], wind: 'glide', pose: 'reachOut', ai: ['mixup'],
      desc: 'At a quarter health or less, with full Tension: he glides at them; if he reaches them standing he takes them into the ash. Can’t be blocked or teched; jump it' },

    /* ----------------------------------------------- awakened (secret) -- */
    jOrbTwin: { name: 'Twin Falling Cinders', cmd: 'j.236C', awake: true, prio: 5, ...AIR_ORB, n: 2, gap: 0.08, angs: [18, 40], speed: 12, ai: ['zoning'],
      desc: 'Awakened: the shallow Falling Cinder comes out as two' },
    pillar: { name: 'Earthsunder Pillar', cmd: '222C', kind: 'super', awake: true, st: 8, ac: 18, rc: 44, hits: 6, dmg: 46, lv: 4, reach: 1.6, both: true, yLo: 0, yHi: 4.5,
      inv: { strike: [1, 12], throw: [1, 12] }, scaleOnce: true, onHit: { launch: [1.5, 12], state: 'launch' }, area: true, wind: 'pyreRaise', pose: 'pillarFist', by: 'armR', fx: 'pillar', shake: 0.4, ai: ['reversal', 'antiair'],
      desc: 'Awakened: his fist into the floor and a pillar of crimson and violet all round him' },
    pyreHand: { name: 'Hand of the Pyre', cmd: '214214C', kind: 'super', awake: true, st: 14, ac: 6, rc: 40, hits: 4, dmg: 75, lv: 4, reach: 1.5, yLo: 0.3, yHi: 2.4, lunge: 1.6, wallDmg: 30, scaleOnce: true,
      onHit: { launch: [9, 5], wb: true, state: 'reel' }, wind: 'pyreRaise', hipsIn: 0.7, pose: 'pyreBlast', by: 'armR', fx: 'emberHit', fxHit: 'eruption', ai: ['ender'],
      desc: 'Awakened: he walks in with a mass of fire over his hand and lets it go at point-blank range' },
    vigil: { name: 'Vigil of Seven Stones', cmd: '2D+E', kind: 'command', type: 'vigil', prio: 300, st: 60, ac: 1500, rc: 40, chainIn: false, cancel: { chain: false, sp: false, su: false },
      fd: { onBlock: null, onHit: null }, wind: 'kneel', pose: 'meditate', desc: 'Hidden: hold 2+D+E for a second. He sits 25 seconds; a hit ends it, D gets him up. Then he is awakened for the round' },

    /* ------------------------------------------------------------ shield -- */
    shieldCounter: { name: 'Shield Counter', cmd: 'D', kind: 'special', only: 'shield', st: 7, ac: 4, rc: 22, dmg: 55, lv: 3, inv: 8, reach: 1.15, push: 0.6,
      onHit: { launch: [6, 5], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' }, wind: 'palmWind', pose: 'kilnPalm', by: 'armR', fx: 'kiln' },
  },
  assist: { name: 'Cinder Orb', type: 'shot', proj: 'cinder', dmg: 0.5, speed: 8, pose: 'orbPush', wind: 'orbGather', desc: 'A sphere of dark energy across the screen.' },
};
