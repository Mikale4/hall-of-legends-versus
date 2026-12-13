/* ============================================================================
   bulwark.js -- the first fighter of the roster: a super heavyweight grappler
   (the owner's spec, temporary ID ARMORED_TITAN; docs/characters/bulwark.md
   walks it item by item). All data is in frames at 60 FPS (engine.js).

   Damage: the spec's "125% damage" is in these numbers already. Nothing
   multiplies them again (defMod 1, no attack multiplier on moves); the
   command grabs use the spec's own percentages of a standard 1000 health.
   ========================================================================== */
const KARA = ['buster', 'fistF', 'fistB', 'breach', 'knuckle', 'slide'];

export const BULWARK = {
  name: 'Bulwark', title: 'The Walking Fortress', role: 'Grappler', hue: '#d8742e', look: 'bulwark', stance: 'titan',
  hp: 1250, defMod: 1, atk: 125, def: 60, reach: 1.4,
  archetype: 'Super heavyweight grappler',
  strengths: 'Huge damage, the longest command grab, armour, answers to every escape',
  weaknesses: 'No forward dash or air dash, the slowest walk, a huge body to hit',
  quote: 'Stand down. I would rather not do that again.',
  bio: 'A soldier built like a siege wall, in gauntlets that could fold a cannon. Off duty he keeps a garden and feeds the birds that nest in the barracks eaves.',
  ai: { style: 'grapple' },
  steam: true, guardPose: 'guardUp',
  stretchLook: { col: 0xa8aeb6, band: 0x34363c, bands: 3, thick: 0.72, glow: 0xff9a3a },   // the gauntlet's piston
  size: { h: 1.35, w: 1.4 },
  move: {
    walk: 2.15, back: 1.45, dash: 'none', backdash: 'heavy', bd: { vx: 4.4, vy: 0, inv: 6, dur: 30, move: 0.5 },
    jump: 9.4, jumpX: 2.0, grav: 27, jumps: 2, airdash: 0, airBack: false, superJump: true,
    pre: 6, land: 4, heavy: true, gait: 'stomp', step: 1.4, guard: 'strong',
  },
  techniques: [
    { name: 'Kara Titan Buster', cmd: '632146B~A', desc: 'The knee’s first 3 frames cancel into the grab, which carries its step forward. Never the Skyfall Buster, and no Tension is spent until it is settled' },
    { name: 'Kara Twin Hammer', cmd: '236B~A', desc: 'A longer forward Twin Hammer' },
    { name: 'Kara Twin Hammer (back)', cmd: '2146B~A', desc: 'The back hammer, started with a step in' },
    { name: 'Kara Breach Charge', cmd: '2146B~C', desc: 'The explosion from further out' },
    { name: 'Kara Furnace Grip', cmd: '6236B~C', desc: 'The anti-air catch with a step forward' },
    { name: 'Kara Earthshaker', cmd: '2366B~B', desc: 'The body slam reaches further' },
    { name: 'Ram Brake', cmd: '[←]→C, A', desc: 'Stops the Steam Ram dead: walk-free approach, then grab, block or strike' },
    { name: 'Charge on the move', cmd: 'hold ← ↙ ↖', desc: 'Charge keeps building through blocks, normals, crouching and knockdowns; a buffered [←]→C comes out the moment he is free' },
  ],
  // what Palimpsest copies when its Analysis of him is complete (js/palimpsest.js addReplicas: 236E, EX 236A+E): his Titan Buster,
  // rewritten in liquid at 85% of its reward (no scene: a plain command grab)
  replica: { name: 'Tidal Buster', src: 'buster', cat: 'command grab',
    move: { type: 'grab', st: 5, ac: 2, rc: 45, dmg: 280, lv: 4, reach: 1.45, noRC: 'capture', grabPose: 'hug', onHit: { kd: 'hard', state: 'down' }, wind: 'hug', pose: 'hug', ai: ['mixup'] },
    ex: { st: 4, dmg: 295, reach: 1.5 },
    desc: 'His Titan Buster in liquid: a command grab that drives them into the floor (280). EX: quicker, a little more reach (295)' },
  moves: {
    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Steel Jab', cmd: '5A', st: 6, ac: 3, rc: 10, dmg: 28, reach: 1.4, yLo: 0.95, yHi: 2.6, rapid: 2, stretch: { len: 0, max: 0.7, limb: 'R' }, pose: 'punchR', ai: ['poke'] },
    '5B': { name: 'Heavy Boot', cmd: '5B', st: 9, ac: 3, rc: 15, dmg: 42, reach: 1.6, yLo: 0.3, yHi: 1.7, wind: 'charge', hipsIn: 0.6, by: 'legR', pose: 'boot', ai: ['poke'] },
    cC: { name: 'Crushing Uppercut', cmd: 'c.5C', st: 8, ac: 4, rc: 17, dmg: 62, lv: 3, reach: 1.4, yHi: 3.0, blockstun: 22, hitstun: 24, wind: 'crouch', stretch: { len: 0, max: 0.9, limb: 'R' }, hipsIn: 0.28, pose: 'uppercut', cancel: { jc: 'hit' }, ai: ['poke'] },
    fC: { name: 'Extending Steel Arm', cmd: 'f.5C', st: 13, ac: 4, rc: 22, dmg: 55, lv: 2, reach: 2.4, yLo: 0.8, yHi: 2.1, blockstun: 16, ext: { len: 1.4, from: 13, to: 34 }, stretch: { len: 1.2, max: 1.6, limb: 'R' }, wind: 'charge', pose: 'straight', ai: ['poke'] },
    '4C': { name: 'Industrial Straight', cmd: '4C', st: 17, ac: 4, rc: 26, dmg: 95, lv: 4, reach: 2.15, yLo: 0.6, yHi: 2.3, hitstop: 16, wallDmg: 18, bigCH: true,
      onHit: { launch: [3.5, 7.2], state: 'lift' }, onCH: { crumple: 56 },
      cancel: { chain: false, sp: true, su: true }, stretch: { len: 0.9, max: 1.4, limb: 'R' }, wind: 'charge', pose: 'straight', ai: ['poke'] },
    dust: { name: 'Armored Dust', cmd: '5E', kind: 'dust', st: 24, ac: 4, rc: 26, dmg: 70, lv: 3, guard: 'high', reach: 1.7, yLo: 0.3, yHi: 2.6,
      hold: { btn: 'E', max: 20, lv2: 20 }, onCharged: { dmg: 90, homing: true, guardCrush: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, hipsIn: 0.4, pose: 'hammerDown', shake: 0.25, fx: 'vent', ai: ['mixup'] },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Low Steel Jab', cmd: '2A', st: 5, ac: 3, rc: 9, dmg: 25, reach: 1.3, yLo: 0.2, yHi: 1.5, rapid: 2, stretch: { len: 0, max: 0.7, limb: 'R' }, pose: 'palmLow', ai: ['poke'] },
    '2B': { name: 'Low Boot', cmd: '2B', st: 8, ac: 3, rc: 13, dmg: 36, guard: 'low', reach: 1.55, yHi: 0.8, wind: 'crouch', hipsIn: 0.7, by: 'legR', pose: 'lowBoot', ai: ['poke'] },
    '2C': { name: 'Rising Steel', cmd: '2C', st: 10, ac: 5, rc: 18, dmg: 55, lv: 3, reach: 1.35, yLo: 0.3, yHi: 3.3, hitstun: 22, cancel: { jc: 'hit' }, wind: 'crouch', stretch: { len: 0, max: 0.9, limb: 'R' }, hipsIn: 0.28, pose: 'uppercut', ai: ['antiair'] },
    '3C': { name: 'Titan Launcher', cmd: '3C', st: 12, ac: 5, rc: 26, dmg: 70, lv: 3, reach: 1.4, yLo: 0.3, yHi: 3.7, bigCH: true,
      onHit: { launch: [0.8, 10.5], state: 'launch' }, onCH: { launch: [0.8, 12], untech: 70, state: 'launch' },
      cancel: { chain: false, jc: 'hit', sp: ['knuckle', 'knuckleEX', 'tackle'], su: true }, wind: 'crouch', stretch: { len: 0, max: 0.9, limb: 'R' }, hipsIn: 0.28, pose: 'uppercut', ai: ['launcher'] },
    sweep: { name: 'Seismic Sweep', cmd: '2E', kind: 'dust', st: 13, ac: 4, rc: 26, dmg: 70, lv: 3, guard: 'low', reach: 2.0, yHi: 0.8,
      onHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: true, su: true }, wind: 'crouch', hipsIn: 0.7, by: 'legR', pose: 'sweepLeg', shake: 0.12, ai: ['ender', 'poke'] },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Anti-Air Forearm', cmd: '6A', st: 10, ac: 4, rc: 18, dmg: 55, lv: 2, reach: 1.35, yLo: 1.0, yHi: 3.5, inv: { upper: [4, 14] },
      onHit: { launch: [1.5, 6], state: 'lift' }, onCH: { launch: [1.5, 8.5], state: 'lift' }, wind: 'crouch', stretch: { len: 0, max: 0.8, limb: 'R' }, hipsIn: 0.28, pose: 'forearm', ai: ['antiair'] },
    '6B': { name: 'Advancing Knee', cmd: '6B', st: 14, ac: 3, rc: 16, dmg: 50, lv: 2, reach: 1.35, yLo: 0.6, yHi: 2.1, lunge: 1.0,
      kara: 3, karaInto: KARA, karaPush: 5.4, wind: 'charge', hipsIn: 0.6, by: 'legR', pose: 'knee', ai: ['poke'] },
    '6C': { name: 'Colossal Straight', cmd: '6C', st: 20, ac: 5, rc: 30, dmg: 90, lv: 4, reach: 2.9, yLo: 0.7, yHi: 2.3, lunge: 0.4, blockstun: 20, wallDmg: 20, bigCH: true,
      ext: { len: 1.7, from: 20, to: 42 }, stretch: { len: 1.7, max: 2.5, limb: 'R' }, onHit: { launch: [7, 4], wb: true, state: 'reel' }, onCH: { launch: [9, 5], wb: true, state: 'reel' },
      chainIn: false, cancel: { chain: false, sp: false, su: true }, wind: 'charge', pose: 'straight', ai: ['poke'] },
    '6E': { name: 'Hydraulic Breaker', cmd: '6E', kind: 'dust', st: 26, ac: 4, rc: 28, dmg: 80, lv: 3, guard: 'high', reach: 1.75, yLo: 0.2, yHi: 2.6, guardDmg: 30,
      hold: { btn: 'E', max: 24, lv2: 24 }, onCharged: { dmg: 100, guardDmg: 45 }, onCH: { gb: true, state: 'down' },
      chainIn: false, cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, hipsIn: 0.4, pose: 'hammerDown', shake: 0.3, fx: 'vent', ai: ['mixup'] },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Airborne Jab', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 26, reach: 1.25, yLo: -0.4, yHi: 2.2, rapid: 2, stretch: { len: 0, max: 0.7, limb: 'R' }, hipsIn: 0.5, pose: 'punchR' },
    jB: { name: 'Airborne Boot', cmd: 'j.B', st: 7, ac: 4, rc: 11, dmg: 36, reach: 1.3, yLo: -0.7, yHi: 1.5, cancel: { jc: 'hit' }, by: 'legR', pose: 'airBoot' },
    jC: { name: 'Aerial Steel Arm', cmd: 'j.C', st: 10, ac: 4, rc: 14, dmg: 55, lv: 3, reach: 1.75, yLo: -0.4, yHi: 2.0, cancel: { jc: 'hit' }, stretch: { len: 0.8, max: 1.4, limb: 'R' }, wind: 'charge', pose: 'straight' },
    j2C: { name: 'Falling Fortress', cmd: 'j.2C', st: 11, ac: 6, rc: 16, dmg: 65, lv: 3, reach: 1.35, yLo: -1.5, yHi: 1.0, blockstun: 20, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown' },
    airDust: { name: 'Aerial Crusher', cmd: 'j.E', kind: 'dust', st: 14, ac: 5, rc: 20, dmg: 70, lv: 3, guard: 'high', reach: 1.45, yLo: -1.0, yHi: 1.7, airHop: 2.5,
      onHit: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown', ai: ['ender'] },

    /* ------------------------------------------------------------ throws -- */
    throw: { name: 'Forward Throw', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 100, lv: 3, range: 1.2, wind: 'hug', pose: 'slam', onHit: { kd: 'hard', launch: [6, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Back Throw', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 100, lv: 3, range: 1.2, behind: true, wind: 'hug', pose: 'slam', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Air Throw', cmd: ['j.B+C', 'j.6B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 90, lv: 3, range: 1.2, airThrow: true, wind: 'hug', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -9] } },
    airBackThrow: { name: 'Air Back Throw', cmd: 'j.4B+C', kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 90, lv: 3, range: 1.2, airThrow: true, behind: true, wind: 'hug', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -9] } },

    /* ---------------------------------------------------------- specials -- */
    buster: { name: 'Titan Buster', cmd: '632146A', type: 'grab', st: 5, ac: 2, rc: 45, dmg: 330, reach: 1.55, scene: 'buster', sceneRc: 14, noRC: 'capture',
      grabPose: 'hug', onHit: { kd: 'hard', state: 'down' }, wind: 'hug', pose: 'hug', ai: ['mixup'],
      desc: 'Jumps with them and drives them into the floor' },
    knuckle: { name: 'Furnace Grip', cmd: '623C', st: 9, ac: 6, rc: 30, dmg: 130, lv: 3, reach: 1.55, yLo: 0.9, yHi: 3.7, airOnly: true, capture: true, inv: { upper: [5, 14] },
      onHit: { launch: [4, 7], kd: 'hard', state: 'lift' }, wallDmg: 10, wind: 'crouch', pose: 'catchHigh', ai: ['antiair'],
      desc: 'Catches an airborne rival in the gauntlet and sets it off' },
    tackle: { name: 'Rocket Shoulder', cmd: '623B', st: 10, ac: 12, rc: 22, dmg: 110, lv: 3, reach: 1.35, yLo: 0.6, yHi: 2.7, rise: 9, vx: 5.5, landRc: 18, wallDmg: 18,
      onHit: { launch: [6, 6], kd: 'hard', state: 'reel' }, wind: 'crouch', hipsIn: 0.6, pose: 'shoulder', fx: 'vent', ai: ['antiair'] },
    fistF: { name: 'Twin Hammer', cmd: '236A', st: 18, ac: 3, rc: 4, dmg: 85, lv: 3, guard: 'high', reach: 1.35, yLo: -0.6, yHi: 1.8, blockstun: 16,
      leap: { at: 5, vx: 4.2, vy: 7.5 }, landRc: 14, fd: { onBlock: -6 }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown', ai: ['approach', 'mixup'],
      desc: 'Leaps forward and brings both fists down: an overhead' },
    fistB: { name: 'Twin Hammer (back)', cmd: '214A', st: 18, ac: 3, rc: 4, dmg: 80, lv: 3, guard: 'high', reach: 1.35, yLo: -0.6, yHi: 1.8, blockstun: 18,
      leap: { at: 5, vx: -3.2, vy: 7.5 }, landRc: 10, fd: { onBlock: 2 }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown', ai: ['mixup'],
      desc: 'Leaps back from them, fists first: an overhead' },
    slide: { name: 'Earthshaker', cmd: '236B', st: 20, ac: 4, rc: 34, dmg: 90, lv: 3, guard: 'unblockable', reach: 1.45, yLo: 0, yHi: 0.9,
      armor: { hits: 1, from: 6, to: 20 }, quake: { speed: 15, life: 1.0 }, onHit: { kd: 'soft', state: 'down' }, wallDmg: 6,
      wind: 'hammerUp', hipsIn: 0.6, pose: 'flop', shake: 0.35, ai: ['zoning'],
      desc: 'Throws himself on the floor: damage up close, a shockwave across the floor that knocks down (no damage)' },
    ram: { name: 'Steam Ram', cmd: '[4]6C', charge: 25, st: 22, ac: 4, rc: 26, dmg: 120, lv: 4, reach: 1.45, yLo: 0.3, yHi: 2.4, lunge: 4.0, stopOnHit: true, blockstun: 18,
      armor: { hits: 1, from: 1, to: 25, lows: false }, follow: ['ramBrake'], fwin: [3, 22], wallDmg: 22,
      onHit: { launch: [8, 4], kd: 'hard', wb: true, state: 'reel' }, cancel: { sp: false, su: true }, wind: 'charge', pose: 'hammerDown', fx: 'vent', ai: ['approach'],
      desc: 'An armoured rush across the floor' },
    ramBrake: { name: 'Ram Brake', cmd: 'A', only: 'follow', type: 'brake', st: 1, ac: 1, rc: 14, brake: 11, cancel: { chain: false, sp: false, su: false }, wind: 'guardUp', pose: 'guardUp',
      desc: 'Plants the boots and stops' },
    flick: { name: 'Iron Flick', cmd: '214B', type: 'reflect', st: 12, ac: 5, rc: 20, dmg: 50, lv: 2, reach: 1.25, yLo: 0.8, yHi: 2.5, hold: { btn: 'B', max: 30, lv2: 30 },
      reflMul: 1.25, wind: 'guardUp', stretch: { len: 0, max: 0.6, limb: 'R' }, pose: 'flick', desc: 'A flick of one finger: sends projectiles back (not Overdrives) and strikes up close' },
    breach: { name: 'Breach Charge', cmd: '214C', st: 28, ac: 3, rc: 12, dmg: 120, lv: 4, reach: 1.5, yLo: 0.3, yHi: 2.5, blockstun: 28, hitstop: 16, guardDmg: 45, wallDmg: 20,
      onHit: { launch: [5, 5], kd: 'hard', state: 'reel' }, wind: 'guardUp', stretch: { len: 0, max: 0.9, limb: 'R' }, pose: 'straight', fx: 'blast', ai: ['mixup'],
      desc: 'Opens the gauntlet and sets off an explosion: crushes guards, far ahead on block' },

    /* --------------------------------------------------------------- EX -- */
    busterEX: { name: 'Titan Buster EX', cmd: '632146A+C', kind: 'ex', type: 'grab', st: 5, ac: 3, rc: 40, dmg: 380, reach: 1.75, scene: 'busterEX', sceneRc: 10, noRC: 'capture',
      grabPose: 'hug', fallback: 'buster', onHit: { kd: 'hard', state: 'down' }, wind: 'hug', pose: 'hug', ai: ['mixup'] },
    knuckleEX: { name: 'Furnace Grip EX', cmd: '623A+C', kind: 'ex', st: 6, ac: 9, rc: 28, hits: 3, dmg: 55, lv: 3, reach: 1.65, yLo: 0.8, yHi: 4.1, airOnly: true, capture: true, captureStop: 9,
      inv: { upper: [1, 18] }, fallback: 'knuckle', onHit: { launch: [4, 8], kd: 'hard', state: 'lift' }, wind: 'crouch', pose: 'catchHigh', ai: ['antiair'] },
    fistFEX: { name: 'Twin Hammer EX', cmd: '236A+C', kind: 'ex', st: 15, ac: 3, rc: 4, dmg: 100, lv: 3, guard: 'high', reach: 1.4, yLo: -0.6, yHi: 1.8, blockstun: 22,
      leap: { at: 4, vx: 5.6, vy: 7.2 }, landRc: 12, fd: { onBlock: 1 }, fallback: 'fistF', onHit: { gb: true, state: 'down' }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown', ai: ['approach'] },
    fistBEX: { name: 'Twin Hammer (back) EX', cmd: '214A+C', kind: 'ex', st: 15, ac: 3, rc: 4, dmg: 100, lv: 3, guard: 'high', reach: 1.4, yLo: -0.6, yHi: 1.8, blockstun: 22,
      leap: { at: 4, vx: -4.2, vy: 7.8 }, landRc: 8, fd: { onBlock: 4 }, fallback: 'fistB', onCH: { gb: true, state: 'down' }, wind: 'hammerUp', stretch: { len: 0, max: 0.8, limb: 'LR' }, pose: 'hammerDown' },
    ramEX: { name: 'Steam Ram EX', cmd: '[4]6A+C', kind: 'ex', charge: 25, st: 18, ac: 4, rc: 22, dmg: 140, lv: 4, reach: 1.5, yLo: 0.3, yHi: 2.4, lunge: 4.4, stopOnHit: true, blockstun: 20,
      armor: { hits: 2, from: 1, to: 21, lows: false }, follow: ['ramBrakeEX'], fwin: [3, 18], wallDmg: 26, fallback: 'ram',
      onHit: { launch: [9, 5], kd: 'hard', wb: true, state: 'reel' }, cancel: { sp: false, su: true }, wind: 'charge', pose: 'hammerDown', fx: 'vent', ai: ['approach'] },
    ramBrakeEX: { name: 'Ram Brake', cmd: 'A', only: 'follow', type: 'brake', st: 1, ac: 1, rc: 10, brake: 13, cancel: { chain: false, sp: false, su: false }, wind: 'guardUp', pose: 'guardUp' },
    breachEX: { name: 'Breach Charge EX', cmd: '214B+C', kind: 'ex', st: 22, ac: 6, rc: 12, hits: 2, dmg: 75, lv: 4, reach: 1.75, yLo: 0.3, yHi: 2.6, blockstun: 30, hitstop: 14, guardDmg: 60, wallDmg: 24,
      fallback: 'breach', onHit: { launch: [6, 6], kd: 'hard', state: 'reel' }, wind: 'guardUp', stretch: { len: 0, max: 0.9, limb: 'R' }, pose: 'straight', fx: 'blast', ai: ['mixup'] },

    /* --------------------------------------------------------- Overdrives -- */
    skyfall: { name: 'Skyfall Buster', cmd: '632146B', kind: 'super', type: 'grab', grabAir: true, comboGrab: true, st: 6, ac: 14, rc: 30, dmg: 420, reach: 1.6, grabY: [-0.8, 2.9],
      rise: 9.5, vx: 1.2, landRc: 34, inv: { strike: [1, 12], throw: [1, 12] }, noRC: true, scene: 'skyfall', sceneRc: 18, grabPose: 'hug',
      onHit: { kd: 'hard', state: 'down' }, wind: 'crouch', pose: 'hug', ai: ['antiair'],
      desc: 'Rockets up, catches them in the air and rides them down: misses anyone on the ground' },
    rampart: { name: 'Rampart Wave', cmd: '632146C', kind: 'super', type: 'shot', proj: 'barrier', speed: 2.6, life: 2.4, multi: { hits: 6, gap: 10 }, st: 9, ac: 2, rc: 40, dmg: 40,
      inv: { strike: [1, 11], proj: [1, 20] }, wallDmg: 8, onHit: { launch: [4, 7], kd: 'hard', state: 'reel' }, wind: 'guardUp', pose: 'straight', ai: ['zoning', 'reversal'],
      desc: 'A wall of light that walks across the stage ahead of him' },
    apocalypse: { name: 'Apocalyptic Titan Breaker', cmd: '6321463214E', kind: 'super', ultimate: true, type: 'grab', st: 14, ac: 3, rc: 50, dmg: 530, reach: 1.15,
      scene: 'apocalypse', sceneRc: 24, noRC: true, grabPose: 'hug', onHit: { kd: 'hard', state: 'down' }, wind: 'guardUp', pose: 'hug', fx: 'vent', ai: ['mixup'],
      desc: 'Full Tension. A slam, a rocket ride into the sky and a crater' },

    /* ------------------------------------------------------------ shield -- */
    shieldCounter: { name: 'Shield Counter', cmd: 'D', kind: 'special', only: 'shield', st: 7, ac: 4, rc: 22, dmg: 60, lv: 3, inv: 8, reach: 1.55, push: 0.6,
      onHit: { launch: [6, 5], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' }, wind: 'guardUp', stretch: { len: 0, max: 0.8, limb: 'R' }, pose: 'forearm' },
  },
  assist: { name: 'Steam Ram', type: 'rush', dmg: 0.32, state: 'reel', lunge: 3.2, reach: 1.4, pose: 'hammerDown', wind: 'charge', desc: 'Rushes in from behind you, armoured, and knocks them back.' },
  chase: [{ on: 'down', name: 'Earthshaker', mult: 0.7, hits: 1, to: 'lift', move: 'scoop' }],
};
