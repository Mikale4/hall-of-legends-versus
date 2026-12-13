/* ============================================================================
   halcyon.js -- Halcyon, the Kingfisher Circuit: the owner's fifth fighter
   (spec EMERALD_CIRCUIT; an original character: the name, the look and the
   move names marked below are ours, the gameplay is the spec's). A calm
   cyborg martial artist built for momentum: feather darts of emerald light,
   a Streak that carries him through the rival on one Dash Charge, resets
   that earn the charge back mid-combo, a still stance that sends shots back,
   walls to climb and spring from, and two installs (Spiritual
   Transcendence; Jade Wings, which trades his darts for wings and talons of
   light). docs/characters/halcyon.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's 90% individual damage is in these
   numbers (an average fighter's value times 0.9); nothing multiplies them
   again. Values the spec doesn't give are untuned starting values (no
   balance changes until the owner's group has played the full roster).

   Data keys this fighter uses (game.js "cooldowns, streaks, installs"):
     streak             a Streak: costs the Dash Charge (res.cost), counted against the combo's limit (character streak)
     cool, coolKey      a cooldown in frames (shared by coolKey), from the move's end; coolFree: usable while it runs
     type 'reflect'     Still Water: holdAc (held longer), perfect (frames), rcOk / rcPerfect (recovery after a
                        reflect), parry ('negate' highs and mids / 'counter' close strikes), fneed 'refl' on follow-ups
     type 'meditate'    medK: cooldowns and the charge come back that many times faster while he sits
     type 'refill'      refill: { res, cut: { key: share } } (Overclock)
     type 'form'        formStart (an install with its own move table); form: the install a move belongs to;
                        formEnd / formScale (the finisher spends what is left)
     wallOnly           only from the wall (Wall Rebound); move.wall / move.ffall: wall climb and fast fall
     airMax, airKey     times a jump (j.E twice)
     turnRc             faces the rival again when its recovery starts (a Streak that went through them)
   ========================================================================== */

const JADE = 0x3cffa0, JADE_L = 0xc8ffe4, COPPER = 0xe2a066;
// every Streak (the moves a normal's on-hit-only cancel names, the spec's dash-cancel list)
const STREAKS = ['streakA', 'streakB', 'streakC', 'jStreakA', 'jStreakB', 'jStreakC', 'phantom', 'jPhantom'];
const NOFD = { fd: { onBlock: null, onHit: null } };
// a Streak's trail colours (the glide's particles)
const TRAIL = [JADE, JADE_L, 0x1a6a4a];
// a Streak (spec section 16): costs the Dash Charge, goes through them (ghostW), one hit on the way (the body is the
// hitbox: both sides, close), faces them again when it ends; cancels only on a hit (grounded: lights, mediums, a jump,
// a special, a super; in the air: air normals, a double jump, an air dash, another Streak)
const streak = (name, cmd, o) => ({
  name, cmd, streak: true, res: { cost: 1 }, turnRc: true, both: true, reach: 0.75, yLo: 0.1, yHi: 1.9, lv: 3, area: true, fx: 'streak',
  trailCol: TRAIL, ghostW: [o.glide.from, o.glide.to], wind: 'crouch', pose: 'streakDash', ai: ['approach', 'combo'], ...NOFD, ...o,
});
// (2C: spec route Reset 04, "Horizontal Swift Strike > 2C"; the w- moves: Jade Wings' table takes the place of the
// normals it replaces, so a Streak in the install chains into them the same way: spec section 30's routes)
const GROUND_AFTER = { chain: ['5A', '2A', '5B', '2B', 'cC', 'fC', '2C', 'w5A', 'w2A', 'w5B', 'w2B', 'w5C', 'w2C'], sp: true, su: true, jc: 'hit', hitOnly: true };
const AIR_AFTER = { chain: ['jA', 'jB', 'jC', 'j6C', 'j2C', 'wjB', 'wjC', 'wj2C'], sp: true, su: true, jc: 'hit', dc: true, hitOnly: true };
// the shots: feather darts of light (game.js PROJ.feather); air shots share one use a jump
const DART = { type: 'shot', proj: 'feather', lv: 1, life: 1.8, ac: 2, push: 0.15, cancel: { sp: STREAKS, su: true }, wind: 'dartWind', pose: 'dartFlick' };
const AIR_SHOT = { ...DART, airOnce: 'jshot', float: 0.35, landRc: 10, wind: 'dartWind', pose: 'dartFlick', ai: ['zoning'] };
// Updraft's follow-ups (spec section 19): one per Updraft, in its window
const DRAFT = {
  uPalm: { name: 'Emerald Palm', cmd: 'j.A', only: 'follow', st: 5, ac: 6, rc: 8, dmg: 41, lv: 3, guard: 'high', reach: 0.95, yLo: -0.9, yHi: 1.3, diving: true, dive: [1.4, -6.5], landRc: 8,
    ...NOFD, wind: 'vaultTuck', pose: 'vaultPalm', by: 'armL', desc: 'A palm straight down: an overhead, fast' },
  uTalon: { name: 'Updraft Talon', cmd: 'j.B', only: 'follow', st: 5, ac: 8, rc: 6, dmg: 45, lv: 3, guard: 'high', reach: 1.2, yLo: -1.3, yHi: 0.8, diving: true, dive: [5.2, -11], landRc: 12,
    ...NOFD, wind: 'vaultTuck', pose: 'diveKick', by: 'legR', desc: 'A kick down at their feet: an overhead that can cross them up' },
  uCrash: { name: 'Spirit Crash', cmd: 'j.C', only: 'follow', st: 11, ac: 6, rc: 8, dmg: 68, lv: 4, guard: 'high', reach: 1.1, yLo: -1.0, yHi: 1.4, diving: true, dive: [0.8, -9], landRc: 22, bigCH: true,
    onCH: { gb: true, state: 'down' }, ...NOFD, wind: 'hammerUp', pose: 'hammerDown', by: 'armR', fx: 'jadeBurst', shake: 0.2, desc: 'The heavy one: an overhead; a counter hit bounces them off the floor' },
  uFeather: { name: 'Updraft Feather', cmd: 'j.E', only: 'follow', ...AIR_SHOT, ang: 40, speed: 12, st: 6, rc: 12, dmg: 18, desc: 'A dart down at an angle out of the somersault' },
};
const DRAFT_X = Object.fromEntries(Object.entries(DRAFT).map(([k, v]) => [k + 'X', { ...v, name: v.name + ' (EX)', dmg: Math.round((v.dmg || 0) * 1.2), noList: true }]));
const updraft = (name, cmd, vx, vy, extra = {}) => ({ name, cmd, type: 'move', st: 7, ac: 2, rc: 2, leap: { at: 5, vx, vy }, landRc: 10, fwin: [8, 120],
  cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'crouch', pose: 'vaultTuck', ai: ['approach', 'mixup'], ...extra });
// Jade Wings (the ultimate's install): its normals are arcs of light (area: the drawn arc is the hitbox)
const WING = { form: 'wings', area: true, fx: 'wingArc', arcCol: JADE };

export const HALCYON = {
  name: 'Halcyon', title: 'The Kingfisher Circuit', role: 'Rushdown', hue: '#3cdc96', look: 'halcyon', stance: 'halcyon',
  hp: 900, defMod: 1, atk: 90, def: 20, reach: 1.1,
  archetype: 'Momentum rushdown: darts of light, a Streak through the rival, resets that earn it back, walls to climb, shots sent back',
  strengths: 'The best movement in the game, long aerial combos, reflects projectiles, crosses up from anywhere, two installs',
  weaknesses: 'Low health, low single-hit damage, one Dash Charge on a cooldown, a reflect on a cooldown, missed Streaks are punished',
  quote: 'Stillness first. Then the strike.',
  bio: 'Rebuilt after an accident no one talks about, he spent the first year relearning how to stand still. A kingfisher waits on the branch for as long as it takes; then it is in the water and back before the ripples close. He fights the same way.',
  ai: { style: 'rush' },
  hideParts: ['wings', 'talonL', 'talonR'],                                     // shown by his installs (formStart.parts)
  intro: 'halIntro', wins: ['halBow', 'halMeditate', 'halAfterimage'],          // spec section 35 (game.js SHOW)
  winForm: { wings: 'halWings' }, finShow: { lastPlunge: 'halWings' },            // won in Jade Wings, or by its finisher
  // spec section 9: the Dash Charge (one, back after 180 frames; it keeps counting in hitstun: a cooldown, not a stock)
  resource: { name: 'Dash Charge', max: 1, start: 1, regen: 180, always: true, diamond: true, cdShow: { key: 'refl', name: 'Still Water' } },
  // spec section 17: two earned resets and three Streaks a combo; each Streak after the first scales the rest of the
  // combo and makes them fall faster; three aerial normals after a Streak earn one; a perfect reflect's reset has
  // its own cooldown (proposed values: scale, grav, prrCd)
  streak: { ss: 3, dr: 2, scale: 0.88, grav: 0.1, airN: 3, prrCd: 120 },
  noUniversal: ['airDust'],                                                      // j.E is a falling dart; 6E is his Dust (5E a dart)
  // spec section 5: walk 120%, back 110%, dash 130%, backdash 120%, air dash 125%, gravity a little lower, a fast jump;
  // double jump, super jump, wall climb and wall jump, fast fall; air acceleration "above average": airDrift 4 against
  // the engine's moderate 3 [P]
  move: { walk: 3.96, back: 2.86, dash: 'run', runV: 9.1, backdash: 'hop', bdK: 1.2, jump: 9.8, jumpX: 3.3, grav: 22, jumps: 2, airdash: 1, airBack: true, superJump: true, airDrift: 4,
    airV: 10.6, pre: 3, wall: { climb: 30, cling: 24 }, ffall: true, gait: 'prowl', step: 0.95 },
  techniques: [
    { name: 'Wall climb', cmd: 'toward the wall (air)', desc: 'He takes hold and climbs (half a second), then clings while you hold toward it (0.4 s). Up: wall jump, away from it. Any air move from there; 236B from the wall is Wall Rebound. Once a jump' },
    { name: 'Fast fall', cmd: 'j.22', desc: 'Straight down, faster. No button. Once a jump' },
    { name: 'Dash Charge', cmd: '', desc: 'The diamond under his health: one Streak. It comes back after 3 seconds, or at once when he earns a reset' },
    { name: 'Dash Reset', cmd: '', desc: 'A counter-hit Streak, three air normals after a Streak, a perfect reflect that lands, a wall break or an install: the charge is back. Two a combo (three in Jade Wings); three Streaks a combo (four)' },
    { name: 'Still Water', cmd: '214A / 214D (hold)', desc: 'Sends shots back; highs and mids from the front are turned aside. Hold to keep it up (up to a second, more recovery). The first 4 frames are perfect: a faster, harder shot back and less recovery. 2.5 s cooldown (the circle)' },
    { name: 'After Still Water', cmd: 'B / 4B', desc: 'Once it has sent something back or turned a strike aside: B Ripple Palm, 4B Phantom Exit' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Long Streak as a current of liquid (85%)
  replica: { name: 'Current Streak', src: 'streakC', cat: 'movement strike',
    move: { st: 8, ac: 16, rc: 22, dmg: 47, lv: 3, reach: 1.0, yLo: 0.5, yHi: 1.8, glide: { dx: 5.4, from: 9, to: 24 }, wallDmg: 15, onHit: { launch: [5, 4], state: 'reel' },
      pose: 'psFist', by: 'armR', ai: ['approach', 'punish'] },
    ex: { st: 7, dmg: 50, hitstun: 24 },
    desc: 'His Long Streak as a current: most of the stage in one line (47). EX: quicker (50)' },
  moves: {
    /* ---------------------------------------------------------- standing -- */
    '5A': { name: 'Cybernetic Jab', cmd: '5A', st: 4, ac: 2, rc: 8, dmg: 20, reach: 1.0, yLo: 0.9, yHi: 1.9, rapid: 2, pro: 0.85, cancel: { spHit: STREAKS }, hipsIn: 0.38, pose: 'swiftFist', by: 'armL', ai: ['poke'] },
    '5B': { name: 'Circuit Kick', cmd: '5B', st: 6, ac: 3, rc: 12, dmg: 32, reach: 1.3, yLo: 0.5, yHi: 1.3, cancel: { jc: 'hit' }, wind: 'kickWind', hipsIn: 0.54, pose: 'checkKick', by: 'legL', ai: ['poke', 'combo'] },
    cC: { name: 'Emerald Fang', cmd: 'c.5C', st: 7, ac: 4, rc: 12, dmg: 50, lv: 3, reach: 1.0, yLo: 0.7, yHi: 2.4, blockstun: 21, bigCH: true, onHit: { launch: [0.5, 5.5], state: 'lift' },
      cancel: { jc: 'contact' }, wind: 'palmWind', hipsIn: 0.6, pose: 'crushPalm', by: 'armR', fx: 'jadeHit', ai: ['combo', 'antiair'] },
    fC: { name: 'Horizon Break', cmd: 'f.5C', st: 10, ac: 4, rc: 20, dmg: 48, lv: 3, reach: 1.55, yLo: 0.8, yHi: 1.7, wind: 'straightWind', hipsIn: 0.9, pose: 'destroyer', by: 'armR', fx: 'jadeHit', ai: ['poke'] },
    dart: { name: 'Feather Dart', cmd: '5E', kind: 'command', ...DART, cancel: { sp: STREAKS, su: true }, st: 9, rc: 15, dmg: 16, speed: 12, hitstun: 12, cool: 20, coolKey: 'dart', ai: ['zoning', 'poke'],
      desc: 'A quick dart of light. 20 frames before the next (and one shot out at a time)' },
    // (prio: a dust ranks below command normals, so 6E would read as the 5E dart without it; input only)
    dust: { name: 'Descending Crescent', cmd: '6E', kind: 'dust', prio: 60, st: 20, ac: 4, rc: 22, dmg: 54, lv: 3, guard: 'high', reach: 1.2, yLo: 0.4, yHi: 2.6,
      hold: { btn: 'E', max: 26, lv2: 26 }, onCharged: { dmg: 76, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'axeUp', hipsIn: 0.66, pose: 'axeDown', by: 'legR', shake: 0.2, ai: ['mixup'],
      desc: 'His Dust: a heel down, an overhead. Hold E to charge it: it launches, and up follows them' },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Low Circuit Jab', cmd: '2A', st: 4, ac: 2, rc: 8, dmg: 18, reach: 0.95, yLo: 0.3, yHi: 1.3, rapid: 2, pro: 0.85, cancel: { spHit: STREAKS }, hipsIn: 0.57, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '2B': { name: 'Low Ascent', cmd: '2B', st: 5, ac: 3, rc: 11, dmg: 29, guard: 'low', reach: 1.15, yHi: 0.5, hipsIn: 0.52, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2C': { name: 'Rising Wing', cmd: '2C', st: 7, ac: 4, rc: 24, dmg: 48, lv: 3, reach: 1.05, yLo: 0.3, yHi: 2.9, inv: { upper: [3, 10] }, onHit: { launch: [0.6, 10.5], state: 'launch' },
      cancel: { jc: 'hit' }, wind: 'crouch', hipsIn: 0.7, pose: 'risingFist', by: 'armR', fx: 'jadeHit', ai: ['launcher', 'antiair'] },
    sweep: { name: 'Sweeping Wind', cmd: '2E', kind: 'dust', st: 10, ac: 4, rc: 24, dmg: 50, lv: 3, guard: 'low', reach: 1.6, yHi: 0.6, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: [...STREAKS, 'updraft', 'updraftEX'], su: true }, wind: 'crouch', hipsIn: 0.85, pose: 'reapSweep', by: 'legR', ai: ['ender', 'poke'] },
    '3B': { name: 'Sliding Step', cmd: '3B', st: 9, ac: 6, rc: 16, dmg: 32, guard: 'low', reach: 1.5, yHi: 0.5, lunge: 1.4, lowProfile: [3, 14], cancel: { chain: ['2C'], sp: true, su: true, hitOnly: true },
      hipsIn: 0.85, pose: 'lowPierce', by: 'legR', ai: ['approach', 'poke'] },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Skyward Intercept', cmd: '6A', st: 9, ac: 4, rc: 17, dmg: 38, lv: 2, reach: 1.0, yLo: 0.9, yHi: 2.9, inv: { upper: [4, 13] },
      onHit: { launch: [1.2, 6.5], state: 'lift' }, wind: 'crouch', hipsIn: 0.7, pose: 'ascPalm', by: 'armR', ai: ['antiair'] },
    '6B': { name: 'Cybernetic Knee', cmd: '6B', st: 12, ac: 3, rc: 14, dmg: 36, reach: 0.95, yLo: 0.6, yHi: 1.6, lunge: 0.8, cancel: { chain: ['cC', 'fC'], sp: true, su: true, jc: 'hit' },
      wind: 'crouch', hipsIn: 0.66, pose: 'kneeUp', by: 'legR', ai: ['approach'] },
    '6C': { name: 'Flashing Horizon', cmd: '6C', st: 15, ac: 4, rc: 24, dmg: 68, lv: 4, reach: 1.2, yLo: 0.7, yHi: 1.8, lunge: 1.3, wallDmg: 18, bigCH: true, chainIn: false,
      onCH: { launch: [1.5, 6.5], state: 'lift' }, cancel: { chain: false, sp: true, su: true }, wind: 'straightWind', hipsIn: 0.65, pose: 'avalanche', by: 'armR', fx: 'jadeHit', ai: ['poke'],
      desc: 'A counter hit lifts them: a Streak catches them' },
    '4B': { name: 'Retreating Talon', cmd: '4B', st: 8, ac: 3, rc: 14, dmg: 29, reach: 1.2, yLo: 0.5, yHi: 1.3, lunge: -0.5, cancel: { jc: 'hit' }, wind: 'kickWind', hipsIn: 0.54, pose: 'checkKick', by: 'legL', ai: ['poke'] },
    '4C': { name: 'Spiral Crescent', cmd: '4C', st: 12, ac: 15, rc: 22, hits: 3, dmg: 20, lv: 3, both: true, reach: 1.1, yLo: 0.4, yHi: 2.1, onHit: { launch: [1, 5], state: 'lift' }, chainIn: false,
      cancel: { chain: false, sp: true, su: true }, wind: 'crouch', hipsIn: 0.7, pose: 'cyclone', alt: 'cyclone2', by: 'legR', ai: ['combo'],
      desc: 'Spins: it hits both sides, against a cross-up' },
    '3C': { name: 'Ascending Current', cmd: '3C', st: 11, ac: 4, rc: 20, dmg: 47, lv: 3, reach: 0.95, yLo: 0.0, yHi: 1.9, lunge: 0.7, onHit: { launch: [2.4, 9], state: 'launch' },
      cancel: { sp: true, su: true, jc: 'hit' }, wind: 'crouch', hipsIn: 0.66, pose: 'kneeUp', by: 'legR', ai: ['launcher'] },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Air Jab', cmd: 'j.A', st: 4, ac: 3, rc: 8, dmg: 18, reach: 0.95, yLo: -0.3, yHi: 1.6, rapid: 2, cancel: { jc: 'hit', spHit: STREAKS }, hipsIn: 0.6, pose: 'airJab', by: 'armL' },
    jB: { name: 'Flying Crescent', cmd: 'j.B', st: 6, ac: 4, rc: 10, dmg: 29, reach: 1.3, yLo: -0.5, yHi: 1.2, cancel: { jc: 'contact', dc: true }, hipsIn: 0.6, pose: 'airRound', by: 'legR' },
    jC: { name: 'Descending Fang', cmd: 'j.C', st: 8, ac: 4, rc: 14, dmg: 45, lv: 3, reach: 1.1, yLo: -0.9, yHi: 1.3, blockstun: 18, hipsIn: 0.6, pose: 'airStraight', by: 'armR', fx: 'jadeHit' },
    j2B: { name: 'Diving Talon', cmd: 'j.2B', st: 7, ac: 8, rc: 6, dmg: 36, lv: 2, guard: 'high', reach: 1.2, yLo: -1.3, yHi: 0.8, diving: true, dive: [5.5, -12], minY: 1.0, airOnce: true, landRc: 10,
      ...NOFD, hipsIn: 0.6, pose: 'diveKick', by: 'legR', ai: ['mixup', 'approach'], desc: 'A dive kick: an overhead. Once a jump, not too low' },
    j2C: { name: 'Falling Comet', cmd: 'j.2C', st: 9, ac: 6, rc: 6, dmg: 48, lv: 3, reach: 1.0, yLo: -1.2, yHi: 0.8, diving: true, dive: [0.8, -11], airOnce: true, landRc: 16,
      onHit: { gb: true, state: 'down' }, ...NOFD, wind: 'hammerUp', hipsIn: 0.6, pose: 'hammerDown', by: 'armR', fx: 'jadeBurst', ai: ['ender'],
      desc: 'Down hard: in an air combo they bounce off the floor. Once a jump' },
    j6C: { name: 'Aerial Horizon', cmd: 'j.6C', st: 9, ac: 4, rc: 14, dmg: 48, lv: 3, reach: 1.3, yLo: -0.5, yHi: 1.3, wallDmg: 16, onHit: { launch: [5, 3], state: 'reel' }, onCH: { launch: [6, 3], wb: true, state: 'reel' },
      // "wall bounce on qualifying counter hit" (section 13), and the corner routes (sections 28-29) bounce it mid-combo:
      // a counter hit anywhere, or a combo hit with them within 2 m of the wall it sends them to [A]
      onWall: { wb: true, within: 2 },
      hipsIn: 0.6, pose: 'airRound', by: 'legR', fx: 'jadeHit', ai: ['ender'], desc: 'Knocks them away; a counter hit, or a combo hit in the corner, bounces them off the wall' },
    jE: { name: 'Falling Feather', cmd: 'j.E', kind: 'command', ...DART, airMax: 2, ang: 35, speed: 12, st: 8, rc: 12, dmg: 14, float: 0.5, airHop: 1.0, landRc: 6, ai: ['zoning'],
      desc: 'A dart down at an angle' },

    /* ------------------------------------------------------------ throws -- */
    // (range: the spec's "throw range slightly below average", section 5; 0.88 m against the standard 0.95 [P])
    throw: { name: 'Flowing Current', cmd: ['B+C', '6B+C'], kind: 'throw', range: 0.88, st: 2, ac: 2, rc: 25, dmg: 72, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5.5, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Reversal of Fortune', cmd: '4B+C', kind: 'throw', range: 0.88, st: 2, ac: 2, rc: 25, dmg: 72, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Stooping Catch', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 68, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'hard', launch: [1.5, -9] } },

    /* ------------------------------------------------- shots (spec 15) -- */
    darts: { name: 'Feather Darts', cmd: '236A', ...DART, n: 3, gap: 0.1, speed: 10, st: 12, rc: 26, dmg: 14, ai: ['zoning'], desc: 'Three darts, one after another, straight ahead' },
    fan: { name: 'Feather Fan', cmd: '236B', ...DART, n: 3, gap: 0, angs: [-18, 0, 18], speed: 12, life: 0.55, st: 10, rc: 24, dmg: 17, ai: ['zoning', 'antiair'],
      desc: 'Three darts at once: up, straight and down. Short range' },
    lance: { name: 'Quill Lance', cmd: '236C', ...DART, proj: 'lance', speed: 9, st: 18, rc: 30, dmg: 50, lv: 3, dur: 2, hitstun: 30, bigCH: true, onCH: { launch: [3, 5], state: 'reel' },
      hold: { btn: 'C', max: 40, col: JADE, lv: [{ at: 30, name: 'Full charge', set: { dmg: 64, dur: 3, size: 1.5, wallDmg: 20, multi: { hits: 2, gap: 6, stick: 3 }, onHit: { kd: 'hard', launch: [4, 4.5], state: 'reel' } } }] },
      ai: ['zoning'], desc: 'One heavy quill of light, tougher than other shots. Hold C: bigger, two hits, knocks down' },
    jDarts: { name: 'Air Feather Darts', cmd: 'j.236A', ...AIR_SHOT, n: 3, gap: 0.1, ang: 30, speed: 11, st: 9, rc: 14, dmg: 13, desc: 'Three darts down at an angle; his fall slows' },
    jFan: { name: 'Air Feather Fan', cmd: 'j.236B', ...AIR_SHOT, n: 3, gap: 0, angs: [20, 38, 56], speed: 12, life: 0.6, st: 8, rc: 14, dmg: 15, desc: 'Three darts down at once, wide' },
    jLance: { name: 'Air Quill Lance', cmd: 'j.236C', ...AIR_SHOT, proj: 'lance', ang: 32, speed: 10, st: 14, rc: 16, dmg: 52, lv: 3, dur: 2, hitstun: 28, landRc: 16, float: 0.15,
      desc: 'A heavy quill down at an angle; he hangs a moment. A long landing' },

    /* --------------------------------------------- Streaks (spec 16-17) -- */
    streakA: streak('Horizontal Streak', '623A', { st: 6, ac: 10, rc: 16, dmg: 45, glide: { dx: 3.6, from: 7, to: 16 }, hitstun: 22, cancel: GROUND_AFTER,
      desc: 'Straight through them and out the other side' }),
    streakB: streak('Rising Streak', '623B', { st: 6, ac: 10, rc: 14, dmg: 42, glide: { dx: 2.2, dy: 2.6, from: 7, to: 16, vyEnd: 2 }, endAir: 'hit', onHit: { launch: [1, 9.5], state: 'launch' },
      cancel: AIR_AFTER, pose: 'streakRise', ai: ['launcher', 'antiair'], desc: 'Up and forward: launches them, and he is in the air with them' }),
    streakC: streak('Long Streak', '623C', { st: 8, ac: 16, rc: 22, dmg: 55, glide: { dx: 5.4, dy: 0.5, from: 9, to: 24 }, wallDmg: 18, onHit: { launch: [5, 4], state: 'reel' }, cancel: { ...GROUND_AFTER, chain: false },
      desc: 'Most of the stage in one line: carries them to the corner. A long recovery' }),
    jStreakA: streak('Air Streak', 'j.623A', { freshAir: true, st: 5, ac: 10, rc: 14, dmg: 42, glide: { dx: 3.4, dy: 0, from: 6, to: 15 }, landRc: 12, endAir: 'hit', cancel: AIR_AFTER }),
    jStreakB: streak('Rising Air Streak', 'j.623B', { freshAir: true, st: 5, ac: 10, rc: 14, dmg: 40, glide: { dx: 2.0, dy: 2.4, from: 6, to: 15, vyEnd: 1.5 }, landRc: 12, endAir: 'hit', onHit: { launch: [1, 8], state: 'launch' },
      cancel: AIR_AFTER, pose: 'streakRise' }),
    jStreakC: streak('Diving Streak', 'j.623C', { freshAir: true, st: 5, ac: 10, rc: 10, dmg: 45, glide: { dx: 3.0, dy: -3.2, from: 6, to: 15 }, landRc: 16, onHit: { gb: true, state: 'down' },
      cancel: GROUND_AFTER, pose: 'streakDive', desc: 'Down at an angle: it reaches them on the ground, and bounces them off it in a combo' }),

    /* --------------------------------------------- Still Water (spec 18) -- */
    stillWater: { name: 'Still Water', cmd: ['214D', '214A'], type: 'reflect', st: 3, ac: 30, rc: 22, holdAc: { max: 60, rcK: 0.5 }, perfect: 4, rcOk: 12, rcPerfect: 6, perfMul: 1.5, perfV: 1.3,
      cool: 150, coolKey: 'refl', parry: 'negate', reflCol: JADE, reach: 1.4, follow: ['ripple', 'phantomExit'], fneed: 'refl', cancel: { chain: false, sp: false, su: false },
      ...NOFD, wind: 'stillWater', pose: 'stillWater', fx: 'stillWater', ai: ['reflect'],
      desc: 'A still stance: shots from the front go back (they are his now); highs and mids from the front are turned aside. Hold to keep it up, up to a second (more recovery). Not throws, lows or supers. 2.5 s cooldown' },
    ripple: { name: 'Ripple Palm', cmd: 'B', only: 'follow', st: 6, ac: 3, rc: 14, dmg: 41, lv: 3, reach: 1.0, yLo: 0.8, yHi: 1.7, lunge: 1.3, cancel: { chain: ['5A', '2A', '5B', 'cC'], sp: STREAKS, su: true },
      wind: 'palmWind', pose: 'mirrorLake', by: 'armL', fx: 'jadeHit', desc: 'After Still Water worked: an advancing palm' },
    phantomExit: { name: 'Phantom Exit', cmd: '4B', only: 'follow', type: 'move', st: 1, ac: 10, rc: 10, glide: { dx: -2.4, from: 1, to: 10 }, fx: 'halEcho', ...NOFD, cancel: { chain: false, sp: false, su: false },
      wind: 'leanBack', pose: 'leanBack', desc: 'After Still Water worked: away, leaving an afterimage' },

    /* -------------------------------------- more specials (spec 19) -- */
    updraft: updraft('Updraft', '214B', 4.0, 8.8, { follow: Object.keys(DRAFT), desc: 'A somersault forward, over lows and over them. A: palm, B: talon, C: crash (overheads), E: a dart. Nothing: he lands' }),
    ...DRAFT,
    crescent: { name: 'Spiritual Crescent', cmd: '214C', st: 10, ac: 15, rc: 26, hits: 3, dmg: 30, lv: 3, both: true, reach: 1.3, yLo: 0.2, yHi: 2.6, area: true, wallDmg: 14,
      onHit: { kd: 'hard', launch: [3, 6], state: 'reel' }, cancel: { su: true }, ...NOFD, wind: 'crouch', pose: 'cyclone', alt: 'cyclone2', fx: 'crescentRing', ai: ['ender'],
      desc: 'A ring of light round him, three hits, both sides: a knockdown' },
    phantomStep: { name: 'Phantom Step', cmd: '22A', type: 'move', st: 2, ac: 12, rc: 10, glide: { dx: -1.4, from: 2, to: 10 }, inv: { upper: [2, 12] }, cool: 20, coolKey: 'pstep', fx: 'halEcho',
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'leanBack', pose: 'leanBack', ai: ['evade'],
      desc: 'A short step back, an afterimage where he stood; high attacks miss him (lows don’t). Not twice in a row' },
    wallRebound: { name: 'Wall Rebound', cmd: 'j.236B', wallOnly: true, prio: 60, st: 4, ac: 14, rc: 12, dmg: 45, lv: 3, guard: 'high', glide: { dx: 4.2, dy: -2.6, from: 4, to: 17 }, reach: 0.9, yLo: -0.6, yHi: 1.6,
      landRc: 10, trailCol: TRAIL, area: true, fx: 'streak', ...NOFD, wind: 'wallCling', pose: 'streakDive', ai: ['approach'],
      desc: 'From the wall only: off it at them in a line of light. An overhead. No Dash Charge' },
    meditate: { name: 'Spiritual Meditation', cmd: '22C', type: 'meditate', medK: 3, st: 6, ac: 24, rc: 12, hold: { btn: 'C', max: 18, lv2: 18 }, ...NOFD, cancel: { chain: false, sp: false, su: false },
      wind: 'meditate', pose: 'meditate', ai: ['setup'], desc: 'He sits for a moment: the Dash Charge and Still Water come back three times faster. Hold C a little longer (a second in all)' },

    /* --------------------------------------------------- EX (spec 20) -- */
    storm: { name: 'Plume Storm', cmd: '236A+C', kind: 'ex', fallback: 'darts', ...DART, n: 5, gap: 0.067, angs: [-12, 6, -6, 12, 0], speed: 12, dur: 2, st: 10, rc: 26, dmg: 16, hitstun: 20, ai: ['zoning'],
      desc: 'Five darts on spreading lines, tougher than ordinary shots' },
    jStorm: { name: 'Air Plume Storm', cmd: 'j.236A+C', kind: 'ex', fallback: 'jDarts', ...AIR_SHOT, n: 5, gap: 0.067, angs: [18, 30, 42, 54, 36], speed: 12, dur: 2, st: 8, rc: 14, dmg: 15, hitstun: 20 },
    phantom: streak('Phantom Streak', '623A+C', { kind: 'ex', fallback: 'streakA', res: null, st: 4, ac: 10, rc: 14, dmg: 55, glide: { dx: 4.2, from: 5, to: 14 }, hitstun: 26, fx: 'phantomStreak', cancel: GROUND_AFTER,
      desc: 'A faster Streak with afterimages; no Dash Charge needed (it still counts in the combo)' }),
    jPhantom: streak('Air Phantom Streak', 'j.623A+C', { kind: 'ex', fallback: 'jStreakA', res: null, st: 4, ac: 10, rc: 12, dmg: 52, glide: { dx: 4.0, dy: 0, from: 5, to: 14 }, landRc: 10, endAir: 'hit',
      fx: 'phantomStreak', cancel: AIR_AFTER }),
    mirrorLake: { name: 'Mirror Lake', cmd: '214A+C', kind: 'ex', fallback: 'stillWater', type: 'reflect', st: 2, ac: 30, rc: 28, perfect: 4, rcOk: 10, rcPerfect: 6, perfMul: 1.5, perfV: 1.3,
      cool: 150, coolKey: 'refl', coolFree: true, parry: 'counter', parryWord: 'Mirror Lake!', reflCol: JADE, reach: 1.4, dmg: 60, lv: 3, onHit: { launch: [3, 7], state: 'launch' },
      cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'stillWater', pose: 'stillWater', ctrPose: 'mirrorLake', fx: 'stillWater', ai: ['reflect', 'reversal'],
      desc: 'Comes up faster and also answers a close strike (low ones too) with a palm of light. Sends shots back. Starts Still Water’s cooldown (usable while it runs)' },
    updraftEX: updraft('Emerald Updraft', '421A+C', 5.4, 9.2, { kind: 'ex', fallback: 'updraft', st: 5, leap: { at: 3, vx: 5.4, vy: 9.2 }, inv: { proj: [1, 14] },
      follow: Object.keys(DRAFT_X), desc: 'Faster and further; shots pass through him at first; the follow-ups hit harder' }),
    ...DRAFT_X,
    wheel: { name: 'Wheeling Crescent', cmd: '41236A+C', kind: 'ex', fallback: 'crescent', st: 8, ac: 20, rc: 28, hits: 4, dmg: 30, lv: 4, both: true, reach: 1.45, yLo: 0.2, yHi: 2.8, area: true, wallDmg: 22,
      onHit: { launch: [6, 4], wb: true, state: 'reel' }, cancel: { su: true }, ...NOFD, wind: 'crouch', pose: 'cyclone', alt: 'cyclone2', fx: 'crescentRing', ai: ['ender', 'combo'],
      desc: 'A wider ring, four hits: off the wall they come' },
    overclock: { name: 'Overclock', cmd: '22A+C', kind: 'ex', type: 'refill', refill: { res: 1, cut: { refl: 0.5 } }, st: 6, ac: 2, rc: 18, ...NOFD, cancel: { chain: false, sp: false, su: false },
      wind: 'meditate', pose: 'jadeRise', ai: ['setup'], desc: 'The Dash Charge back at once, and Still Water’s cooldown halved. Refused when there is nothing to give back' },

    /* -------------------------------------------- Overdrives (spec 21) -- */
    stars: { name: 'Thousand Emerald Stars', cmd: '236236A', kind: 'super', ...DART, n: 12, gap: 0.05, hitstop: 4, angs: [0, -4, 4, -8, 8, 0, -4, 4, -8, 8, -2, 0], speed: 15, life: 1.4, dur: 3, st: 10, rc: 34, dmg: 25, lv: 4,
      scaleOnce: true, wallDmg: 6, cancel: { su: false }, fx: 'starRing', ai: ['ender'], desc: 'A ring of light behind him empties at them: twelve darts across the whole stage' },
    execution: { name: 'Phantom Execution', cmd: '236236B', kind: 'super', st: 8, ac: 12, rc: 30, dmg: 40, lv: 4, reach: 0.9, both: true, yLo: 0.1, yHi: 1.9, area: true, glide: { dx: 3.4, from: 8, to: 19 },
      trailCol: TRAIL, fx: 'streak', noRC: true, scene: 'execution', sceneDmg: 280, sceneRes: { gain: 1 }, sceneRc: 18, sceneEndPose: 'halcyon', scaleOnce: true, wallDmg: 30,
      sceneOnHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'crouch', pose: 'streakDash', ai: ['ender'],
      desc: 'A Streak; if it lands, he is everywhere at once, then one blow from above. The Dash Charge back at the end' },
    transcend: { name: 'Spiritual Transcendence', cmd: '214214A', kind: 'super', type: 'form', st: 8, ac: 2, rc: 16, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'trans', name: 'Spiritual Transcendence', dur: 480, spd: 1.15, cdRate: 1.6, resRate: 1.6, reset: true, col: JADE, echo: true, parts: ['talonL', 'talonR'] },
      wind: 'meditate', pose: 'jadeRise', ai: ['setup'], desc: '8 seconds: faster on his feet and in the air, the Dash Charge and Still Water come back faster, afterimages. The charge back at once. Not with Jade Wings' },
    wings: { name: 'Jade Wings', cmd: '214214C', kind: 'super', ultimate: true, type: 'form', st: 10, ac: 2, rc: 18, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'wings', name: 'Jade Wings', dur: 420, spd: 1.1, cdRate: 1.3, resRate: 1.4, reset: true, col: JADE, parts: ['wings', 'talonL', 'talonR'], noProj: true, noProjWhy: 'Wings out', endWord: 'Wings fold',
        streak: { ss: 4, dr: 3 }, streakDmg: 1.2, off: ['5A', '5B', 'cC', 'fC', '2A', '2B', '2C', 'dart', '6C', 'jB', 'jC', 'j2C'] },
      wind: 'meditate', pose: 'jadeRise', fx: 'wingsOpen', ai: ['setup'],
      desc: 'Full Tension. 7 seconds: wings and talons of light. His normals become wide arcs, the darts are put away, Streaks hit harder (four a combo, three resets). The charge back at once' },

    /* ---------------------------------------- Jade Wings' table (spec 23) -- */
    w5A: { name: 'Emerald Flash', cmd: '5A', ...WING, st: 4, ac: 3, rc: 9, dmg: 26, reach: 1.45, yLo: 0.8, yHi: 1.9, rapid: 2, pro: 0.85, cancel: { spHit: STREAKS }, pose: 'swiftFist', ai: ['poke'] },
    w5B: { name: 'Wing Horizon', cmd: '5B', ...WING, st: 7, ac: 4, rc: 14, dmg: 45, reach: 1.9, yLo: 0.4, yHi: 1.6, hitstun: 22, cancel: { jc: 'hit' }, wind: 'kickWind', pose: 'roundhouse', ai: ['poke', 'combo'] },
    w5C: { name: 'Heavenly Rend', cmd: '5C', ...WING, st: 11, ac: 5, rc: 26, dmg: 75, lv: 4, reach: 2.0, yLo: 0.3, yHi: 2.8, wallDmg: 24, bigCH: true, onHit: { launch: [1.5, 8.5], state: 'launch' },
      wind: 'hammerUp', pose: 'hammerDown', shake: 0.2, ai: ['combo', 'poke'] },
    w2A: { name: 'Low Flash', cmd: '2A', ...WING, st: 5, ac: 3, rc: 9, dmg: 24, reach: 1.4, yLo: 0.2, yHi: 1.3, rapid: 2, pro: 0.85, cancel: { spHit: STREAKS }, pose: 'crouchJab', ai: ['poke'] },
    w2B: { name: 'Earth Divider', cmd: '2B', ...WING, st: 6, ac: 4, rc: 13, dmg: 38, guard: 'low', reach: 2.0, yHi: 0.5, cancel: { chain: ['w2C', 'w5C'] }, pose: 'reapSweep', ai: ['poke'] },
    w2C: { name: 'Ascending Wing', cmd: '2C', ...WING, st: 8, ac: 5, rc: 24, dmg: 60, lv: 3, reach: 1.4, yLo: 0.2, yHi: 3.2, onHit: { launch: [0.6, 11], state: 'launch' }, cancel: { jc: 'hit' },
      wind: 'crouch', pose: 'risingFist', ai: ['launcher', 'antiair'] },
    w5E: { name: 'Spirit Wave', cmd: '5E', kind: 'command', form: 'wings', type: 'shot', proj: 'jadeWave', st: 10, ac: 2, rc: 18, dmg: 35, lv: 2, speed: 12, life: 0.4, size: 1.4, cool: 40, coolKey: 'wave',
      cancel: { sp: STREAKS, su: true }, wind: 'dartWind', pose: 'dartFlick', ai: ['poke'], desc: 'A short wave of light along the floor. Not again for 40 frames' },
    w6C: { name: 'Diving Advance', cmd: '6C', ...WING, st: 12, ac: 5, rc: 24, dmg: 70, lv: 4, reach: 1.6, yLo: 0.6, yHi: 1.9, lunge: 2.2, wallDmg: 22, bigCH: true,   // chains from 5B: spec route (section 30, Jade Wings reset)
      onHit: { launch: [4, 4], state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'straightWind', pose: 'avalanche', ai: ['approach'] },
    wjB: { name: 'Sky Crescent', cmd: 'j.B', ...WING, st: 6, ac: 4, rc: 10, dmg: 40, reach: 1.8, yLo: -0.5, yHi: 1.4, cancel: { jc: 'hit', dc: true }, pose: 'airRound' },
    wjC: { name: 'Heaven’s Descent', cmd: 'j.C', ...WING, st: 9, ac: 5, rc: 14, dmg: 60, lv: 3, reach: 1.6, yLo: -1.2, yHi: 1.4, blockstun: 20, onCH: { gb: true, state: 'down' }, pose: 'airStraight' },
    wj2C: { name: 'Kingfisher Plunge', cmd: 'j.2C', ...WING, st: 9, ac: 8, rc: 6, dmg: 70, lv: 4, reach: 1.4, yLo: -1.4, yHi: 0.8, diving: true, dive: [0.8, -13], airOnce: 'j2C', landRc: 20,
      onHit: { gb: true, state: 'down' }, ...NOFD, wind: 'hammerUp', pose: 'hammerDown', fx: 'plungeArc', shake: 0.25, ai: ['ender'],
      desc: 'Down inside a kingfisher of light: they bounce off the floor' },
    lastPlunge: { name: 'The Last Plunge', cmd: '236236C', kind: 'super', form: 'wings', formEnd: true, formScale: [0.625, 1], cost: 0, flash: true, st: 8, ac: 12, rc: 34, dmg: 40, lv: 4,
      reach: 0.9, both: true, yLo: 0.1, yHi: 1.9, area: true, glide: { dx: 3.4, from: 8, to: 19 }, trailCol: TRAIL, fx: 'streak', noRC: true, scene: 'lastPlunge', sceneDmg: 280, sceneRc: 20,
      sceneEndPose: 'halcyon', scaleOnce: true, wallDmg: 60, sceneOnHit: { kd: 'hard', state: 'down' }, finWin: true, ...NOFD, wind: 'crouch', pose: 'streakDash', ai: ['ender'],
      desc: 'In Jade Wings only: spends all of it. A Streak; if it lands, the kingfisher of light passes through them again and again, then one blow. More time left, more damage. The wings fold even if it misses' },
  },
  chase: [{ on: 'reel', name: 'Passing Streak', mult: 0.66, hits: 1, to: 'down', move: 'streakChase' }],
  assist: { name: 'Feather Darts', type: 'shot', proj: 'feather', dmg: 0.35, speed: 11, pose: 'dartFlick', wind: 'dartWind', desc: 'Three darts of light.' },
};
