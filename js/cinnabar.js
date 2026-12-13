/* ============================================================================
   cinnabar.js -- Cinnabar, the Hungry Theorem: the owner's tenth fighter (spec
   VIOLET_APOCRYPHA; an original character: the name, the look, the phantoms and
   the move names marked below are ours, the gameplay is the spec's). A
   summon-assisted vampiric rushdown: a vampire alchemist whose hands swell into
   great black-and-vermilion claws, who spins threads of quicksilver, and who
   calls up four homunculi (Albedo, Rubedo, Nigredo, Pavo) that strike on their
   own while she attacks. docs/characters/cinnabar.md walks every decision.

   Frames at 60 FPS (engine.js). The spec gives health 95% (950), damage 90%, walk
   110%, back walk 105%, dash 130%, backdash 115%, air dash 120%, gravity a little
   below average, high air acceleration, double jump, super jump, air dash, fast
   fall, no wall jump; 5A 4, 5B 6, 5C 8-10, 2A 4-5, 2B 6-7, 6C 18-22; the command
   dash's window (frames 10-19 of the dash); Rubedo established at 20, Nigredo at 10
   with a pushbox at 25 (39 from afar); Boiling Point's 600 frames; healing 5% and
   10-12%, capped at 20% a round; the supers' damage ranges; everything else not
   marked as the spec's is an untuned starting value (no balance changes until the
   owner's group has played the roster).

   Data keys this fighter uses (game.js "the hungry theorem"):
     beasts path 'phantom' (ph 'pale' | 'rush' | 'walk' | 'volley', rig, place, farPlace,
       emerge, wait, keepAt, pushAt, farPushAt, walkV, strikeT, strikeAt, sst, sac, reach,
       waves)                          the homunculi (one at a time: the projectile rule)
     far, behind, group                a homunculus called from afar, beyond them; several from one move
     type 'impact', at: 'phantom'      Dissolve: the homunculus bursts where it stands
     fromDash: [from, to]              the command dash: only in those frames of a forward dash
     otgPop, relaunch                  an OTG hit's small bounce; a relaunch (one a combo; 'ex': one more)
     heal, healCap                     Transfusion's healing (capped each round)
     only: 'pshield'                   Q.E.D.: after a Perfect Shield in Boiling Point
     seq                               EX Precipitate's eruptions, one after another
     landSide                          EX Distillation: held 6 lands across them, 4 on her side
     mid (an air attack that hits mid), gndOnly, noStun   j.2B; the dive grab
   ========================================================================== */

const VER = 0xe34234, VER_D = 0x9a1a14, QS = 0xd8dde6, BRASS = 0xc9a24a, INK = 0x121016, VIO = 0x6a3aa0;
const NOFD = { fd: { onBlock: null, onHit: null } };
// a special out of which only a super cancels
const SP_C = { chain: false, sp: false, su: true };
// the homunculus calls (spec 23-24; Replicant Conductor renamed): she opens her hand, threads of quicksilver spread, a
// figure stands up out of them. The call's own frames are hers; the homunculus acts on its own after
const CALL = { kind: 'special', type: 'summon', cancel: SP_C, ...NOFD, wind: 'cnCallWind', pose: 'cnCall', ai: ['setup'] };
const CAST = { ...CALL, far: true, wind: 'cnCallWind', pose: 'cnCast' };
// Distillation's dives (spec 30, Slide Air; renamed): she comes apart into a vermilion streak and drops on them
const DIVE = { kind: 'special', diving: true, airOnce: 'slide', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnDiveWind', pose: 'cnDive', fx: 'cnStreak' };
// Sublimation (spec 27, aerial Busy Bug; renamed): a great claw across the air
const SUB = { kind: 'special', airOnce: 'sublime', cancel: SP_C, ...NOFD, area: true, pose: 'cnAirClaw', fx: 'cnClawAir' };

export const CINNABAR = {
  name: 'Cinnabar', title: 'The Hungry Theorem', role: 'Rushdown', hue: '#e34234', look: 'cinnabar', stance: 'cinnabar',
  hp: 950, defMod: 1, atk: 90, def: 40, reach: 1.0,
  archetype: 'Summon-assisted vampiric rushdown: the fastest dash on the roster, claws, quicksilver threads, and homunculi that strike on their own',
  strengths: 'Very fast movement, strong pressure and mix-ups, homunculi that cover her offence, the best okizeme in the game, long combos, healing supers',
  weaknesses: 'Low damage from single hits, short reach, few answers at full screen, demanding execution, weak when her setup fails, needs meter to defend',
  quote: 'I have already calculated how this ends. You may still surprise me. You won’t.',
  intro: 'cnIntro', wins: ['cnNotes', 'cnSpecimen', 'cnHunger'], finShow: { tf: 'cnSated', tfX: 'cnSated', qed: 'cnQEDWin', theorem: 'cnTheoremWin' },   // spec section 56 (game.js SHOW): Cruel Blood's and No Ark's victories, and the ultimate's
  bio: 'An alchemist who reached the last page of a forbidden formula and was changed by it. She still keeps her notes. She also keeps getting hungry.',
  ai: { style: 'rush' },
  size: { h: 0.95, w: 0.88 },
  // spec 44: her healing never takes more than 20% of her health back in a round
  healCap: 0.2,
  hideParts: ['cnClawR', 'cnClawL', 'cnBoil'], claws: { R: 'cnClawR', L: 'cnClawL' },   // (her hands become claws on her clawing moves (a move's claw) and in her scenes)
  phHud: { form: 'boil', tt: 'tfX', last: 'qed' },   // (game.js HUD, spec 58: the homunculus out and its state; Boiling Point's bar with Total Transfusion's and Q.E.D.'s lamps)
  // spec 10 and 13: walk 110% (3.63), back walk 105% (2.73), dash 130% (run 9.1, step 15.6), backdash 115%, air dash 120%
  // (10.2), a fast jump start-up, gravity a little below average, high air acceleration; double jump, air dash, super jump,
  // a fast fall (j.22, once a jump), no wall jump. A low, predatory prowl of a walk (gait 'stalk')
  move: { walk: 3.63, back: 2.73, dash: 'run', runV: 9.1, dashV: 15.6, backdash: 'hop', bdK: 1.15, jump: 9.7, jumpX: 3.3, grav: 22.5, pre: 3, jumps: 2, airdash: 1,
    airBack: true, superJump: true, airV: 10.2, airDrift: 4.5, ffall: true, gait: 'stalk', step: 0.74 },
  guardPose: 'cnGuard',
  techniques: [
    { name: 'Homunculi', cmd: '214 / 421', desc: 'Albedo (A: a flurry of claws where it stands), Rubedo (B: rushes in and launches), Nigredo (C: walks forward, blocks the way, a heavy blow). 214 calls one close, 421 calls it from afar (beyond them if they’re near). One at a time; she moves freely once the call is over. Hit Cinnabar while Albedo is out and it’s gone; Rubedo stays once it’s 20 frames old, Nigredo once it’s 10' },
    { name: 'Catalyst, Dissolve', cmd: '6E / 22E', desc: '6E: a waiting homunculus strikes now. 22E: one that hasn’t struck bursts where it stands' },
    { name: 'Command dash', cmd: '6+A+B in a dash', desc: 'Frames 10-19 of her forward dash: a vermilion surge through them, a fixed distance. Not invulnerable; she can’t attack until it ends' },
    { name: 'Charged normals', cmd: '5[B] 5[C] 5[E] 2[C] 6[B] 6[C]', desc: 'Hold the button: a slower, bigger version. 2[C] relaunches a downed rival' },
    { name: 'OTG', cmd: '2C, 2[C], j.2B, 22A/B/C', desc: 'They hit a rival on the floor. 2C and j.2B bounce them a little; 2[C] and Precipitate relaunch them, once a combo (EX Precipitate once more)' },
    { name: 'Boiling Point', cmd: '22D', desc: '100% Tension, 10 s: faster, quicker specials, faster homunculi that stay longer. 632146C becomes Total Transfusion; a Perfect Shield (the first 4 frames of a grounded Shield) then E is Q.E.D. Both spend what’s left of it' },
    { name: 'Healing', cmd: '632146C', desc: 'Transfusion heals 5% of her health, Total Transfusion 11%: never more than 20% in a round' },
    { name: 'Fast fall', cmd: 'j.22', desc: 'Straight down, once a jump; no hitbox' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): her Quicksilver Bind as threads of liquid (85%; no scene)
  replica: { name: 'Liquid Bind', src: 'bind', cat: 'command grab',
    move: { type: 'grab', st: 7, ac: 3, rc: 30, dmg: 119, lv: 3, reach: 1.0, grabPose: 'reachOut', onHit: { kd: 'hard', launch: [3, 4], state: 'down' }, wind: 'reachOut', pose: 'reachOut', ai: ['mixup'] },
    ex: { st: 6, dmg: 126, reach: 1.1 },
    desc: 'Her Quicksilver Bind as threads of liquid: a command grab (119). EX: quicker, a little more reach (126)' },
  moves: {
    /* ---------------------------------------------------------- standing (16) -- */
    // (5A 4 frames, 5B 6, 5C 9: the spec's)
    '5A': { name: 'Analytical Jab', cmd: '5A', st: 4, ac: 2, rc: 8, dmg: 19, reach: 0.88, yLo: 0.85, yHi: 1.7, rapid: 2, hipsIn: 0.6, pose: 'swiftFist', by: 'armL', fx: 'cnFlick', ai: ['poke'] },
    // (+2 on block; a counter hit holds them long enough for another 5B (onCH hitstun [P])
    '5B': { name: 'Predatory Knee', cmd: '5B', st: 6, ac: 3, rc: 10, dmg: 30, hitstun: 17, blockstun: 15, reach: 0.98, yLo: 0.6, yHi: 1.5, lunge: 0.35, hipsIn: 1.0, onCH: { hitstun: 26 },
      cancel: { jc: 'hit' }, wind: 'kneeUp', pose: 'knee', by: 'legL', ai: ['poke', 'combo'],
      tapHold: { at: 5, name: 'Charged Predatory Knee', set: { st: 13, dmg: 40, reach: 1.15, yHi: 2.2, lunge: 0.7, blockstun: 13, onHit: { launch: [0.6, 6.8], state: 'lift' }, lv: 3 } },
      desc: 'A stepping knee: +2 on block, jump-cancels on hit, a counter hit links into itself. Hold B: a higher, longer knee that lifts them (combo filler, catches jumps)' },
    // (two hits, the second the cancel point; held: Devouring Claw, one great swipe)
    '5C': { name: 'Double Claw', claw: 'LR', cmd: '5C', st: 9, ac: 7, rc: 15, dmg: 24, hits: 2, lv: 3, hitstun: 21, reach: 1.15, yLo: 0.5, yHi: 1.8, lunge: 0.55, area: true, bigCH: true,
      wind: 'cnClawWind', pose: 'cnClaw', fx: 'cnClaws', ai: ['combo'],
      tapHold: { at: 8, name: 'Devouring Claw', set: { st: 19, hits: 1, ac: 4, dmg: 64, reach: 1.55, blockstun: 22, wallDmg: 18, lunge: 0.7, onCH: { launch: [4, 6], wb: true, state: 'reel' }, fx: 'cnClawBig' } },
      desc: 'Both hands become claws: two advancing swipes, the second the cancel point. Hold C: Devouring Claw, one huge swipe further out, plus on block, a counter hit bounces them off a wall' },
    // her Dust (spec 5E): a claw over the head and down; held, Crimson Eclipse launches them and she follows
    dust: { name: 'Crimson Descent', claw: 'R', cmd: '5E', kind: 'dust', st: 20, ac: 4, rc: 22, dmg: 50, lv: 3, guard: 'high', reach: 1.1, yLo: 0.3, yHi: 2.5, area: true,
      hold: { btn: 'E', max: 22, lv2: 22 }, onCharged: { name: 'Crimson Eclipse', dmg: 68, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'cnRaise', pose: 'cnClawDown', fx: 'cnClawDown', ai: ['mixup'],
      desc: 'A great claw brought down from above: an overhead. Hold E: Crimson Eclipse launches them and she goes up after them' },

    /* --------------------------------------------------------- crouching (17) -- */
    '2A': { name: 'Low Predatory Kick', cmd: '2A', st: 4, ac: 2, rc: 8, dmg: 17, guard: 'low', blockstun: 12, reach: 0.95, yHi: 0.5, rapid: 2, hipsIn: 0.5, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2B': { name: 'Hungry Advance', claw: 'R', cmd: '2B', st: 6, ac: 3, rc: 10, dmg: 27, guard: 'low', blockstun: 15, reach: 1.15, yHi: 0.55, lunge: 0.5, area: true, wind: 'crouch', pose: 'cnLowClaw',
      fx: 'cnClawLow', ai: ['poke', 'combo'], desc: 'A lunge with a claw along the floor: a low, plus on block' },
    // (it hits a rival on the floor: a small bounce (otgPop [P]); jump-cancels on hit for the spec's "2C > j.2B OTG")
    '2C': { name: 'Crimson Sweep', claw: 'R', cmd: '2C', st: 9, ac: 4, rc: 17, dmg: 40, lv: 3, guard: 'low', reach: 1.4, yHi: 0.55, area: true, otg: true, otgPop: [0.4, 3.4],
      onHit: { kd: 'soft', launch: [0.6, 3], state: 'down' }, cancel: { jc: 'hit' }, wind: 'crouch', pose: 'cnSweep', fx: 'cnClawLow', ai: ['ender', 'combo'],
      tapHold: { at: 8, name: 'Charged Crimson Sweep', set: { st: 16, dmg: 50, reach: 1.7, lunge: 0.7, relaunch: true, onHit: { kd: 'soft', launch: [0.6, 3.5], state: 'down' } } },
      desc: 'A broad claw sweep: a low and a knockdown; it hits them on the floor too, and jump-cancels on hit. Hold C: further, harder, and it relaunches them off the floor (once a combo)' },
    sweep: { name: 'Fallen Calculation', claw: 'R', cmd: '2E', kind: 'dust', st: 11, ac: 4, rc: 22, dmg: 46, lv: 3, guard: 'low', reach: 1.5, yHi: 0.55, area: true, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: true, su: true }, wind: 'crouch', pose: 'cnSweep', fx: 'cnClawLow', ai: ['ender', 'poke'],
      desc: 'A long low sweep: a hard knockdown that lasts. Cancels into a homunculus (setplay)' },

    /* ----------------------------------------------------------- command (18) -- */
    '4B': { name: 'Forward Claw', claw: 'R', cmd: '4B', st: 8, ac: 4, rc: 14, dmg: 32, reach: 1.15, yLo: 0.7, yHi: 2.3, lunge: 0.55, area: true, cancel: { jc: 'hit' }, wind: 'cnClawWind',
      pose: 'cnClawUp', fx: 'cnClawUp', ai: ['antiair', 'poke'], desc: 'Arm drawn back, then a claw up and out as she steps in: an anti-air ahead of her; jump-cancels on hit' },
    '6A': { name: 'Ascending Rejection', claw: 'R', cmd: '6A', st: 9, ac: 4, rc: 17, dmg: 34, lv: 2, reach: 0.95, yLo: 0.9, yHi: 2.8, inv: { upper: [3, 12] }, area: true, onHit: { launch: [1, 6.6], state: 'lift' },
      wind: 'crouch', pose: 'cnRise', fx: 'cnClawUp', ai: ['antiair'], desc: 'A rising strike, the upper body out of reach: her anti-air' },
    // (Etherlite Drill renamed: threads of quicksilver spin round her hand)
    '6B': { name: 'Quicksilver Drill', claw: 'R', cmd: '6B', st: 11, ac: 9, rc: 16, dmg: 13, hits: 3, lv: 2, reach: 1.45, yLo: 0.6, yHi: 2.4, area: true, scaleOnce: true, wind: 'cnThreadWind', pose: 'cnDrill',
      fx: 'cnDrill', ai: ['antiair', 'combo'],
      tapHold: { at: 10, name: 'Charged Quicksilver Drill', set: { st: 20, hits: 4, ac: 12, dmg: 15, reach: 1.75, yHi: 3.0, onCH: { launch: [1.5, 8], state: 'launch' }, fx: 'cnDrillBig' } },
      desc: 'Threads of quicksilver spin out from her hand into a drill: three hits, ahead and up. Hold B: bigger and higher, a counter hit launches' },
    '3C': { name: 'Vampire Launcher', claw: 'LR', cmd: '3C', st: 9, ac: 4, rc: 20, dmg: 42, lv: 3, reach: 1.05, yLo: 0.2, yHi: 2.6, push: 1.0, area: true, onHit: { launch: [0.6, 10.5], state: 'launch' },
      cancel: { sp: 'hit', su: 'hit', jc: 'hit' }, wind: 'crouch', pose: 'cnLaunch', fx: 'cnClawUp', ai: ['launcher'], desc: 'Both hands up: launches them. Jump-cancels on hit; on block it pushes her away and cancels into nothing' },
    // (6C 19 frames, the spec's 18-22; over lows from frame 5 (inv.low) [P])
    '6C': { name: 'Blood Somersault', cmd: '6C', st: 19, ac: 4, rc: 16, dmg: 40, lv: 3, guard: 'high', reach: 1.05, yLo: 0.4, yHi: 2.2, hitstun: 22, inv: { low: [5, 20] }, lunge: 0.5,
      cancel: { sp: 'hit', su: true }, wind: 'cnFlipWind', pose: 'cnFlip', by: 'legR', ai: ['mixup'],
      tapHold: { at: 12, name: 'Charged Blood Somersault', set: { st: 28, dmg: 54, reach: 1.25, lunge: 1.1, blockstun: 22, wallDmg: 16, onCH: { gb: true, state: 'down' } } },
      desc: 'A forward flip and a heel down on them: an overhead that sails over lows. Hold C: slower, further, plus on block, and a counter hit bounces them off the floor' },
    '4C': { name: 'Corrupted Impulse', claw: 'R', cmd: '4C', st: 16, ac: 5, rc: 26, dmg: 60, lv: 4, reach: 1.75, yLo: 0.4, yHi: 1.9, lunge: 0.8, area: true, bigCH: true, wallDmg: 20, hitstun: 26,
      onHit: { state: 'reel' }, onWall: { wb: true }, onCH: { gb: true, launch: [1, -6], state: 'down' }, chainIn: ['5B', '5C', '2B'], cancel: { chain: false, sp: true, su: true },
      wind: 'cnClawWind', pose: 'cnLunge', fx: 'cnClawBig', shake: 0.14, ai: ['poke'],
      desc: 'A heavy lunging claw: big reach, wall damage, a counter hit bounces them off the floor (her route into the ultimate). Long recovery if it misses' },
    // (Phantom Direction renamed. A press with no homunculus waiting is used up: "Nothing to command")
    cat: { name: 'Catalyst', cmd: '6E', kind: 'command', prio: 60, type: 'command', need: 'command', st: 6, ac: 2, rc: 10, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'cnSnap', pose: 'cnSnap', ai: [], desc: 'A snap of the fingers: a homunculus that’s waiting strikes now. Never in hitstun' },

    /* --------------------------------------------------------------- air (19) -- */
    jA: { name: 'Descending Kick', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 18, reach: 0.9, yLo: -0.6, yHi: 1.2, rapid: 2, cancel: { jc: 'contact' }, hipsIn: 0.8, pose: 'airCheck', by: 'legL' },
    jB: { name: 'Twin Claw', claw: 'LR', cmd: 'j.B', st: 7, ac: 4, rc: 12, dmg: 29, reach: 1.25, yLo: -0.4, yHi: 1.4, area: true, cancel: { jc: 'contact', dc: 'hit' }, pose: 'cnAirClaw', fx: 'cnClawAir',
      desc: 'Both claws across the air: long sideways reach, a cross-up. Double-jumps out on contact, air-dashes out on hit' },
    jC: { name: 'Crimson Somersault', cmd: 'j.C', st: 8, ac: 5, rc: 14, dmg: 40, lv: 3, reach: 1.0, yLo: -0.5, yHi: 2.0, bigCH: true, onCH: { gb: true }, cancel: { jc: 'contact', dc: true }, hipsIn: 0.9, pose: 'cnAirFlip', by: 'legR',
      // (on contact: a double jump or an air dash out of it, the spec's aerial routes; a counter hit slams them off the floor, its "strong
      // counter-hit reward" and the AIR COUNTER-HIT COMBO [P])
      desc: 'A somersault kick that covers above and in front: her best air-to-air. Double-jumps or air-dashes out on contact; a counter hit slams them into the floor' },
    j6A: { name: 'Rising Fist', cmd: 'j.6A', st: 5, ac: 3, rc: 10, dmg: 22, reach: 0.85, yLo: 0.5, yHi: 2.2, rapid: 2, cancel: { jc: 'contact' }, hipsIn: 1.4, pose: 'risingFist', by: 'armL',
      desc: 'A quick punch up: catches someone above her' },
    // (mid, not an overhead: it can be blocked crouching (spec); 1.1 m up at least, once a jump; it hits a rival on the floor)
    j2B: { name: 'Predatory Dive', cmd: 'j.2B', st: 6, ac: 30, rc: 10, dmg: 30, lv: 2, mid: true, reach: 0.85, yLo: -0.8, yHi: 0.6, minY: 1.1, airOnce: 'dive', diving: true, dive: [6.5, -11],
      otg: true, otgPop: [0.5, 3.2], landRc: 6, onHit: { state: 'reel' }, cancel: { chain: false, sp: false, su: true }, hipsIn: 0.7, pose: 'diveKick', by: 'legL', fx: 'cnStreak',
      ai: ['approach'], desc: 'A dive kick straight down at an angle: a mid (crouch-blockable), plus if it lands low on them, punishable high. Hits them on the floor. Once a jump; not too low' },
    j2C: { name: 'Nightmare Descent', claw: 'R', cmd: 'j.2C', st: 12, ac: 5, rc: 14, dmg: 46, lv: 3, guard: 'high', reach: 1.0, yLo: -1.3, yHi: 0.5, area: true, airOnce: 'j2C', landRc: 10,
      onAir: { gb: true, state: 'down' }, pose: 'cnAirDown', fx: 'cnClawDown', ai: ['approach'], desc: 'A great claw brought down beneath her: an overhead; a rival in the air bounces off the floor. A long landing' },
    airDust: { name: 'Crimson Orbit', claw: 'LR', cmd: 'j.E', kind: 'dust', st: 12, ac: 8, rc: 16, dmg: 22, lv: 3, hits: 2, reach: 1.15, yLo: -0.8, yHi: 1.8, both: true, area: true, airOnce: 'jE', wallDmg: 22,
      onHit: { launch: [4.5, 3], state: 'reel' }, onAir: { gb: true, state: 'down' }, cancel: { chain: false, sp: true, su: true }, pose: 'cnOrbit', fx: 'cnOrbit', ai: ['ender'],
      desc: 'Claws turn all the way round her: knocks them away, heavy wall damage; in a combo it bounces them off the floor' },

    /* ------------------------------------------------------------ throws (20) -- */
    // (the forward throw pops them up a little: a homunculus that comes in after can catch them, the spec's throw conversion)
    throw: { name: 'Forced Experiment', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 22, dmg: 70, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'soft', launch: [2, 5.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Reversed Equation', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 22, dmg: 70, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [4, 4.5], state: 'reel' } },
    // (4 or 6 picks the way she throws them, the spec's; they recover as from any air knockdown (soft), the spec's "recover
    // normally")
    airThrow: { name: 'Falling Nightmare', cmd: ['j.B+C', 'j.6B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 78, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'soft', launch: [1.5, -10] } },
    airBackThrow: { name: 'Falling Nightmare (back)', cmd: 'j.4B+C', kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 78, lv: 3, airThrow: true, comboGrab: true, behind: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'soft', launch: [1.5, -10] } },

    /* --------------------------------------------- Solve (21, Terror News: Lie) -- */
    // (renamed: "solve", to dissolve, the alchemists' first half of "solve et coagula")
    slA: { name: 'Solve', claw: 'R', cmd: '236A', kind: 'special', st: 10, ac: 4, rc: 18, dmg: 44, lv: 3, reach: 1.55, yLo: 0.4, yHi: 1.9, lunge: 1.0, area: true, cancel: SP_C, wind: 'cnClawWind',
      pose: 'cnLunge', fx: 'cnSolve', ai: ['combo', 'ender'], desc: 'An arm swells into a huge claw and she swipes forward: quick, a combo ender. -4 on block' },
    // (236B: a clash in its start-up (clash [P]); held, Charged Solve)
    slB: { name: 'Solve (medium)', claw: 'R', cmd: '236B', kind: 'special', st: 14, ac: 8, rc: 14, dmg: 26, hits: 2, lv: 3, blockstun: 20, reach: 1.6, yLo: 0.4, yHi: 2.0, lunge: 0.8, area: true, clash: [4, 13],
      scaleOnce: true, cancel: SP_C, wind: 'cnClawWind', pose: 'cnLunge', fx: 'cnSolve', ai: ['combo', 'poke'],
      tapHold: { at: 10, name: 'Charged Solve', set: { st: 24, dmg: 30, blockstun: 24, reach: 1.85, clash: [4, 23], fx: 'cnSolveBig' } },
      desc: 'Slower: two hits, plus on block, and it beats a hit into its start-up (a clash). Hold B: bigger, more plus, a longer clash' },
    slC: { name: 'Solve (heavy)', claw: 'R', cmd: '236C', kind: 'special', st: 18, ac: 5, rc: 26, dmg: 70, lv: 4, reach: 1.85, yLo: 0.3, yHi: 2.3, lunge: 1.2, area: true, wallDmg: 22, bigCH: true,
      onHit: { launch: [5, 4], state: 'reel' }, onCH: { launch: [6, 4], wb: true, state: 'reel' }, cancel: SP_C, wind: 'cnClawWind', pose: 'cnLunge', fx: 'cnSolveBig', shake: 0.15,
      ai: ['ender', 'punish'], desc: 'A huge claw smash: big damage, knocks them away, wall damage; a counter hit bounces them off a wall. A long recovery' },

    /* ------------------------------------------- Coagula (22, Terror News: Malice) -- */
    coA: { name: 'Coagula', claw: 'R', cmd: '623A', kind: 'special', st: 6, ac: 4, rc: 20, dmg: 44, lv: 3, reach: 1.0, yLo: 0.6, yHi: 2.6, inv: { upper: [1, 9] }, area: true,
      onHit: { launch: [1.2, 7], state: 'lift' }, cancel: SP_C, wind: 'crouch', pose: 'cnRise', fx: 'cnClawUp', ai: ['antiair', 'reversal'],
      desc: 'A rising claw: quick, the upper body out of reach. Her anti-air' },
    coB: { name: 'Coagula (medium)', claw: 'R', cmd: '623B', kind: 'special', st: 8, ac: 8, rc: 22, dmg: 28, hits: 2, lv: 3, reach: 1.05, yLo: 0.4, yHi: 3.0, inv: { upper: [1, 8] }, area: true, carry: true,
      onHit: { launch: [0.4, 4], state: 'lift' }, lastHit: { launch: [0.5, 10.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'crouch', pose: 'cnRise',
      fx: 'cnClawUp', ai: ['launcher', 'antiair'], desc: 'Two rising claws: launches them; jump-cancels on hit into an air combo' },
    coC: { name: 'Coagula (heavy)', claw: 'R', cmd: '623C', kind: 'special', st: 11, ac: 10, rc: 30, dmg: 30, hits: 3, lv: 3, reach: 1.2, yLo: 0.2, yHi: 3.6, inv: { upper: [6, 14] }, area: true, scaleOnce: true, carry: true,
      onHit: { launch: [0.4, 4], state: 'lift' }, lastHit: { launch: [1.5, 9.5], state: 'launch' }, bigCH: true, cancel: { chain: false, sp: false, su: false }, wind: 'crouch', pose: 'cnRise',
      fx: 'cnClawTower', ai: ['antiair'], desc: 'A tower of claws: three hits, high damage; nothing out of it at first. A long recovery' },

    /* -------------------------------------- the homunculi (23-24, Osiris and Isis) -- */
    // (the call's own frames [P]; the homunculus is on its own after them)
    hcA: { name: 'Albedo', cmd: '214A', ...CALL, beast: 'albedo', st: 11, ac: 2, rc: 16, desc: 'Albedo, the white homunculus, stands up in front of her and tears at them: four quick hits, long blockstun. Gone if she’s hit before it’s done' },
    hcB: { name: 'Rubedo', cmd: '214B', ...CALL, beast: 'rubedo', st: 13, ac: 2, rc: 17, desc: 'Rubedo, the red one, crouches beside her, then rushes in: a mid that launches. Stays once it’s 20 frames old' },
    hcC: { name: 'Nigredo', cmd: '214C', ...CALL, beast: 'nigredo', st: 14, ac: 2, rc: 18, desc: 'Nigredo, the tall black one, walks forward (they can’t walk through it from frame 25), then a heavy blow that sends them into a wall. Stays once it’s 10 frames old' },
    hfA: { name: 'Albedo (afar)', cmd: '421A', ...CAST, beast: 'albedo', st: 16, ac: 2, rc: 20, desc: 'Albedo, called up further away (beyond them if they’re close): slower to call' },
    hfB: { name: 'Rubedo (afar)', cmd: '421B', ...CAST, beast: 'rubedo', st: 17, ac: 2, rc: 21, desc: 'Rubedo from afar: if they’re close it stands behind them and rushes at their back' },
    hfC: { name: 'Nigredo (afar)', cmd: '421C', ...CAST, beast: 'nigredo', st: 18, ac: 2, rc: 22, desc: 'Nigredo from afar: walls them in from the other side (its body blocks from frame 39)' },
    // (Horus renamed: the Peacock's Tail, the alchemists' many-coloured stage. 25% Tension, the spec's)
    pavo: { name: 'Peacock’s Tail', cmd: '63214C', ...CALL, beast: 'pavo', cost: 25, st: 14, ac: 2, rc: 18, wind: 'cnCallWind', pose: 'cnConduct', prio: 20,
      desc: 'Pavo, the peacock-blue homunculus, stands up behind her and sends three waves of crystal shards across the stage: high, middle, low. 25% Tension' },
    // (Phantom Sacrifice renamed: a homunculus that hasn't struck bursts where it stands; a press without one is used up)
    dis: { name: 'Dissolve', cmd: '22E', kind: 'special', prio: 60, type: 'impact', at: 'phantom', st: 8, ac: 2, rc: 14, dmg: 40, lv: 3, r: 0.8, impSt: 4, impAc: 6, hitstun: 22,
      onHit: { launch: [0.6, 7.5], state: 'lift' }, impFx: 'cnDissolve', impCol: [QS, VER, 0xffffff], swallow: true, noPhantomWhy: 'No homunculus', cancel: SP_C, ...NOFD,
      wind: 'cnSnap', pose: 'cnClench', ai: ['combo'], desc: 'A homunculus that hasn’t struck yet comes apart into a burst of quicksilver where it stands: a hit there, now' },

    /* ------------------------------------------- Calcination (26, Busy Bug) -- */
    caE: { name: 'Calcination', claw: 'R', cmd: '236E', kind: 'special', st: 14, ac: 5, rc: 24, dmg: 56, lv: 4, reach: 1.55, yLo: 0.3, yHi: 3.0, area: true, onHit: { kd: 'hard', launch: [2.5, 5.5], state: 'down' },
      cancel: SP_C, wind: 'cnClawWind', pose: 'cnClawUp', fx: 'cnClawTower', shake: 0.12, ai: ['ender'],
      tapHold: { at: 12, name: 'Calcination (overhead)', set: { st: 26, guard: 'high', reach: 1.8, onHit: { launch: [0.5, 7], state: 'lift' }, fx: 'cnClawDown', pose: 'cnClawDown' } },
      desc: 'Her right arm becomes an enormous claw that sweeps forward and up: a hard knockdown, her setup ender. Hold E: slower, further, an overhead that lifts them for a combo' },

    /* ---------------------------------- Sublimation (27, aerial Busy Bug) -- */
    sbA: { name: 'Sublimation', claw: 'LR', cmd: 'j.236A', ...SUB, st: 9, ac: 5, rc: 16, dmg: 40, lv: 3, reach: 1.4, yLo: -0.6, yHi: 1.6, halt: true, landRc: 8, ai: ['antiair'],
      desc: 'A great claw across the air; she stops dead in the air for it' },
    sbB: { name: 'Sublimation (back)', claw: 'LR', cmd: 'j.236B', ...SUB, st: 10, ac: 5, rc: 16, dmg: 40, lv: 3, reach: 1.4, yLo: -0.6, yHi: 1.6, drift: [-3.2, 2.5], landRc: 8, ai: ['retreat'],
      desc: 'The same claw while drifting back: baits an anti-air' },
    sbC: { name: 'Sublimation (heavy)', claw: 'LR', cmd: 'j.236C', ...SUB, st: 13, ac: 6, rc: 20, dmg: 54, lv: 4, reach: 1.65, yLo: -0.8, yHi: 1.9, halt: true, landRc: 12, onHit: { launch: [4.5, 3], state: 'reel' },
      onCH: { launch: [5.5, 3.5], wb: true, state: 'reel' }, ai: ['ender'], desc: 'A bigger claw: knocks them away; a counter hit bounces them off a wall' },

    /* ---------------------------------- Quicksilver Lance (28, Etherlite Thrust) -- */
    lnA: { name: 'Quicksilver Lance', cmd: '41236A', kind: 'special', type: 'hit', st: 10, ac: 8, rc: 16, dmg: 40, lv: 3, reach: 1.0, yLo: 0.4, yHi: 1.9, glide: { dx: 3.0, from: 6, to: 17, stop: true },
      area: true, cancel: { chain: false, sp: ['coA', 'coB', 'coC', 'slA', 'slB', 'slC', 'caE'], su: true }, wind: 'cnThreadWind', pose: 'cnLance', fx: 'cnLance', trailCol: [QS, VER, INK],
      ai: ['approach', 'punish'], desc: 'Threads of quicksilver wind round her hand into a lance and she shoots forward: gets in past shots. Cancels into Coagula or Solve, not into itself' },
    lnB: { name: 'Quicksilver Lance (medium)', cmd: '41236B', kind: 'special', st: 12, ac: 8, rc: 20, dmg: 46, lv: 3, reach: 1.0, yLo: 0.4, yHi: 2.0, glide: { dx: 3.2, from: 8, to: 19, stop: true },
      area: true, onHit: { launch: [0.6, 10], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, wind: 'cnThreadWind', pose: 'cnLance', fx: 'cnLance', trailCol: [QS, VER, INK],
      ai: ['combo', 'launcher'], tapHold: { at: 10, name: 'Charged Lance', set: { st: 20, glide: { dx: 3.6, from: 14, to: 25, stop: true }, cancel: { chain: false, sp: false, su: true, jc: 'contact' }, fx: 'cnLanceBig' } },
      desc: 'Launches them; jump-cancels on hit. Hold B: slower, further, and it jump-cancels on block too' },
    lnC: { name: 'Quicksilver Lance (heavy)', cmd: '41236C', kind: 'special', st: 14, ac: 14, rc: 26, dmg: 22, hits: 4, lv: 3, reach: 1.1, yLo: 0.4, yHi: 2.0, scaleOnce: true, glide: { dx: 4.4, from: 10, to: 27, drag: true },
      area: true, onHit: { launch: [1, 1.5], state: 'reel' }, lastHit: { launch: [5.5, 4], state: 'reel' }, wallDmg: 18, cancel: { chain: false, sp: false, su: false }, wind: 'cnThreadWind', pose: 'cnLance',
      fx: 'cnLanceBig', trailCol: [QS, VER, INK], ai: ['ender'], desc: 'Further: four hits that carry them, a big knock away at the end. A long recovery; nothing out of it' },

    /* ---------------------------------------- Precipitate (29, Chain Letter) -- */
    // (renamed. A mark on the floor, then quicksilver spikes burst up: a low; it hits a rival on the floor and relaunches
    // them, once a combo; jump-cancels on hit. Placed 1.3, 2.4 and 3.6 m ahead [P]; it doesn't follow them)
    pcA: { name: 'Precipitate (near)', cmd: '22A', kind: 'special', type: 'impact', at: 'sigil', sigil: { min: 1.3, max: 1.3, y: 0.4 }, st: 12, ac: 2, rc: 18, dmg: 38, lv: 3, guard: 'low', r: 0.5,
      impSt: 10, impAc: 5, otg: true, relaunch: true, pro: 0.8, onHit: { launch: [0.4, 8.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, impFx: 'cnSpikes', impCol: [QS, VER, INK],
      ...NOFD, wind: 'cnLowWind', pose: 'cnPalmDown', ai: ['combo', 'poke'], desc: 'Quicksilver runs under the floor and bursts up close: a low; it relaunches a rival on the floor (once a combo) and jump-cancels on hit' },
    pcB: { name: 'Precipitate', cmd: '22B', kind: 'special', type: 'impact', at: 'sigil', sigil: { min: 2.4, max: 2.4, y: 0.4 }, st: 13, ac: 2, rc: 20, dmg: 38, lv: 3, guard: 'low', r: 0.5,
      impSt: 12, impAc: 5, otg: true, relaunch: true, pro: 0.8, onHit: { launch: [0.4, 8.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, impFx: 'cnSpikes', impCol: [QS, VER, INK],
      ...NOFD, wind: 'cnLowWind', pose: 'cnPalmDown', ai: ['poke'], desc: 'Mid-screen' },
    pcC: { name: 'Precipitate (far)', cmd: '22C', kind: 'special', type: 'impact', at: 'sigil', sigil: { min: 3.6, max: 3.6, y: 0.4 }, st: 15, ac: 2, rc: 24, dmg: 40, lv: 3, guard: 'low', r: 0.5,
      impSt: 14, impAc: 5, otg: true, relaunch: true, pro: 0.8, onHit: { launch: [0.4, 8.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, impFx: 'cnSpikes', impCol: [QS, VER, INK],
      ...NOFD, wind: 'cnLowWind', pose: 'cnPalmDown', ai: ['poke'], desc: 'Far: catches them getting up at range. A long recovery if it misses' },

    /* ------------------------------------------- Distillation (30, Slide Air) -- */
    // (renamed. A: an overhead dive that catches them on a hit; B: slower, an unblockable dive grab on someone standing, not
    // in hit- or blockstun (a sound and a flash at its start: the spec's cue); C: further, an overhead knockdown)
    dsA: { name: 'Distillation', claw: 'LR', cmd: 'j.214A', ...DIVE, st: 7, ac: 30, rc: 14, dmg: 54, lv: 3, guard: 'high', reach: 0.9, yLo: -0.9, yHi: 0.8, dive: [6, -12], minY: 0.5, landRc: 14,
      capture: true, scene: 'cnDistill', sceneDmg: 54, onHit: { kd: 'hard', launch: [2, 4], state: 'down' }, ai: ['mixup'],
      desc: 'She drops on them as a vermilion streak: an overhead that grabs them on a hit and slams them down. Very punishable if blocked' },
    dsB: { name: 'Distillation (grab)', claw: 'LR', cmd: 'j.214B', ...DIVE, st: 14, ac: 30, rc: 20, dmg: 10, lv: 3, guard: 'unblockable', gndOnly: true, noStun: true, reach: 0.95, yLo: -0.9, yHi: 0.9, dive: [4, -8.5], minY: 0.5, landRc: 20,
      cue: true, scene: 'cnDistillGrab', sceneDmg: 110, scaleOnce: true, onHit: { kd: 'hard', state: 'down' }, ai: ['mixup'],
      desc: 'Slower, with a ring of quicksilver first: an unblockable dive grab on someone on the ground (not in the air, not in hit- or blockstun). A long landing if it misses' },
    dsC: { name: 'Distillation (heavy)', claw: 'LR', cmd: 'j.214C', ...DIVE, st: 10, ac: 30, rc: 16, dmg: 58, lv: 4, guard: 'high', reach: 1.0, yLo: -0.9, yHi: 0.8, dive: [8, -8], minY: 0.5, landRc: 18,
      onHit: { kd: 'soft', launch: [3, 4], state: 'down' }, ai: ['approach'], desc: 'Further along the floor: an overhead knockdown. A long landing' },

    /* -------------------------------------- Quicksilver Bind, Evaporate (31) -- */
    // (Etherlite Restraint renamed: 14%, the spec's 13-16)
    bind: { name: 'Quicksilver Bind', cmd: '214E', kind: 'special', type: 'grab', st: 7, ac: 3, rc: 30, dmg: 140, lv: 3, reach: 1.0, wind: 'cnThreadWind', pose: 'reachOut', scene: 'cnBind',
      onHit: { kd: 'hard', launch: [3, 4], state: 'down' }, cancel: { chain: false, sp: false, su: false }, ai: ['mixup'],
      desc: 'Threads of quicksilver close round them, pull them in, and her claw goes off: a command grab (not in the air, not in hit- or blockstun). Very punishable if it misses' },
    // (Crimson Escape renamed)
    evap: { name: 'Evaporate', cmd: '421E', kind: 'special', type: 'move', st: 3, ac: 12, rc: 16, glide: { dx: -2.3, from: 3, to: 13 }, inv: { upper: [1, 12] }, noSelf: true,
      cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'cnVanish', pose: 'cnGlideBack', fx: 'cnAfter', trailCol: [VER, INK, QS], ai: ['retreat'],
      desc: 'She comes apart into vermilion afterimages and slips back: the upper body out of reach. A low or a throw still catches her' },

    /* ------------------------------------------- command dash (13) -- */
    // (6+A+B in frames 10-19 of her forward dash, the spec's; through them on its frames; no attack until it ends)
    cdash: { name: 'Vermilion Surge', cmd: '6A+B', kind: 'command', type: 'move', fromDash: [10, 19], prio: 400, st: 2, ac: 12, rc: 10, glide: { dx: 3.2, from: 2, to: 13 }, ghostW: [2, 13],
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnVanish', pose: 'cnSurge', fx: 'cnAfter', trailCol: [VER, VER_D, INK], ai: ['approach'],
      desc: 'Out of her dash: a vermilion surge a fixed distance further, through them. She can’t attack until it’s over' },

    /* --------------------------------------------------- EX (21-32, 25 %) -- */
    slEX: { name: 'Overclock Solve', claw: 'LR', cmd: '236A+C', kind: 'ex', fallback: 'slA', st: 7, ac: 14, rc: 22, dmg: 30, hits: 3, lv: 3, reach: 1.7, yLo: 0.3, yHi: 2.2, lunge: 1.6, area: true, inv: { strike: [1, 6] },
      scaleOnce: true, carry: true, onHit: { launch: [1, 2], state: 'reel' }, lastHit: { launch: [1, 9.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' },
      wind: 'cnClawWind', pose: 'cnLunge', fx: 'cnSolveBig', ai: ['combo'], desc: 'Both arms become claws: three fast advancing swipes, untouchable as it starts; launches. Corner carry' },
    coEX: { name: 'Overclock Coagula', claw: 'R', cmd: '623A+C', kind: 'ex', fallback: 'coA', st: 6, ac: 6, rc: 36, dmg: 40, lv: 4, reach: 1.15, yLo: 0.2, yHi: 3.2, inv: 12, area: true, airUnblock: true,
      capture: true, scene: 'cnCoagula', sceneDmg: 130, scaleOnce: true, onHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, wind: 'crouch', pose: 'cnRise', fx: 'cnClawTower',
      ai: ['reversal', 'antiair'], desc: 'Untouchable from the start: a rising claw that can’t be blocked in the air and closes on them: a hard knockdown (time to call a homunculus). Very punishable if it misses' },
    hcEX: { name: 'Overclock Call', cmd: '214A+C', ...CALL, kind: 'ex', fallback: 'hcA', group: [{ beast: 'albedoEx', wait: 0 }, { beast: 'rubedoEx', wait: 18 }], st: 13, ac: 2, rc: 20,
      desc: 'Albedo and Rubedo together, one after the other: a flurry, then a launch' },
    hfEX: { name: 'Overclock Cast', cmd: '421A+C', ...CALL, kind: 'ex', fallback: 'hfB', group: [{ beast: 'rubedoEx', behind: true }], st: 14, ac: 2, rc: 20, wind: 'cnCallWind', pose: 'cnCast',
      desc: 'Rubedo stands up behind them and rushes at their back on a set beat (they guard the way it comes from)' },
    caEX: { name: 'Overclock Calcination', claw: 'LR', cmd: '236B+E', kind: 'ex', fallback: 'caE', st: 11, ac: 12, rc: 24, dmg: 26, hits: 4, lv: 4, reach: 1.7, yLo: 0.2, yHi: 3.2, area: true, inv: { strike: [1, 4] },
      scaleOnce: true, noSelf: true, onHit: { launch: [1, 3], state: 'lift' }, lastHit: { launch: [3, 7], state: 'launch' }, cancel: { chain: false, sp: false, su: true }, wind: 'cnClawWind',
      pose: 'cnClawUp', fx: 'cnClawTower', shake: 0.15, ai: ['combo'], desc: 'A bigger claw, four hits: more damage and hitstun, a launch at the end. Not into itself' },
    sbEX: { name: 'Overclock Sublimation', claw: 'LR', cmd: 'j.236A+C', ...SUB, kind: 'ex', fallback: 'sbA', st: 7, ac: 8, rc: 18, dmg: 30, hits: 3, lv: 4, reach: 1.7, yLo: -1.0, yHi: 2.0, inv: 6, halt: true,
      scaleOnce: true, landRc: 14, onHit: { launch: [1, 2], state: 'reel' }, lastHit: { kd: 'hard', launch: [2, -8], state: 'down' }, ai: ['ender'],
      desc: 'Untouchable for a moment: three claws across the air, and the last drives them into the floor (a hard knockdown)' },
    lnEX: { name: 'Overclock Lance', cmd: '41236A+C', kind: 'ex', fallback: 'lnA', st: 8, ac: 16, rc: 30, dmg: 24, hits: 5, lv: 4, reach: 1.1, yLo: 0.3, yHi: 2.1, inv: { strike: [1, 9] }, scaleOnce: true,
      glide: { dx: 5.2, from: 6, to: 22, drag: true }, area: true, onHit: { launch: [1, 1.5], state: 'reel' }, lastHit: { kd: 'soft', launch: [6, 6], state: 'launch', untech: 40 }, wallDmg: 34,
      cancel: { chain: false, sp: false, su: true }, wind: 'cnThreadWind', pose: 'cnLance', fx: 'cnLanceBig', trailCol: [QS, VER, 0xffffff], ai: ['approach', 'ender'],
      desc: 'Untouchable as it starts: five hits that carry them across the stage and tumble them down. A throw still catches her after the start; very punishable up close' },
    // (one activation: its eruptions share one relaunch, and give one more than a combo's ordinary one)
    pcEX: { name: 'Overclock Precipitate', cmd: '22A+C', kind: 'ex', fallback: 'pcB', type: 'impact', at: 'sigil', sigil: { min: 1.3, max: 1.3, y: 0.45 }, seq: [{ dx: 1.3, at: 0 }, { dx: 2.3, at: 6 }, { dx: 3.3, at: 12 }],
      st: 11, ac: 2, rc: 22, dmg: 26, hits: 2, gap: 4, lv: 3, r: 0.6, impSt: 8, impAc: 8, otg: true, relaunch: 'ex', scaleOnce: true, onHit: { launch: [0.4, 5], state: 'lift' },
      lastHit: { launch: [0.4, 9.5], state: 'launch' }, cancel: { chain: false, sp: false, su: true, jc: 'hit' }, impFx: 'cnSpikes', impCol: [QS, VER, 0xffffff], ...NOFD, wind: 'cnLowWind',
      pose: 'cnPalmDown', ai: ['combo'], desc: 'Three eruptions one after another across the floor: several hits, launches, relaunches a rival on the floor (one more than a combo’s one)' },
    // (hold 6: she lands across them; 4: back on her side (landSide))
    dsEX: { name: 'Overclock Distillation', claw: 'LR', cmd: 'j.214A+C', ...DIVE, kind: 'ex', fallback: 'dsA', st: 4, ac: 30, rc: 12, dmg: 40, lv: 4, guard: 'high', reach: 1.0, yLo: -1.0, yHi: 0.9, dive: [7, -13],
      minY: 0.4, inv: 6, landRc: 10, capture: true, scene: 'cnDistillEX', sceneDmg: 150, landSide: true, scaleOnce: true, onHit: { kd: 'hard', untech: 90, state: 'down' }, ai: ['ender'],
      desc: 'Quicker, untouchable for a moment: a big combo ender that leaves them down for good. Hold 6 to land across them, 4 to stay on her side' },

    /* --------------------------------------------------- supers (33-36, 50 %) -- */
    // (Cruel Blood renamed. 26%, the spec's 23-28; heals 5% of her health (the spec's), the round's cap 20%)
    tf: { name: 'Transfusion', cmd: '632146C', kind: 'super', type: 'grab', st: 8, ac: 4, rc: 40, dmg: 255, lv: 4, reach: 1.1, lunge: 2.0, inv: 8, scene: 'cnTransfusion', heal: 0.05, finWin: true, scaleOnce: true,
      onHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnHunger', pose: 'reachOut', ai: ['mixup', 'punish'],
      desc: 'Her eyes light: she crosses the gap and seizes them (unblockable; not in the air, not in hit- or blockstun). A circle of quicksilver; crimson light flows out of them into it. Heals 5% of her health. Very punishable if it misses' },
    // (Nightmare Theater renamed: the Great Work in its four stages. 27%, the spec's 23-30, over the four [P])
    opus: { name: 'Magnum Opus', cmd: '236236A', kind: 'super', type: 'summon', group: [{ beast: 'opAlbedo', wait: 0 }, { beast: 'opRubedo', wait: 22 }, { beast: 'opNigredo', wait: 44 },
      { beast: 'opPavo', wait: 60 }], st: 10, ac: 2, rc: 26, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnRaise', pose: 'cnConduct', ai: ['ender', 'setup'],
      desc: 'Threads of quicksilver across the whole stage: the four homunculi stand up one after another, each with its blow: Albedo’s flurry, Rubedo’s launch, Nigredo’s heavy blow, Pavo’s shards. She’s free soon after' },
    // (Etherlite Catastrophe renamed. 33%, the spec's 30-36: a blockable first hit, then the scene)
    chain: { name: 'Chain Reaction', claw: 'LR', cmd: '214214C', kind: 'super', st: 9, ac: 5, rc: 38, dmg: 40, lv: 4, reach: 2.4, yLo: 0.2, yHi: 2.4, area: true, inv: 9, scene: 'cnChain', sceneDmg: 290, noRC: 'fail', scaleOnce: true,
      sceneOnHit: { kd: 'hard', launch: [7, 5], state: 'reel' }, wallDmg: 40, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnThreadWind', pose: 'cnThreadOut', fx: 'cnWeb',
      ai: ['ender', 'punish'], desc: 'Numbers and circles turn round her; a web of quicksilver across the stage. If it catches them: claw after claw, each lighting a part of the web, then it all collapses into one blast' },

    /* ---------------------------------------- Boiling Point (37, Blood Heat) -- */
    // (renamed. 600 frames, the spec's. In it: walk and dash +10%, specials recover 15% sooner, homunculi establish 25%
    // sooner and last 30% longer [P])
    boil: { name: 'Boiling Point', cmd: '22D', kind: 'super', type: 'form', cost: 100, st: 12, ac: 2, rc: 14, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'boil', name: 'Boiling Point', dur: 600, col: VER, parts: ['cnBoil'], spdBy: { walk: 1.1, runV: 1.1, dashV: 1.1 }, rcK: 0.85, phK: { emerge: 0.75, wait: 0.75, life: 1.3 },
        off: ['tf', 'theorem'], endWord: 'Cooled' },
      wind: 'cnHandHead', pose: 'cnBoil', fx: 'cnBoil', ai: ['setup'],
      desc: '100% Tension, 10 s: her composure breaks. Faster, quicker specials, faster homunculi that stay longer. Transfusion becomes Total Transfusion; a Perfect Shield on the ground, then E, is Q.E.D.' },
    // (Cruel Blood: Awakened renamed. 39%, the spec's 34-40; heals 11% (the spec's 10-12), capped; spends what's left)
    tfX: { name: 'Total Transfusion', cmd: '632146C', kind: 'super', form: 'boil', formEnd: true, cost: 0, type: 'grab', st: 7, ac: 5, rc: 40, dmg: 370, lv: 4, reach: 1.4, lunge: 2.6, inv: 8,
      scene: 'cnTotal', heal: 0.11, finWin: true, scaleOnce: true, onHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnHunger', pose: 'reachOut', ai: ['mixup', 'punish'],
      desc: 'Boiling Point only (it spends what’s left): a longer reach, an alchemical field round them, copies of her on every side; heals 11%' },
    // (No Ark renamed: "what was to be demonstrated". 32% at the least, 53% with all of Boiling Point left (the spec's 32 and
    // 50-55); a grounded Perfect Shield in Boiling Point, then E within its window (the Shield counter's 15 frames). It
    // reaches them wherever they are)
    qed: { name: 'Q.E.D.', claw: 'LR', cmd: 'E', kind: 'super', only: 'pshield', form: 'boil', formEnd: true, cost: 0, st: 4, ac: 2, rc: 30, dmg: 320, lv: 4, inv: 30, remote: true, scene: 'cnQED', finWin: true, scaleOnce: true,
      sceneDmg: 320, formScale: [1, 530 / 320], noRC: true, sceneOnHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'cnHandHead', pose: 'cnRaise',
      ai: [], desc: 'After a Perfect Shield on the ground in Boiling Point, press E: the stage goes dark and a giant claw of shadow comes down on them wherever they are. More damage the more Boiling Point is left; it spends the rest' },

    /* ----------------------------------------------------- ultimate (39, 100 %) -- */
    // (the spec's own name. 45%, the spec's 42-48. Not in Boiling Point; it clears her homunculi)
    theorem: { name: 'Theorem of the Final Night', claw: 'LR', cmd: '236236E', kind: 'super', ultimate: true, st: 14, ac: 6, rc: 42, dmg: 30, lv: 4, reach: 2.2, yLo: 0.2, yHi: 2.4, area: true, inv: 14, noRC: true,
      scene: 'cnTheorem', sceneDmg: 420, sceneClear: 'ents', scaleOnce: true, sceneOnHit: { kd: 'hard', launch: [8, 5], state: 'reel' }, wallDmg: 50, finWin: true, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'cnHandHead', pose: 'cnThreadOut', fx: 'cnWeb', ai: ['ender'],
      desc: 'Her face goes still. A grid of quicksilver over the stage, a red moon, the four homunculi at once. If it catches them: each strikes, she flickers between them, then one enormous claw' },

    /* ------------------------------------------------------ Shield (46) -- */
    shieldCounter: { name: 'Vivisection', claw: 'R', cmd: 'D', kind: 'special', only: 'shield', st: 6, ac: 4, rc: 20, dmg: 46, lv: 3, inv: 8, reach: 1.15, yLo: 0.3, yHi: 2.2, area: true, wind: 'cnClawWind',
      pose: 'cnClawUp', fx: 'cnClawUp', onHit: { launch: [2.5, 7], state: 'lift' }, cancel: { chain: false, sp: true, su: true, jc: 'hit' } },

    /* ------------------------------------------------- Pavo's shards (sub-moves) -- */
    pvHigh: { name: 'Crystal Shards', sub: true, kind: 'special', type: 'shot', proj: 'shard', speed: 11, life: 1.2, oyAt: 1.75, dmg: 22, lv: 2, hitstun: 20, blockstun: 16, onHit: { state: 'reel' } },
    pvMid: { name: 'Crystal Shards', sub: true, kind: 'special', type: 'shot', proj: 'shard', speed: 11, life: 1.2, oyAt: 1.05, dmg: 22, lv: 2, hitstun: 20, blockstun: 16, onHit: { state: 'reel' } },
    pvLow: { name: 'Crystal Shards', sub: true, kind: 'special', type: 'shot', proj: 'shard', speed: 11, life: 1.2, oyAt: 0.35, dmg: 24, lv: 2, hitstun: 22, blockstun: 16, guard: 'low',
      onHit: { launch: [0.6, 6], state: 'lift' } },
    opShard: { name: 'Crystal Shards', sub: true, kind: 'super', type: 'shot', proj: 'shard', size: 1.4, speed: 12, life: 1.2, oyAt: 1.05, dmg: 26, lv: 3, hitstun: 26, blockstun: 16, scaleOnce: true,
      onHit: { launch: [2, 6], state: 'launch' } },
  },

  /* ------------------------------------------------------- the homunculi (14-15) -- */
  // (all [P] but keepAt 20 and 10, pushAt 25 and farPushAt 39: the spec's. Never hit by strikes: the answer to one is the
  // summoner. Catalyst (6E) sends one that's waiting; Dissolve (22E) bursts one that hasn't struck)
  beasts: {
    // the white one: a flurry where it stands; gone if she's hit before it's done (keepAt null)
    albedo: { name: 'Albedo', rig: 'phAlbedo', path: 'phantom', ph: 'pale', col: 0xf0ecff, place: 1.05, farPlace: 3.4, emerge: 9, wait: 7, keepAt: null, reach: 1.05, gap: 5, life: 100, hp: 0, cmd: true,
      recall: false, box: { w: 0.35, y0: 0.3, y1: 1.7 }, hit: { dmg: 13, lv: 2, hits: 4, hitstun: 17, blockstun: 16, push: 0.04, onHit: { state: 'reel' }, lastHit: { push: 0.35 } } },
    // the red one: crouched beside her a long moment (she can attack on her own meanwhile: the spec's routes 04, 05 and 07), then a rush;
    // it stays once 20 frames old (the spec's)
    rubedo: { name: 'Rubedo', rig: 'phRubedo', path: 'phantom', ph: 'rush', col: 0xd02a30, place: 0.35, farPlace: 3.6, emerge: 10, keepAt: 20, wait: 44, speed: 10.5, travel: 4.6, reach: 0.7,
      life: 120, hp: 0, cmd: true, recall: false, box: { w: 0.4, y0: 0.2, y1: 1.6 }, hit: { dmg: 44, lv: 3, hitstun: 26, push: 0.1, onHit: { launch: [0.8, 9.5], state: 'launch' } } },
    // the tall black one: walks, then the heavy blow; it stays once 10 frames old and is a body in the way from 25 (39 from
    // afar) (the spec's)
    nigredo: { name: 'Nigredo', rig: 'phNigredo', path: 'phantom', ph: 'walk', col: 0x3a2050, place: 0.7, farPlace: 3.6, emerge: 10, keepAt: 10, pushAt: 25, farPushAt: 39, walkV: 1.4, wait: 14,
      strikeT: 64, strikeAt: 1.25, sst: 8, sac: 6, reach: 1.35, life: 130, hp: 0, cmd: true, recall: false, push: { w: 0.32, h: 1.9 }, box: { w: 0.38, y0: 0.1, y1: 2.0 },
      hit: { dmg: 56, lv: 4, hitstun: 30, wallDmg: 20, push: 0.2, onHit: { launch: [2.6, 7.4], state: 'reel', untech: 34 }, onWall: { wb: true } } },
    // the peacock-blue one (63214C): behind her, three waves of shards (high, middle, low); stays through her being hit
    pavo: { name: 'Pavo', rig: 'phPavo', path: 'phantom', ph: 'volley', col: 0x2a90d8, place: -0.95, emerge: 12, keepAt: 0, waves: [{ at: 18, shot: 'pvHigh' }, { at: 34, shot: 'pvMid' }, { at: 50, shot: 'pvLow' }],
      life: 80, hp: 0, recall: false, box: { w: 0.35, y0: 0.2, y1: 1.8 }, hit: { dmg: 0 } },
    // the EX pair and the EX one behind them (one more hit, more hitstun)
    albedoEx: { name: 'Albedo', rig: 'phAlbedo', path: 'phantom', ph: 'pale', col: 0xf0ecff, place: 1.05, emerge: 8, wait: 4, keepAt: 0, reach: 1.1, gap: 5, life: 100, hp: 0, recall: false,
      box: { w: 0.35, y0: 0.3, y1: 1.7 }, hit: { dmg: 12, lv: 3, hits: 5, hitstun: 20, blockstun: 16, push: 0.04, onHit: { state: 'reel' } } },
    rubedoEx: { name: 'Rubedo', rig: 'phRubedo', path: 'phantom', ph: 'rush', col: 0xd02a30, place: 0.35, behindAt: 1.4, emerge: 10, keepAt: 0, wait: 22, speed: 11.5, travel: 5, reach: 0.75, life: 120, hp: 0,
      recall: false, box: { w: 0.4, y0: 0.2, y1: 1.6 }, hit: { dmg: 48, lv: 4, hitstun: 28, push: 0.1, onHit: { launch: [0.8, 10], state: 'launch' } } },
    // Magnum Opus's four (super hits: scaled once [P]); the first stands up quickly enough to carry a combo on (out of
    // 236A: the spec's PHANTOM SUPER COMBO)
    opAlbedo: { name: 'Albedo', rig: 'phAlbedo', path: 'phantom', ph: 'pale', col: 0xf0ecff, place: 1.0, emerge: 5, wait: 1, keepAt: 0, reach: 1.1, gap: 4, life: 90, hp: 0, recall: false,
      box: { w: 0.35, y0: 0.3, y1: 1.7 }, hit: { dmg: 14, lv: 3, hits: 5, kind: 'super', hitstun: 22, blockstun: 14, scaleOnce: true, push: 0.04, onHit: { state: 'reel' }, onAir: { float: 1.0 } } },
    opRubedo: { name: 'Rubedo', rig: 'phRubedo', path: 'phantom', ph: 'rush', col: 0xd02a30, place: 0.2, emerge: 8, keepAt: 0, wait: 2, speed: 12, travel: 5, reach: 0.8, life: 100, hp: 0, recall: false,
      box: { w: 0.4, y0: 0.2, y1: 1.7 }, hit: { dmg: 54, lv: 4, kind: 'super', hitstun: 30, scaleOnce: true, push: 0.1, onHit: { launch: [0.8, 9], state: 'launch' } } },
    opNigredo: { name: 'Nigredo', rig: 'phNigredo', path: 'phantom', ph: 'walk', col: 0x3a2050, place: 0.6, emerge: 8, keepAt: 0, walkV: 3, wait: 2, strikeT: 16, strikeAt: 1.6, sst: 6, sac: 6, reach: 1.6,
      life: 90, hp: 0, recall: false, box: { w: 0.38, y0: 0.1, y1: 2.0 }, hit: { dmg: 60, lv: 4, kind: 'super', hitstun: 34, scaleOnce: true, push: 0.2, onHit: { launch: [1.5, 8], state: 'launch' } } },
    opPavo: { name: 'Pavo', rig: 'phPavo', path: 'phantom', ph: 'volley', col: 0x2a90d8, place: -0.9, emerge: 8, keepAt: 0, waves: [{ at: 10, shot: 'opShard' }], life: 60, hp: 0, recall: false,
      box: { w: 0.35, y0: 0.2, y1: 1.8 }, hit: { dmg: 0 } },
  },
  chase: [{ on: 'launch', name: 'Pursuit', mult: 0.62, hits: 1, to: 'down', move: 'cnChase' }],
  assist: { name: 'Albedo', type: 'shot', proj: 'shard', speed: 11, dmg: 0.32, pose: 'cnCall', wind: 'cnCallWind', desc: 'Cinnabar flicks a spray of quicksilver shards across the stage.' },
};
