/* ============================================================================
   palimpsest.js -- Palimpsest, the Living Archive: the owner's eleventh fighter
   (the SHAPESHIFTER spec; an original character: the name, the look, the
   Meniscus Ward, Spring Tide, the Abyssal Well and the Marginalia are ours, the
   gameplay is the spec's). They/them. A liquid-bodied magical entity of violet
   ink and starlight in two forms: the Humanoid Form (an androgynous figure in an
   ivory coat who casts water, fire, lightning, wind and gravity) and the
   Primordial Form (a tall violet mass of liquid round a diamond core, long
   tendrils, a command grab). They take attacks in, analyse them, and once the
   Analysis gauge is full they can rewrite one technique of the rival's as their
   own. docs/characters/palimpsest.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's health and damage are on a 10,000
   scale; here they are divided by ten (a control adaptation). The spec's start-up
   frames, damage, costs, durations and limits are its own; every active and
   recovery frame, reach, speed and value the spec doesn't give is an untuned
   starting value (no balance changes until the owner's group has played the roster).

   Data keys this fighter uses (game.js "the living archive"):
     altForm (free: no gauge; tc: { cost, max })      the Primordial Form: 22E, free; a transform cancel costs Essence
     resource (gain, comboCap, round, lowWhy)          Essence: 0-100, starts at 25, earned by hits, spent by moves
     analysis { max }                                  the Analysis gauge: three segments unlock the replication
     recov { share, delay, fade }                      recoverable health (a band on the health bar)
     replica                                           the replication profile the rival's Palimpsest copies (here: the mirror's)
     assim { proj, strike, greater, essence, ana }     the assimilation stances (214A/B/C, EX, air)
     ward { dur, n }                                   Meniscus Ward (214E, EX 214A+E)
     type 'recon', recon { max, ch }                   Reconstruction (63214E)
     repOf, repEx                                      a replicated technique (built from each fighter's replica by addReplicas)
     at: 'zone', zones                                 Celestial Lightning: 4 close, 5 mid, 6 far
     hold6                                             a version fired with 6 held (j.236A level, j.236236A level)
     linger                                            a shot that stops and stays (236[B])
     spds                                              each shot's own speed in a volley (EX Violet Inferno)
     breakShots                                        a strike that destroys ordinary single-hit projectiles it meets
     instCost                                          frames of Spring Tide a move spends
     spaceCost, airAct                                 a teleport as a cancel costs Essence; an air teleport uses an air action
     beasts path 'familiar' and 'copy' (budget)        the Liquid Familiar and the Liquid Division
   ========================================================================== */

// colours: deep violet, iridescent black, silver, turquoise (water), magenta, pale gold
export const PS_COL = { vio: 0x6a2ad0, vioL: 0xb48aff, vioD: 0x2a0e52, ink: 0x14101c, silver: 0xd8dce8, turq: 0x2ad8c8, mag: 0xe03aa0, gold: 0xe8c878, white: 0xf6f2ff };
const NOFD = { fd: { onBlock: null, onHit: null } };
const SP_C = { chain: false, sp: false, su: true };
const P = { altForm: true };                        // a move of the Primordial Form's table
const ANY = { anyForm: true };                      // a move of both forms
// the elements' specials: an elemental special that hits gives 5 Essence (the spec's "successful elemental special")
const EL = { kind: 'special', cancel: SP_C, ...NOFD };

export const PALIMPSEST = {
  name: 'Palimpsest', title: 'The Living Archive', role: 'Shapeshifter', hue: '#8a5ae8', look: 'palimpsest', stance: 'palimpsest',
  hp: 1000, defMod: 1, atk: 100, def: 40, reach: 1.15, pron: 'they',
  archetype: 'Liquid shapeshifter: two complete forms, five elements, absorption, and a copy of one technique from every rival',
  strengths: 'Two playable forms, strong elemental zoning, absorption, ability replication, a Primordial command grab, excellent movement, recoverable health, matchup depth',
  weaknesses: 'High execution, many resources, little Essence to start, wrong absorptions are punished, form changes cost recovery or Essence, average health, Primordial has less air freedom',
  quote: 'I have read you now. Shall I show you what I wrote?',
  intro: 'psIntro', wins: ['psBounce', 'psStudy', 'psThrone', 'psOffer', 'psCompanions', 'psPortalWalk'], finShow: { abyss: 'psAbyssWin', genesis: 'psGenesisWin' },
  bio: 'Something poured itself into a library at the bottom of the sea and read every book. Then it read the sea. It took a shape to see what shapes are for, and kept the ones it liked.',
  ai: { style: 'all' },
  // as an assist and a chase (every legend has both; the spec gives neither: untuned starting values): a sphere of water
  // across the stage; a sweep of the tide under a reeling rival
  chase: [{ on: 'reel', name: 'Pursuing Tide', mult: 0.66, hits: 1, to: 'down', move: 'psChase' }],
  assist: { name: 'Tidal Formula', type: 'shot', proj: 'psWater', speed: 12, dmg: 0.35, pose: 'psCastOut', wind: 'psCast', desc: 'Palimpsest sends a sphere of violet water across the stage.' },
  formName: 'Humanoid',
  size: { h: 0.99, w: 0.92 },
  // spec 29: Essence 0-100, starting at 25 (each round [P]); light 1, medium 2, heavy 4, elemental special 5 a hit (once a
  // use: a multi-hit move gives its reward once); at most 30 from hits in one combo [P]
  resource: { name: 'Essence', max: 100, start: 25, round: 25, bar: true, col: 'essence', lowWhy: 'Too little Essence',
    gain: { light: 1, medium: 2, heavy: 4, special: 5 }, comboCap: 30 },
  // spec 21: three segments
  analysis: { max: 3 },
  // spec 30: a recoverable portion of damage taken (the share [P]); it starts to fade `delay` frames after the last hit, at
  // `fade` HP a second [P] (the spec's "damage that has already expired from the recoverable portion")
  recov: { share: 0.5, delay: 180, fade: 15 },
  hideParts: ['psWings', 'psCrown', 'psMantle'],
  // spec 5: Humanoid: walk medium-fast, a fast dash and backdash, a medium-high fast jump, super jump, a double jump and an air
  // dash both ways (one of each per jump: the spec's two extra air actions). A light, gliding walk
  move: { walk: 3.45, back: 2.6, dash: 'run', runV: 8.4, dashV: 14.4, backdash: 'hop', bdK: 1.1, jump: 10.0, jumpX: 3.3, grav: 25, pre: 3, jumps: 2, airdash: 1,
    airBack: true, superJump: true, airV: 9.6, gait: 'walk', step: 0.82 },
  guardPose: 'psGuard',
  // (an arm drawn out into a crescent of liquid: f.5B)
  stretchLook: { col: 0x6a2ad0, metal: 0.15, rough: 0.35, thick: 0.8, bands: 2, band: 0xd8dce8, glow: 0xb48aff },
  // spec 2, 5, 13, 14: the Primordial Form. Its own body, movement and table; health, Tension, Burst, Essence and Analysis
  // are shared. 22E changes form freely; a transform cancel out of an eligible attack costs 15 Essence, twice a combo
  altForm: {
    name: 'Primordial', look: 'palimpsestP', stance: 'primordial', free: true, tc: { cost: 15, max: 2 }, hideParts: ['psWings', 'psCrown'],
    size: { h: 0.74, w: 1.08 }, guardPose: 'pmGuard',
    // (its own crouch, run, jump and hit poses: the common ones bend legs it doesn't have and sink the pool into the floor)
    poses: { crouch: 'pmCrouch', run: 'pmRun', leap: 'pmLeap', charge: 'pmCharge', hurt: 'pmHurt', air: 'pmLeap', rise: 'pmRise' },
    stretchLook: { col: 0x4a1a9a, metal: 0.15, rough: 0.35, thick: 0.85, bands: 2, band: 0xb48aff, glow: 0xb48aff },
    // walk medium, a fast liquid dash, a short liquid backdash, a medium jump, super jump; no double jump; an air dash both ways.
    // It flows: the legs are inside the pool and don't step (gait 'flow')
    move: { walk: 3.15, back: 2.4, dash: 'run', runV: 8.0, dashV: 13.6, backdash: 'hop', bdK: 0.8, jump: 9.2, jumpX: 3.1, grav: 26, pre: 4, jumps: 1, airdash: 1,
      airBack: true, superJump: true, airV: 9.0, gait: 'flow', step: 1.2 },
  },
  techniques: [
    { name: 'Form Shift', cmd: '22E / j.22E', desc: 'Change form: free from neutral (8 frames, 10 of recovery). Out of an eligible attack it is a transform cancel: 15 Essence, faster, twice a combo (three, free, in Spring Tide). Shared: health, Tension, Burst, Essence, Analysis' },
    { name: 'Essence', cmd: '', desc: '0-100, starts each round at 25. Hits give 1 / 2 / 4 (light / medium / heavy), elemental specials 5, assimilations 15-30, Total Envelopment 15, a Shield Counter 8 (at most 30 from hits a combo). Spent by transform cancels, replications, the Ward, the familiar, Reconstruction and teleport cancels. At 100: Spring Tide (4+A+E)' },
    { name: 'Analysis', cmd: '214A/B/C, 63214, 214214', desc: 'An assimilation that takes the rival’s attack in fills a segment (the EX two; Total Envelopment one; Absolute Assimilation all three). Full: 236E rewrites one technique of the rival’s for the rest of the round (20 Essence, 2 s apart)' },
    { name: 'Teleports', cmd: '22A / 22B / 22C', desc: 'Back, forward (in front of them if they are near), behind them (close range; a portal shows where first). In the air j.22C goes down at an angle. Out of a move: 15 Essence' },
    { name: 'Recoverable health', cmd: '63214E', desc: 'Half of each hit stays recoverable (the pale band on the health bar) until it fades, 3 s after the last hit. Reconstruction gives it back: 40 Essence, up to 60, twice a round, stopped by any hit' },
    { name: 'Liquid Familiar', cmd: '41236E', desc: '15 Essence: a droplet with eyes beside them for 5 s. 41236E again: it flies at them and strikes; 41236[E]: it bursts. One liquid object at a time (the Division shares it)' },
  ],
  replica: {
    // (the mirror: Palimpsest against Palimpsest. A static profile, never a copy of what the rival copied)
    name: 'Mirror Formula', src: 'tidal', cat: 'projectile',
    move: { type: 'shot', proj: 'psMirror', size: 1.0, speed: 13, life: 1.3, st: 14, ac: 2, rc: 22, dmg: 50, lv: 2, oyAt: 1.15, multi: { hits: 2, gap: 9 }, push: 0.2, hitstun: 22 },
    ex: { st: 11, dmg: 38, multi: { hits: 3, gap: 8 }, speed: 15, dur: 2, hitstun: 26, onHit: { launch: [2.5, 6], state: 'lift' } },
    desc: 'A shot of mirrored water, a ripple behind it (two hits). The mirror’s profile: it never copies the copy',
  },
  // the Liquid Familiar and the Liquid Division (game.js "the living archive": paths 'familiar' and 'copy'); one liquid object at a time
  // (the familiar's strike holds them on their feet (hitstun 26 [P]) so the spec's familiar attack > 5C > 236A connects)
  beasts: {
    familiar: { name: 'Liquid Familiar', model: 'psDroplet', path: 'familiar', keep: true, budget: 'liquid', at: [-0.6, 1.9], emerge: 10, life: 300, hp: 1, speed: 9, atkMax: 2, box: { w: 0.3, y0: -0.3, y1: 0.3 }, cmd: true,
      hit: { dmg: 45, lv: 2, reach: 0.7, hitstun: 26 },
      erupt: { dmg: 75, lv: 3, r: 1.15, at: 14, front: 0.8, y: 1.1, onHit: { launch: [1, 8.5], state: 'launch' } } },
    copyA: { name: 'Liquid Copy', model: 'psCopy', path: 'crawl', budget: 'liquid', at: [0.7, 0], emerge: 6, speed: 7, life: 160, hp: 1, box: { w: 0.4, y0: 0, y1: 0.8 },
      hit: { dmg: 55, lv: 2, onHit: { launch: [2, 5], state: 'lift' } } },
    copyB: { name: 'Liquid Copy (rising)', model: 'psCopyL', path: 'line', budget: 'liquid', at: [0.7, 0.6], emerge: 6, speed: 6, vy: 6, life: 90, hp: 1, box: { w: 0.4, y0: -0.4, y1: 0.4 }, visY: -0.5,   // (a larger copy, lowered onto its box: the box is centred, the model stands on its base)
      hit: { dmg: 55, lv: 2, onHit: { launch: [2, 7], state: 'launch' } } },
    copyC: { name: 'Liquid Copy (eruption)', model: 'psPillar', path: 'burrow', burstCols: [0x6a2ad0, 0xb48aff, 0x3ad0c8], budget: 'liquid', at: [0.5, 0], emerge: 6, place: 2.4, speed: 7, delay: 40, act: 12, life: 160, hp: 1, box: { w: 0.45, y0: 0, y1: 1.8 },
      hit: { dmg: 70, lv: 3, onHit: { launch: [0.6, 9.5], state: 'launch' } } },
  },
  moves: {
    /* ------------------------------------------------- Humanoid: standing (8) -- */
    // the target combo 5A > 5A > 5A (spec 8: "chains into itself" is its second hit; the second chains into B and C)
    '5A': { name: 'Arcane Tap', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 28, reach: 0.92, yLo: 0.85, yHi: 1.7, hipsIn: 0.5, follow: ['tap2'], fcon: true, pose: 'psTap', by: 'armR', fx: 'psSpark', ai: ['poke'],
      desc: 'An open-handed tap of magic: the fastest standing normal. A again: Second Formula' },
    tap2: { name: 'Second Formula', cmd: 'A', only: 'follow', kind: 'normal', st: 6, ac: 3, rc: 11, dmg: 32, lv: 1, reach: 1.0, yLo: 0.8, yHi: 1.7, lunge: 0.3, hipsIn: 0.6, follow: ['tap3'], fcon: true,
      cancel: { chain: ['c5B', 'f5B', '5C', '2B', '2C', '6B', '3C', '4C'], sp: true, su: true }, pose: 'psPalmL', by: 'armL', fx: 'psSpark', desc: 'A second palm with a small burst of magic, stepping in. A again: Ascending Formula; chains into B and C' },
    tap3: { name: 'Ascending Formula', cmd: 'A', only: 'follow', kind: 'normal', st: 10, ac: 3, rc: 18, dmg: 60, lv: 3, reach: 1.05, yLo: 0.2, yHi: 2.6, area: true, tc: 'hit',
      onHit: { launch: [0.6, 10.2], state: 'launch' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' }, wind: 'crouch', pose: 'psRiseHand', fx: 'psAppendageUp', ai: ['launcher'],
      desc: 'A liquid appendage rises beside them: launches. Jump-cancels and transform-cancels on hit' },
    c5B: { name: 'Mystic Palm', cmd: 'c.5B', st: 7, ac: 3, rc: 12, dmg: 60, lv: 2, hitstun: 20, reach: 0.98, yLo: 0.7, yHi: 1.7, hipsIn: 0.7, tc: true, cancel: { jc: 'hit' },
      pose: 'psPalm', by: 'armR', fx: 'psPalmBurst', ai: ['poke', 'combo'], desc: 'A concentrated palm up close: long hitstun, their main combo starter. Jump-cancels on hit; transform-cancels' },
    // (its forearm becomes a crescent of liquid: the arm reaches out (stretch) and the hurtbox goes with it (ext))
    // (hitstun 20 [P]: the spec's Shift > H.5B > 236A follows it late in a combo)
    f5B: { name: 'Liquid Crescent', cmd: 'f.5B', st: 9, ac: 4, rc: 15, dmg: 60, lv: 2, hitstun: 20, reach: 1.75, yLo: 0.75, yHi: 1.55, stretch: { len: 0.6, max: 0.85, limb: 'R' }, ext: { len: 0.6, from: 6, to: 16 },
      pose: 'psCrescent', by: 'armR', fx: 'psCrescentArc', ai: ['poke'], desc: 'The forearm becomes a horizontal crescent of liquid: long reach for neutral; the arm can be hit out there' },
    // (its "high knockback" is a long slide on their feet with long hitstun [P], so the spec's 5C > 236A, > 236E, > Shift
    // routes follow it; a launch would have dropped them to the floor before anything arrived)
    '5C': { name: 'Abyssal Impact', cmd: '5C', st: 14, ac: 4, rc: 20, dmg: 95, lv: 3, hitstun: 30, reach: 1.9, yLo: 0.55, yHi: 1.8, push: 0.7, area: true, tc: true, bigCH: true,
      onCH: { crumple: 40, state: 'reel' },
      hold: { btn: 'C', max: 40, lv2: 40 }, onCharged: { name: 'Colossal Manifestation', dmg: 130, lv: 4, guardDmg: 30, breakShots: true, wallDmg: 22, onHit: { launch: [6, 4], wb: true, state: 'reel' }, fx: 'psFistBig' },
      wind: 'psFistWind', pose: 'psFist', fx: 'psFist', ai: ['poke', 'combo'],
      desc: 'A huge liquid fist strikes forward: long reach, knockback, a counter hit staggers. Transform-cancels. Hold C (40 frames): Colossal Manifestation, a wall bounce that destroys single-hit shots it meets' },
    // their Dust (spec 5E): a rune over the rival's head that comes down. Held: Celestial Formula launches them
    dust: { name: 'Descending Rune', cmd: '5E', kind: 'dust', st: 22, ac: 4, rc: 24, dmg: 75, lv: 3, guard: 'high', reach: 1.3, yLo: 0.6, yHi: 3.2, area: true,
      hold: { btn: 'E', max: 22, lv2: 22 }, onCharged: { name: 'Celestial Formula', dmg: 70, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' }, fx: 'psFormation' },
      cancel: { chain: false, sp: false, su: true }, wind: 'psCastHigh', pose: 'psRuneDown', fx: 'psRune', ai: ['mixup'],
      desc: 'A luminous rune appears over them and comes down: an overhead. Hold E: Celestial Formula, a formation that launches them' },

    /* ------------------------------------------------ Humanoid: crouching (9) -- */
    '2A': { name: 'Crouching Spark', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 25, reach: 0.9, yLo: 0.3, yHi: 1.1, rapid: 2, hipsIn: 0.5, pose: 'psLowTap', by: 'armR', fx: 'psSpark', ai: ['poke'],
      desc: 'A fast crouching strike of magic: it hits mid; chains into itself' },
    '2B': { name: 'Tidal Sweep', cmd: '2B', st: 8, ac: 3, rc: 13, dmg: 50, lv: 1, guard: 'low', reach: 1.45, yHi: 0.5, area: true, wind: 'crouch', pose: 'psLowSweep', fx: 'psTideLow', ai: ['poke', 'combo'],
      desc: 'A low liquid appendage sweeps along the floor: a long low, their main low starter' },
    // (onAir [P]: a rival already in the air (a lightning counter hit) goes up less, so the spec's 2C > jc > j.B reaches them)
    '2C': { name: 'Rising Current', cmd: '2C', st: 12, ac: 5, rc: 20, dmg: 85, lv: 3, reach: 1.05, yLo: 0.1, yHi: 3.0, area: true, tc: 'hit',
      onHit: { launch: [0.6, 10.5], state: 'launch' }, onAir: { launch: [0.6, 5.5], state: 'launch' }, onCH: { launch: [0.6, 12.5], untech: 40, state: 'launch' }, cancel: { jc: 'hit' }, wind: 'crouch', pose: 'psRise', fx: 'psGeyser', ai: ['antiair', 'launcher'],
      desc: 'A vertical eruption of liquid: their anti-air and launcher; it reaches high. Jump-cancels and transform-cancels on hit; a counter hit launches higher' },
    sweep: { name: 'Undertow', cmd: '2E', kind: 'dust', st: 14, ac: 4, rc: 24, dmg: 80, lv: 3, guard: 'low', reach: 1.6, yHi: 0.55, area: true, tc: 'hit', onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: true, su: true }, wind: 'crouch', pose: 'psLowSweep', fx: 'psUndertow', ai: ['ender', 'poke'],
      desc: 'A wide wave along the floor takes their legs: a low, a hard knockdown (time for the familiar). Transform-cancels on hit' },

    /* -------------------------------------------------- Humanoid: command (10) -- */
    '6A': { name: 'Rising Barrier', cmd: '6A', st: 7, ac: 4, rc: 16, dmg: 50, lv: 2, reach: 0.95, yLo: 0.9, yHi: 2.9, inv: { upper: [1, 11] }, area: true, onHit: { launch: [1, 6.6], state: 'lift' },
      wind: 'crouch', pose: 'psHandUp', fx: 'psHandRise', ai: ['antiair'], desc: 'A hand of magic rises before them, the upper body out of reach: the anti-air' },
    // (a step of distortion, then a knee: off the floor from frame 6, over lows (inv.low))
    '6B': { name: 'Spatial Step', cmd: '6B', st: 12, ac: 3, rc: 16, dmg: 65, lv: 2, reach: 1.0, yLo: 0.6, yHi: 1.6, lunge: 1.0, hipsIn: 1.0, inv: { low: [6, 14] }, tc: true,
      wind: 'kneeUp', pose: 'knee', by: 'legL', fx: 'psBlinkStep', ai: ['poke', 'mixup'], desc: 'A short step through space and a knee: closes the distance, over lows after take-off. Transform-cancels' },
    '6C': { name: 'Falling Star', cmd: '6C', st: 23, ac: 4, rc: 26, dmg: 95, lv: 3, guard: 'high', reach: 1.9, yLo: 0.4, yHi: 3.2, area: true, chainIn: false, blockstun: 16,
      onCH: { gb: true, state: 'down' }, wind: 'psCastHigh', pose: 'psStarDown', fx: 'psStarFall', ai: ['mixup'],
      desc: 'A huge appendage of liquid comes down: an overhead with more reach than most; a counter hit bounces them off the floor. Punishable up close' },
    '4B': { name: 'Receding Tide', cmd: '4B', st: 10, ac: 3, rc: 16, dmg: 55, lv: 2, reach: 1.15, yLo: 0.6, yHi: 1.8, lunge: -0.7, area: true,
      cancel: { chain: false, sp: ['tidal', 'inferno', 'lightning'], su: true }, pose: 'psCrescent', by: 'armR', fx: 'psTideBack', ai: ['poke'],
      desc: 'A strike as they draw back: room against someone coming in. Cancels into the elements' },
    '4C': { name: 'Orbital Sweep', cmd: '4C', st: 16, ac: 6, rc: 20, dmg: 90, lv: 3, reach: 1.3, yLo: 0.3, yHi: 1.7, both: true, area: true, onCH: { crumple: 36, state: 'reel' },
      wind: 'psRingWind', pose: 'psRing', fx: 'psOrbit', ai: ['antiair'], desc: 'A ring of liquid turns round them: it hits behind them too (against cross-ups); a counter hit staggers' },
    // (the lower half dissolves: under high shots (lowProfile) as they slide)
    '3B': { name: 'Liquid Slide', cmd: '3B', st: 11, ac: 6, rc: 16, dmg: 55, lv: 2, guard: 'low', reach: 1.0, yHi: 0.5, lunge: 1.6, lowProfile: [3, 18], cancel: { sp: 'hit', su: 'hit' },
      wind: 'crouch', pose: 'psSlide', by: 'legL', fx: 'psSlideTrail', ai: ['poke', 'approach'], desc: 'The lower half dissolves and they slide in: a low under high shots. Special-cancels on hit' },
    '3C': { name: 'Ascending Pillar', cmd: '3C', st: 14, ac: 4, rc: 22, dmg: 90, lv: 3, reach: 1.4, yLo: 0.1, yHi: 2.6, area: true, tc: 'hit', onHit: { launch: [2.2, 10], state: 'launch' },
      cancel: { jc: 'hit' }, wind: 'crouch', pose: 'psPillar', fx: 'psPillar', ai: ['launcher'], desc: 'A crystal formation juts up out of the floor at an angle: a launcher (corners). Jump-cancels on hit; transform-cancels on hit' },
    '6E': { name: 'Arcane Pulse', cmd: '6E', kind: 'command', st: 16, ac: 4, rc: 20, dmg: 70, lv: 3, reach: 1.45, yLo: 0.3, yHi: 2.1, area: true, guardDmg: 20, push: 1.4, breakShots: true,
      onHit: { launch: [5, 3.5], state: 'reel' }, wind: 'palmsTogether', pose: 'psPulse', fx: 'psPulse', ai: ['poke'],
      desc: 'A short wave of pressure: a disjointed hit, guard damage, a big push; it destroys ordinary shots it meets' },
    // (no hitbox: the upper body comes apart (lowProfile); throws and lows still reach them. Out of it, an element)
    dissolve: { name: 'Partial Dissolution', cmd: '4E', kind: 'command', type: 'move', st: 8, ac: 14, rc: 10, lowProfile: [2, 20], swallow: true,
      cancel: { chain: false, sp: false, su: false, free: ['tidal', 'inferno', 'lightning'] }, ...NOFD, pose: 'psDissolve', fx: 'psDissolve', ai: [],
      desc: 'The upper body comes apart for a moment: highs and mids pass over; lows and throws don’t. Not in hit- or blockstun. Goes into an element' },

    /* ------------------------------------------------------ Humanoid: air (11) -- */
    jA: { name: 'Aerial Spark', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 25, reach: 0.9, yLo: -0.5, yHi: 1.2, rapid: 2, cancel: { jc: 'contact' }, hipsIn: 0.85, pose: 'airJab', by: 'armL', fx: 'psSpark', desc: 'A spark of magic from the hand: a fast air-to-air. Jump-cancels on contact' },   // (airJab reaches with the left)
    // (a cross-up: the sweep reaches 0.7 m behind them as well as 1.25 in front [P])
    jB: { name: 'Floating Crescent', cmd: 'j.B', st: 7, ac: 4, rc: 12, dmg: 55, lv: 2, reach: 1.25, yLo: -0.5, yHi: 1.3, rear: 0.7, area: true, tc: true, cancel: { jc: 'contact' },
      pose: 'psAirCrescent', fx: 'psCrescentArc', desc: 'A curved appendage sweeps across the air: long reach, a cross-up. Jump-cancels; transform-cancels' },
    // (downward knockback on a rival met in the air; in a juggle a smaller pop than an ordinary air hit (onAir.open, juggle
    // float 3.2 [P]), so the spec's j.C > j.236A, j.C > j.236B and j.C > Shift > P.j.C enders connect)
    jC: { name: 'Meteoric Descent', cmd: 'j.C', st: 11, ac: 4, rc: 14, dmg: 85, lv: 3, reach: 1.15, yLo: -0.9, yHi: 1.0, area: true, tc: true, onAir: { launch: [1, -6], state: 'down', open: true, juggle: { float: 3.2 } },
      onCH: { gb: true, state: 'down' }, pose: 'psAirFist', fx: 'psFistDown', desc: 'A great fist of magic driven down: a strong jump-in that knocks them down; a counter hit bounces them off the floor. Transform-cancels' },
    airDust: { name: 'Aerial Expulsion', cmd: 'j.E', kind: 'dust', st: 12, ac: 5, rc: 18, dmg: 80, lv: 3, guard: 'high', reach: 1.5, yLo: -0.6, yHi: 1.3, area: true, push: 1.2, wallDmg: 18,
      onHit: { launch: [6, 2], state: 'reel' }, onWall: { within: 2.4, ws: true }, cancel: { chain: false, sp: true, su: true }, pose: 'psAirPush', fx: 'psShockwave', ai: ['ender'],
      desc: 'A sideways shockwave: carries them to the wall and splats them there near the corner' },
    j2A: { name: 'Descending Spark', cmd: 'j.2A', st: 6, ac: 3, rc: 10, dmg: 30, reach: 0.8, yLo: -1.0, yHi: 0.6, hipsIn: 0.6, pose: 'psAirDown', by: 'armR', fx: 'psSpark', desc: 'A quick strike of magic thrust down beneath them' },
    j2B: { name: 'Liquid Dive', cmd: 'j.2B', st: 8, ac: 10, rc: 10, dmg: 60, lv: 2, reach: 0.9, yLo: -0.9, yHi: 0.7, diving: true, dive: [5, -9], airOnce: 'dive', hipsIn: 0.6, pose: 'diveKick', by: 'legL', fx: 'psStreak',
      desc: 'A diagonal dive: changes the jump’s path and comes down faster. Once a jump' },
    j2C: { name: 'Gravity Drop', cmd: 'j.2C', st: 14, ac: 30, rc: 18, dmg: 90, lv: 3, reach: 0.9, yLo: -1.0, yHi: 0.8, diving: true, dive: [0.6, -16], area: true, onCH: { gb: true, state: 'down' }, wave: 'j2Cw', waveCols: [0x8a4ae0, 0x3ad0c8],
      pose: 'psDrop', fx: 'psGravityDrop', desc: 'They grow dense and fall: steep, a counter hit bounces them off the floor, a small shockwave where they land (it hits if the drop didn’t). Punishable if badly spaced' },
    // the landing shockwave: a sub-move (Crucible’s landing-wave system); it hits a grounded rival near them if the drop
    // missed, and its recovery is the landing. Its damage is the spec’s; reach and frames [P]
    j2Cw: { name: 'Gravity Wave', sub: true, kind: 'special', noList: true, st: 1, ac: 3, rc: 16, dmg: 20, lv: 1, area: true, both: true, reach: 1.2, yLo: 0, yHi: 0.6,
      cancel: { chain: false, sp: false, su: true }, pose: 'psDrop', fx: 'psGravityDrop' },
    j6C: { name: 'Astral Rush', cmd: 'j.6C', st: 10, ac: 6, rc: 14, dmg: 80, lv: 3, reach: 1.1, yLo: -0.6, yHi: 1.1, glide: { dx: 2.2, from: 1, to: 14 }, useAirDash: true, area: true,
      pose: 'psAirPush', fx: 'psStreak', desc: 'An advancing strike through the air: it uses up the air dash' },

    /* ------------------------------------------- Primordial Form: normals (14) -- */
    // (its own table: 22E brings it out. 5A 5, 5B 9, 5C 15, 2A 5, 2B 8, 2C 12 frames are the spec's)
    p5A: { ...P, name: 'Elastic Tap', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 25, reach: 1.0, yLo: 0.5, yHi: 1.4, rapid: 2, stretch: { len: 0.25, max: 0.7, limb: 'R' }, pose: 'pmTap', by: 'armR', ai: ['poke'],
      desc: 'A little appendage snaps forward; chains into itself' },
    // (an elastic tendril: it snaps back and draws a rival on their feet in (onHit pull, hitstun 20 [P]), so the spec's P.5B >
    // P.2C follows even from the tip; one in the air it doesn't pull, or they'd sail over Palimpsest's head)
    p5B: { ...P, name: 'Stretching Tendril', cmd: '5B', st: 9, ac: 4, rc: 14, dmg: 55, lv: 2, hitstun: 20, onHit: { pull: 4.5 }, onAir: { pull: 0 }, reach: 1.95, yLo: 0.45, yHi: 1.35, tc: true, stretch: { len: 0.9, max: 1.6, limb: 'R' }, ext: { len: 0.7, from: 7, to: 16 },
      pose: 'pmTendril', by: 'armR', fx: 'pmTendril', ai: ['poke', 'combo'], desc: 'A long elastic tendril: great horizontal range. Transform-cancels' },
    // (onAir [P]: a juggled rival is lifted, not knocked away, so the spec's P.5C > Shift > H.2C follows)
    p5C: { ...P, name: 'Expanding Mass', cmd: '5C', st: 15, ac: 5, rc: 20, dmg: 90, lv: 3, hitstun: 26, reach: 1.6, yLo: 0.1, yHi: 1.9, area: true, push: 0.75, tc: true, wallDmg: 14, bigCH: true, onAir: { launch: [0.8, 6.5], state: 'lift' },
      onCH: { launch: [6, 4], wb: true, state: 'reel' },
      hold: { btn: 'C', max: 40, lv2: 40 }, onCharged: { name: 'Colossal Surge', dmg: 120, lv: 4, wallDmg: 22, onHit: { launch: [6, 4], wb: true, state: 'reel' }, fx: 'pmSurge' },
      wind: 'pmGather', pose: 'pmSwell', fx: 'pmMass', ai: ['poke', 'combo'],
      desc: 'The whole body swells into a wave: knockback; a counter hit bounces them off the wall. Transform-cancels. Hold C: Colossal Surge, a wall bounce' },
    pDust: { ...P, name: 'Elastic Overhead', cmd: '5E', kind: 'dust', st: 22, ac: 4, rc: 24, dmg: 75, lv: 3, guard: 'high', reach: 1.4, yLo: 0.5, yHi: 2.6, area: true,
      hold: { btn: 'E', max: 22, lv2: 22 }, onCharged: { name: 'Erupting Core', dmg: 70, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' }, fx: 'pmCore' },
      cancel: { chain: false, sp: false, su: true }, wind: 'pmGather', pose: 'pmSlam', fx: 'pmSlam', ai: ['mixup'],
      desc: 'A tendril arcs over and slaps down: an overhead. Hold E: Erupting Core launches them' },
    p2A: { ...P, name: 'Ground Ripple', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 25, reach: 1.0, yLo: 0.2, yHi: 0.9, rapid: 2, area: true, pose: 'pmLow', fx: 'pmRipple', ai: ['poke'], desc: 'A ripple along the floor: it hits mid' },
    p2B: { ...P, name: 'Crawling Tide', cmd: '2B', st: 8, ac: 3, rc: 14, dmg: 50, lv: 1, guard: 'low', reach: 1.7, yHi: 0.45, area: true, pose: 'pmLow', fx: 'pmCrawl', ai: ['poke', 'combo'],
      desc: 'The mass spills along the floor: a long low' },
    // (launch 8.5 [P], lower than the Humanoid 2C's, so the spec's P.2C > Shift > H.5B reaches them; onAir [P]: a rival already
    // in the air, off the wall bounce, goes up less, so the spec's P.2C > jc > j.B reaches them)
    p2C: { ...P, name: 'Liquid Geyser', cmd: '2C', st: 12, ac: 5, rc: 20, dmg: 80, lv: 3, reach: 1.05, yLo: 0.1, yHi: 3.0, area: true, tc: 'hit', onHit: { launch: [0.6, 8.5], state: 'launch' }, onAir: { launch: [0.6, 7.8], state: 'launch' }, cancel: { jc: 'hit' },
      wind: 'pmGather', pose: 'pmUp', fx: 'psGeyser', ai: ['antiair', 'launcher'], desc: 'A geyser out of the mass: anti-air and launcher. Jump-cancels and transform-cancels on hit' },
    pSweep: { ...P, name: 'Engulfing Sweep', cmd: '2E', kind: 'dust', st: 14, ac: 5, rc: 24, dmg: 75, lv: 3, guard: 'low', reach: 1.5, yHi: 0.5, both: true, area: true, tc: 'hit', onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: true, su: true }, wind: 'pmGather', pose: 'pmSpread', fx: 'pmRing', ai: ['ender', 'poke'], desc: 'A circle of liquid along the floor on both sides: a low and a hard knockdown. Transform-cancels on hit' },
    p6A: { ...P, name: 'Rising Tendril', cmd: '6A', st: 7, ac: 4, rc: 16, dmg: 50, lv: 2, reach: 0.95, yLo: 0.8, yHi: 2.8, inv: { upper: [1, 11] }, area: true, onHit: { launch: [1, 6.6], state: 'lift' },
      pose: 'pmUp', fx: 'pmTendrilUp', ai: ['antiair'], desc: 'A tendril straight up, the top of the mass out of reach: the anti-air' },
    p6B: { ...P, name: 'Elastic Lunge', cmd: '6B', st: 13, ac: 4, rc: 16, dmg: 60, lv: 2, reach: 1.1, yLo: 0.2, yHi: 1.4, lunge: 1.3, tc: true, area: true, pose: 'pmLunge', fx: 'pmLunge', ai: ['poke', 'approach'],
      desc: 'The whole mass stretches forward and snaps on: advances. Transform-cancels' },
    p6C: { ...P, name: 'Crushing Wave', cmd: '6C', st: 22, ac: 4, rc: 24, dmg: 90, lv: 3, guard: 'high', reach: 1.6, yLo: 0.3, yHi: 2.8, area: true, chainIn: false, onCH: { gb: true, state: 'down' },
      wind: 'pmGather', pose: 'pmSlam', fx: 'pmWaveDown', ai: ['mixup'], desc: 'The mass rears up and crashes down: an overhead; a counter hit bounces them off the floor' },
    p4B: { ...P, name: 'Recoiling Tendril', cmd: '4B', st: 10, ac: 3, rc: 16, dmg: 50, lv: 2, reach: 1.5, yLo: 0.4, yHi: 1.5, lunge: -0.9, stretch: { len: 0.5, max: 1.2, limb: 'R' },
      pose: 'pmTendril', by: 'armR', fx: 'pmTendril', ai: ['poke'], desc: 'A tendril lashes out and the mass draws back after it' },
    p4C: { ...P, name: 'Surrounding Tide', cmd: '4C', st: 16, ac: 6, rc: 20, dmg: 80, lv: 3, reach: 1.3, yLo: 0.1, yHi: 1.5, both: true, area: true, pose: 'pmSpread', fx: 'pmRing',
      ai: ['antiair'], desc: 'A tide rises round them on both sides' },
    p3B: { ...P, name: 'Skimming Current', cmd: '3B', st: 11, ac: 6, rc: 16, dmg: 50, lv: 2, guard: 'low', reach: 1.0, yHi: 0.45, lunge: 1.7, lowProfile: [2, 18], area: true, cancel: { sp: 'hit', su: 'hit' },
      pose: 'pmLow', fx: 'pmCrawl', ai: ['poke', 'approach'], desc: 'The mass skims along the floor: a low slide under high shots' },
    p3C: { ...P, name: 'Abyssal Spring', cmd: '3C', st: 14, ac: 5, rc: 22, dmg: 85, lv: 3, reach: 1.2, yLo: 0.1, yHi: 2.6, area: true, tc: 'hit', onHit: { launch: [1.2, 10.5], state: 'launch' }, cancel: { jc: 'hit' },
      wind: 'pmCompress', pose: 'pmUp', fx: 'pmSpring', ai: ['launcher'], desc: 'It compresses and springs up through them: a launcher. Jump- and transform-cancels on hit' },
    p6E: { ...P, name: 'Expanding Bubble', cmd: '6E', kind: 'command', st: 15, ac: 4, rc: 20, dmg: 65, lv: 3, reach: 1.25, yLo: 0.1, yHi: 1.9, area: true, push: 1.3, guardDmg: 16,
      onHit: { launch: [5, 3.5], state: 'reel' }, pose: 'pmSwell', fx: 'pmBubble', ai: ['poke'], desc: 'A bubble of liquid swells and bursts: a short burst that pushes them away' },
    pCompress: { ...P, name: 'Compression', cmd: '4E', kind: 'command', type: 'move', st: 6, ac: 16, rc: 10, lowProfile: [1, 20], swallow: true,
      cancel: { chain: false, sp: false, su: false, free: ['pierce', 'tidalBody', 'eruption'] }, ...NOFD, pose: 'pmCompress', fx: 'pmCompress', ai: [],
      desc: 'The mass flattens: highs pass over; lows and throws don’t. Goes into a liquid special' },
    /* ------------------------------------------------ Primordial Form: air (15) -- */
    pjA: { ...P, name: 'Liquid Flick', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 25, reach: 0.95, yLo: -0.6, yHi: 1.0, rapid: 2, cancel: { jc: 'contact' }, stretch: { len: 0.2, max: 0.7, limb: 'R' }, pose: 'pmTap', by: 'armR', desc: 'A little appendage flicks out: a fast interruption in the air. Jump-cancels on contact' },
    // (onAir float 2.2 [P]: it holds a juggled rival about level instead of popping them up, so P.j.C follows: the spec's
    // Primordial wall combo)
    pjB: { ...P, name: 'Elastic Arc', cmd: 'j.B', st: 7, ac: 4, rc: 12, dmg: 50, lv: 2, reach: 1.25, yLo: -0.6, yHi: 1.1, rear: 0.7, area: true, onAir: { float: 2.2 }, cancel: { jc: 'contact' }, pose: 'pmArc', fx: 'pmArc',
      desc: 'A tendril sweeps an arc through the air: a cross-up' },
    pjC: { ...P, name: 'Falling Mass', cmd: 'j.C', st: 11, ac: 4, rc: 14, dmg: 80, lv: 3, reach: 1.1, yLo: -1.0, yHi: 0.8, area: true, onAir: { launch: [1, -6], state: 'down' }, pose: 'pmSlam', fx: 'pmWaveDown',
      desc: 'The mass drops on them: a jump-in that knocks them down' },
    pAirDust: { ...P, name: 'Bouncing Impact', cmd: 'j.E', kind: 'dust', st: 12, ac: 5, rc: 18, dmg: 75, lv: 3, guard: 'high', reach: 1.4, yLo: -0.6, yHi: 1.1, area: true, push: 1.1, wallDmg: 16,
      onHit: { launch: [6, 2], state: 'reel' }, cancel: { chain: false, sp: true, su: true }, pose: 'pmSwell', fx: 'pmBubble', ai: ['ender'], desc: 'It bounces into them: carries them toward the wall' },
    pj2A: { ...P, name: 'Droplet Strike', cmd: 'j.2A', st: 6, ac: 3, rc: 10, dmg: 25, reach: 0.8, yLo: -1.0, yHi: 0.5, hipsIn: 0.5, pose: 'pmDrip', desc: 'A quick drop of liquid beneath the mass' },
    pj2B: { ...P, name: 'Descending Stream', cmd: 'j.2B', st: 8, ac: 10, rc: 10, dmg: 55, lv: 2, reach: 1.0, yLo: -1.0, yHi: 0.5, diving: true, dive: [5, -9], airOnce: 'dive', area: true, pose: 'pmDive', fx: 'psStreak',
      desc: 'A stream down at an angle: once a jump' },
    pj2C: { ...P, name: 'Heavy Droplet', cmd: 'j.2C', st: 14, ac: 30, rc: 18, dmg: 85, lv: 3, reach: 0.9, yLo: -1.0, yHi: 0.6, diving: true, dive: [0.4, -16], area: true, onCH: { gb: true, state: 'down' },
      pose: 'pmDrip', fx: 'psGravityDrop', desc: 'A steep, heavy drop; a counter hit bounces them off the floor' },
    pj6C: { ...P, name: 'Elastic Cannon', cmd: 'j.6C', st: 10, ac: 6, rc: 14, dmg: 75, lv: 3, reach: 1.1, yLo: -0.6, yHi: 0.9, glide: { dx: 2.4, from: 1, to: 14 }, useAirDash: true, area: true,
      pose: 'pmLunge', fx: 'psStreak', desc: 'It fires itself forward through the air: uses up the air dash' },

    /* ------------------------------------------------ Humanoid: the elements (16-19) -- */
    // Tidal Formula (spec 16): a fast shot of water across the screen; held (to 35 frames) a heavier stream; in the air it goes
    // down at an angle, level with 6 held in its start-up. EX: a tidal eruption along the floor
    tidal: { ...EL, name: 'Tidal Formula', cmd: '236A', type: 'shot', proj: 'psWater', size: 1.0, speed: 15, life: 1.4, st: 13, ac: 2, rc: 22, dmg: 75, lv: 2, oyAt: 1.2, dur: 1, push: 0.25,
      hold: { btn: 'A', max: 35, lv: [{ at: 35, name: 'Tidal Formula (charged)', set: { dmg: 37, multi: { hits: 3, gap: 7 }, size: 1.7, dur: 3, guardDmg: 24, speed: 12, hitY: 0.25, onCH: { launch: [5, 5], wb: true, state: 'reel' } } }] },
      wind: 'psCast', pose: 'psCastOut', fx: 'psWaterCast', ai: ['zoning', 'ender'],
      desc: 'A fast shot of pressurised water across the screen. Hold A (35 frames): a bigger stream, three hits, sturdier, guard damage; a counter hit bounces them off the wall' },
    // (45 degrees down [P]: it meets a juggled rival below them, the spec's j.C > j.236A ender)
    jTidal: { ...EL, name: 'Tidal Formula (air)', cmd: 'j.236A', type: 'shot', proj: 'psWater', size: 1.0, speed: 15, life: 1.2, st: 13, ac: 2, rc: 18, dmg: 70, lv: 2, oyAt: 0.9, ang: 45, push: 0.2, airOnce: 'tidal',
      hold6: { ang: 0, oyAt: 1.0 }, wind: 'psCast', pose: 'psAirCast', fx: 'psWaterCast', ai: ['zoning'],
      desc: 'Down at an angle from the air; hold 6 in its start-up and it flies level' },
    tidalEX: { ...EL, name: 'Tidal Eruption', cmd: '236A+C', kind: 'ex', type: 'shot', proj: 'psTide', speed: 9, life: 1.2, st: 11, ac: 2, rc: 24, dmg: 35, lv: 3, oyAt: 0.2, ground: true, dur: 3,
      multi: { hits: 4, gap: 5, stick: 2 }, hitY: 0.6, onHit: { launch: [1, 8.5], state: 'launch' }, wind: 'psCast', pose: 'psCastLow', fx: 'psTideCast', ai: ['combo', 'zoning'],
      desc: 'A tidal eruption runs along the floor: four hits, better priority; it launches grounded rivals (a combo extension). 25% Tension' },
    // Violet Inferno (spec 17): a slow sphere of violet fire, several hits; held, a bigger one that stops at its range and stays
    inferno: { ...EL, name: 'Violet Inferno', cmd: '236B', type: 'shot', proj: 'psFire', size: 1.1, speed: 5.5, life: 1.6, st: 19, ac: 2, rc: 24, dmg: 33, lv: 2, oyAt: 1.15, dur: 2,
      multi: { hits: 3, gap: 8, stick: 2 }, push: 0.5, hitY: 0.2,
      hold: { btn: 'B', max: 30, lv: [{ at: 30, name: 'Violet Inferno (charged)', set: { dmg: 42, size: 1.7, linger: { at: 3.4, t: 70 }, life: 2.4, hitY: 0.35 } }] },
      wind: 'psCast', pose: 'psCastOut', fx: 'psFireCast', ai: ['zoning', 'setup'],
      desc: 'A slow sphere of violet fire: three hits and a big push (good on a knockdown). Hold B: bigger, and it stops at its range and burns there a while' },
    // (the sphere forms at the hands held low (oyAt 0.6 [P]): the spec's j.C > j.236B ender meets the rival below)
    jInferno: { ...EL, name: 'Violet Inferno (air)', cmd: 'j.236B', type: 'shot', proj: 'psFire', size: 1.0, speed: 7, life: 1.4, st: 17, ac: 2, rc: 20, dmg: 75, lv: 2, oyAt: 0.6, ang: 40, airOnce: 'inferno',
      blast: { r: 1.3, dmg: 25, lv: 2, onHit: { launch: [1, 6], state: 'lift' } }, wind: 'psCast', pose: 'psAirCast', fx: 'psFireCast', ai: ['zoning'],
      desc: 'Down at an angle; it bursts into flame where it meets the floor' },
    infernoEX: { ...EL, name: 'Twin Inferno', cmd: '236B+E', kind: 'ex', type: 'shot', proj: 'psFire', size: 1.2, n: 2, gap: 0, spds: [5, 8.5], life: 1.7, st: 16, ac: 2, rc: 24, dmg: 30, lv: 3, oyAt: 1.15,
      dur: 2, multi: { hits: 3, gap: 7, stick: 2 }, push: 0.5, hitY: 0.25, wind: 'psCast', pose: 'psCastOut', fx: 'psFireCast', ai: ['zoning'],
      desc: 'Two spheres of violet fire at two speeds (one volley). 25% Tension' },
    // Celestial Lightning (spec 18): a symbol marks the spot (4 close, 5 mid, 6 far), then a bolt comes down there
    lightning: { ...EL, name: 'Celestial Lightning', cmd: '236C', type: 'impact', at: 'zone', zones: [1.5, 3.0, 4.6], impSt: 18, impR: 0.65, st: 25, ac: 4, rc: 22, dmg: 100, lv: 3, yLo: 0, yHi: 3.2,
      impCol: [0xd8dce8, 0x8a5ae8], onCH: { launch: [0.6, 9], state: 'launch' }, wind: 'psCastHigh', pose: 'psPoint', fx: 'psBolt', ai: ['zoning', 'antiair'],
      desc: 'A symbol appears on the floor, then a bolt of silver lightning comes down on it. Hold 4: close; 6: far; neither: mid. A counter hit launches' },
    jLightning: { ...EL, name: 'Celestial Lightning (air)', cmd: 'j.236C', type: 'impact', at: 'zone', zones: [1.2, 2.6, 4.0], impSt: 16, impR: 0.65, st: 22, ac: 4, rc: 20, dmg: 90, lv: 3, yLo: 0, yHi: 3.2,
      airHop: 2, airOnce: 'lightning', impCol: [0xd8dce8, 0x8a5ae8], wind: 'psCastHigh', pose: 'psAirCast', fx: 'psBolt', ai: ['zoning'],
      desc: 'They hang in the air a moment; the bolt comes down on the floor ahead (4 close, 6 far)' },
    lightningEX: { ...EL, name: 'Celestial Cascade', cmd: '236C+E', kind: 'ex', type: 'impact', at: 'zone', zones: [1.5, 3.0, 4.6], seq: [{ at: 0, dx: 1.5 }, { at: 10, dx: 3.0 }, { at: 20, dx: 4.6 }], impSt: 14, impR: 0.7, st: 20, ac: 4, rc: 26, dmg: 50,
      lv: 3, yLo: 0, yHi: 3.2, impCol: [0xd8dce8, 0x8a5ae8], onHit: { launch: [0.6, 7.5], state: 'lift' }, wind: 'psCastHigh', pose: 'psPoint', fx: 'psBolt', ai: ['zoning', 'combo'],
      desc: 'Three bolts, near to far, one after another (one volley; one cascade at a time). 25% Tension' },
    // Tempest Current (spec 19): a rising wind
    tempA: { ...EL, name: 'Tempest Current', cmd: '623A', st: 7, ac: 5, rc: 20, dmg: 80, lv: 3, reach: 1.0, yLo: 0.3, yHi: 2.9, inv: { upper: [1, 9] }, rise: [0.6, 7], area: true,
      onHit: { launch: [1.2, 8], state: 'lift' }, cancel: SP_C, wind: 'crouch', pose: 'psWindUp', fx: 'psWindSmall', ai: ['antiair', 'reversal'],
      desc: 'A short rising current of wind: the upper body out of reach, a quick anti-air' },
    tempB: { ...EL, name: 'Tempest Current (column)', cmd: '623B', st: 10, ac: 8, rc: 24, dmg: 52, hits: 2, lv: 3, reach: 1.15, yLo: 0.2, yHi: 3.4, rise: [0.4, 9], area: true, carry: true,
      onHit: { launch: [1.0, 9.5], state: 'launch' }, cancel: SP_C, wind: 'crouch', pose: 'psWindUp', fx: 'psWindColumn', ai: ['antiair'],
      desc: 'A turning column of wind: two hits; best against someone in the air, whom it launches' },
    tempC: { ...EL, name: 'Tempest Current (vortex)', cmd: '623C', st: 14, ac: 8, rc: 26, dmg: 62, hits: 2, lv: 3, reach: 1.3, yLo: 0, yHi: 3.2, area: true, carry: true,
      onHit: { launch: [0.6, 10.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'crouch', pose: 'psWindVortex', fx: 'psVortex', ai: ['launcher'],
      desc: 'A big vortex: launches a grounded rival; jump-cancels on hit' },
    tempEX: { ...EL, name: 'Tempest Eye', cmd: '623A+C', kind: 'ex', st: 7, ac: 8, rc: 34, dmg: 47, hits: 3, lv: 4, reach: 1.25, yLo: 0, yHi: 3.2, both: true, inv: { strike: [1, 9] }, rise: [0.3, 8], area: true,
      noRC: 'fail', onHit: { kd: 'hard', launch: [1.5, 9], state: 'launch' }, cancel: { chain: false, sp: false, su: true }, wind: 'crouch', pose: 'psWindVortex', fx: 'psVortex', ai: ['reversal'],
      desc: 'A reversal: strike-invulnerable from the first frame, both sides, a hard knockdown. Long recovery if blocked or missed. 25% Tension' },

    /* -------------------------------------------- Abyssal Assimilation (20, both forms) -- */
    // the spec's frames: 214A 5 + 24 active, 24 whiff; 214B 4 + 15, 32 whiff (the counter 110); 214C 12 + 30, 35 whiff; EX 2 + 20,
    // 38 whiff (the counter 150). A success: what it took in is gone, Essence and Analysis, and it recovers quickly [P]
    assimA: { ...ANY, name: 'Projectile Assimilation', cmd: '214A', kind: 'special', type: 'assim', st: 5, ac: 24, rc: 24, assim: { proj: 'ordinary', essence: 20, ana: 1, rcOk: 10 }, ...NOFD, swallow: true,
      cancel: SP_C, wind: 'psAbsorbWind', pose: 'psAbsorb', ai: ['antiproj'], desc: 'Opens and takes in an ordinary shot: it’s gone; +20 Essence, a segment of Analysis. Not strikes, throws, supers or anything unabsorbable' },
    // (rc 32 is the spec's whiff recovery; after a strike it took in, 14 [P] (rcOk), and its small launcher keeps them close
    // (0.6, 7 [P]), so the spec's 214B > c.5B follows)
    assimB: { ...ANY, name: 'Physical Assimilation', cmd: '214B', kind: 'special', type: 'assim', st: 4, ac: 15, rc: 32, dmg: 110, lv: 3, assim: { strike: true, essence: 15, ana: 1, rcOk: 14 }, ...NOFD, swallow: true,
      onHit: { launch: [0.6, 7], state: 'lift' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'psAbsorbWind', pose: 'psAbsorbHand', ai: ['reversal'],
      desc: 'A counter: an eligible strike (high or mid) is taken in and answered (110, a small launch); +15 Essence, a segment of Analysis. Loses to throws, lows and delayed attacks' },
    assimC: { ...ANY, name: 'Greater Assimilation', cmd: '214C', kind: 'special', type: 'assim', st: 12, ac: 30, rc: 35, assim: { proj: 'any', greater: true, essence: 12, essMax: 30, ana: 1, reach: 1.6 }, ...NOFD, swallow: true,
      cancel: SP_C, wind: 'psAbsorbWind', pose: 'psVortex', fx: 'psVortexIn', ai: ['antiproj'],
      desc: 'A vortex: several shots, sustained magic, beams and creatures; up to 30 Essence, one segment of Analysis. They can’t move in it' },
    assimEX: { ...ANY, name: 'Complete Assimilation', cmd: '214A+C', kind: 'ex', type: 'assim', st: 2, ac: 20, rc: 38, dmg: 150, lv: 4, hitstun: 30, assim: { proj: 'ordinary', strike: true, essence: 30, ana: 2 },
      ...NOFD, swallow: true, onHit: { launch: [1.5, 8.5], state: 'lift' }, cancel: { chain: false, sp: false, su: true }, wind: 'psAbsorbWind', pose: 'psAbsorbHand', ai: ['reversal'],
      desc: 'Takes in a strike or a shot: +30 Essence, two segments of Analysis; a strike is answered (150, long hitstun). Not throws, command grabs, supers, ultimates. 25% Tension' },
    jAssimA: { ...ANY, name: 'Projectile Assimilation (air)', cmd: 'j.214A', kind: 'special', type: 'assim', st: 5, ac: 20, rc: 20, airOnce: 'assim', airHop: 2.5, assim: { proj: 'ordinary', essence: 20, ana: 1, rcOk: 10 }, ...NOFD,
      swallow: true, cancel: SP_C, pose: 'psAbsorb', ai: ['antiproj'], desc: 'The same in the air: once a jump' },
    jAssimB: { ...ANY, name: 'Physical Assimilation (air)', cmd: 'j.214B', kind: 'special', type: 'assim', st: 4, ac: 13, rc: 26, dmg: 100, lv: 3, airOnce: 'assim', airHop: 2.5, assim: { strike: true, essence: 15, ana: 1 }, ...NOFD,
      swallow: true, onHit: { launch: [2, 4], state: 'lift' }, cancel: SP_C, pose: 'psAbsorbHand', desc: 'The counter in the air: once a jump' },
    jAssimC: { ...ANY, name: 'Greater Assimilation (air)', cmd: 'j.214C', kind: 'special', type: 'assim', st: 10, ac: 26, rc: 30, airOnce: 'assim', airHop: 2, assim: { proj: 'any', greater: true, essence: 12, essMax: 30, ana: 1, reach: 1.6 },
      ...NOFD, swallow: true, cancel: SP_C, pose: 'psVortex', fx: 'psVortexIn', desc: 'The vortex in the air: once a jump' },

    /* ------------------------------------------------- Spatial Distortion (24, both forms) -- */
    // liquid portals. 22A back, 22B forward (to just in front of them if they're in range), 22C behind them (close range; the
    // portal shows behind them first: 19 frames [P], never unreactable). In the air j.22A back, j.22B forward, j.22C down at an
    // angle; an air teleport uses an air action. Out of a move: 15 Essence (the spec's "advanced spatial movement cancel")
    tpBack: { ...ANY, name: 'Spatial Distortion (back)', cmd: '22A', kind: 'special', type: 'blink', to: 'back', dist: 2.2, st: 10, ac: 1, rc: 14, blinkInv: 0.1, swallow: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      wind: 'psPortalWind', pose: 'psPortal', fx: 'psPortal', ai: ['escape'], desc: 'Into a portal and out of one behind: a short retreat' },
    tpFwd: { ...ANY, name: 'Spatial Distortion (forward)', cmd: '22B', kind: 'special', type: 'blink', to: 'front', dist: 2.6, st: 12, ac: 1, rc: 14, blinkInv: 0.1, swallow: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      wind: 'psPortalWind', pose: 'psPortal', fx: 'psPortal', ai: ['approach'], desc: 'Forward through a portal: in front of them if they’re in range' },
    tpBehind: { ...ANY, name: 'Spatial Distortion (behind)', cmd: '22C', kind: 'special', type: 'blink', to: 'behind', near: 3.6, mark: true, st: 19, ac: 1, rc: 16, blinkInv: 0.1, swallow: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      wind: 'psPortalWind', pose: 'psPortal', fx: 'psPortal', ai: ['mixup'], desc: 'Behind them (within 3.6 m): a portal opens there first, so they can see it coming' },
    jtpBack: { ...ANY, name: 'Spatial Distortion (air, back)', cmd: 'j.22A', kind: 'special', type: 'blink', to: 'back', dist: 2.0, st: 9, ac: 1, rc: 12, blinkInv: 0.1, swallow: true, airAct: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      pose: 'psPortal', fx: 'psPortal', desc: 'Back through the air (an air action)' },
    jtpFwd: { ...ANY, name: 'Spatial Distortion (air, forward)', cmd: 'j.22B', kind: 'special', type: 'blink', to: 'front', dist: 2.4, st: 10, ac: 1, rc: 12, blinkInv: 0.1, swallow: true, airAct: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      pose: 'psPortal', fx: 'psPortal', desc: 'Forward through the air (an air action)' },
    jtpDown: { ...ANY, name: 'Spatial Distortion (air, down)', cmd: 'j.22C', kind: 'special', type: 'blink', to: 'down', dist: 1.8, drop: 1.6, st: 10, ac: 1, rc: 12, blinkInv: 0.1, swallow: true, airAct: true, spaceCost: 15, ...NOFD, cancel: SP_C,
      pose: 'psPortal', fx: 'psPortal', desc: 'Forward and down at an angle (an air action)' },
    // EX (spec 24): Dimensional Impact. They vanish and come out of a portal striking (behind them if they're near); a wall bounce
    // once a combo; a portal flickers where they'll come out
    tpEX: { ...ANY, name: 'Dimensional Impact', cmd: '22A+C', kind: 'ex', type: 'blink', to: 'behind', near: 4.5, mark: true, st: 14, ac: 4, rc: 22, dmg: 100, lv: 3, reach: 1.15, yLo: 0.3, yHi: 1.9,
      blinkInv: 0.1, area: true, onHit: { launch: [-5, 5], wb: true, state: 'reel' }, cancel: SP_C, wind: 'psPortalWind', pose: 'psFist', fx: 'psPortalStrike', ai: ['mixup', 'combo'],
      desc: 'Gone, and out of a portal behind them striking: a wall bounce (once a combo); a portal shows where first. 25% Tension' },

    /* --------------------------------------------------- Meniscus Ward (25, both forms) -- */
    // (Multilayer Barrier renamed: a meniscus, the curved skin of a liquid.) 20 Essence, 3 s, the next ordinary shot that hits
    // them is taken by it; chip is halved while it lasts [P]. No armour, no throw protection, not against supers; no Analysis
    ward: { ...ANY, name: 'Meniscus Ward', cmd: '214E', kind: 'special', type: 'ward', st: 10, ac: 1, rc: 14, res: { cost: 20 }, ward: { dur: 180, n: 1 }, ...NOFD, cancel: SP_C, swallow: true,
      wind: 'psCast', pose: 'psWard', fx: 'psWard', ai: ['antiproj'], desc: 'A skin of liquid round them for 3 s: it takes the next ordinary shot, and halves chip. 20 Essence. One at a time' },
    wardEX: { ...ANY, name: 'Layered Meniscus', cmd: '214A+E', kind: 'ex', type: 'ward', st: 8, ac: 1, rc: 12, res: { cost: 15 }, ward: { dur: 240, n: 3 }, ...NOFD, cancel: SP_C, swallow: true,
      wind: 'psCast', pose: 'psWard', fx: 'psWard', ai: ['antiproj'], desc: 'Three skins for 4 s: up to three ordinary shot hits. 25% Tension and 15 Essence' },

    /* ------------------------------------------------- Gravitational Domain (26, Humanoid) -- */
    // a sphere of gravity: A small, ahead; B farther; C rising (launches). It draws them a little toward its middle, then
    // collapses. One at a time (a projectile under the rule). EX: bigger, three pulses
    domA: { ...EL, name: 'Gravitational Domain', cmd: '41236A', type: 'field', st: 20, ac: 2, rc: 22, dmg: 60, lv: 2, field: { kind: 'horizon', at: 1.6, y: 0.9, r: 0.8, dur: 50, pull: 1.2, col: 0x4a2a8a, erupt: { at: 26, n: 1, gap: 0 } },
      onHit: { launch: [0.5, 6], state: 'lift' }, wind: 'psCast', pose: 'psGravity', fx: 'psGravCast', ai: ['zoning', 'setup'],
      desc: 'A small sphere of gravity ahead of them: it draws them in a little, then collapses on them' },
    domB: { ...EL, name: 'Gravitational Domain (far)', cmd: '41236B', type: 'field', st: 25, ac: 2, rc: 24, dmg: 75, lv: 2, field: { kind: 'horizon', at: 3.4, y: 0.9, r: 0.9, dur: 56, pull: 1.2, col: 0x4a2a8a, erupt: { at: 28, n: 1, gap: 0 } },
      onHit: { launch: [0.5, 6], state: 'lift' }, wind: 'psCast', pose: 'psGravity', fx: 'psGravCast', ai: ['zoning', 'setup'], desc: 'The sphere farther away (mid-range)' },
    domC: { ...EL, name: 'Gravitational Domain (rising)', cmd: '41236C', type: 'field', st: 28, ac: 2, rc: 26, dmg: 85, lv: 3, field: { kind: 'horizon', at: 2.4, y: 1.1, r: 0.9, dur: 60, pull: 1.6, col: 0x4a2a8a, erupt: { at: 30, n: 1, gap: 0 } },
      onHit: { launch: [0.4, 10.5], state: 'launch' }, wind: 'psCast', pose: 'psGravity', fx: 'psGravCast', ai: ['setup'], desc: 'It rises as it collapses: it launches them' },
    // (the first of its three pulses 4 frames after the field forms [P]: it extends a grounded combo, as the spec says)
    domEX: { ...EL, name: 'Gravitational Dominion', cmd: '41236A+C', kind: 'ex', type: 'field', st: 18, ac: 2, rc: 24, dmg: 44, lv: 3, field: { kind: 'horizon', at: 2.0, y: 1.0, r: 1.3, dur: 80, pull: 2.4, col: 0x4a2a8a, erupt: { at: 4, n: 3, gap: 16 } },
      onHit: { launch: [0.3, 5.5], state: 'lift' }, lastHit: { launch: [0.5, 9], state: 'launch' }, wind: 'psCast', pose: 'psGravity', fx: 'psGravCast', ai: ['combo', 'setup'],
      desc: 'A larger field: it pulls harder and pulses three times (a combo extension). They can still block and jump. 25% Tension' },

    /* ---------------------------------------------------- Liquid Familiar (27, Humanoid) -- */
    // a droplet with eyes beside them for 5 s (15 Essence). 41236E again: it flies at them and strikes (45); held: it bursts
    // where it is (75) and is gone. One liquid object at a time (the Division shares it). It counts as a projectile only while
    // it attacks
    fam: { name: 'Liquid Familiar', cmd: '41236E', kind: 'special', type: 'summon', beast: 'familiar', notProj: true, prio: 35, res: { cost: 15 }, st: 14, ac: 1, rc: 16, ...NOFD, cancel: SP_C, swallow: true,
      wind: 'psCast', pose: 'psCallFam', fx: 'psFamCall', ai: ['setup'], desc: 'A droplet of their body with luminous eyes, beside them for 5 s. 15 Essence' },
    famAtk: { name: 'Familiar Attack', cmd: '41236E', kind: 'special', type: 'command', needFam: true, prio: 45, st: 6, ac: 1, rc: 10, ...NOFD, cancel: { chain: false, sp: false, su: false },
      tapHold: { at: 5, name: 'Familiar Eruption', set: { famDo: 'erupt' } }, famDo: 'atk', pose: 'psPoint', ai: ['combo'],
      desc: 'With the familiar out: it flies at them and strikes (45). Held: Familiar Eruption, it swells and bursts where it is (75) and is gone' },

    /* ----------------------------------------------------- Reconstruction (30, Humanoid) -- */
    // 40 Essence spent as it starts; 30 frames, then up to 90 of channel: up to 60 of recoverable health back; any hit stops
    // it. Two that restore something a round
    recon: { name: 'Reconstruction', cmd: '63214E', kind: 'special', type: 'recon', st: 30, ac: 90, rc: 14, res: { cost: 40 }, recon: { max: 60, per: 2 }, ...NOFD, cancel: { chain: false, sp: false, su: false }, swallow: true,
      wind: 'psCast', pose: 'psRecon', fx: 'psRecon', ai: ['heal'], desc: 'Damaged parts of their body flow back: up to 60 of the recoverable band, 40 Essence. Twice a round; stopped by any hit' },

    /* ---------------------------------------------------- Primordial specials (28) -- */
    // (onHit pull [P]: the tendril snaps back and draws them in, so the spec's P.236A > Shift > H.5B > 3C / 236A follow)
    pierce: { ...P, ...EL, name: 'Elastic Pierce', cmd: '236A', st: 10, ac: 4, rc: 16, dmg: 70, lv: 2, reach: 2.4, yLo: 0.5, yHi: 1.3, stretch: { len: 1.3, max: 2.2, limb: 'R' }, ext: { len: 1.0, from: 8, to: 16 },
      tc: true, onHit: { pull: 5 }, onAir: { pull: 0 }, pose: 'pmTendril', by: 'armR', fx: 'pmPierce', ai: ['poke', 'combo'], desc: 'A long tendril straight out: great reach, quick recovery; combos from lights; its snap back draws them in. Transform-cancels' },
    tidalBody: { ...P, ...EL, name: 'Tidal Body', cmd: '236B', st: 15, ac: 14, rc: 20, dmg: 95, lv: 3, reach: 0.9, yLo: 0.1, yHi: 1.1, glide: { dx: 3.4, from: 1, to: 14, drag: true }, lowProfile: [4, 28], area: true,
      tc: true, onHit: { launch: [4, 3], state: 'reel' }, pose: 'pmWave', fx: 'pmWaveRun', ai: ['approach', 'combo'],
      desc: 'The body becomes a wave and rushes in, low: it carries them along. Transform-cancels. Punishable up close' },
    eruption: { ...P, ...EL, name: 'Abyssal Eruption', cmd: '236C', st: 21, ac: 6, rc: 30, dmg: 115, lv: 3, reach: 1.6, yLo: 0, yHi: 3.0, both: true, area: true,
      onHit: { launch: [0.6, 10.5], state: 'launch' }, wind: 'pmGather', pose: 'pmSpread', fx: 'pmEruption', ai: ['antiair', 'launcher'],
      desc: 'Appendages burst out of the floor all round them: both sides, launches, a wall against jumps. A long miss' },
    surge: { ...P, ...EL, name: 'Enhanced Liquid Surge', cmd: '236A+C', kind: 'ex', st: 11, ac: 12, rc: 22, dmg: 37, hits: 4, lv: 3, reach: 1.4, yLo: 0, yHi: 2.0, glide: { dx: 2.6, from: 1, to: 12, drag: true },
      area: true, tc: 'hit', wallDmg: 20, onHit: { launch: [5, 4.5], wb: true, state: 'reel' }, pose: 'pmWave', fx: 'pmSurge', ai: ['combo'],
      desc: 'A great advancing eruption: four hits and a wall bounce; transform-cancels on hit. 25% Tension' },
    // Total Envelopment (spec 28): the mass closes round them, holds them in a sphere and pulses. A long reach, B, C short and
    // strong. +15 Essence, a segment of Analysis. Not the air, hitstun or blockstun; no tech; a long miss
    envA: { ...P, name: 'Total Envelopment', cmd: '63214A', kind: 'special', type: 'grab', st: 8, ac: 3, rc: 40, dmg: 150, lv: 4, reach: 1.55, gndOnly: true, noStun: true, ess: 15, ana: 1, scaleOnce: true, scene: 'pmEnvelop',
      onHit: { kd: 'hard', launch: [4, 4], state: 'reel' }, ...NOFD, wind: 'pmGather', pose: 'pmEngulf', ai: ['mixup'], desc: 'The longest reach of the three (150). +15 Essence and a segment of Analysis' },
    envB: { ...P, name: 'Total Envelopment (B)', cmd: '63214B', kind: 'special', type: 'grab', st: 10, ac: 3, rc: 42, dmg: 175, lv: 4, reach: 1.3, gndOnly: true, noStun: true, ess: 15, ana: 1, scaleOnce: true, scene: 'pmEnvelop',
      onHit: { kd: 'hard', launch: [4, 4], state: 'reel' }, ...NOFD, wind: 'pmGather', pose: 'pmEngulf', ai: ['mixup'], desc: 'Balanced (175)' },
    envC: { ...P, name: 'Total Envelopment (C)', cmd: '63214C', kind: 'special', type: 'grab', st: 12, ac: 3, rc: 44, dmg: 200, lv: 4, reach: 1.05, gndOnly: true, noStun: true, ess: 15, ana: 1, scaleOnce: true, scene: 'pmEnvelop',
      onHit: { kd: 'hard', launch: [4, 4], state: 'reel' }, ...NOFD, wind: 'pmGather', pose: 'pmEngulf', ai: ['mixup'], desc: 'The shortest reach, the most damage (200)' },
    envEX: { ...P, name: 'Total Envelopment (EX)', cmd: '63214A+C', kind: 'ex', type: 'grab', st: 8, ac: 3, rc: 40, dmg: 225, lv: 4, reach: 1.75, gndOnly: true, noStun: true, ess: 25, ana: 1, scaleOnce: true, scene: 'pmEnvelop',
      onHit: { kd: 'hard', launch: [4, 4], state: 'reel' }, ...NOFD, wind: 'pmGather', pose: 'pmEngulf', ai: ['mixup'], desc: 'More reach (225); +25 Essence. 25% Tension' },
    // Elastic Spring (spec 28): it compresses and launches itself up
    sprA: { ...P, ...EL, name: 'Elastic Spring', cmd: '623A', st: 7, ac: 5, rc: 20, dmg: 75, lv: 3, reach: 0.95, yLo: 0.3, yHi: 2.6, inv: { upper: [1, 8] }, rise: [0.4, 7.5], area: true,
      onHit: { launch: [1.2, 8], state: 'lift' }, wind: 'pmCompress', pose: 'pmUp', fx: 'pmSpring', ai: ['antiair', 'reversal'], desc: 'A short bounce up: anti-air' },
    sprB: { ...P, ...EL, name: 'Elastic Spring (diagonal)', cmd: '623B', st: 9, ac: 8, rc: 22, dmg: 85, lv: 3, reach: 1.1, yLo: 0.2, yHi: 2.4, rise: [3.2, 7.5], area: true,
      onHit: { launch: [3, 7], state: 'lift' }, wind: 'pmCompress', pose: 'pmLunge', fx: 'pmSpring', ai: ['antiair', 'approach'], desc: 'Up and forward at an angle' },
    sprC: { ...P, ...EL, name: 'Elastic Spring (high)', cmd: '623C', st: 12, ac: 8, rc: 26, dmg: 50, hits: 2, lv: 3, reach: 1.0, yLo: 0.1, yHi: 3.2, rise: [0.4, 11], area: true, carry: true,
      onHit: { launch: [0.6, 11], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'pmCompress', pose: 'pmUp', fx: 'pmSpring', ai: ['launcher'],
      desc: 'Straight up, high: a launcher (jump-cancels on hit)' },
    sprEX: { ...P, ...EL, name: 'Elastic Spring (EX)', cmd: '623A+C', kind: 'ex', st: 7, ac: 8, rc: 32, dmg: 46, hits: 3, lv: 4, reach: 1.05, yLo: 0.1, yHi: 3.2, inv: { strike: [1, 9] }, rise: [0.5, 9.5], area: true,
      noRC: 'fail', onHit: { kd: 'hard', launch: [1.4, 9], state: 'launch' }, wind: 'pmCompress', pose: 'pmUp', fx: 'pmSpring', ai: ['reversal'],
      desc: 'Strike-invulnerable at the start, a hard knockdown: a reversal. 25% Tension' },
    // Liquid Division (spec 28): a smaller copy of the mass goes and attacks, then is gone. A along the floor, B up at an angle,
    // C bursts up out of the floor ahead after a delay. One at a time; it shares the familiar's budget
    divA: { ...P, ...EL, name: 'Liquid Division', cmd: '41236A', type: 'summon', beast: 'copyA', st: 14, ac: 1, rc: 18, wind: 'pmGather', pose: 'pmSplit', fx: 'pmSplit', ai: ['zoning'],
      desc: 'A smaller copy runs along the floor and strikes' },
    divB: { ...P, ...EL, name: 'Liquid Division (rising)', cmd: '41236B', type: 'summon', beast: 'copyB', st: 14, ac: 1, rc: 18, wind: 'pmGather', pose: 'pmSplit', fx: 'pmSplit', ai: ['antiair'],
      desc: 'A copy bounces up at an angle (against jumps)' },
    divC: { ...P, ...EL, name: 'Liquid Division (eruption)', cmd: '41236C', type: 'summon', beast: 'copyC', st: 16, ac: 1, rc: 18, wind: 'pmGather', pose: 'pmSplit', fx: 'pmSplit', ai: ['setup'],
      desc: 'A copy sinks into the floor ahead and bursts up out of it after a delay' },

    /* --------------------------------------------------- Spring Tide (32-33, both forms) -- */
    // (Sovereign Evolution renamed.) 4+A+E at 100 Essence, all of it spent; 15 s. Wings of liquid starlight, a crown of geometry,
    // the coat a mantle of light, the stage darker. Damage and movement +10%, shots 20% faster [P], ordinary form shifts faster
    // [P], transform cancels free and three a combo, the first replication free, Essence at half rate; two specials of its own
    tide: { ...ANY, name: 'Spring Tide', cmd: '4A+E', kind: 'special', type: 'form', resNeed: 100, resAll: true, st: 10, ac: 1, rc: 12, flash: true, ...NOFD, swallow: true,
      formStart: { kind: 'tide', name: 'Spring Tide', dur: 900, spd: 1.1, dmgK: 1.1, projK: 1.2, xformK: 0.6, tcFree: true, tcMax: 3, repFree: 1, essK: 0.5, col: 0xb48aff, parts: ['psWings', 'psCrown', 'psMantle'], dark: true, endWord: 'The tide goes out' },
      cancel: { chain: false, sp: false, su: false }, wind: 'psCastHigh', pose: 'psAscend', fx: 'psTide', ai: ['buff'],
      desc: 'At 100 Essence (all of it): 15 s. +10% damage and speed, faster shots and form shifts, free transform cancels (three a combo), the first replication free, Essence at half rate; the Abyssal Well (623E) and Reality Revision (6246E)' },
    // (Event Horizon renamed: Exodus has one.) 22 frames, 160: a great sphere of gravity that pulls, eats ordinary shots, hits
    // several times and launches a grounded rival; it extends a combo once (the first pulse 4 frames after it forms [P], so
    // 5C > 623E connects; the launch straight up (0, 8) [P], not back over their head from the sphere's centre). 3 s of the Tide
    well: { ...ANY, ...EL, name: 'Abyssal Well', cmd: '623E', form: 'tide', instCost: 180, type: 'field', st: 22, ac: 2, rc: 24, dmg: 40, lv: 3, oncePerCombo: 'well',
      field: { kind: 'horizon', eatShots: true, at: 1.9, y: 1.1, r: 1.4, dur: 70, pull: 3.2, col: 0x2a0e52, erupt: { at: 4, n: 4, gap: 7 } },
      onHit: { launch: [0.3, 5], state: 'lift' }, lastHit: { launch: [0, 8], state: 'launch' }, wind: 'psCastHigh', pose: 'psGravity', fx: 'psWell', ai: ['combo', 'zoning'],
      desc: 'Spring Tide only: a great sphere of gravity that pulls them in, destroys ordinary shots, hits four times and launches (once a combo). Spends 3 s of the Tide' },
    // 19 frames, 145: mid-range; it pulls them in to them and staggers (a follow-up). 4 s of the Tide
    revision: { ...ANY, ...EL, name: 'Reality Revision', cmd: '6246E', form: 'tide', instCost: 240, st: 19, ac: 5, rc: 22, dmg: 145, lv: 4, reach: 3.2, yLo: 0.1, yHi: 2.4, area: true, pull: 7,
      onHit: { crumple: 44, state: 'reel' }, wind: 'psCastHigh', pose: 'psRewrite', fx: 'psRevision', ai: ['combo', 'poke'],
      desc: 'Spring Tide only: the space between them is rewritten: from mid-range it pulls them up to them and leaves them staggering. Spends 4 s of the Tide' },

    /* ---------------------------------------------------------- supers (34-37, Humanoid) -- */
    // Elemental Convergence: four formations turn round them and fire one eruption across the screen: water, then fire, then
    // lightning, then a wind that throws them back. A projectile; in the air down at an angle (level with 6 held)
    conv: { name: 'Elemental Convergence', cmd: '236236A', kind: 'super', type: 'shot', proj: 'psConv', size: 1.0, speed: 22, life: 1.2, st: 12, ac: 2, rc: 34, dmg: 75, lv: 4, oyAt: 1.15, inv: 12,
      multi: { hits: 4, gap: 6, stick: 3 }, dur: 9, hitY: 0.6, elem: true, wallDmg: 40, lastHit: { kd: 'hard', launch: [8, 5], state: 'reel' }, onHit: { state: 'reel' }, ...NOFD,
      wind: 'psConvWind', pose: 'psCastOut', fx: 'psConvCast', ai: ['ender', 'zoning'],
      desc: 'Four elemental formations, one eruption across the screen: water holds them, violet fire, lightning, then wind throws them away. A combo ender; it breaks a wall. 50% Tension' },
    jConv: { name: 'Elemental Convergence (air)', cmd: 'j.236236A', kind: 'super', type: 'shot', proj: 'psConv', size: 1.0, speed: 20, life: 1.0, st: 12, ac: 2, rc: 30, dmg: 70, lv: 4, oyAt: 0.9, ang: 30, inv: 12,
      multi: { hits: 4, gap: 6, stick: 3 }, dur: 9, hitY: 0.6, elem: true, hold6: { ang: 0 }, airHop: 2, lastHit: { kd: 'hard', launch: [6, 4], state: 'reel' }, onHit: { state: 'reel' }, ...NOFD,
      wind: 'psConvWind', pose: 'psAirCast', fx: 'psConvCast', ai: ['ender'], desc: 'From the air, down at an angle; hold 6: level. 50% Tension' },
    // Infinite Reconstruction: a counter. 1 frame, 25 active, 40 of recovery on a miss; it takes strikes high, mid, low and in
    // the air, ordinary shots and specials that aren't cinematics (not throws, command grabs, cinematic supers, ultimates)
    reconSuper: { name: 'Infinite Reconstruction', cmd: '214214A', kind: 'super', type: 'counter', proj: true, ctrAll: true, tele: true, window: 25, st: 1, ac: 25, rc: 40, dmg: 270, lv: 4, ess: 30, ana: 1,
      scaleOnce: true, scene: 'psReconstruct', onHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'psAbsorbWind', pose: 'psAbsorbHand', ai: ['reversal'],
      desc: 'A counter: any strike (high, mid, low or in the air), an ordinary shot or a special is taken in and the attacker is rebuilt into a cage of geometry (270). +30 Essence, a segment of Analysis. Not throws, command grabs, cinematic supers or ultimates. 50% Tension, spent hit or miss' },
    // Archive of Souls: an advancing strike of liquid; if it connects, the archive behind them opens (shows what they have
    // copied, if anything: the look only)
    archive: { name: 'Archive of Souls', cmd: '236236B', kind: 'super', st: 10, ac: 6, rc: 36, dmg: 40, lv: 4, reach: 1.3, yLo: 0.2, yHi: 2.0, lunge: 2.6, inv: 10, area: true, scene: 'psArchive', sceneDmg: 270,
      noRC: 'fail', scaleOnce: true, sceneOnHit: { kd: 'hard', launch: [6, 5], state: 'reel' }, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'psArchiveWind', pose: 'psFist', fx: 'psArchiveStrike', ai: ['ender', 'punish'],
      desc: 'A great archive opens behind them; an advancing strike of liquid, and if it lands the archive closes on them in six beats (310). 50% Tension' },
    // Absolute Assimilation: a command-grab super, 7 frames after the flash; a sphere, a dark interior of geometry. Analysis
    // complete, +30 Essence
    assimSuper: { name: 'Absolute Assimilation', cmd: '214214B', kind: 'super', type: 'grab', st: 7, ac: 3, rc: 46, dmg: 250, lv: 4, reach: 1.2, gndOnly: true, noStun: true, inv: 7, ess: 30, anaFull: true,
      scaleOnce: true, scene: 'psAbsorbAll', onHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'pmGather', pose: 'pmEngulf', ai: ['mixup', 'punish'],
      desc: 'Close: their body becomes a mass that takes them in whole (250). The Analysis is complete at once; +30 Essence. Not in the air, hit- or blockstun. 50% Tension' },

    /* ------------------------------------------------------- ultimate (38-39, Humanoid) -- */
    abyss: { name: 'The Endless Abyss', cmd: ['236236C', 'j.236236C'], kind: 'super', ultimate: true, cost: 100, st: 12, ac: 6, rc: 50, dmg: 50, lv: 4, reach: 1.5, yLo: 0, yHi: 2.4, lunge: 1.8, inv: 12, area: true,
      scene: 'psAbyss', sceneDmg: 400, sceneClear: 'ents', noRC: 'fail', scaleOnce: true, wallDmg: 60, sceneOnHit: { kd: 'hard', launch: [6, 5], state: 'reel' }, finWin: true,
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'psAbyssWind', pose: 'psFist', fx: 'psAbyssStrike', ai: ['ender', 'punish'],
      desc: 'Their body opens into an ocean and draws them into a dimension of formations (450): on the ground or in the air; a hard knockdown, a wall break. 100% Tension' },
    // Genesis Rewritten: the ultimate in Spring Tide at 25% health or less: 100% and the rest of the Tide. After it, the Tide is
    // over, Essence is 0, their objects are gone and they are Humanoid again (the replication stays)
    genesis: { name: 'Genesis Rewritten', cmd: ['236236C', 'j.236236C'], kind: 'super', ultimate: true, cost: 100, form: 'tide', formEnd: true, lowHp: 0.25, prio: 20, st: 10, ac: 6, rc: 50, dmg: 50, lv: 4,
      reach: 1.6, yLo: 0, yHi: 2.4, lunge: 2.0, inv: 10, area: true, scene: 'psGenesis', sceneDmg: 450, sceneClear: 'ents', genesis: true, noRC: 'fail', scaleOnce: true, wallDmg: 70,
      sceneOnHit: { kd: 'hard', launch: [7, 5], state: 'reel' }, finWin: true, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'psAbyssWind', pose: 'psFist', fx: 'psGenesisStrike', ai: ['ender'],
      desc: 'Spring Tide, at 25% health or less: a miniature universe closes in their hand (500). It ends the Tide, empties Essence and returns them to Humanoid. 100% Tension' },

    /* ---------------------------------------------------------------- throws (12) -- */
    // (the spec's 1,300 / 1,350 / 1,300; both forms: the Primordial's throws are the same inputs, drawn in liquid)
    throw: { name: 'Liquid Capture', cmd: ['B+C', '6B+C'], kind: 'throw', ...ANY, st: 2, ac: 2, rc: 25, dmg: 130, lv: 3, wind: 'collar', pose: 'collar', fx: 'psCapture', onHit: { kd: 'hard', launch: [6, 4.5], state: 'reel' }, ai: ['mixup'],
      desc: 'An appendage of liquid catches them and throws them forward' },
    backThrow: { name: 'Spatial Reversal', cmd: '4B+C', kind: 'throw', ...ANY, st: 2, ac: 2, rc: 25, dmg: 135, lv: 3, behind: true, wind: 'collar', pose: 'collar', fx: 'psPortalThrow', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' },
      desc: 'A portal opens and they come out of it behind' },
    airThrow: { name: 'Falling Orbit', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', ...ANY, st: 2, ac: 2, rc: 20, dmg: 130, lv: 3, airThrow: true, wind: 'leap', pose: 'airStraight', fx: 'psCapture',
      onHit: { kd: 'hard', launch: [1.5, -10] }, desc: 'Caught in the air in liquid, and a spinning drop to the floor' },

    /* --------------------------------------------------------- Form Shift (13) -- */
    // (8 frames, 10 of recovery: the spec's; a transform cancel 4 + 4 [P]; free from neutral, 15 Essence out of a move)
    // (endAir: an air shift leaves them free in the air (not falling helpless as after an air special), so the spec's
    // j.C > Shift > P.j.C follows; the jumps and air dash it doesn't give back [A])
    xform: { name: 'Form Shift', cmd: ['22E', 'j.22E'], kind: 'special', ...ANY, type: 'xform', swallow: true, prio: 200, st: 8, ac: 1, rc: 10, tcF: [4, 1, 4], endAir: 'always', ...NOFD,
      wind: 'psShiftWind', pose: 'psShift', poseIn: 'primordial', poseOut: 'palimpsest', ai: [],
      desc: 'Changes form: no cost, no damage, no invulnerability; facing and momentum kept, air actions not given back. Out of an eligible attack it is a transform cancel: 15 Essence, faster, twice a combo' },
  },
};

/* ---- Replication (spec 22, 44): the copies -- */
// Each roster fighter carries a `replica` (one technique of theirs, hand-written at 80-90% of the original's reward). Here
// those become Palimpsest's own moves: rep_<key> on 236E and repx_<key> on 236A+E (the EX: 25% Tension and the Essence;
// better start-up, travel or hitstun, never beyond the original). Only the one that matches the rival can be done
// (game.js repWhy), once the Analysis is complete; 20 Essence, a 2 s cooldown. A rival without a profile gets the generic
// one (rep_any). The mirror's is Palimpsest's own static profile (never a copy of what the rival copied)
const GENERIC = { name: 'Unwritten Formula', src: null, cat: 'projectile',
  move: { type: 'shot', proj: 'psRep', size: 1.0, speed: 12, life: 1.4, st: 14, ac: 2, rc: 22, dmg: 60, lv: 2, oyAt: 1.2, ai: ['zoning'] },
  ex: { st: 12, speed: 14, dmg: 64, hitstun: 24 },
  desc: 'A rival with no profile: a plain formula of iridescent liquid (60). EX: quicker, faster (64)' };
export function addReplicas(P, roster) {
  const base = { ...ANY, kind: 'special', repCost: 20, cool: 120, coolKey: 'rep', swallow: true, ...NOFD, cancel: SP_C, wind: 'psRepWind', pose: 'psCastOut', fx: 'psRepCast', prio: 30 };
  const add = (key, R, src) => {
    const mv = { ...base, ...R.move, name: R.name, cmd: '236E', repOf: key, repSrc: src, repCat: R.cat, desc: R.desc, noList: true };
    P.moves['rep_' + key] = mv;
    P.moves['repx_' + key] = { ...mv, ...(R.ex || {}), name: R.name + ' (EX)', cmd: '236A+E', kind: 'ex', cost: 25, repEx: true };
  };
  for (const [k, f] of Object.entries(roster)) if (f !== P && f.replica) add(k, f.replica, f.name);
  add(Object.keys(roster).find(k => roster[k] === P) || 'palimpsest', P.replica, P.name);   // the mirror
  add('any', GENERIC, null);
  return P;
}
