/* ============================================================================
   caprice.js -- Caprice, the Heretic Who Laughed: the owner's fourth fighter
   (spec AZURE_HERETIC; an original character: the name, the look, the
   resources' names and the move names marked below are ours, the gameplay is
   the spec's). A stage magician who fights like he is directing a play: a
   Spotlight that follows the rival on its own (game.js, the targeting
   system), cues that strike wherever it rests, a Composure that runs out,
   a curse that makes the rival easy to follow, a see-through understudy
   that takes a hit for him at the price of his own health, and two shows
   (Method Acting, The World Is a Stage). docs/characters/caprice.md walks
   every decision.

   Frames at 60 FPS (engine.js). The spec's 95% physical damage is in these
   numbers (an average fighter's value times 0.95); nothing multiplies them
   again. Values the spec doesn't give are untuned starting values (no
   balance changes until the owner's group has played the full roster).

   Data keys this fighter adds (game.js reads them):
     aim                the targeting system's settings (AIM_DEF in game.js); cue and prec name the two impacts
     ta                 when a physical move lets a cue fire during it: true, [from, to] frames, 'rc' (its
                        recovery), 'con' (once it has made contact); no ta: not during it
     cues, comp         an impact's cost in cues and Composure (the cue and the showstopper)
     aimCost            a move's Composure cost (paid when it starts)
     toAim              a move that starts targeting ('std' or 'prec')
     aimEnd             a move that ends targeting
     aimInst            Method Acting / The World Is a Stage ({ kind, dur })
     type 'impact'      it strikes at a point by itself (a projectile under the projectile rule): r (the radius of
                        the burst drawn, which is the hitbox), impSt, impAc (frames), at: 'aim' (on the Spotlight)
     type 'recharge'    Wind the Watch (every, holdBtn, all)     type 'focus'   Between Acts (gain, rate, holdMax)
     type 'decoy'       the Understudy (hpCost, decoyHp, life)   type 'mark'    Marked for Trouble (life, place)
     status 'curse'     Typecast: no damage, no hitstun, the status (curse frames; statusBlock: on block too)
   ========================================================================== */

// Typecast's lob: slow, arcing (data vy0 up, grav down)
const LOB = { type: 'shot', proj: 'curse', status: 'curse', dmg: 0, chip: 0, lv: 1, noCH: true, grav: 9, oyAt: 1.3, life: 2.4, ac: 2, push: 0 };
// what a cue may come out of: most of his physical moves allow it at any point
const TA = true;
// a move that strikes nothing: no advantage to show
const NOFD = { fd: { onBlock: null, onHit: null } };

export const CAPRICE = {
  name: 'Caprice', title: 'The Heretic Who Laughed', role: 'Marksman', hue: '#e8be4a', look: 'caprice', stance: 'showman',
  hp: 950, defMod: 1, atk: 95, def: 25, reach: 1.15,
  archetype: 'Full-screen marksman: a Spotlight of his own, cues that land wherever it rests, two resources to juggle',
  strengths: 'Strikes anywhere on the stage, frightening corner pressure, mix-ups on both sides, very long combos, resources back from his supers',
  weaknesses: 'No block while he is targeting, every cue costs, Composure runs out, his understudy costs his own health, hard to play well',
  quote: 'Places, everyone. You’re on.',
  bio: 'He was thrown out of the conservatory, then the theatre, then the church, each time for laughing at the wrong moment. He kept the baton, the tailcoat and the joke. Now the whole world is the stage, and he decides when the lights come up.',
  ai: { style: 'zone' },
  intro: 'capIntro', wins: ['capBow', 'capChair', 'capShrug', 'capDouble'],      // spec section 31 (game.js SHOW)
  finShow: { punchline: 'capBow' },
  resource: { name: 'Cues', max: 6, start: 6, regen: 0, pips: true, warn: 1 },  // spec section 9 (Arcane Charges)
  aim: { cue: 'cue', prec: 'showstopper', dismiss: [1, 2, 4] },                  // spec sections 9-12 (game.js AIM_DEF)
  noUniversal: ['airDust'],                                                      // j.E is a cue
  decoyPose: 'showman',
  // spec section 5: walk 100%, back walk 95%; dash, backdash, air dash both ways, double jump, super jump
  move: { walk: 3.3, back: 2.47, dash: 'run', runV: 7, backdash: 'hop', jump: 9.6, jumpX: 3.1, grav: 24, jumps: 2, airdash: 1, airBack: true, superJump: true,
    gait: 'saunter', step: 0.8 },
  techniques: [
    { name: 'Targeting', cmd: 'E (hold)', desc: 'Press E: the Spotlight comes up near them and closes in. Let go of E: a cue strikes where it rests now (a tap is a short hold). One cue per press. No block while it is up' },
    { name: 'Lights Up', cmd: '2E / 4E', desc: 'Ends targeting at once. No cue' },
    { name: 'The Spotlight', cmd: '', desc: 'Red: wide. Gold: settling. White: steady. It shakes when he moves, jumps, dashes or turns, and when they move fast or vanish; a cursed rival is easy to follow' },
    { name: 'Composure', cmd: '', desc: 'The bar under his health: targeting drains it, cues cost it, it comes back while he is not targeting. Empty: targeting ends and it waits before coming back' },
    { name: 'Cues', cmd: '', desc: 'Six. Every cue and showstopper costs one, Falling Star one, Perfect Timing two. They do not come back by themselves: Wind the Watch, Thunderous Applause and the ultimate bring them back' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Perfect Timing, without the reticle: three impacts where the
  // rival stands (85%)
  replica: { name: 'Borrowed Spotlight', src: 'perfectTiming', cat: 'position attack',
    move: { type: 'impact', at: 'sigil', sigil: { min: 1.0, max: 5.5, y: 1.0 }, st: 12, ac: 2, rc: 26, hits: 3, gap: 5, dmg: 25, lv: 3, impSt: 10, impAc: 14, r: 0.55,
      onHit: { launch: [1.5, 7], state: 'launch' }, impCol: [0xd8dce8, 0xb48aff, 0xe8c878], ai: ['zoning', 'ender'] },
    ex: { st: 10, impSt: 7, dmg: 27 },
    desc: 'His Perfect Timing without the Spotlight: three impacts burst where they stand (3 × 25). EX: sooner (3 × 27)' },
  moves: {
    /* ------------------------------------------------- targeting (game.js) -- */
    cue: { name: 'Cue', cmd: ['E', 'j.E'], only: 'aim', kind: 'special', type: 'impact', st: 6, ac: 3, rc: 16, dmg: 30, lv: 2, r: 0.38, cues: 1, comp: 6,
      noList: false, desc: 'Released E while targeting: an impact where the Spotlight rests. 1 cue, 6 Composure. 16 frames before the next' },
    showstopper: { name: 'Showstopper', cmd: 'E', only: 'aimP', kind: 'special', type: 'impact', prec: true, st: 6, ac: 3, rc: 22, dmg: 45, lv: 3, r: 0.45, cues: 1, comp: 14,
      stabGuard: 60, wallDmg: 14, hitstun: 26,
      onWall: { ws: true, within: 2 },          // the spec's corner route ends "> PA > Wall Splat": a combo hit with the wall behind them splats them
      desc: 'Released E in the Limelight: a heavier impact. 1 cue, 14 Composure. Fully steady on a block: it wears their guard down hard; in a combo near the wall it splats them' },
    lightsUp: { name: 'Lights Up', cmd: ['2E', '4E'], only: 'aim', kind: 'special', type: 'move', st: 1, ac: 1, rc: 0, desc: 'Ends targeting. No cue' },

    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Casual Jab', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 21, reach: 1.0, yLo: 0.9, yHi: 1.9, rapid: 2, ta: TA, hipsIn: 0.4, pose: 'capJab', by: 'armL', ai: ['poke'] },
    '5B': { name: 'Nonchalant Kick', cmd: '5B', st: 7, ac: 3, rc: 13, dmg: 34, reach: 1.3, yLo: 0.5, yHi: 1.3, ta: TA, wind: 'kickWind', hipsIn: 0.5, pose: 'capKick', by: 'legR', ai: ['poke'] },
    cC: { name: 'Curtain Call', cmd: 'c.5C', st: 8, ac: 4, rc: 14, dmg: 52, lv: 3, reach: 1.0, yLo: 0.7, yHi: 2.4, blockstun: 20, hitstun: 24, cancel: { jc: 'hit' }, ta: TA,
      wind: 'capTwist', hipsIn: 0.6, pose: 'curtainCall', by: 'baton', ai: ['combo', 'antiair'] },
    fC: { name: 'Distant Punchline', cmd: 'f.5C', st: 11, ac: 4, rc: 18, dmg: 50, lv: 3, reach: 1.6, yLo: 0.9, yHi: 1.7, ta: TA, wind: 'capTwist', hipsIn: 0.55, pose: 'batonThrust', by: 'baton', ai: ['poke'] },
    dust: { name: 'Unexpected Finale', cmd: '4C', kind: 'dust', st: 20, ac: 4, rc: 22, dmg: 57, lv: 3, guard: 'high', reach: 1.25, yLo: 0.4, yHi: 2.6,
      hold: { btn: 'C', max: 26, lv2: 26 }, onCharged: { dmg: 81, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } }, ta: [1, 19],
      cancel: { chain: false, sp: false, su: true }, wind: 'finaleUp', hipsIn: 0.6, pose: 'finaleDown', by: 'baton', shake: 0.2, ai: ['mixup'],
      desc: 'His Dust: an overhead. Hold C to charge it: it launches, and up follows them' },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Crouching Jab', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 19, reach: 0.95, yLo: 0.3, yHi: 1.3, rapid: 2, ta: TA, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '2B': { name: 'Low Trick', cmd: '2B', st: 7, ac: 3, rc: 12, dmg: 30, guard: 'low', reach: 1.15, yHi: 0.5, ta: TA, hipsIn: 0.52, pose: 'capLow', by: 'legL', ai: ['poke'] },
    '1B': { name: 'Sly Approach', cmd: '1B', st: 10, ac: 4, rc: 17, dmg: 34, guard: 'low', reach: 1.55, yHi: 0.5, ta: TA, hipsIn: 0.8, pose: 'slyLow', by: 'legR', ai: ['poke'] },
    '2C': { name: 'Rising Improvisation', cmd: '2C', st: 8, ac: 4, rc: 22, dmg: 50, lv: 3, reach: 1.0, yLo: 0.3, yHi: 2.8, onHit: { launch: [0.6, 10.5], state: 'launch' },
      cancel: { jc: 'hit' }, ta: TA, wind: 'crouch', hipsIn: 0.7, pose: 'improv', by: 'baton', ai: ['launcher', 'antiair'] },
    sweep: { name: 'Falling Curtain', cmd: '3C', kind: 'dust', st: 10, ac: 4, rc: 24, dmg: 52, lv: 3, guard: 'low', reach: 1.7, yHi: 0.6, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: true, su: true }, ta: 'rc', wind: 'crouch', hipsIn: 0.85, pose: 'curtainSweep', by: 'legR', ai: ['ender', 'poke'],
      desc: 'His sweep: a long low, a hard knockdown. Time to wind the watch' },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Interrupted Monologue', cmd: '6A', st: 9, ac: 4, rc: 17, dmg: 40, lv: 2, reach: 1.0, yLo: 0.9, yHi: 2.8, inv: { upper: [4, 13] }, ta: [9, 99],
      onHit: { launch: [1.2, 6.5], state: 'lift' }, wind: 'crouch', hipsIn: 0.6, pose: 'monologue', by: 'armL', ai: ['antiair'] },
    '6B': { name: 'Dancing Step', cmd: '6B', st: 13, ac: 4, rc: 14, dmg: 38, reach: 1.25, yLo: 0.6, yHi: 1.5, lunge: 0.8, ta: TA,
      cancel: { chain: ['cC', 'fC', '6C'], sp: true, su: true }, wind: 'kickWind', hipsIn: 0.5, pose: 'dancingStep', by: 'legR', ai: ['approach'] },
    '6C': { name: 'The Main Event', cmd: '6C', st: 16, ac: 5, rc: 26, dmg: 72, lv: 4, reach: 1.35, yLo: 0.7, yHi: 1.8, lunge: 1.3, wallDmg: 18, bigCH: true,
      onCH: { crumple: 50 }, cancel: { chain: false, sp: true, su: true }, ta: 'con', wind: 'capTwist', hipsIn: 0.55, pose: 'mainEvent', by: 'baton', ai: ['poke'],
      desc: 'A counter hit leaves them reeling: time for a cue' },
    '4B': { name: 'Awkward Retreat', cmd: '4B', st: 8, ac: 3, rc: 14, dmg: 32, reach: 1.2, yLo: 0.5, yHi: 1.3, lunge: -0.5, ta: TA, wind: 'kickWind', hipsIn: 0.5, pose: 'retreatKick', by: 'legR', ai: ['poke'] },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Flying Jab', cmd: 'j.A', st: 5, ac: 3, rc: 8, dmg: 19, reach: 0.95, yLo: -0.3, yHi: 1.6, rapid: 2, ta: TA, hipsIn: 0.6, pose: 'capAirJab', by: 'armL' },
    jB: { name: 'Airborne Kick', cmd: 'j.B', st: 7, ac: 4, rc: 10, dmg: 30, reach: 1.3, yLo: -0.5, yHi: 1.2, cancel: { jc: 'hit' }, ta: TA, hipsIn: 0.6, pose: 'capAirKick', by: 'legR' },
    jC: { name: 'Dramatic Descent', cmd: 'j.C', st: 9, ac: 4, rc: 14, dmg: 48, lv: 3, reach: 1.15, yLo: -0.9, yHi: 1.3, blockstun: 18, ta: TA, wind: 'finaleUp', hipsIn: 0.6, pose: 'descent', by: 'baton' },
    j2C: { name: 'Falling Punchline', cmd: 'j.2C', st: 10, ac: 6, rc: 6, dmg: 50, lv: 3, guard: 'high', reach: 1.0, yLo: -1.2, yHi: 0.6, diving: true, dive: [1.0, -8], landRc: 14,
      onCH: { gb: true, state: 'down' }, fd: { onBlock: null, onHit: null }, ta: 'con', wind: 'finaleUp', hipsIn: 0.6, pose: 'punchlineDive', by: 'baton', ai: ['ender'],
      desc: 'Down onto them: an overhead; on a counter hit they bounce off the floor' },
    j6C: { name: 'Air Grand Finale', cmd: 'j.6C', st: 10, ac: 4, rc: 14, dmg: 52, lv: 3, reach: 1.35, yLo: -0.5, yHi: 1.3, onHit: { launch: [6, 3], wb: true, state: 'reel' },
      ta: 'con', wind: 'kickWind', hipsIn: 0.6, pose: 'airFinale', by: 'legR', ai: ['ender'] },

    /* ------------------------------------------------------------ throws -- */
    throw: { name: 'Bad Luck', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 80, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Plot Reversal', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 25, dmg: 80, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Intermission', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 76, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'descent',
      onHit: { kd: 'hard', launch: [1.5, -9] } },

    /* ---------------------------------------------------------- specials -- */
    placesPlease: { ...NOFD, name: 'Places, Please', cmd: '236C', type: 'move', toAim: 'std', st: 8, ac: 2, rc: 8, cancel: { su: true }, wind: 'conduct2', pose: 'conduct', ai: ['setup'],
      desc: 'Standard targeting (also: just press E). It drains Composure while it is up' },
    limelight: { ...NOFD, name: 'Limelight', cmd: '214C', type: 'move', toAim: 'prec', st: 8, ac: 2, rc: 10, ta: 'rc', cancel: { sp: ['wind', 'between', 'windEX', 'betweenEX'], su: true }, wind: 'conduct2', pose: 'conduct', ai: ['setup'],
      desc: 'Precision targeting: it settles faster, cues are showstoppers. Drains Composure faster, he walks slowly, no dash, not in the air' },
    wind: { ...NOFD, name: 'Wind the Watch', cmd: '22A', type: 'recharge', st: 8, ac: 60, rc: 5, every: 10, holdBtn: 'A', bndF: 3, aimEnd: true,
      cancel: { su: false }, wind: 'windWatch', pose: 'windWatch', ai: ['setup'], desc: 'One cue back. Keep A held: one more every 10 frames, up to six. Each one opens a moment to cancel into a special' },
    between: { ...NOFD, name: 'Between Acts', cmd: '214A', type: 'focus', st: 16, ac: 62, rc: 16, gain: 50, holdBtn: 'A', rate: 30, holdMax: 60, min: 2, aimEnd: true,
      cancel: { su: false }, wind: 'betweenActs', pose: 'betweenActs', ai: ['setup'], desc: '+50 Composure. Keep A held for more (up to a second)' },
    typecast: { name: 'Typecast', cmd: '236A', ...LOB, curse: 300, speed: 7, vy0: 3.0, st: 14, rc: 20, blockstun: 6, wind: 'conduct2', pose: 'lob', ai: ['zoning'],
      desc: 'A slow lobbed orb. No damage: on a hit they are cursed for 5 seconds, and the Spotlight settles on them and follows them much more easily' },
    pratfall: { name: 'Pratfall', cmd: '236B', type: 'move', st: 4, ac: 18, rc: 12, glide: { dx: 2.8, from: 4, to: 22 }, lowProfile: [4, 20], ghostW: [6, 18], inv: { throw: [4, 20] }, ta: [6, 20],
      trailCol: [0xe8be4a, 0xece4d2, 0xa8182c], cancel: { chain: false, sp: false, su: false }, fd: { onBlock: null, onHit: null }, wind: 'crouch', pose: 'pratfall', ai: ['approach'],
      desc: 'A roll along the floor, under high attacks and through them if close. Targeting stays up; cues can go during it' },
    understudy: { ...NOFD, name: 'Understudy', cmd: '214B', type: 'decoy', st: 10, ac: 2, rc: 16, hpCost: 0.08, life: 180, place: 0.75, decoyHp: 1, cancel: { su: true }, wind: 'conduct2', pose: 'placeMark', ai: ['setup'],
      desc: 'A see-through copy of him stands in front: it takes one strike, shot or creature meant for him. Costs 8% of his health (never below 1). One at a time, 3 seconds' },
    falseExit: { name: 'False Exit', cmd: '421B', type: 'move', st: 3, ac: 12, rc: 12, glide: { dx: -1.6, from: 3, to: 14 }, inv: { upper: [3, 12] }, aimCost: 10, fx: 'capEcho',
      cancel: { chain: false, sp: false, su: false }, fd: { onBlock: null, onHit: null }, wind: 'leanBack', pose: 'leanBack', ai: ['evade'],
      desc: 'Leans away and steps back, leaving an afterimage; high attacks miss him. 10 Composure' },
    marker: { ...NOFD, name: 'Marked for Trouble', cmd: '22B', type: 'mark', st: 10, ac: 2, rc: 14, aimCost: 15, life: 600, place: 2.2, cancel: { su: true }, wind: 'conduct2', pose: 'placeMark', ai: ['setup'],
      desc: 'A small sign in the air in front of him (one at a time, 10 seconds). When they cross it the Spotlight settles on them at once, and settles faster for 2 seconds. 15 Composure' },
    fallingStar: { name: 'Falling Star', cmd: 'j.236B', res: { cost: 1 }, aimCost: 8, airOnce: true, st: 6, ac: 6, rc: 8, dmg: 35, lv: 2, both: true, reach: 0.75, yLo: -1.3, yHi: 0.2, area: true,
      airHop: 2.6, float: 0.2, landRc: 12, fx: 'fallingStar', wind: 'leap', pose: 'starBurst', ai: ['approach'],
      desc: 'A burst of light under him that changes his fall. Once a jump. 1 cue, 8 Composure' },

    /* --------------------------------------------------------------- EX -- */
    typecastEX: { name: 'Typecast (EX)', cmd: '236A+C', kind: 'ex', fallback: 'typecast', ...LOB, curse: 480, statusBlock: true, speed: 10, vy0: 2.0, st: 12, rc: 18, blockstun: 8,
      wind: 'conduct2', pose: 'lob', ai: ['zoning'], desc: 'Faster, curses for 8 seconds, and curses on block too' },
    betweenEX: { ...NOFD, name: 'Between Acts (EX)', cmd: '214A+C', kind: 'ex', fallback: 'between', type: 'focus', st: 10, ac: 2, rc: 14, full: true, lowDrain: 180, aimEnd: true,
      wind: 'betweenActs', pose: 'betweenActs', ai: ['setup'], desc: 'Composure full, and targeting drains half as fast for 3 seconds' },
    windEX: { ...NOFD, name: 'Wind the Watch (EX)', cmd: '22A+C', kind: 'ex', fallback: 'wind', type: 'recharge', all: true, st: 10, ac: 24, rc: 12, every: 4, aimEnd: true,
      cancel: { su: false }, wind: 'windWatch', pose: 'windWatch', ai: ['setup'], desc: 'All six cues back, on a fixed clock. No cancel out of it' },
    pratfallEX: { name: 'Pratfall (EX)', cmd: '236B+E', kind: 'ex', fallback: 'pratfall', type: 'move', st: 3, ac: 20, rc: 10, glide: { dx: 3.6, from: 3, to: 23 }, lowProfile: [3, 22], ghostW: [4, 21],
      inv: { throw: [3, 22], proj: [1, 23] }, ta: [4, 23], trailCol: [0xe8be4a, 0xfff6d8, 0xa8182c], cancel: { chain: false, sp: false, su: false }, fd: { onBlock: null, onHit: null },
      wind: 'crouch', pose: 'pratfall', ai: ['approach'], desc: 'Faster and further; shots and impacts pass through him' },
    understudyEX: { ...NOFD, name: 'Understudy (EX)', cmd: '214B+E', kind: 'ex', fallback: 'understudy', type: 'decoy', st: 8, ac: 2, rc: 14, hpCost: 0.04, life: 300, place: 0.75, decoyHp: 2,
      cancel: { su: true }, wind: 'conduct2', pose: 'placeMark', ai: ['setup'], desc: 'Takes two hits, stays 5 seconds, costs 4% of his health' },
    perfectTiming: { name: 'Perfect Timing', cmd: '623A+C', kind: 'ex', type: 'impact', at: 'aim', res: { cost: 2 }, aimCost: 20, st: 8, ac: 2, rc: 24, hits: 3, gap: 5, dmg: 30, lv: 3,
      impSt: 4, impAc: 14, r: 0.55, guardCrush: true, wallDmg: 16, onHit: { launch: [1.5, 7], state: 'launch' }, cancel: { su: true }, wind: 'conduct2', pose: 'conduct',
      impCol: [0xfff0b0, 0xffffff, 0xff6aa0], ai: ['ender', 'combo'],
      desc: 'The Spotlight snaps onto them, steady: three impacts at once. 2 cues, 20 Composure. Crushes a guard' },

    /* -------------------------------------------------------- Overdrives -- */
    applause: { name: 'Thunderous Applause', cmd: '236236C', kind: 'super', type: 'impact', st: 10, ac: 4, rc: 40, impSt: 8, impAc: 6, r: 0.6, dmg: 25, lv: 4, aimEnd: true, noRC: true,
      scene: 'applause', sceneDmg: 290, sceneRes: { gain: 6 }, sceneRc: 20, sceneEndPose: 'monocle', scaleOnce: true, wallDmg: 25, sceneOnHit: { kd: 'hard', state: 'down' },
      impCol: [0xfff0b0, 0xffffff, 0xffd870], wind: 'conduct2', pose: 'conduct', ai: ['ender'],
      desc: 'An impact on them anywhere on the stage; if it lands, the house rises: impact after impact, then the finale. All six cues back' },
    method: { ...NOFD, name: 'Method Acting', cmd: '214214A', kind: 'super', type: 'move', st: 10, ac: 2, rc: 20, aimInst: { kind: 'method', dur: 480 }, wind: 'betweenActs', pose: 'conduct', ai: ['setup'],
      desc: '8 seconds: Composure full and drains far slower, the Spotlight settles faster and shakes less after a cue. Not with The World Is a Stage' },
    stage: { ...NOFD, name: 'The World Is a Stage', cmd: '214214C', kind: 'super', type: 'move', st: 10, ac: 2, rc: 20, aimInst: { kind: 'stage', dur: 360 }, wind: 'snapUp', pose: 'snapUp', ai: ['setup'],
      desc: '6 seconds: three spotlights on the floor (where they stand and either side); near them the Spotlight settles faster. Marks last longer; his strikes leave afterimages. Not with Method Acting' },
    punchline: { name: 'The Perfect Punchline', cmd: '236236E', kind: 'super', ultimate: true, type: 'impact', st: 12, ac: 4, rc: 60, impSt: 10, impAc: 6, r: 0.7, dmg: 30, lv: 4, aimEnd: true, noRC: true,
      scene: 'punchline', sceneDmg: 435, sceneRes: { gain: 6 }, sceneRc: 26, sceneEndPose: 'laugh', scaleOnce: true, sceneOnHit: { kd: 'hard', state: 'down' }, finWin: true,
      impCol: [0xfff6d8, 0x8ad8ff, 0xffd870], wind: 'oneFinger', pose: 'conduct', ai: ['ender'],
      desc: 'Full Tension. The light goes out of the world and a single impact finds them; if it lands, the joke is on them. Cues and Composure back, his understudy and marks gone' },
  },
  assist: { name: 'Cue', type: 'shot', proj: 'curse', dmg: 0.4, speed: 9, pose: 'lob', wind: 'conduct2', desc: 'A lobbed orb of light.' },
};
