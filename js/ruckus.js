/* ============================================================================
   ruckus.js -- Ruckus, the Uninvited Guest: the owner's eighth fighter (spec
   NEON_HAVOC; an original character: the name, the look and the move names
   marked below are ours, the gameplay is the spec's). A projectile and trap
   zoner who turns into a rushdown fighter when she gets excited. Her right arm
   is the Mitt, a home-made gauntlet that throws energy in two modes (Rapid:
   small, fast, cyan; Heavy: big, slow, magenta; 4E switches); she lobs wind-up
   Tin Toads that sit and wait to bite; she bounces, zaps and leaps about; when
   her Excitement fills, 22E is Sugar Rush. docs/characters/ruckus.md walks
   every decision.

   Frames at 60 FPS (engine.js). The spec gives health 90% (900), damage 95% of
   an average fighter's, and two start-ups (5A 4, 5B 6); everything else not
   marked as the spec's is an untuned starting value (no balance changes until
   the owner's group has played the roster).

   Data keys this fighter uses (game.js "the trap zoner"):
     modes, mode, modeSet   the two energy modes; a move of one mode only; a move's version in each mode
     type 'emode'           4E, Remix: the other mode (its own frames; it erases no recovery, frees no projectile)
     excite, xcNeed         the Excitement gauge; 22E needs (and spends) 100
     formStart kind 'rush'  Sugar Rush (and Sugar High: refresh); rush: {...} a move's version while it lasts
     beasts path 'trap'     the Tin Toads (stock: each gives its stock back 60 frames after it is gone)
     places, grp            a formation (Triple Trouble, the Overdrive formation)
     blast, bounce, beam    a shot that bursts (the Piñata), bounces (Bouncing Mayhem), a beam (Live Wire)
     onHit.slow, .snare     the movement slow (heavy Live Wire), a toad's bite
     hopOut, airAfter 'hop' the leaps (421A/B/C) and their one follow-up
     last, recoil, xcBonus  a volley's last shot (Double Trouble), an air shot's push back, more Excitement
     type 'party'           Everybody Get Down
     sceneClear, sceneAfter the ultimate: her traps go; after it, stocks back and Sugar Rush
     move.wall.kick, ffDelay  the wall jump; a fast fall waits a moment for an air trap's button
   ========================================================================== */

const PINK = 0xff4ad8, CYAN = 0x4af0ff, YEL = 0xffe04a;
const NOFD = { fd: { onBlock: null, onHit: null } };
// a projectile special: a Remix out of its active or recovery frames, hit or not ("designated projectile recovery"),
// supers on contact
const PROJ_C = { chain: false, sp: ['remix'], su: true, free: ['remix'] };
// Popcorn (spec S01, Pow-Pow; renamed): bright pellets off the Mitt, cyan, pink and white. Held, it keeps firing (a
// pellet every 5 frames, up to 8 more) until it's let go: one volley is one projectile move (the projectile rule). Rapid
// mode: less recovery and a little more Excitement the first time it lands; Heavy: slower to start, a shorter hold.
// Once its volley has resolved (the projectile rule), a Popcorn that hit cancels into a Piñata (the spec's corner route
// "5A > 236B > 214C"; the spec lets her attacks cancel into Fishbones). A pellet holds a juggled rival up at about the
// height it flies (onAir float 1.6 [P]: the ordinary 3.75 lifted them out over the rest of the volley)
const POP = { type: 'shot', proj: 'pop', size: 0.85, speed: 17, life: 0.95, lv: 1, oyAt: 1.15, push: 0.1, hitstop: 3, hitstun: 16,
  cancel: { ...PROJ_C, sp: ['remix', 'pinA', 'pinB', 'pinC', 'pinEX'] }, onAir: { float: 1.6 },
  stream: { gap: 5, max: 8, free: true }, wind: 'rkAimWind', pose: 'rkAim', ai: ['zoning', 'poke', 'combo'] };
// Piñata (spec S02, Fishbones; renamed): a cartoon piñata construct that flies forward and bursts at its range (or on
// them, a creature, a wall). The burst is its hit. Heavy mode: a bigger, stronger, sturdier burst; Rapid: smaller, more
// recovery. (214A 10 and 214B 11 frames to start [P]: quick enough for the spec's 5B > 214A and 5B > 214B routes.)
// A combo burst that sends them into a wall within 2 m bounces them off it (the spec's "wall bounce on qualifying hit",
// its corner route's 214A > Wall Bounce; 214A's sends them in low and fast and bounces them low [P], for its 5A)
const PIN = { type: 'shot', proj: 'pinata', size: 2, speed: 9.5, life: 2.4, oyAt: 1.1, lv: 3, cancel: PROJ_C, wind: 'rkAimWind', pose: 'rkAim', ai: ['zoning', 'ender'] };
// Live Wire (spec S03, Zap!; renamed): a line of electricity from the Mitt, there at once for a few frames after a thin
// line shows where it will go
const WIRE = { type: 'shot', lv: 2, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'rkCharge', pose: 'rkAim', ai: ['zoning', 'punish'] };
// Tin Toads (spec S04, Flame Chompers!; renamed): wind-up tin toads, no key, lobbed to a spot; they arm in 25 frames and
// wait 300 for her rival to step near (or for 22D). A stock each; it comes back 60 frames after its toad is gone
const TOAD = { type: 'summon', beast: 'toad', res: { cost: 1 }, cancel: { chain: false, sp: false, su: true, free: ['wake', 'remix'] }, ...NOFD, wind: 'rkTossWind', pose: 'toss', ai: ['setup'] };
// Bouncing Mayhem (spec S07): a grinning ball of energy that bounces along the floor and off the walls, then bursts after
// its last bounce. Touching her rival is a small hit of its own (once) and a bounce up off them, so the burst comes later,
// beside them (the spec's "Bouncing Mayhem > 5B > c.C > delayed impact > 3C": 20 damage, hitstun 32 so 5B links even when
// it touches at point blank; it pops straight up off them, the light one lower, and bursts on landing beside them [P])
const BNC = { type: 'shot', proj: 'bouncer', size: 1.8, oyAt: 1.0, lv: 2, cancel: PROJ_C, wind: 'rkTossWind', pose: 'lob', ai: ['zoning', 'setup'] };
// the leaps' follow-ups (spec 23): one, in a leap's airtime (airAfter 'hop', airOnce 'hopFU')
const HOP = { kind: 'special', airAfter: 'hop', airOnce: 'hopFU', prio: 40 };

export const RUCKUS = {
  name: 'Ruckus', title: 'The Uninvited Guest', role: 'Zoner', hue: '#ff4ad8', look: 'ruckus', stance: 'ruckus',
  hp: 900, defMod: 1, atk: 95, def: 30, reach: 1.0,
  archetype: 'Projectile and trap zoner who becomes a rushdown fighter: two energy modes, tin toads that wait, bouncing shots, beams, and Sugar Rush',
  strengths: 'Full-screen shots of every shape, traps that control the floor, very fast and mobile, long combos, a huge install when she gets going',
  weaknesses: 'Low health and defence, short reach up close, many resources to manage, long recoveries on her big moves, demanding to play',
  quote: 'Was that the big finish? Because I brought confetti.',
  intro: 'ruckusIntro', wins: ['ruckusDance', 'ruckusToad', 'ruckusFriend'], winForm: { rush: 'ruckusRush' },   // spec section 39 (game.js SHOW)
  finShow: { ult: 'ruckusParty' },
  bio: 'Nobody invited her. She came anyway, with a gauntlet she built from a jukebox, a backpack that sings, and a box of tin toads that bite. Things get loud.',
  ai: { style: 'zone' },
  size: { h: 0.93, w: 0.88 },
  // spec 10: the two energy modes (the Mitt's lights show which)
  modes: { start: 'rapid', list: ['rapid', 'heavy'], names: { rapid: 'Rapid', heavy: 'Heavy' }, cols: { rapid: CYAN, heavy: PINK },
    parts: { rapid: ['mittRapid'], heavy: ['mittHeavy'] } },
  // spec 10: Excitement (max 100, from 0; the gains are the spec's, XC_DEF in game.js); 300 frames before it decays at 3 a
  // second. A combo's gain is capped at 40, a move repeated scores less [P]
  excite: { max: 100, start: 0, idle: 300, decay: 3 },
  // spec 10: Trap Stocks, 3, all at the start; one back 60 frames after its toad is gone [P: "a short regeneration delay"]
  resource: { name: 'Toads', max: 3, start: 3, regen: 0, pips: true, col: 'pink', trap: true, ret: 60 },
  hideParts: ['rushEyes', 'mittHeavy'],
  // spec 6 and 9: walk 110% both ways, dash and backdash 115%, air dash 110%, a fast jump start-up, gravity a little below
  // average, air control above it; double jump, air dash, super jump, a wall jump (away + up, once a jump) and a fast fall
  // (j.22, once a jump; it waits 5 frames for a button: j.22A/B/C is an air trap). Her walk springs (gait 'bounce')
  move: { walk: 3.63, back: 2.86, dash: 'run', runV: 8.05, dashV: 13.8, backdash: 'hop', bdK: 1.15, jump: 9.6, jumpX: 3.3, grav: 22.5, pre: 3, jumps: 2, airdash: 1,
    airBack: true, superJump: true, airV: 9.35, airDrift: 4, wall: { kick: true, jump: [6.5, 8.8], near: 0.5 }, ffall: true, ffDelay: 5, gait: 'bounce', step: 0.62 },
  guardPose: 'rkGuard',
  techniques: [
    { name: 'Energy modes', cmd: '4E', desc: 'Rapid (cyan): small, fast shots, less recovery. Heavy (magenta): big, slow, strong shots. 4E switches: its own short animation, in neutral or out of a normal, or a shot’s recovery. It erases no recovery and frees no projectile' },
    { name: 'Excitement', cmd: '', desc: 'Fills with varied offence: light 1, medium 2, heavy 4, special 5, a toad’s bite 8, a counter hit +5, an overhead 5, a throw 6, a wall bounce 5, a wall break 15, a super 10, a third kind of attack in a combo +5. Repeats score less; 40 a combo at most. After 5 s without a gain it drains, 3 a second' },
    { name: 'Sugar Rush', cmd: '22E', desc: 'At 100 Excitement: 8 s of speed (walk +15%, back +10%, dashes +20%, air dash +15%), faster toads and stocks, better cancels, one extra movement cancel a combo (a dash, an air dash, a jump or a Remix out of a move that made contact). Gains stretch it (2 s more, 10 s in all)' },
    { name: 'Tin Toads', cmd: '22A/B/C', desc: 'Three stocks. A toad lands where it’s thrown, arms in 25 frames and waits 5 s for them to step near (22D: all of them now). Its bite holds them a moment: dash in and combo. A later bite in the same combo does and holds less. A stock comes back 1 s after its toad is gone' },
    { name: 'Leaps', cmd: '421A/B/C', desc: 'Back and up, over them, straight up. One follow-up in the air: A, B (a dive), C (down), E (a shot), or land empty' },
    { name: 'Wall jump, fast fall', cmd: 'away + up, j.22', desc: 'Off the wall once a jump; a fast fall once a jump (no hitbox). j.22 with a button is an air trap, not a fast fall' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): her Live Wire as a line of silver static (85%)
  replica: { name: 'Static Snare', src: 'wireA', cat: 'beam',
    move: { type: 'shot', st: 14, ac: 6, rc: 28, dmg: 44, lv: 2, hitstun: 20, beam: { ang: 0, len: 14, w: 0.26, t: 6, tele: 6, col: 0xd8dce8 }, ai: ['zoning', 'punish'] },
    ex: { st: 12, dmg: 47, hitstun: 22 },
    desc: 'Her Live Wire in silver: a line of static straight across the stage, after a thin line shows where (44). EX: quicker (47)' },
  moves: {
    /* ---------------------------------------------------------- standing (12) -- */
    // (5A 4 frames, 5B 6: the spec's. 5B's hitstun 17 [P]: the B button's own 14 ran out a frame or two before the
    // spec's "5A > 5B > 236B" reached them)
    '5A': { name: 'Little Trouble', cmd: '5A', st: 4, ac: 2, rc: 8, dmg: 21, reach: 0.9, yLo: 0.85, yHi: 1.7, rapid: 2, hipsIn: 0.6, pose: 'swiftFist', by: 'armL',
      rush: { lunge: 0.35 }, ai: ['poke'] },
    '5B': { name: 'Street Smarts', cmd: '5B', st: 6, ac: 3, rc: 12, dmg: 34, hitstun: 17, reach: 1.2, yLo: 0.45, yHi: 1.3, hipsIn: 0.5, wind: 'kickWind', pose: 'checkKick', by: 'legL',
      rush: { cancel: { jc: 'contact', dc: true } }, ai: ['poke', 'combo'], desc: 'A quick kick. In Sugar Rush it jump- and dash-cancels on contact' },
    cC: { name: 'Big Problem', cmd: 'c.5C', st: 8, ac: 4, rc: 16, dmg: 53, lv: 3, reach: 1.0, yLo: 0.3, yHi: 2.4, blockstun: 22, bigCH: true, onHit: { launch: [0.3, 7], state: 'lift' },
      cancel: { jc: 'hit' }, area: true, wind: 'crouch', pose: 'rkUpSwing', fx: 'rkArc', rush: { onHit: { launch: [0.6, 8.5], state: 'launch' } }, ai: ['combo', 'antiair'],
      desc: 'A big upward swing of a construct off the Mitt: lifts them, plus on block. Jump-cancels on hit. In Sugar Rush it launches higher' },
    fC: { name: 'Party Crasher', cmd: 'f.5C', st: 11, ac: 4, rc: 22, dmg: 51, lv: 3, reach: 1.7, yLo: 0.7, yHi: 1.65, bigCH: true, area: true, cancel: { hitOnly: false },
      onCH: { launch: [6, 3.5], wb: true, state: 'reel' }, wallDmg: 12, wind: 'rkAimWind', pose: 'rkAim', fx: 'rkLine', ai: ['poke'],
      desc: 'A long sideways construct off the Mitt: a whiff punisher. A counter hit bounces them off a wall; slow to recover if it misses' },
    // (5E in each mode: two moves on one button, the mode chooses)
    cast: { name: 'Quick Cast', cmd: '5E', kind: 'command', mode: 'rapid', type: 'shot', proj: 'pop', size: 0.75, n: 3, gap: 0.05, st: 8, ac: 6, rc: 14, dmg: 9, lv: 1, speed: 18,
      life: 0.5, oyAt: 1.15, hitstun: 14, cancel: { chain: false, sp: ['remix'], su: true, free: ['remix'] }, wind: 'rkAimWind', pose: 'rkAim', rush: { rc: 9 }, ai: ['zoning', 'poke'],
      desc: 'Rapid: three little pellets, quick, mid-range' },
    castH: { name: 'Heavy Cast', cmd: '5E', kind: 'command', mode: 'heavy', type: 'shot', proj: 'pinata', size: 1.2, st: 14, ac: 2, rc: 20, dmg: 0, speed: 8.5, life: 0.5, oyAt: 1.1,
      blast: { r: 0.75, dmg: 44, lv: 3, push: 0.4, hold: 8, onCH: { launch: [4, 4], state: 'reel' } }, cancel: { chain: false, sp: ['remix'], su: true, free: ['remix'] },
      wind: 'rkAimWind', pose: 'rkAim', rush: { rc: 14 }, ai: ['zoning', 'poke'], desc: 'Heavy: a slower, bigger construct that bursts: more damage, more push. A counter hit knocks them away' },
    // her Dust (spec 6E): a hop and a big downward swing; held, Big Surprise! launches
    dust: { name: 'Surprise!', cmd: '6E', kind: 'dust', prio: 60, st: 20, ac: 4, rc: 22, dmg: 54, lv: 3, guard: 'high', reach: 1.15, yLo: 0.4, yHi: 2.3, rise: 4,
      hold: { btn: 'E', max: 24, lv2: 24 }, onCharged: { name: 'Big Surprise!', dmg: 72, st: 28, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', hipsIn: 0.8, pose: 'hammerDown', by: 'armR', fx: 'rkSlam', ai: ['mixup'],
      desc: 'An overhead: a little hop and a big swing down. Hold E: Big Surprise!, it launches and she follows them up' },

    /* --------------------------------------------------------- crouching (13) -- */
    '2A': { name: 'Ankle Trouble', cmd: '2A', st: 5, ac: 2, rc: 8, dmg: 19, reach: 0.9, yLo: 0.3, yHi: 1.2, rapid: 2, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '2B': { name: 'Low Blow', cmd: '2B', st: 6, ac: 3, rc: 11, dmg: 29, guard: 'low', reach: 1.15, yHi: 0.5, hipsIn: 0.5, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2C': { name: 'Going Up!', cmd: '2C', st: 9, ac: 5, rc: 22, dmg: 50, lv: 3, reach: 1.0, yLo: 0.3, yHi: 2.9, bigCH: true, onHit: { launch: [0.6, 10.5], state: 'launch' }, cancel: { jc: 'hit' },
      area: true, wind: 'crouch', pose: 'rkUpSwing', fx: 'rkArcBig', ai: ['launcher', 'antiair'], desc: 'An upward burst off the Mitt: launches; an anti-air. Jump-cancels on hit' },
    sweep: { name: 'Down You Go', cmd: '2E', kind: 'dust', st: 11, ac: 4, rc: 20, dmg: 50, lv: 3, guard: 'low', reach: 1.6, yHi: 0.55, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: ['toadA', 'toadB', 'toadC', 'toadEX', 'pinA', 'pinB', 'pinC', 'popA', 'popB', 'popC', 'remix'], su: true }, wind: 'crouch', hipsIn: 1.2, pose: 'reapSweep', by: 'legR',
      ai: ['ender', 'poke'], desc: 'A long sweep: a hard knockdown. Cancels into a toad (setup) or a shot' },
    // (Slip ’N Slide renamed: the name is a toy's trademark)
    '3B': { name: 'Slide Rule', cmd: '3B', st: 9, ac: 6, rc: 16, dmg: 32, guard: 'low', reach: 1.3, yHi: 0.5, lunge: 1.4, lowProfile: [3, 15], cancel: { sp: true, su: true, hitOnly: true },
      hipsIn: 0.8, pose: 'lowPierce', by: 'legR', ai: ['approach', 'poke'], desc: 'A slide in under high attacks: a low. Confirms into a shot; punishable up close' },

    /* ----------------------------------------------------------- command (14) -- */
    '6A': { name: 'Not So Fast', cmd: '6A', st: 9, ac: 4, rc: 17, dmg: 38, lv: 2, reach: 0.95, yLo: 0.9, yHi: 2.8, inv: { upper: [4, 13] }, onHit: { launch: [1.2, 6.5], state: 'lift' },
      wind: 'crouch', hipsIn: 0.65, pose: 'ascPalm', by: 'armL', ai: ['antiair'] },
    '6B': { name: 'Running Riot', cmd: '6B', st: 12, ac: 3, rc: 15, dmg: 36, reach: 0.95, yLo: 0.6, yHi: 1.5, lunge: 0.9, lowProfile: null, cancel: { jc: 'hit' },
      wind: 'crouch', hipsIn: 0.62, pose: 'kneeUp', by: 'legR', rush: { lunge: 1.4, cancel: { jc: 'hit', dc: 'hit' } }, ai: ['approach'],
      desc: 'An advancing knee: jump-cancels on hit. In Sugar Rush it goes further and dash-cancels on hit' },
    '6C': { name: 'Full Send', cmd: '6C', st: 17, ac: 5, rc: 26, dmg: 70, lv: 4, reach: 1.5, yLo: 0.6, yHi: 1.7, lunge: 1.8, bigCH: true, chainIn: false, wallDmg: 18, area: true,
      onHit: { launch: [5, 3], state: 'reel' }, onCH: { launch: [7, 3.5], wb: true, state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'rkAimWind', pose: 'rkAim', fx: 'rkLineBig',
      shake: 0.15, ai: ['poke'], desc: 'All in: a long dash behind a big construct. Carries them; a counter hit bounces them off a wall. A long recovery' },
    '4B': { name: 'Back Off!', cmd: '4B', st: 9, ac: 3, rc: 13, dmg: 30, reach: 1.1, yLo: 0.5, yHi: 1.45, lunge: -0.7, hipsIn: 0.5, pose: 'retreatKick', by: 'legR', ai: ['poke'],
      desc: 'A kick as she steps back: room for a shot' },
    '4C': { name: 'Bad Idea', cmd: '4C', st: 21, ac: 4, rc: 28, dmg: 90, lv: 4, reach: 1.25, yLo: 0.4, yHi: 2.3, hitstop: 14, wallDmg: 22, bigCH: true, chainIn: false, area: true,
      onCH: { gb: true, state: 'down', crumple: 0 }, onHit: { launch: [3, 3], state: 'reel' }, cancel: { chain: false, sp: ['wireA', 'wireB', 'wireC'], su: true }, wind: 'hammerUp', pose: 'hammerDown',
      by: 'armR', fx: 'rkSlamBig', shake: 0.25, ai: ['poke'], desc: 'Slow and enormous: everything into one swing down. A counter hit bounces them off the floor' },
    '3C': { name: 'Pop-Up Party', cmd: '3C', st: 12, ac: 5, rc: 21, dmg: 50, lv: 3, reach: 1.15, yLo: 0.2, yHi: 2.5, lunge: 0.6, area: true, onHit: { launch: [2.2, 9.5], state: 'launch' },
      cancel: { sp: true, su: true, jc: 'hit' }, wind: 'crouch', pose: 'rkUpSwing', fx: 'rkArc', ai: ['launcher'], desc: 'An advancing upward burst: launches them forward' },
    // (Switcheroo! renamed)
    remix: { name: 'Remix', cmd: '4E', kind: 'special', type: 'emode', st: 5, ac: 1, rc: 9, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'rkRemix', pose: 'rkRemix',
      rush: { st: 3, rc: 6 }, ai: ['setup'], desc: 'The other energy mode (Rapid / Heavy). In neutral, out of a normal, or out of a shot. Faster in Sugar Rush' },

    /* --------------------------------------------------------------- air (15) -- */
    jA: { name: 'Flying Trouble', cmd: 'j.A', st: 5, ac: 3, rc: 8, dmg: 20, reach: 0.95, yLo: -0.3, yHi: 1.5, rapid: 2, cancel: { jc: 'hit' }, hipsIn: 0.9, pose: 'airJab', by: 'armL' },
    jB: { name: 'Spinning Kick', cmd: 'j.B', st: 7, ac: 4, rc: 11, dmg: 30, reach: 1.1, yLo: -0.6, yHi: 1.0, cancel: { jc: 'hit' }, hipsIn: 0.55, pose: 'airRound', by: 'legR' },
    jC: { name: 'Crash Landing', cmd: 'j.C', st: 9, ac: 4, rc: 14, dmg: 47, lv: 3, reach: 1.05, yLo: -1.0, yHi: 1.1, blockstun: 20, cancel: { jc: 'hit' }, hipsIn: 0.45, pose: 'hammerDown', by: 'armR', fx: 'rkSlam' },
    j2B: { name: 'Dropkick', cmd: 'j.2B', st: 8, ac: 8, rc: 6, dmg: 34, guard: 'high', reach: 0.95, yLo: -1.3, yHi: 0.6, diving: true, dive: [5.5, -9], airOnce: true, landRc: 10,
      cancel: { chain: false, sp: false, su: true }, ...NOFD, hipsIn: 0.5, pose: 'diveKick', by: 'legR', ai: ['mixup'], desc: 'A diagonal dive: an overhead. Once a jump' },
    j2C: { name: 'Falling Disaster', cmd: 'j.2C', st: 10, ac: 6, rc: 8, dmg: 48, lv: 3, guard: 'high', reach: 0.95, yLo: -1.3, yHi: 0.8, diving: true, dive: [0.6, -11.5], airOnce: true, landRc: 20,
      area: true, onHit: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, pose: 'hammerDown', by: 'armR', fx: 'rkSlamBig', ai: ['ender'],
      desc: 'Straight down behind the Mitt: an overhead; they bounce. Once a jump, a long landing on a miss' },
    j6C: { name: 'Air Show', cmd: 'j.6C', st: 10, ac: 4, rc: 14, dmg: 48, lv: 3, reach: 1.45, yLo: -0.5, yHi: 1.2, wallDmg: 16, area: true, onHit: { launch: [6, 3], wb: true, state: 'reel' },
      cancel: { sp: true }, pose: 'rkAim', fx: 'rkLine', ai: ['ender'] },
    jCast: { name: 'Airborne Quick Cast', cmd: 'j.E', kind: 'command', mode: 'rapid', type: 'shot', proj: 'pop', size: 0.75, n: 3, gap: 0.05, angs: [30, 36, 42], airMax: 2, st: 8, ac: 6, rc: 10,
      dmg: 9, lv: 1, speed: 16, life: 0.8, hitstun: 14, landRc: 4, pose: 'rkAimDown', ai: ['zoning'], desc: 'Rapid: three pellets down at an angle. Twice a jump' },
    jCastH: { name: 'Airborne Heavy Cast', cmd: 'j.E', kind: 'command', mode: 'heavy', type: 'shot', proj: 'pinata', size: 1.2, ang: 35, airOnce: 'jCastH', st: 12, ac: 2, rc: 14, dmg: 0, speed: 9,
      life: 1.2, recoil: 2, blast: { r: 0.8, dmg: 46, lv: 3, hold: 8 }, landRc: 10, pose: 'rkAimDown', ai: ['zoning'],
      desc: 'Heavy: a bigger construct down at an angle that bursts; it pushes her back a little. Once a jump, more landing recovery' },

    /* ------------------------------------------------------------ throws (16) -- */
    throw: { name: 'Say Cheese!', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 24, dmg: 72, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [7, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Wrong Way!', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 24, dmg: 72, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Free Fall', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 70, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'hard', launch: [1.5, -10] } },

    /* --------------------------------------------- Popcorn (17, Pow-Pow) -- */
    popA: { name: 'Popcorn (3)', cmd: '236A', ...POP, n: 3, gap: 0.05, st: 11, ac: 8, rc: 14, dmg: 11, holdAc: { max: 48, rcK: 0 },
      modeSet: { rapid: { rc: 11, xcBonus: 2 }, heavy: { st: 14, stream: { gap: 5, max: 4, free: true }, holdAc: { max: 28, rcK: 0 } } }, rush: { rc: 8 },
      desc: 'Three pellets: quick, a combo ender. Hold A: it keeps going until you let go. Rapid: less recovery. Heavy: slower to start, a shorter hold' },
    popB: { name: 'Popcorn (5)', cmd: '236B', ...POP, n: 5, gap: 0.05, st: 13, ac: 14, rc: 17, dmg: 10, holdAc: { max: 54, rcK: 0 },
      modeSet: { rapid: { rc: 14, xcBonus: 2 }, heavy: { st: 16, stream: { gap: 5, max: 4, free: true }, holdAc: { max: 34, rcK: 0 } } }, rush: { rc: 10 }, desc: 'Five pellets: more block pressure, carries them' },
    popC: { name: 'Popcorn (7)', cmd: '236C', ...POP, n: 7, gap: 0.05, st: 15, ac: 20, rc: 22, dmg: 9, blockstun: 16, holdAc: { max: 60, rcK: 0 },
      modeSet: { rapid: { rc: 18, xcBonus: 2 }, heavy: { st: 18, stream: { gap: 5, max: 4, free: true }, holdAc: { max: 40, rcK: 0 } } }, rush: { rc: 14 }, desc: 'Seven pellets: long, strong control; a long recovery' },

    /* --------------------------------------------- Piñata (18, Fishbones) -- */
    pinA: { name: 'Piñata (short)', cmd: '214A', ...PIN, st: 10, ac: 2, rc: 20, range: 2.0, dmg: 0,
      blast: { r: 0.75, dmg: 58, lv: 3, hold: 8, onHit: { kd: 'soft', launch: [2, 5], state: 'lift' }, onWall: { wb: true, launch: [5, 2], wbV: [3.4, 4] } },
      modeSet: { rapid: { rc: 24, blast: { r: 0.6 } }, heavy: { blast: { r: 0.95, dmg: 66 }, dur: 2 } }, rush: { st: 8, blast: { r: 0.95 } },
      desc: 'A grinning piñata construct that bursts close: quick, a knockdown, good in combos. Heavy: a bigger, harder burst; Rapid: smaller, more recovery' },
    pinB: { name: 'Piñata', cmd: '214B', ...PIN, st: 11, ac: 2, rc: 22, range: 4.0, dmg: 0, wallDmg: 10,
      blast: { r: 0.9, dmg: 64, lv: 3, hold: 8, onHit: { launch: [5, 4], state: 'reel' }, onWall: { wb: true } },
      modeSet: { rapid: { rc: 26, blast: { r: 0.72 } }, heavy: { blast: { r: 1.15, dmg: 72, onHit: { launch: [6, 4], wb: true, state: 'reel' } }, dur: 2 } }, rush: { st: 9, blast: { r: 1.1 } },
      desc: 'Bursts at mid-screen: carries them toward the corner' },
    pinC: { name: 'Piñata (far)', cmd: '214C', ...PIN, st: 20, ac: 2, rc: 28, dmg: 0, wallDmg: 20, speed: 10.5, life: 2.4,
      blast: { r: 1.05, dmg: 76, lv: 4, hold: 10, onHit: { launch: [6, 4], state: 'reel' }, onWall: { wb: true } },
      modeSet: { rapid: { rc: 32, blast: { r: 0.85 } }, heavy: { blast: { r: 1.3, dmg: 86, onHit: { launch: [7, 4], wb: true, state: 'reel' } }, dur: 2 } }, rush: { st: 16, blast: { r: 1.25 } },
      desc: 'All the way across, the biggest burst: the most damage, wall damage. Slow, a long recovery' },

    /* ------------------------------------------------ Live Wire (19, Zap!) -- */
    wireA: { name: 'Live Wire', cmd: '623A', ...WIRE, st: 14, ac: 6, rc: 28, dmg: 52, hitstun: 22, beam: { ang: 0, len: 14, w: 0.26, t: 6, tele: 6, col: CYAN },
      desc: 'A line of electricity straight across the stage, after a thin line shows where. Staggers them; a long recovery if it misses' },
    wireB: { name: 'Live Wire (up)', cmd: '623B', ...WIRE, st: 11, ac: 6, rc: 26, dmg: 54, hitstun: 24, beam: { ang: 40, len: 9, w: 0.3, t: 6, tele: 4, col: CYAN, oy: 1.4 },
      onHit: { launch: [1.2, 10], state: 'launch' }, ai: ['antiair', 'zoning'], desc: 'Up at an angle: her special anti-air; launches them high enough to dash in and follow up' },
    wireC: { name: 'Live Wire (heavy)', cmd: '623C', ...WIRE, st: 20, ac: 8, rc: 30, dmg: 68, lv: 3, hitstun: 54, beam: { ang: 0, len: 14, w: 0.4, t: 8, tele: 8, col: PINK },
      onHit: { slow: { t: 90, k: 0.15 } }, hold: { btn: 'C', max: 45, lv2: 45 },
      onCharged: { name: 'Live Wire (charged)', dmg: 90, rc: 34, xcBonus: 5, onHit: { slow: { t: 120, k: 0.25 } }, onCH: { launch: [6, 3], wst: 30, state: 'reel', slow: { t: 120, k: 0.25 } }, beam: { ang: 0, len: 14, w: 0.55, t: 10, tele: 8, col: PINK } },
      desc: 'Slower and stronger: they move 15% slower for 1.5 s (movement only; it doesn’t stack). Hold C (up to 45 frames): more damage, a stronger slow, a counter hit staggers them on a wall' },

    /* ------------------------------------------ Tin Toads (20, Flame Chompers!) -- */
    toadA: { name: 'Tin Toad (near)', cmd: '22A', ...TOAD, place: 0.9, st: 10, ac: 2, rc: 14, desc: 'A wind-up toad lobbed close: it arms in 25 frames and waits 5 s for them to step near, then bites (it holds them a moment). A stock' },
    // (22[B]: held 12 frames past the start-up, the formation, one toad a place while stocks last)
    toadB: { name: 'Tin Toad', cmd: '22B', ...TOAD, place: 2.2, st: 12, ac: 2, rc: 16, hold: { btn: 'B', max: 12, lv2: 12 },
      onCharged: { name: 'Triple Trouble', places: [0.9, 2.2, 3.6], rc: 26 }, desc: 'Mid-screen. Hold B: Triple Trouble, a toad near, mid and far (one stock each; as many as she has)' },
    toadC: { name: 'Tin Toad (far)', cmd: '22C', ...TOAD, place: 3.6, st: 14, ac: 2, rc: 18, desc: 'Far: cuts off their retreat; longer to throw' },
    // (22D: every waiting toad bites now)
    wake: { name: 'Wake Up, Little Guys!', cmd: '22D', kind: 'special', type: 'command', need: 'command', st: 8, ac: 2, rc: 14, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'rkWave', pose: 'beckon', rush: { st: 5 }, ai: ['setup'], desc: 'Every armed, waiting toad bites now. Not one still flying or arming' },

    /* -------------------------------------------- Bouncing Mayhem (22) -- */
    bncA: { name: 'Bouncing Mayhem (low)', cmd: '41236A', st: 12, ac: 2, rc: 18, ...BNC, speed: 5, vy0: 4.5, grav: 16, life: 3, dmg: 0, bounce: { n: 2, k: 0.75, hit: { dmg: 20, lv: 2, hitstun: 32 }, back: 0, up: 3 },
      blast: { r: 0.85, dmg: 56, lv: 3, hold: 8, onHit: { launch: [0.5, 6], state: 'lift' } }, desc: 'A grinning ball that bounces once along the floor, then bursts' },
    bncB: { name: 'Bouncing Mayhem', cmd: '41236B', st: 14, ac: 2, rc: 20, ...BNC, speed: 4.5, vy0: 7, grav: 16, life: 4, dmg: 0, bounce: { n: 3, k: 0.75, hit: { dmg: 20, lv: 2, hitstun: 32 }, back: 0 },
      blast: { r: 0.95, dmg: 60, lv: 3, hold: 8, onHit: { launch: [1.5, 6.5], state: 'lift' } }, desc: 'Higher, twice, then bursts' },
    bncC: { name: 'Bouncing Mayhem (high)', cmd: '41236C', st: 17, ac: 2, rc: 24, ...BNC, speed: 4, vy0: 10, grav: 16, life: 5.5, dmg: 0, dur: 2, bounce: { n: 4, k: 0.8, hit: { dmg: 20, lv: 2, hitstun: 32 }, back: 0 },
      cancel: { chain: false, sp: false, su: true }, blast: { r: 1.05, dmg: 64, lv: 3, hold: 8, onHit: { launch: [1.5, 7], state: 'lift' } },
      desc: 'High and slow, three bounces: it fills the air. Longer to come out' },

    /* -------------------------------------------------- the leaps (23) -- */
    blast: { name: 'Blast Off!', cmd: '421A', kind: 'special', st: 7, ac: 3, rc: 1, dmg: 36, lv: 2, reach: 0.85, yLo: 0, yHi: 1.2, area: true, onHit: { launch: [3, 5], state: 'lift' },
      hopOut: { v: [-5, 10], landRc: 12 }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'rkHop', fx: 'rkPop', ai: ['retreat'],
      desc: 'A burst under her feet: a small hit where she stood, and she flies back and up. One follow-up in the air (A, B, C, E) or none. A real landing recovery' },
    come: { name: 'Here I Come!', cmd: '421B', kind: 'special', type: 'move', st: 6, ac: 1, rc: 1, hopOut: { v: [7.5, 9], landRc: 4 }, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'crouch', pose: 'rkHop', fx: 'rkPop', ai: ['approach'], desc: 'A big arc forward: over low shots, over them if close. One follow-up in the air, or land and go' },
    wipe: { name: 'Total Wipeout', cmd: '421C', kind: 'special', st: 8, ac: 3, rc: 1, dmg: 40, lv: 2, reach: 0.9, yLo: 0, yHi: 1.6, area: true, onHit: { launch: [0.5, 8], state: 'launch' },
      hopOut: { v: [0.5, 12.5], landRc: 16 }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'rkHop', fx: 'rkPop', ai: ['antiair'],
      desc: 'Straight up on a burst that hits as she leaves. One follow-up on the way down. A long landing if they saw it coming' },
    // the follow-ups (one a leap)
    hopA: { ...HOP, name: 'Leap: Punch', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 24, reach: 0.95, yLo: -0.3, yHi: 1.5, hipsIn: 0.6, pose: 'airJab', by: 'armL', desc: 'A quick punch out of a leap' },
    hopB: { ...HOP, name: 'Leap: Dive', cmd: 'j.B', st: 7, ac: 10, rc: 6, dmg: 40, guard: 'high', reach: 0.95, yLo: -1.3, yHi: 0.6, diving: true, dive: [6.5, -10], landRc: 12,
      ...NOFD, hipsIn: 0.5, pose: 'diveKick', by: 'legR', ai: ['approach'], desc: 'A diving kick out of a leap: an overhead' },
    hopC: { ...HOP, name: 'Leap: Crash', cmd: 'j.C', st: 10, ac: 6, rc: 8, dmg: 52, lv: 3, guard: 'high', reach: 0.95, yLo: -1.3, yHi: 0.8, diving: true, dive: [0.4, -12], landRc: 18, area: true,
      onHit: { gb: true, state: 'down' }, ...NOFD, pose: 'hammerDown', by: 'armR', fx: 'rkSlamBig', desc: 'Straight down behind the Mitt out of a leap: they bounce' },
    hopE: { ...HOP, name: 'Leap: Shot', cmd: 'j.E', type: 'shot', proj: 'pop', size: 0.85, n: 3, gap: 0.05, angs: [25, 32, 39], st: 8, ac: 6, rc: 10, dmg: 11, lv: 1, speed: 17, life: 0.9,
      hitstun: 16, recoil: 1, landRc: 6, pose: 'rkAimDown', ai: ['zoning'], desc: 'Three pellets down at an angle out of a leap' },

    /* ------------------------------------------------ aerial specials (24) -- */
    jPopA: { name: 'Aerial Popcorn (steep)', cmd: 'j.236A', ...POP, airOnce: 'jPop', n: 3, gap: 0.05, angs: [55, 58, 61], stream: null, holdAc: null, st: 9, ac: 8, rc: 10, dmg: 11, recoil: 1.2,
      landRc: 8, cancel: { chain: false, sp: false, su: true }, pose: 'rkAimDown', desc: 'Pellets steeply down. Once a jump; a little landing recovery' },
    jPopB: { name: 'Aerial Popcorn', cmd: 'j.236B', ...POP, airOnce: 'jPop', n: 4, gap: 0.05, angs: [35, 38, 41, 44], stream: null, holdAc: null, st: 10, ac: 10, rc: 10, dmg: 10, recoil: 1.2,
      landRc: 8, cancel: { chain: false, sp: false, su: true }, pose: 'rkAimDown', desc: 'Pellets down at a balanced angle' },
    jPopC: { name: 'Aerial Popcorn (shallow)', cmd: 'j.236C', ...POP, airOnce: 'jPop', n: 5, gap: 0.05, angs: [12, 15, 18, 21, 24], stream: null, holdAc: null, st: 11, ac: 12, rc: 10, dmg: 9,
      recoil: 1.2, landRc: 8, cancel: { chain: false, sp: false, su: true }, pose: 'rkAimDown', desc: 'Pellets out nearly level: long coverage' },
    jPinA: { name: 'Aerial Piñata (down)', cmd: 'j.214A', ...PIN, airOnce: 'jPin', ang: 60, st: 12, ac: 2, rc: 14, dmg: 0, recoil: 2.5, landRc: 14, cancel: { chain: false, sp: false, su: true },
      blast: { r: 0.9, dmg: 62, lv: 3, hold: 8, onHit: { kd: 'soft', launch: [2, 5], state: 'lift' } }, pose: 'rkAimDown', desc: 'A piñata steeply down: bursts on the floor. Pushes her back; once a jump' },
    jPinB: { name: 'Aerial Piñata', cmd: 'j.214B', ...PIN, airOnce: 'jPin', ang: 35, st: 13, ac: 2, rc: 14, dmg: 0, recoil: 2.5, landRc: 14, cancel: { chain: false, sp: false, su: true },
      blast: { r: 0.95, dmg: 64, lv: 3, hold: 8, onHit: { kd: 'soft', launch: [3, 5], state: 'lift' } }, pose: 'rkAimDown', desc: 'Forward and down' },
    jPinC: { name: 'Aerial Piñata (far)', cmd: 'j.214C', ...PIN, airOnce: 'jPin', ang: 8, st: 14, ac: 2, rc: 14, dmg: 0, recoil: 2.5, landRc: 14, cancel: { chain: false, sp: false, su: true },
      blast: { r: 1.0, dmg: 66, lv: 3, hold: 8, onHit: { launch: [5, 4], state: 'reel' } }, pose: 'rkAim', desc: 'Nearly level, far' },
    jToadA: { name: 'Airborne Toad (below)', cmd: 'j.22A', ...TOAD, place: 0.05, st: 8, ac: 2, rc: 12, landRc: 6, pose: 'rkAimDown', desc: 'A toad dropped below her: it arms when it lands. Doesn’t hit anyone in the air' },
    jToadB: { name: 'Airborne Toad', cmd: 'j.22B', ...TOAD, place: 0.9, st: 8, ac: 2, rc: 12, landRc: 6, pose: 'rkAimDown', desc: 'A little forward' },
    jToadC: { name: 'Airborne Toad (far)', cmd: 'j.22C', ...TOAD, place: 1.9, st: 9, ac: 2, rc: 12, landRc: 6, pose: 'rkAimDown', desc: 'Further forward' },
    sky: { name: 'Sky High!', cmd: 'j.623B', kind: 'special', type: 'shot', airOnce: 'sky', st: 10, ac: 6, rc: 16, dmg: 48, lv: 2, hitstun: 22, beam: { ang: 40, len: 8, w: 0.3, t: 6, tele: 4, col: CYAN },
      onHit: { launch: [5.5, 6], state: 'reel' }, landRc: 8, cancel: { chain: false, sp: false, su: true }, ...NOFD, pose: 'rkAimUp', ai: ['antiair'],
      desc: 'A line of electricity up at an angle from the air: knocks them toward the edge. Once a jump; gives no air action back' },

    /* ------------------------------------------------------ EX (25) -- */
    popEX: { name: 'Overdrive Popcorn', cmd: '236A+C', kind: 'ex', fallback: 'popA', ...POP, stream: null, holdAc: null, n: 9, gap: 0.04, st: 11, ac: 16, rc: 18, dmg: 12, lv: 2, size: 1.05,
      speed: 19, dur: 2, hitstun: 22, blockstun: 18, push: 0.25, onHit: { launch: [1.5, 1.5], state: 'reel' }, cancel: { chain: false, sp: false, su: true }, ai: ['combo', 'zoning'],
      desc: 'Nine bigger, sturdier pellets: more damage and blockstun, carries them to the wall' },
    popEXj: { name: 'Overdrive Popcorn (air)', cmd: 'j.236A+C', kind: 'ex', fallback: 'jPopB', ...POP, stream: null, holdAc: null, airOnce: 'jPop', n: 9, gap: 0.04, angs: [30, 34, 38, 42, 46, 42, 38, 34, 30],
      st: 10, ac: 16, rc: 12, dmg: 12, lv: 2, size: 1.05, speed: 18, dur: 2, hitstun: 22, recoil: 1.5, landRc: 8, cancel: { chain: false, sp: false, su: true }, pose: 'rkAimDown', desc: 'From the air' },
    pinEX: { name: 'Overdrive Piñata', cmd: '214A+C', kind: 'ex', fallback: 'pinB', ...PIN, st: 14, ac: 2, rc: 22, range: 3.2, dmg: 0, dur: 3, wallDmg: 8,
      blast: { r: 1.3, dmg: 34, lv: 3, hits: 3, gap: 6, hold: 8, onHit: { launch: [1, 2], state: 'reel' } }, lastHit: { gb: true, state: 'down', launch: [3, 6] }, cancel: { chain: false, sp: false, su: true },
      ai: ['combo', 'ender'], desc: 'A bigger, sturdier piñata that bursts three times: they bounce off the floor. Strong wall damage' },
    pinEXj: { name: 'Overdrive Piñata (air)', cmd: 'j.214A+C', kind: 'ex', fallback: 'jPinB', ...PIN, airOnce: 'jPin', ang: 40, st: 12, ac: 2, rc: 14, dmg: 0, dur: 3, recoil: 3, landRc: 12,
      blast: { r: 1.3, dmg: 34, lv: 3, hits: 3, gap: 6, hold: 8, onHit: { launch: [1, 2], state: 'reel' } }, lastHit: { gb: true, state: 'down', launch: [3, 6] }, cancel: { chain: false, sp: false, su: true },
      pose: 'rkAimDown', desc: 'From the air, down at an angle' },
    wireEX: { name: 'Overdrive Live Wire', cmd: '623A+C', kind: 'ex', fallback: 'wireA', ...WIRE, st: 10, ac: 12, rc: 26, dmg: 30, hitstun: 26, multi: { hits: 3, gap: 4 }, scaleOnce: true,
      beam: { ang: 0, len: 16, w: 0.45, t: 12, tele: 4, col: PINK }, onHit: { slow: { t: 90, k: 0.15 } }, lastHit: { launch: [6, 3], wst: 30, state: 'reel', slow: { t: 90, k: 0.15 } },
      desc: 'Faster, further, three shocks: more hitstun, slows them, the last staggers them on a wall' },
    // (quick to throw, st 8 rc 10 [P]: the spec's 5B > c.C > 22A+C > 2C has 2C reach them before they land)
    toadEX: { name: 'Overdrive Toads', cmd: '22A+C', kind: 'ex', fallback: 'toadB', type: 'summon', beast: 'toadEx', places: [1.0, 2.2, 3.4], grp: 'ex', st: 8, ac: 2, rc: 10,
      cancel: { chain: false, sp: false, su: true, free: ['wake', 'remix'] }, ...NOFD, wind: 'rkTossWind', pose: 'toss', ai: ['setup'],
      desc: 'Three big toads at once, no stocks: they arm faster, take two hits, bite wider and hold longer. One formation at a time (a new one replaces it)' },
    bncEX: { name: 'Maximum Mayhem', cmd: '41236A+C', kind: 'ex', fallback: 'bncB', ...BNC, st: 12, ac: 2, rc: 22, speed: 5.5, vy0: 9, grav: 16, life: 6, dmg: 0, dur: 3, size: 2.4,
      bounce: { n: 5, k: 0.82, hit: { dmg: 26, lv: 3, hitstun: 36 }, back: 0 }, blast: { r: 1.5, dmg: 80, lv: 4, hold: 10, hitstun: 40, onHit: { launch: [2, 8], state: 'launch' } }, cancel: { chain: false, sp: false, su: true },
      desc: 'A big sturdy ball: four bounces, then a huge burst with long hitstun' },
    exit: { name: 'Emergency Exit', cmd: '421A+C', kind: 'ex', fallback: 'blast', st: 6, ac: 3, rc: 1, dmg: 30, lv: 2, reach: 1.0, yLo: 0, yHi: 1.8, area: true, inv: 9, cool: 90, coolKey: 'exit',
      onHit: { launch: [4, 5], state: 'lift' }, hopOut: { v: [-8, 9.5], landRc: 18 }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'rkHop', fx: 'rkPopBig',
      ai: ['reversal', 'retreat'], desc: 'Invulnerable as it starts: a burst round her and she’s gone, far back. Punishable if they wait; a long landing; not again for 1.5 s' },
    // (Double Trouble: the E is part of the command, never a Quick Cast of its own)
    dbl: { name: 'Double Trouble', cmd: '236B+E', kind: 'ex', fallback: 'popB', ...POP, stream: null, holdAc: null, n: 7, gap: 0.06, st: 12, ac: 24, rc: 26, dmg: 10, lv: 2, xcBonus: 4,
      hitstun: 22, last: { proj: 'pinata', size: 2.2, speed: 10, dmg: 0, blast: { r: 1.1, dmg: 70, lv: 4, hold: 10, onHit: { launch: [6, 4], wb: true, state: 'reel' } } }, wallDmg: 14,
      cancel: { chain: false, sp: false, su: true }, ai: ['combo'], desc: 'Both modes at once: six pellets, then a big piñata that bursts and bounces them off a wall. More Excitement; a long recovery if it misses' },

    /* --------------------------------------------------- supers (26) -- */
    // (Super Mega Everything! renamed: a giant piñata, not a shark. 28-35% in all: 30 + 280 [P])
    pinSuper: { name: 'Piñata Supreme', cmd: '236236C', kind: 'super', type: 'shot', proj: 'pinataBig', size: 1.3, hitY: 0.5, speed: 11, life: 2.2, oyAt: 1.15, st: 12, ac: 2, rc: 34, dmg: 30, lv: 4, dur: 4,
      noRC: 'hit', scene: 'rkPinata', sceneDmg: 280, sceneRc: 26, sceneEndPose: 'ruckus', scaleOnce: true, wallDmg: 40, sceneAfter: { xc: 10 },
      sceneOnHit: { kd: 'hard', launch: [4, 5], state: 'reel' }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'rkShowWind', pose: 'rkShow', ai: ['ender', 'punish'],
      desc: 'She points; a giant grinning piñata crosses the stage. If it hits: she laughs in front of the camera while it bursts on them in an enormous eruption. Excitement after' },
    // (180 frames: six drops at the rival's place, one at a time, every one mid: never two guards at once. Each holds them
    // standing, so a hit carries on to the next; the last launches [P])
    party: { name: 'Everybody Get Down!', cmd: '214214A', kind: 'super', type: 'party', st: 10, ac: 2, rc: 20, dmg: 34, lv: 3, w: 1.4, fx: 'party', hitstun: 30, scaleOnce: true,
      party: [{ at: 14, off: 0, kind: 'toadTiny' }, { at: 40, off: 1.2, kind: 'pinata' }, { at: 64, off: -1.2, kind: 'bouncer' }, { at: 90, off: 0.6, kind: 'toadTiny' }, { at: 116, off: -0.6, kind: 'pinata' },
        { at: 148, off: 0, kind: 'pinataBig', tele: 20, hit: { onHit: { launch: [1.5, 8], state: 'launch' } } }],
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'raise', pose: 'rkShow', ai: ['setup', 'zoning'],
      desc: 'Arms up: toads and constructs rain in one after another for 3 s, each where they stand when its turn comes. All mid; one at a time' },
    // (Get Even More Excited! renamed)
    high: { name: 'Sugar High', cmd: '214214B', kind: 'super', type: 'form', st: 8, ac: 2, rc: 10, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'rush', name: 'Sugar Rush', dur: 480, refresh: 180, stock: 1, spdBy: { walk: 1.15, back: 1.1, runV: 1.2, dashV: 1.2, airV: 1.15 }, mvCancel: true, armK: 0.6, retK: 0.5,
        col: PINK, parts: ['rushEyes'], endWord: 'Calm again' },
      wind: 'rkLaugh', pose: 'rkLaugh', fx: 'rkRush', ai: ['setup'],
      desc: 'Sugar Rush at once, with no Excitement needed, and a toad stock back. Over a running one: 3 s more (never past 10 s; the speed doesn’t stack)' },
    // (25-31%: 8 hits of 33 [P], scaled once; a short hitstop on each, the beam long enough for all eight)
    pink: { name: 'Pink Lightning', cmd: '236236A', kind: 'super', type: 'shot', st: 8, ac: 32, rc: 24, dmg: 33, lv: 4, hitstun: 30, hitstop: 4, multi: { hits: 8, gap: 3 }, scaleOnce: true, wallDmg: 6,
      beam: { ang: 0, len: 16, w: 0.7, t: 34, tele: 0, col: PINK }, onHit: { launch: [0.6, 1], state: 'reel' }, lastHit: { launch: [6, 7], wb: true, state: 'launch' },
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'rkShowWind', pose: 'rkAim', fx: 'rkPink', ai: ['punish', 'ender'],
      desc: 'Fast: a wave of pink electricity across the whole stage, eight hits; the last launches them off a wall. Blockable; a long recovery if it misses' },

    /* ------------------------------------------------- ultimate (27) -- */
    // (43-50%: 20 + 440 [P]. Her traps go as the scene starts; after it her stocks are full and Sugar Rush starts. The toss
    // is a low arc that meets a standing rival anywhere out to about 6.5 m [P])
    ult: { name: 'The Biggest Party Ever', cmd: '214214C', kind: 'super', ultimate: true, type: 'shot', proj: 'toadTiny', size: 1.4, speed: 7.5, vy0: 2.5, grav: 9, life: 2.5, oyAt: 1.2,
      st: 16, ac: 2, rc: 40, dmg: 20, lv: 4, noRC: true, scene: 'rkParty', sceneDmg: 440, sceneRc: 30, sceneEndPose: 'rkSit', scaleOnce: true, wallDmg: 50, finWin: true,
      sceneClear: 'traps', sceneAfter: { stocks: true, rush: 'rush' }, sceneOnHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'rkPeek', pose: 'toss', ai: ['ender'],
      desc: 'Calm for once: she tosses a tiny toad at them. If it touches them, the biggest party there has ever been. Her toads go; after it her stocks are full and Sugar Rush begins' },

    /* -------------------------------------------- Sugar Rush (11, 22E) -- */
    // (Get Excited! renamed)
    rush: { name: 'Sugar Rush', cmd: '22E', kind: 'special', type: 'form', xcNeed: 100, swallow: true, prio: 200, st: 8, ac: 2, rc: 10, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'rush', name: 'Sugar Rush', dur: 480, spdBy: { walk: 1.15, back: 1.1, runV: 1.2, dashV: 1.2, airV: 1.15 }, mvCancel: true, armK: 0.6, retK: 0.5,
        col: PINK, parts: ['rushEyes'], endWord: 'Calm again' },
      wind: 'rkLaugh', pose: 'rkLaugh', fx: 'rkRush', ai: ['setup'],
      desc: 'At 100 Excitement: 8 s of speed and extra cancels; her eyes glow pink. The gauge counts it down; gains stretch it (2 s more, 10 s in all)' },
  },

  /* ------------------------------------------------------- creatures -- */
  // the Tin Toads (spec 20, 29): thrown to a spot, armed after 25 frames, waiting 300 for her rival to step near (or 22D)
  beasts: {
    toad: { name: 'Tin Toad', model: 'toad', path: 'trap', at: [0.45, 0.95], emerge: 3, fly: 14, g: 26, speed: 8, arm: 25, wait: 300, trig: 0.5, act: 10, cmd: true, keep: true, trap: true,
      stock: true, ret: 60, life: 420, hp: 1, col: PINK, box: { w: 0.3, y0: 0, y1: 0.45 },
      hit: { dmg: 40, lv: 2, hitstun: 20, onHit: { snare: 44 }, push: 0.05 } },
    toadEx: { name: 'Overdrive Toad', model: [['toad', 0, 0, 0, 1.25]], path: 'trap', at: [0.45, 0.95], emerge: 3, fly: 12, g: 26, speed: 9, arm: 12, wait: 300, trig: 0.75, act: 12, cmd: true,
      keep: true, trap: true, life: 400, hp: 2, col: CYAN, box: { w: 0.38, y0: 0, y1: 0.55 },
      hit: { dmg: 46, lv: 3, hitstun: 24, onHit: { snare: 52 }, push: 0.05 } },
  },
  chase: [{ on: 'reel', name: 'Hot Pursuit', mult: 0.66, hits: 1, to: 'down', move: 'rkChase' }],
  assist: { name: 'Tin Toad', type: 'shot', proj: 'toadTiny', speed: 7, dmg: 0.35, pose: 'toss', wind: 'rkTossWind', desc: 'She lobs a tin toad across the stage; it bites whoever it lands on.' },
};
