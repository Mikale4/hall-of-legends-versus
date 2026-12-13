/* ============================================================================
   myriad.js -- Myriad, Curator of the Thousand Beasts: the owner's second
   fighter (spec BLACK_MENAGERIE; an original character: name, look and the
   renamed moves are ours, the gameplay is the spec's). A zoner and setplay
   summoner: creatures from his coat hold the screen while he walks in behind
   them. docs/characters/myriad.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's 105% damage is in these numbers;
   nothing multiplies them again. Values the spec doesn't give are untuned
   starting values (no balance changes until the owner's group has played
   the full roster).

   Creatures (beasts) are the engine's creature system (game.js "creatures"):
   a summon move lets one loose; it acts on its own until it hits, is blocked,
   is destroyed, is recalled (4E) or runs out of time. Stocks (Specimens)
   come back one every 120 frames.
   ========================================================================== */
const SUMMON = { free: ['command', 'recall'] };          // a summon's recovery can go straight into 6E or 4E
const fdSummon = { onBlock: null, onHit: null };          // the creature's advantage depends on where it meets them

export const MYRIAD = {
  name: 'Myriad', title: 'Curator of the Thousand Beasts', role: 'Summoner', hue: '#8a1c2c', look: 'myriad', stance: 'curator',
  hp: 1100, defMod: 1, atk: 105, def: 50, reach: 1.3,
  archetype: 'Long-range summoner and setplay zoner',
  strengths: 'The longest normals, creatures that hold the screen on their own, layered high, low and cross-up pressure',
  weaknesses: 'Slow walk and slow attacks, few fast answers up close, one creature at a time on a limited stock',
  quote: 'Hold still. Every collection has room for one more.',
  bio: 'A tall, quiet man in a long black mantle who catalogues the living things he keeps inside it. He tags every specimen by hand and has never once lost one.',
  ai: { style: 'zone' },
  guardPose: 'guardUp',
  capeSwing: 0.45,                                                                // the mantle is long and heavy: it sways, it does not fly out
  intro: 'myriadIntro', wins: ['myriadRaven', 'myriadWolves', 'myriadEyes'],   // spec section 30 (game.js SHOW)
  stretchLook: { col: 0x141219, band: 0x6e0c16, bands: 2, thick: 1.0, metal: 0.1, rough: 0.8 },   // the arm turned beast: black hide
  size: { h: 1.04, w: 1.08 },
  move: {
    walk: 2.64, back: 2.08, dash: 'run', runV: 6.6, backdash: 'hop', jump: 9.4, jumpX: 2.9, grav: 24, jumps: 2, airdash: 1, airBack: true, superJump: true,
    gait: 'stride', step: 1.15,
  },
  resource: { name: 'Specimens', max: 6, start: 6, regen: 120, pause: 30, instRegen: 2, pips: true },
  // the projectile rule (owner, every fighter; game.js): his creatures are his projectiles, so one at a time. A
  // creature move, the Throne included, waits until the last creature has resolved
  techniques: [
    { name: 'Held raven', cmd: '236[B]', desc: 'Keep B held: the raven waits overhead (up to 150 frames). Let go, or 6E, and it dives at where they are then' },
    { name: 'Held stag', cmd: '214[B]', desc: 'Keep B held: the stag waits beside him. Let go, or 6E, and it charges' },
    { name: 'Predatory Command', cmd: '6E', desc: 'Sends every waiting creature now (ravens, stag, vipers); straight out of a summon’s recovery' },
    { name: 'Return to Darkness', cmd: '4E', desc: 'Takes back the creatures that haven’t struck: one Specimen back for each' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Black Crow as a bird of ink, a shot at chest height (85%)
  replica: { name: 'Ink Raven', src: 'crow', cat: 'projectile',
    move: { type: 'shot', proj: 'psRep', size: 0.9, speed: 7.5, life: 2.4, st: 13, ac: 2, rc: 18, dmg: 38, lv: 2, oyAt: 1.35, ai: ['zoning'] },
    ex: { st: 11, speed: 9.5, dmg: 41, hitstun: 22 },
    desc: 'His Black Crow as a bird of ink: a slow shot at chest height (38). EX: faster, quicker, more hitstun (41)' },
  moves: {
    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Predator’s Touch', cmd: '5A', st: 5, ac: 3, rc: 9, dmg: 23, reach: 1.25, yLo: 0.9, yHi: 1.95, rapid: 2, stretch: { len: 0.15, max: 0.6, limb: 'R', head: 'claw', aim: 25 }, pose: 'claw', ai: ['poke'] },
    '5B': { name: 'Wolf’s Fang', cmd: '5B', st: 9, ac: 4, rc: 14, dmg: 36, reach: 1.8, yLo: 0.7, yHi: 1.75, stretch: { len: 0.5, max: 0.95, limb: 'R', head: 'wolf', aim: 20 }, wind: 'coatOpen', pose: 'reach', ai: ['poke'] },
    cC: { name: 'Devouring Mass', cmd: 'c.5C', st: 9, ac: 9, rc: 18, hits: 3, dmg: 20, lv: 3, reach: 1.45, yLo: 0.3, yHi: 2.6, blockstun: 20,
      onHit: { launch: [1, 5.5], state: 'lift' }, cancel: { jc: 'hit' }, stretch: { len: 0.25, max: 0.8, limb: 'LR', head: 'maw', aim: 20 }, wind: 'coatOpen', pose: 'devour', ai: ['poke'] },
    fC: { name: 'Abyssal Jaws', cmd: 'f.5C', st: 14, ac: 5, rc: 24, dmg: 58, lv: 3, reach: 2.75, yLo: 0.65, yHi: 1.9, bigCH: true, hitstun: 30,
      ext: { len: 1.5, from: 14, to: 32 }, onCH: { launch: [5, 5.5], state: 'reel' }, cancel: { chain: false, sp: true, su: true },
      stretch: { len: 1.35, max: 1.95, limb: 'R', head: 'serpent', aim: 15 }, wind: 'coatOpen', pose: 'reach', ai: ['poke'] },
    '4C': { name: 'Horned Execution', cmd: '4C', st: 18, ac: 4, rc: 26, dmg: 82, lv: 4, reach: 1.95, yLo: 0.4, yHi: 2.2, wallDmg: 18, bigCH: true,
      onHit: { launch: [6.5, 4], state: 'reel' }, onCH: { launch: [8, 5], wb: true, state: 'reel' }, cancel: { chain: false, sp: true, su: true },
      stretch: { len: 0.6, max: 1.15, limb: 'R', head: 'stag', aim: 20 }, wind: 'coatOpen', pose: 'gore', ai: ['poke'] },
    dust: { name: 'Crown of Teeth', cmd: '5E', kind: 'dust', st: 22, ac: 4, rc: 24, dmg: 63, lv: 3, guard: 'high', reach: 1.6, yLo: 0.3, yHi: 2.7,
      hold: { btn: 'E', max: 24, lv2: 24 }, onCharged: { dmg: 82, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, stretch: { len: 0.2, max: 0.7, limb: 'R', head: 'maw', aim: 25 }, wind: 'hammerUp', pose: 'hammerDown', shake: 0.2, ai: ['mixup'] },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Crawling Claw', cmd: '2A', st: 5, ac: 3, rc: 9, dmg: 21, reach: 1.2, yLo: 0.2, yHi: 1.4, rapid: 2, stretch: { len: 0.15, max: 0.6, limb: 'R', head: 'claw', aim: 25 }, pose: 'palmLow', ai: ['poke'] },
    '2B': { name: 'Serpent’s Bite', cmd: '2B', st: 8, ac: 4, rc: 14, dmg: 32, guard: 'low', reach: 1.95, yHi: 0.75, ext: { len: 0.6, from: 8, to: 15 },
      stretch: { len: 0.7, max: 1.15, limb: 'R', head: 'serpent', aim: 20 }, wind: 'crouch', pose: 'palmLow', ai: ['poke'] },
    '2C': { name: 'Crawling Abomination', cmd: '2C', st: 11, ac: 9, rc: 22, hits: 3, dmg: 17, lv: 3, guard: 'low', reach: 2.05, yHi: 0.8,
      onHit: { kd: 'soft', state: 'down' }, stretch: { len: 0.6, max: 1.2, limb: 'R', head: 'maw', aim: 20 }, wind: 'crouch', pose: 'palmLow', ai: ['poke', 'ender'] },
    '3C': { name: 'Rising Predator', cmd: '3C', st: 11, ac: 5, rc: 26, dmg: 62, lv: 3, reach: 1.4, yLo: 0.3, yHi: 3.5, bigCH: true,
      onHit: { launch: [0.8, 10.5], state: 'launch' }, onCH: { launch: [0.8, 12], untech: 70, state: 'launch' },
      cancel: { chain: false, jc: 'hit', sp: true, su: true }, stretch: { len: 0.2, max: 0.9, limb: 'R', head: 'maw', aim: 45 }, wind: 'crouch', pose: 'uppercut', ai: ['launcher', 'antiair'] },
    sweep: { name: 'Swarming Sweep', cmd: '2E', kind: 'dust', st: 12, ac: 5, rc: 22, dmg: 55, lv: 3, guard: 'low', reach: 2.2, yHi: 0.6,
      onHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: true, su: true }, stretch: { len: 0.9, max: 1.3, limb: 'R', head: 'serpent', aim: 15 }, wind: 'crouch', pose: 'palmLow', ai: ['ender', 'poke'] },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Raven’s Wing', cmd: '6A', st: 9, ac: 5, rc: 17, dmg: 45, lv: 2, reach: 1.4, yLo: 1.0, yHi: 3.3, inv: { upper: [3, 13] },
      onHit: { launch: [1.5, 6], state: 'lift' }, onCH: { launch: [1.5, 8.5], state: 'lift' }, stretch: { len: 0.35, max: 1.2, limb: 'R', head: 'raven', aim: 85 }, wind: 'crouch', pose: 'wingUp', ai: ['antiair'] },
    '6B': { name: 'Hunting Leap', cmd: '6B', st: 13, ac: 4, rc: 17, dmg: 40, lv: 2, reach: 1.55, yLo: 0.6, yHi: 2.0, lunge: 1.1,
      stretch: { len: 0.3, max: 0.8, limb: 'R', head: 'wolf', aim: 20 }, wind: 'coatOpen', pose: 'reach', ai: ['approach'] },
    '6C': { name: 'Bear’s Descent', cmd: '6C', st: 22, ac: 5, rc: 28, dmg: 82, lv: 4, guard: 'high', reach: 1.65, yLo: 0.2, yHi: 2.8, wallDmg: 18, bigCH: true,
      onCH: { gb: true, state: 'down' }, chainIn: false, cancel: { chain: false, sp: false, su: true },
      stretch: { len: 0.2, max: 0.8, limb: 'LR', head: 'claw', aim: 25 }, wind: 'hammerUp', pose: 'hammerDown', shake: 0.25, ai: ['mixup'] },
    command: { name: 'Predatory Command', cmd: '6E', kind: 'command', type: 'command', need: 'command', st: 6, ac: 2, rc: 12,
      cancel: { chain: false, sp: false, su: false }, wind: 'raise', pose: 'beckon', desc: 'Every waiting creature attacks now' },
    recall: { name: 'Return to Darkness', cmd: '4E', kind: 'command', type: 'recall', need: 'recall', st: 8, ac: 2, rc: 14,
      cancel: { chain: false, sp: false, su: false }, wind: 'coatOpen', pose: 'coatOpen', desc: 'Creatures that haven’t struck come back: a Specimen each' },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Air Claw', cmd: 'j.A', st: 6, ac: 3, rc: 9, dmg: 22, reach: 1.2, yLo: -0.3, yHi: 1.9, rapid: 2, cancel: { jc: 'hit' }, stretch: { len: 0.15, max: 0.6, limb: 'R', head: 'claw', aim: 30 }, pose: 'claw' },
    jB: { name: 'Flying Hound', cmd: 'j.B', st: 8, ac: 4, rc: 12, dmg: 34, reach: 1.75, yLo: -0.2, yHi: 1.45, cancel: { jc: 'hit' }, stretch: { len: 0.5, max: 0.95, limb: 'R', head: 'wolf', aim: 30 }, pose: 'reach' },
    jC: { name: 'Maw of the Abyss', cmd: 'j.C', st: 10, ac: 6, rc: 16, dmg: 55, lv: 3, reach: 1.7, yLo: -0.9, yHi: 2.0, blockstun: 18, cancel: { jc: 'hit' }, stretch: { len: 0.3, max: 0.9, limb: 'LR', head: 'maw', aim: 40 }, wind: 'coatOpen', pose: 'devour' },
    j2C: { name: 'Descending Beast', cmd: 'j.2C', st: 10, ac: 8, rc: 4, dmg: 60, lv: 3, reach: 1.3, yLo: -1.4, yHi: 0.9, airOnce: true, diving: true, dive: [1.5, -11], landRc: 16,
      onHit: { gb: true, state: 'down' }, stretch: { len: 0.2, max: 0.8, limb: 'LR', head: 'maw', aim: 25 }, wind: 'hammerUp', pose: 'hammerDown', fd: { onBlock: null, onHit: null } },
    airDust: { name: 'Black Tempest', cmd: 'j.E', kind: 'dust', st: 12, ac: 10, rc: 18, hits: 4, dmg: 18, lv: 3, reach: 1.5, both: true, yLo: -1.2, yHi: 2.3, airOnce: true,
      onHit: { launch: [4, 5], state: 'reel' }, cancel: { chain: false, sp: false, su: true }, swarm: { kind: 'crow', n: 7, r: 1.1, max: 1.8 }, wind: 'coatOpen', pose: 'spread', ai: ['ender'] },

    /* ------------------------------------------------------------ throws -- */
    throw: { name: 'Feast', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 85, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [6.5, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Rejection', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 85, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Sky Hunter', cmd: ['j.B+C', 'j.6B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 80, lv: 3, airThrow: true, comboGrab: true, comboY: [-1.2, 1.7], draw: 6, catchPose: 'skyCatch', catchLimb: { limb: 'LR', head: 'claw', max: 1.6 }, wind: 'leap', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -9] } },
    airBackThrow: { name: 'Sky Hunter (back)', cmd: 'j.4B+C', kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 80, lv: 3, airThrow: true, comboGrab: true, comboY: [-1.2, 1.7], draw: 6, catchPose: 'skyCatch', catchLimb: { limb: 'LR', head: 'claw', max: 1.6 }, behind: true, wind: 'leap', pose: 'hammerDown', onHit: { kd: 'hard', launch: [1.5, -9] } },

    /* ---------------------------------------------------------- specials -- */
    crow: { name: 'Black Crow', cmd: '236A', type: 'summon', beast: 'crow', res: { cost: 1 }, st: 13, ac: 2, rc: 18, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning'],
      desc: 'A crow flies straight ahead at chest height: a mid. Low-profile moves duck it' },
    raven: { name: 'Hunting Raven', cmd: '236B', type: 'summon', beast: 'raven', res: { cost: 1 }, st: 14, ac: 2, rc: 20, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'castHigh', ai: ['zoning', 'mixup'],
      desc: 'A raven climbs, waits, then dives at where they were: an overhead. Hold B to keep it waiting' },
    murder: { name: 'Murder of Crows', cmd: '236C', type: 'summon', beast: 'murder', res: { cost: 2 }, st: 20, ac: 2, rc: 24, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'spread', ai: ['zoning', 'approach'],
      desc: 'A flock that crosses the screen hitting four times: walk in behind it' },
    serpent: { name: 'Crawling Serpent', cmd: '214A', type: 'summon', beast: 'serpent', res: { cost: 1 }, st: 14, ac: 2, rc: 18, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'palmLow', ai: ['zoning'],
      desc: 'A snake along the floor: a low, under most projectiles. Jump it' },
    stag: { name: 'Rampaging Stag', cmd: '214B', type: 'summon', beast: 'stag', res: { cost: 1 }, st: 16, ac: 2, rc: 20, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning'],
      desc: 'A stag charges across the floor and knocks them back. Hold B to make it wait' },
    hound: { name: 'Hunting Hound', cmd: '214C', type: 'summon', beast: 'hound', res: { cost: 1 }, st: 16, ac: 2, rc: 20, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning', 'antiair'],
      desc: 'A wolf runs at them and leaps where they stand: it catches jumps' },
    shark: { name: 'Great Shark', cmd: '623A', st: 7, ac: 6, rc: 30, dmg: 120, lv: 3, reach: 1.45, yLo: 0.9, yHi: 3.6, inv: { upper: [1, 12] }, capture: 'air',
      onHit: { launch: [3, 7], kd: 'hard', state: 'lift' }, stretch: { len: 0.4, max: 1.0, limb: 'LR', head: 'maw', aim: 80 }, wind: 'crouch', pose: 'jawsUp', ai: ['antiair', 'reversal'],
      desc: 'His upper body becomes a shark’s jaws that close on anyone in the air' },
    croc: { name: 'Abyssal Crocodile', cmd: '623B', st: 13, ac: 6, rc: 30, dmg: 90, lv: 3, reach: 2.4, yLo: 0.5, yHi: 3.6, ext: { len: 1.0, from: 13, to: 30 },
      onHit: { launch: [2.5, 10], state: 'launch' }, stretch: { len: 1.0, max: 1.6, limb: 'R', head: 'croc', aim: 50 }, wind: 'crouch', pose: 'jawsFwd', ai: ['antiair'],
      desc: 'A crocodile’s head out along his arm, forward and up' },
    deep: { name: 'Beast of the Deep', cmd: '623C', res: { cost: 1 }, swallow: true, st: 12, ac: 12, rc: 34, hits: 4, dmg: 32, lv: 3, reach: 1.6, yLo: 0, yHi: 4.2, inv: { upper: [8, 24] },
      blockstun: 16, onHit: { launch: [1, 11], state: 'launch' }, stretch: { len: 0.5, max: 1.1, limb: 'LR', head: 'maw', aim: 80 }, wind: 'crouch', pose: 'jawsUp', shake: 0.25, ai: ['antiair'],
      desc: 'A tower of jaws and horns straight up out of him' },
    viper: { name: 'Burrowing Viper', cmd: '22A', type: 'summon', beast: 'viper', res: { cost: 1 }, st: 12, ac: 2, rc: 18, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'palmLow', ai: ['zoning'],
      desc: 'A viper waits under the floor just ahead, then strikes up: a low. 6E sets it off' },
    viperFar: { name: 'Distant Viper', cmd: '22B', type: 'summon', beast: 'viperFar', res: { cost: 1 }, st: 14, ac: 2, rc: 18, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'palmLow', ai: ['zoning'],
      desc: 'The viper waits further out' },
    pit: { name: 'Devouring Pit', cmd: '22C', type: 'summon', beast: 'pit', res: { cost: 2 }, st: 20, ac: 2, rc: 24, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'castHigh', ai: ['zoning'],
      desc: 'Shadows spread under where they stand; then mouths snap up three times and launch' },
    jCrow: { name: 'Aerial Crow', cmd: 'j.236A', type: 'summon', beast: 'airCrow', res: { cost: 1 }, st: 10, ac: 2, rc: 14, airOnce: true, airHop: 1.5, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning'],
      desc: 'A crow from the air, straight ahead. Once a jump' },
    jRaven: { name: 'Descending Raven', cmd: 'j.236B', type: 'summon', beast: 'airRaven', res: { cost: 1 }, st: 12, ac: 2, rc: 16, airOnce: true, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning'],
      desc: 'A raven dives down and ahead. Once a jump' },
    wings: { name: 'Wings of the Swarm', cmd: 'j.236C', res: { cost: 2 }, swallow: true, st: 10, ac: 14, rc: 14, hits: 4, dmg: 18, lv: 3, both: true, reach: 1.8, yLo: -1.2, yHi: 2.3,
      airHop: 3, airOnce: true, landRc: 18, onHit: { launch: [3, 6], state: 'reel' }, swarm: { kind: 'crow', n: 9, r: 1.3, max: 2.1, scale: 0.9 }, wind: 'coatOpen', pose: 'spread', ai: ['ender'],
      desc: 'His mantle becomes wings and beaks all round him; slows his fall' },
    migBack: { name: 'Dark Migration', cmd: '421A', type: 'blink', to: 'back', dist: 2.2, blinkInv: 0, res: { cost: 1 }, swallow: true, st: 6, ac: 2, rc: 18, inv: { proj: [1, 20] },
      cancel: { sp: false, su: false }, wind: 'coatOpen', pose: 'coatOpen', desc: 'Comes apart into bats and reforms further back; shots pass through' },
    migFwd: { name: 'Predatory Migration', cmd: '421B', type: 'blink', to: 'fwd', dist: 2.8, blinkInv: 0, res: { cost: 1 }, swallow: true, st: 8, ac: 2, rc: 20,
      cancel: { sp: false, su: false }, wind: 'coatOpen', pose: 'coatOpen', ai: ['approach'], desc: 'A rush of black animals that reforms further ahead, through them if close' },
    consume: { name: 'Consumption', cmd: '632146A', type: 'grab', st: 8, ac: 2, rc: 42, dmg: 155, reach: 1.25, res: { gain: 1 }, onHit: { kd: 'hard', state: 'down' },
      grabPose: 'devour', wind: 'reachOut', pose: 'reachOut', ai: ['mixup'], desc: 'Pulls them into the dark inside his mantle: a Specimen back' },

    /* --------------------------------------------------------------- EX -- */
    crowEX: { name: 'Nightmare Flock', cmd: '236A+C', kind: 'ex', type: 'summon', beast: 'flock', fallback: 'crow', st: 12, ac: 2, rc: 18, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'spread', ai: ['zoning', 'approach'] },
    huntEX: { name: 'Wild Hunt', cmd: '214A+C', kind: 'ex', type: 'summon', beast: 'wildHunt', fallback: 'serpent', st: 14, ac: 2, rc: 20, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'sendOut', ai: ['zoning'] },
    leviathan: { name: 'Leviathan', cmd: '623A+C', kind: 'ex', fallback: 'shark', st: 8, ac: 14, rc: 36, hits: 5, dmg: 30, lv: 4, reach: 1.65, yLo: 0, yHi: 4.4, blockstun: 14,
      inv: { strike: [1, 10], throw: [1, 10] }, wallDmg: 16, onHit: { launch: [1.5, 12], state: 'launch' }, stretch: { len: 0.5, max: 1.1, limb: 'LR', head: 'maw', aim: 80 }, wind: 'crouch', pose: 'jawsUp', shake: 0.3, ai: ['reversal', 'antiair'] },
    nestEX: { name: 'Abyssal Nest', cmd: '22A+C', kind: 'ex', type: 'summon', beast: 'nest', fallback: 'viper', st: 14, ac: 2, rc: 20, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'castHigh', ai: ['zoning'] },
    migEX: { name: 'Black Migration', cmd: '421A+C', kind: 'ex', type: 'blink', to: 'fwd', dist: 3.4, blinkInv: 0.3, fallback: 'migBack', st: 6, ac: 2, rc: 24, inv: { strike: [1, 16], throw: [1, 16] },
      cancel: { sp: false, su: false }, wind: 'coatOpen', pose: 'coatOpen', ai: ['approach'] },
    fangsEX: { name: 'Sky of Fangs', cmd: 'j.236A+C', kind: 'ex', type: 'summon', beast: 'fangs', fallback: 'jCrow', airOnce: 'fangs', st: 10, ac: 2, rc: 16, cancel: SUMMON, fd: fdSummon, wind: 'coatOpen', pose: 'spread' },

    /* -------------------------------------------------------- Overdrives -- */
    throne: { name: 'Throne of the Beasts', cmd: '236236C', kind: 'super', type: 'summon', beast: 'throne', absorb: true, st: 10, ac: 2, rc: 36, fd: fdSummon,
      wind: 'coatOpen', pose: 'spread', ai: ['zoning', 'ender'],
      desc: 'His mantle opens into a stampede that crosses the whole stage: many hits, all mids' },
    openCollection: { name: 'Open Collection', cmd: '214214C', kind: 'super', type: 'buff', inst: 600, st: 8, ac: 2, rc: 24, wind: 'coatOpen', pose: 'handChest', ai: ['buff'],
      desc: 'Ten seconds: every Specimen back and faster to regrow, quicker summons and commands, harder beast-limb normals' },
    devourer: { name: 'Primordial Devourer', cmd: '632146C', kind: 'super', type: 'grab', st: 6, ac: 3, rc: 50, dmg: 330, reach: 1.2, res: { gain: 3 }, noRC: true,
      scene: 'devour', sceneRc: 20, sceneEndPose: 'adjust', grabPose: 'reachOut', sceneOnHit: { launch: [11, 6], kd: 'hard', wb: true, state: 'reel' },
      wind: 'reachOut', pose: 'reachOut', ai: ['mixup'],
      desc: 'An open hand: his body comes apart into beasts and a great mouth swallows them and spits them across the stage. Three Specimens back' },
    everyLiving: { name: 'Every Living Thing', cmd: '236236E', kind: 'super', ultimate: true, st: 20, ac: 6, rc: 56, dmg: 40, lv: 4, reach: 2.4, yLo: 0.2, yHi: 2.4,
      ext: { len: 1.1, from: 20, to: 26 }, stretch: { len: 1.1, max: 1.8, limb: 'R', head: 'wolf', aim: 20 }, onHit: {},
      scene: 'everyLiving', absorb: true, scaleOnce: true, sceneDmg: 460, sceneRc: 30, sceneEndPose: 'adjust', sceneRes: { gain: 6 }, noRC: true, sceneOnHit: { launch: [3, 4], kd: 'hard', state: 'down' },
      wind: 'coatOpen', pose: 'reach', ai: ['ender'],
      desc: 'Full Tension. A great wolf out of his mantle; if it bites, everything he keeps comes out at once. Every Specimen back' },

    /* ------------------------------------------------------------ shield -- */
    shieldCounter: { name: 'Shield Counter', cmd: 'D', kind: 'special', only: 'shield', st: 7, ac: 4, rc: 22, dmg: 55, lv: 3, inv: 8, reach: 1.6, push: 0.6,
      onHit: { launch: [6, 5], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' }, stretch: { len: 0.4, max: 0.9, limb: 'R', head: 'wolf', aim: 25 }, wind: 'guardUp', pose: 'reach' },
  },

  /* ------------------------------------------------------------ creatures -- */
  // at: where it comes out [ahead, up] from his feet; box: its hitbox around it; hp: hits it takes
  beasts: {
    crow: { name: 'Black Crow', model: 'crow', path: 'line', at: [0.7, 1.35], emerge: 4, speed: 7.5, life: 200, hp: 1, box: { w: 0.32, y0: -0.28, y1: 0.28 },
      hit: { dmg: 45, lv: 2 } },
    raven: { name: 'Hunting Raven', model: 'raven', path: 'dive', at: [0.3, 1.75], emerge: 4, rise: [1.8, 4.5], climb: 22, hover: 10, aim: 5, speed: 10,
      hold: { btn: 'B', max: 150 }, cmd: true, life: 320, hp: 1, box: { w: 0.36, y0: -0.36, y1: 0.3 }, hit: { dmg: 55, lv: 2, guard: 'high' } },
    murder: { name: 'Murder of Crows', model: [['crow', 0, 0.35, 0.2, 0.9], ['crow', 0.25, -0.2, -0.25, 0.85], ['crow', -0.25, 0.05, 0.45, 0.95], ['crow', 0.1, -0.45, 0.05, 0.8], ['crow', -0.2, 0.5, -0.35, 0.8]],
      path: 'line', at: [0.8, 1.25], emerge: 8, speed: 5.5, stick: 0.35, gap: 6, life: 240, hp: 3, box: { w: 0.6, y0: -0.65, y1: 0.65 },
      hit: { dmg: 16, lv: 2, hits: 4, blockstun: 18 } },
    serpent: { name: 'Crawling Serpent', model: 'serpent', path: 'crawl', at: [0.6, 0], emerge: 4, speed: 5.5, life: 240, hp: 2, box: { w: 0.45, y0: 0, y1: 0.4 },
      hit: { dmg: 50, lv: 2, guard: 'low', onHit: { kd: 'soft', state: 'down' } } },
    stag: { name: 'Rampaging Stag', model: 'stag', path: 'charge', at: [0.8, 0], emerge: 4, wait: 2, hold: { btn: 'B', max: 60 }, cmd: true, speed: 10, life: 220, hp: 2,
      box: { w: 0.55, y0: 0.1, y1: 1.6 }, hit: { dmg: 75, lv: 3, wallDmg: 18, onHit: { launch: [7, 4], state: 'reel' }, onCH: { launch: [9, 5], wb: true, state: 'reel' } } },
    hound: { name: 'Hunting Hound', model: 'hound', path: 'hound', at: [0.6, 0], emerge: 10, speed: 8, run: 80, leap: { at: 2.0, t: 26, h: 1.5 }, life: 220, hp: 2,
      box: { w: 0.5, y0: 0.1, y1: 1.0 }, hit: { dmg: 65, lv: 3, wallDmg: 10, onHit: { launch: [6, 5], state: 'reel' } } },
    viper: { name: 'Burrowing Viper', model: 'viper', path: 'burrow', at: [0.5, 0], emerge: 8, place: 1.3, speed: 7, delay: 70, act: 14, cmd: true, life: 200, hp: 1,
      box: { w: 0.42, y0: 0, y1: 1.4 }, hit: { dmg: 50, lv: 2, guard: 'low', onHit: { kd: 'soft', state: 'down' } } },
    viperFar: { name: 'Distant Viper', model: 'viper', path: 'burrow', at: [0.5, 0], emerge: 8, place: 2.8, speed: 7, delay: 70, act: 14, cmd: true, life: 220, hp: 1,
      box: { w: 0.42, y0: 0, y1: 1.4 }, hit: { dmg: 50, lv: 2, guard: 'low', onHit: { kd: 'soft', state: 'down' } } },
    pit: { name: 'Devouring Pit', model: [['maw', 0.15, 0, -0.55, 0.9], ['maw', -0.2, 0, 0.05, 1.05], ['maw', 0.25, 0, 0.6, 0.9]], path: 'pit', delay: 45, act: 30, gap: 8,
      life: 200, hp: 0, box: { w: 0.95, y0: 0, y1: 1.6 }, hit: { dmg: 25, lv: 2, hits: 3, onHit: { launch: [0.5, 9.5], state: 'launch' } } },
    airCrow: { name: 'Aerial Crow', model: 'crow', path: 'line', at: [0.6, 0.95], emerge: 3, speed: 7.5, life: 200, hp: 1, box: { w: 0.32, y0: -0.28, y1: 0.28 },
      hit: { dmg: 42, lv: 2 } },
    airRaven: { name: 'Descending Raven', model: 'raven', path: 'line', at: [0.5, 0.9], emerge: 4, speed: 6, vy: -4.5, floor: 0.3, life: 200, hp: 1,
      box: { w: 0.36, y0: -0.36, y1: 0.3 }, hit: { dmg: 50, lv: 2 } },
    flock: { name: 'Nightmare Flock', model: [['crow', 0, 0.8, 0.1, 0.9], ['crow', 0.3, 0.35, -0.3, 0.85], ['crow', -0.3, 0, 0.35, 0.95], ['crow', 0.2, -0.4, -0.05, 0.85],
      ['crow', -0.25, -0.8, 0.3, 0.8], ['raven', 0.1, 0.2, 0.55, 0.8], ['crow', -0.1, 1.15, -0.35, 0.8]],
      path: 'line', at: [0.8, 1.2], emerge: 6, speed: 6, stick: 0.4, gap: 5, life: 260, hp: 4, box: { w: 0.7, y0: -1.0, y1: 1.3 },
      hit: { dmg: 15, lv: 3, hits: 6, blockstun: 20 } },
    wildHunt: { name: 'Wild Hunt', model: [['stag', 0, 0, 0.3, 1], ['hound', 0.45, 0, -0.5, 0.95], ['hound', -0.45, 0, 0.9, 0.9]], path: 'charge', at: [0.8, 0], emerge: 8, wait: 0,
      speed: 12, stick: 0.5, gap: 5, life: 200, hp: 4, box: { w: 0.8, y0: 0.1, y1: 1.6 },
      hit: { dmg: 25, lv: 3, hits: 4, wallDmg: 22, onHit: { launch: [8, 5], wb: true, state: 'reel' } } },
    nest: { name: 'Abyssal Nest', model: [['maw', 0.2, 0, -1.1, 0.85], ['maw', -0.2, 0, -0.5, 1], ['maw', 0.15, 0, 0.1, 1.1], ['maw', -0.2, 0, 0.7, 1], ['maw', 0.2, 0, 1.25, 0.85]],
      path: 'pit', place: 2.2, delay: 12, act: 36, gap: 6, life: 200, hp: 0, box: { w: 1.6, y0: 0, y1: 1.7 },
      hit: { dmg: 22, lv: 3, hits: 5, otg: true, onHit: { launch: [0.5, 10], state: 'launch' } } },
    throne: { name: 'Throne of the Beasts', model: [['stag', 0, 0, 0.2, 1.35], ['hound', 0.55, 0, -0.9, 1.15], ['hound', -0.55, 0, 1.1, 1.1], ['serpent', 0.35, 0, 1.9, 1.2], ['hound', -0.2, 0, -1.9, 1.0],
      ['crow', 0.1, 1.9, 0.5, 1.0], ['raven', 0.45, 2.4, -0.6, 1.0], ['crow', -0.4, 2.1, 1.3, 0.9]],
      path: 'crawl', at: [0.9, 0], emerge: 8, speed: 7.5, stick: 0.3, gap: 5, life: 320, hp: 0, box: { w: 1.3, y0: 0, y1: 2.8 },
      hit: { dmg: 30, lv: 4, hits: 10, blockstun: 16, guardDmg: 8, scaleOnce: true, onHit: { launch: [8, 6], kd: 'hard', state: 'reel' } } },   // guardDmg: blockable from a full guard [P]; scaleOnce: its own hits don't scale each other (owner fix)
    fangs: { name: 'Sky of Fangs', model: [['raven', 0, 0.3, 0.2, 0.9], ['raven', 0.3, -0.2, -0.3, 0.85], ['crow', -0.3, 0.1, 0.5, 0.9], ['crow', 0.1, -0.5, 0.1, 0.85]],
      path: 'line', at: [0.6, 0.8], emerge: 4, speed: 7, vy: -5.5, floor: 0.35, stick: 0.4, gap: 5, life: 200, hp: 2, box: { w: 0.6, y0: -0.6, y1: 0.6 },
      hit: { dmg: 18, lv: 3, hits: 5 } },
  },
  assist: { name: 'Black Crow', type: 'shot', proj: 'orb', dmg: 0.2, speed: 8, pose: 'cast', wind: 'cast', desc: 'A crow across the screen from behind you.' },
  chase: [{ on: 'down', name: 'Burrowing Viper', mult: 0.6, hits: 1, to: 'lift', move: 'scoop' }],
};
