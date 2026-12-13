/* ============================================================================
   elegy.js -- Elegy, the Night Gardener: the owner's ninth fighter (spec
   CRIMSON_REVENANT; an original character: the name, the look and the move
   names marked below are ours, the gameplay is the spec's). A mid-range setplay
   fighter with enormous reach: crimson crescents bloom from the tip of a closed
   lace parasol; lanterns of crimson fire leave lantern moths where they end; a
   night owl carries Blight to the rival (the next hit or block sets off a
   delayed burst); Elegy steps through the dark to the moths; sigils open roots
   under the rival or claws over them. docs/characters/elegy.md walks every
   decision. They/them.

   Frames at 60 FPS (engine.js). The spec gives health 100% (1000), walk 95%,
   back walk 100%, dash 95%, air dash 95%, gravity slightly below average, the
   Blight's 360 frames and 8-12 frame delay, a moth's 420 frames, the charge
   levels at 20 and 40 frames, the garden's 40-frame delay and 180-frame life,
   the install's 480 frames and several start-ups (5A 5, 5B 7, c.C 8, f.C 11-13,
   2A 5, 2B 6); everything else not marked as the spec's is an untuned starting
   value (no balance changes until the owner's group has played the roster).

   Data keys this fighter uses (game.js "the night gardener"):
     blight, blightApply, blightLast, blight: false, blightScene   the Blight status and its burst
     anchors, anchor, travel           lantern moths where a Night Lantern ends (one; two in the install)
     beasts path 'anchor', 'owl'       the moths; Silent Wing's owl (owlStraight, pair)
     tapHold                           214[A] (straight) and 214[B] (False Passage): held at frame 8
     type 'tele'                       Moth Passage (to a moth, or a feint in place)
     at: 'anchor' / 'sigil', impFx     Moth's Pulse, Midnight Bloom; Root and Crown Sigil
     field, grp, place, show           the Garden of Thorns (a projectile only while it grows; one at a time)
     twi                               a move's version in Eternal Twilight (formStart kind 'twilight')
     sceneClear 'ents'                 the ultimate clears Elegy's moths and gardens
   ========================================================================== */

const CRIM = 0xc0204a, VIO = 0x8a3ad0, PALE = 0xffd0a0, INK = 0x1a0a14;
const NOFD = { fd: { onBlock: null, onHit: null } };
// a projectile special: supers on contact, nothing else
const SP_C = { chain: false, sp: false, su: true };
// Night Lantern (spec S01, Grave Reaper; renamed): a lantern of crimson fire from the parasol's tip. Where it ends (its
// travel run out, a hit, a block, the floor, a wall) a lantern moth appears. A, B and C fly level, up a little and up
// steeply; held (charge levels at 20 and 40 frames, the spec's; it lets go at 40) it is bigger, sturdier, stronger, with
// more hitstun, and goes further. A clash, a creature or a reflect leaves no moth
const LAN = { type: 'shot', proj: 'lantern', speed: 11, life: 1.6, oyAt: 1.2, lv: 2, anchor: true, cancel: SP_C, wind: 'elCastWind', pose: 'elCast',
  ai: ['zoning', 'setup'] };
const LV = (k, d, t) => ({ hold: { btn: k, max: 40, col: CRIM, lv: [
  { at: 20, name: 'Lantern II', set: { size: 1.35, dur: 2, dmg: d[1], hitstun: 24, travel: t[1], xcBonus: 0 } },
  { at: 40, name: 'Lantern III', set: { size: 1.7, dur: 3, dmg: d[2], hitstun: 30, lv: 3, travel: t[2] } }] } });
// Silent Wing (spec S03, Unholy Diver; renamed): a night owl out of a swirl of feathers. It flies to Elegy's newest moth (and
// uses it up), or straight ahead when there is none or 214[A] is held (held at frame 8 of 16 [P]); its hit or block
// puts Blight on them (it never sets it off)
const OWL = { type: 'summon', beast: 'owl', cancel: SP_C, ...NOFD, wind: 'elRaise', pose: 'elGesture', ai: ['setup', 'zoning'] };
// Moth Passage (spec S04, Possession; renamed): Elegy comes apart into feathers and petals and is gone for 10 frames, then
// steps out of the dark where their newest moth was (using it up), on the floor or in the air under a high one. Held
// (214[B], held at frame 8) or with no moth: False Passage, Elegy comes back where they were
// (arriving in the air, Elegy drifts down slowly through the recovery (rcFloat 0.2 [P]), so a designated air follow-up can
// still reach a rival below: the spec's "Possession > j.2C", setup 02)
const PASS = { kind: 'special', type: 'tele', endAir: 'always', rcFloat: 0.2, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'elVanish', pose: 'elVanish', ai: ['approach', 'retreat'],
  tapHold: { at: 8, set: { feint: true, name: 'False Passage', rc: 14 }, name: 'False Passage' } };
// the sigils (spec S05/S06, Arbiter Sign; renamed): a sigil opens where they stood when it was made (kept 1.2-6.5 m from
// Elegy [P]); Root Sigil bursts up from the floor (a low), Crown Sigil comes down over them (an overhead, slower)
const SIG = { kind: 'special', type: 'impact', at: 'sigil', cancel: SP_C, ...NOFD, impCol: [CRIM, PALE, VIO] };
// Scarlet Dance's follow-ups (spec S10): one, in its window
const DANCE = { kind: 'special', only: 'follow', cancel: { chain: false, sp: false, su: true } };

export const ELEGY = {
  name: 'Elegy', title: 'The Night Gardener', role: 'Setplay', hue: '#c0204a', look: 'elegy', stance: 'elegy',
  hp: 1000, defMod: 1, atk: 100, def: 50, reach: 1.25,
  archetype: 'Mid-range setplay with enormous reach: crimson crescents, lanterns that leave moths to step to, an owl that Blights, sigils high and low',
  strengths: 'The longest normals in the game, strong anti-airs, a status that turns any poke into a combo, teleports, high and low sigils at range',
  weaknesses: 'Slow to start up close, long recoveries on the big crescents, many things to set up before the best damage, weak defence without meter',
  quote: 'Every garden needs someone who tends it at night.',
  intro: 'elegyIntro', wins: ['elegyTea', 'elegyOwl', 'elegyRoses', 'elegyBench'], finShow: { ult: 'elegyRequiem' },   // spec section 40 (game.js SHOW)
  bio: 'They keep a garden no one else can find, tended by lantern moths and a patient old owl. What grows there blooms only by night, and only once.',
  ai: { style: 'zone' },
  size: { h: 1.05, w: 0.9 },
  // spec 13: Blight (Stain State; renamed): 360 frames; the burst 8 (light), 10 (medium, special), 12 (heavy) frames after
  // the hit or block that sets it off (the spec's 8-12, by attack category)
  blight: { dur: 360, burst: 'blBurst', delay: { light: 8, medium: 10, heavy: 12, special: 10 } },
  // spec 14: lantern moths (familiars; renamed): one (two in Eternal Twilight), 420 frames; an Overdrive lantern's 600 [P].
  // One higher than 1.6 m puts Elegy in the air when they step to it, 1.1 m under it [P]
  anchors: { beast: 'moth', model2: 'mothV', max: 1, life: 420, exLife: 600, yMin: 0.7, yMax: 3.6, airY: 1.6, body: 1.1 },
  hideParts: ['twiWings'],
  // spec 9 and 12: walk 95% (3.14), back walk 100% (2.6), dash 95% (6.65 / 11.4), backdash 100%, air dash 95% (8.08),
  // gravity a little below average, moderate air control; double jump, air dash, super jump, a fast fall (j.22, once a
  // jump), no wall jump. An upright, unhurried glide of a walk (gait 'glide'), long steps
  move: { walk: 3.14, back: 2.6, dash: 'run', runV: 6.65, dashV: 11.4, backdash: 'hop', bdK: 1, jump: 9.5, jumpX: 3.0, grav: 22.5, jumps: 2, airdash: 1,
    airBack: true, superJump: true, airV: 8.08, airDrift: 3, ffall: true, gait: 'glide', step: 0.78 },
  guardPose: 'elGuard',
  techniques: [
    { name: 'Blight', cmd: '214A', desc: 'Silent Wing’s owl puts Blight on them, hit or blocked (6 s). Elegy’s next hit or block sets it off: 8-12 frames later a crimson burst hits them where they are (a mid). On hit it lifts the rival, and Elegy can dash or jump out of what they were doing; on block it’s more blockstun. One burst a Blight; it never sets itself off' },
    { name: 'Lantern moths', cmd: '236A/B/C', desc: 'Where a Night Lantern ends (its travel, a hit, a block, the floor or a wall), a moth: one at a time (two in Eternal Twilight), 7 s. A clash or a reflect leaves none. Owls fly to it, Moth Passage steps to it, 6E pulses there, 22E blooms there, 4E calls it back' },
    { name: 'Moth Passage', cmd: '214B', desc: 'Gone in feathers, out of the dark at the newest moth (which is used up): in the air under a high one. Hold B (or no moth): False Passage, back where Elegy was. In Eternal Twilight, forward after B picks the farther moth, back the nearer' },
    { name: 'Sigils', cmd: '214C / 214E', desc: 'Where they stood: roots burst up (a low) or claws come down (an overhead, slower). Each is a projectile under the rule' },
    { name: 'Charge', cmd: '236[A/B/C]', desc: 'Hold to grow a lantern: level 2 at 20 frames, 3 at 40 (it goes then). Bigger, sturdier, stronger, more hitstun, further' },
    { name: 'Fast fall', cmd: 'j.22', desc: 'Straight down, once a jump; no hitbox' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): their Root Sigil as roots of ink (85%)
  replica: { name: 'Rewritten Root', src: 'sigC', cat: 'position attack',
    move: { type: 'impact', at: 'sigil', st: 14, ac: 2, rc: 24, dmg: 44, lv: 3, guard: 'low', sigil: { min: 1.2, max: 6.5, y: 0.45 }, r: 0.62, impSt: 16, impAc: 6,
      onHit: { kd: 'soft', launch: [0.5, 6], state: 'lift' }, impCol: [0x6a2ad0, 0xd8dce8, 0x2ad8c8], ai: ['mixup'] },
    ex: { st: 12, impSt: 13, dmg: 47 },
    desc: 'Their Root Sigil in ink: roots burst up where they stand, a low (44). EX: sooner (47)' },
  moves: {
    /* ---------------------------------------------------------- standing (15) -- */
    // (5A 5 frames, 5B 7, c.C 8, f.C 12: the spec's)
    '5A': { name: 'Courteous Touch', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 22, reach: 0.9, yLo: 0.85, yHi: 1.75, rapid: 2, hipsIn: 0.6, pose: 'swiftFist', by: 'armL', fx: 'elTouch', ai: ['poke'] },
    '5B': { name: 'Elegant Kick', cmd: '5B', st: 7, ac: 3, rc: 13, dmg: 36, hitstun: 17, reach: 1.25, yLo: 0.55, yHi: 1.4, hipsIn: 0.55, wind: 'kickWind', pose: 'checkKick', by: 'legL', ai: ['poke', 'combo'] },
    cC: { name: 'Crimson Ascension', cmd: 'c.5C', st: 8, ac: 5, rc: 17, dmg: 56, lv: 3, reach: 1.15, yLo: 0.2, yHi: 2.6, blockstun: 22, bigCH: true, onHit: { launch: [0.4, 4], state: 'lift' },
      cancel: { jc: 'hit' }, area: true, wind: 'elLowWind', pose: 'elRise', fx: 'elArcUp', ai: ['combo', 'antiair'],
      desc: 'A rising crescent from the parasol: lifts them, plus on block, an anti-jump. Jump-cancels on hit' },
    fC: { name: 'Reaper’s Reach', cmd: 'f.5C', st: 12, ac: 4, rc: 24, dmg: 54, lv: 3, reach: 2.4, yLo: 0.7, yHi: 1.6, area: true, bigCH: true, onCH: { launch: [4, 3], state: 'reel' },
      wind: 'elSweepWind', pose: 'elSweep', fx: 'elLine', ai: ['poke'], desc: 'A crescent out across half the stage: Elegy’s best poke and whiff punisher. Cancels into a lantern. Slow to recover if it misses' },
    '4C': { name: 'Crimson Harvest', cmd: '4C', st: 18, ac: 5, rc: 28, dmg: 82, lv: 4, reach: 2.6, yLo: 0.3, yHi: 1.8, area: true, hitstop: 13, wallDmg: 22, bigCH: true, chainIn: ['3B', 'cC'], hitstun: 30, push: 0.8,
      onHit: { state: 'reel' }, onAir: { launch: [1.2, 8], state: 'lift' }, onCH: { launch: [6, 4], wb: true, state: 'reel' }, wind: 'elHarvestWind', pose: 'elSweep', fx: 'elLineBig', shake: 0.18, ai: ['poke'],
      desc: 'Drawn back, then an enormous sweeping crescent: huge reach, knocks them away, wall damage. A counter hit bounces them off a wall. Very slow if it misses' },
    // Elegy's Dust (spec 5E, Blood Moon): a crescent over the reach that sweeps down (an overhead); held, Full Blood Moon launches
    dust: { name: 'Blood Moon', cmd: '5E', kind: 'dust', st: 22, ac: 4, rc: 24, dmg: 58, lv: 3, guard: 'high', reach: 1.35, yLo: 0.2, yHi: 2.5, area: true,
      hold: { btn: 'E', max: 24, lv2: 24 }, onCharged: { name: 'Full Blood Moon', dmg: 76, st: 30, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'elRaise', pose: 'elDown', fx: 'elMoon', ai: ['mixup'],
      desc: 'A crimson crescent appears over them and sweeps down: an overhead. Hold E: Full Blood Moon launches them and Elegy follows them up' },

    /* --------------------------------------------------------- crouching (16) -- */
    '2A': { name: 'Lowered Touch', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 20, reach: 0.9, yLo: 0.3, yHi: 1.2, rapid: 2, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', fx: 'elTouch', ai: ['poke'] },
    '2B': { name: 'Low Courtesy', cmd: '2B', st: 6, ac: 3, rc: 11, dmg: 28, guard: 'low', reach: 1.15, yHi: 0.5, hipsIn: 0.5, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '3B': { name: 'Low Crimson Crescent', cmd: '3B', st: 10, ac: 4, rc: 18, dmg: 40, hitstun: 22, guard: 'low', reach: 2.0, yHi: 0.55, area: true, wind: 'crouch', pose: 'elLow', fx: 'elLow',
      ai: ['poke'], desc: 'A long crescent along the floor: a low that catches them walking back. Weak to a jump' },
    '2C': { name: 'Grave Ascension', cmd: '2C', st: 10, ac: 5, rc: 24, dmg: 58, lv: 3, reach: 1.2, yLo: 0.1, yHi: 3.2, bigCH: true, onHit: { launch: [0.6, 10.5], state: 'launch' },
      cancel: { jc: 'hit' }, area: true, wind: 'crouch', pose: 'elRise', fx: 'elArcBig', ai: ['launcher', 'antiair'],
      desc: 'A huge crescent up out of the floor: Elegy’s launcher and best anti-air normal. Jump-cancels on hit; slow if it misses' },
    sweep: { name: 'Final Rest', cmd: '2E', kind: 'dust', st: 12, ac: 4, rc: 22, dmg: 52, lv: 3, guard: 'low', reach: 2.2, yHi: 0.55, area: true, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: true, su: true }, wind: 'crouch', pose: 'elLow', fx: 'elLowBig', ai: ['ender', 'poke'],
      desc: 'A broad crescent across the floor: a low and a hard knockdown. Cancels into a lantern or a garden (setplay)' },

    /* ----------------------------------------------------------- command (17) -- */
    // (Raven's Rebuke renamed)
    '6A': { name: 'Rebuking Wing', cmd: '6A', st: 9, ac: 4, rc: 18, dmg: 40, lv: 2, reach: 1.0, yLo: 0.9, yHi: 2.9, inv: { upper: [4, 13] }, area: true, onHit: { launch: [1.2, 6.5], state: 'lift' },
      wind: 'crouch', pose: 'elWing', fx: 'elWing', ai: ['antiair'], desc: 'A black wing of light over a raised arm: Elegy’s anti-air, the upper body out of reach as it rises' },
    '6B': { name: 'Elegant Advance', cmd: '6B', st: 13, ac: 3, rc: 16, dmg: 38, reach: 1.05, yLo: 0.55, yHi: 1.45, lunge: 1.0, inv: { low: [4, 12] }, hipsIn: 0.6, wind: 'kickWind', pose: 'checkKick',
      by: 'legL', ai: ['approach'], desc: 'A gliding step and a kick: closes ground, steps over lows' },
    '6C': { name: 'Reaper’s Procession', cmd: '6C', st: 16, ac: 5, rc: 26, dmg: 72, lv: 4, reach: 2.0, yLo: 0.4, yHi: 2.2, lunge: 1.2, area: true, bigCH: true, chainIn: ['fC', 'cC', '4C'], wallDmg: 18,
      onHit: { launch: [5, 3], state: 'reel' }, onCH: { launch: [7, 3.5], wb: true, state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'elSweepWind', pose: 'elDiag', fx: 'elDiag',
      shake: 0.12, ai: ['poke'], desc: 'Elegy glides in behind a huge diagonal crescent: carries them; a counter hit bounces them off a wall. A long recovery if it misses' },
    '4B': { name: 'Graceful Retreat', cmd: '4B', st: 9, ac: 3, rc: 14, dmg: 32, reach: 1.15, yLo: 0.5, yHi: 1.45, lunge: -0.7, hipsIn: 0.5, pose: 'retreatKick', by: 'legR', ai: ['poke'],
      desc: 'A kick while stepping back: room for a lantern' },
    '3C': { name: 'Crimson Uprising', cmd: '3C', st: 13, ac: 5, rc: 22, dmg: 54, lv: 3, reach: 1.7, yLo: 0.1, yHi: 2.6, area: true, onHit: { launch: [2.2, 9.5], state: 'launch' },
      cancel: { sp: true, su: true, jc: 'hit' }, wind: 'crouch', pose: 'elRise', fx: 'elArcFwd', ai: ['launcher'], desc: 'A curved crescent up out of the floor in front of Elegy: launches them forward' },
    // (6E: Familiar Command; 4E: Familiar Recall. A press with no moth is used up: "No moth", never a Dust)
    pulse: { name: 'Moth’s Pulse', cmd: '6E', kind: 'command', prio: 60, type: 'impact', at: 'anchor', anchorUse: { age: 90 }, cool: 90, coolKey: 'pulse', st: 10, ac: 2, rc: 16,
      dmg: 36, lv: 2, r: 0.6, impSt: 6, impAc: 6, hitstun: 20, onHit: { launch: [0.5, 5], state: 'lift' }, impFx: 'mothPulse', impCol: [PALE, CRIM, 0xffffff], swallow: true,
      cancel: { chain: false, sp: false, su: true }, ...NOFD, twi: { st: 6 }, wind: 'elGesture', pose: 'elGesture', ai: ['setup'],
      desc: 'The newest moth pulses where it hovers: a small hit there. Costs it 1.5 s of its life; not again for 1.5 s. Quicker in Eternal Twilight' },
    recall: { name: 'Moth Recall', cmd: '4E', kind: 'command', prio: 60, type: 'recall', need: 'recall', st: 8, ac: 2, rc: 12, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'elGesture', pose: 'elBeckon', ai: [], desc: 'Elegy’s moths come home as crimson motes. Not one an owl is flying to. Blight stays on them' },

    /* --------------------------------------------------------------- air (18) -- */
    jA: { name: 'Airborne Touch', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 21, reach: 0.95, yLo: -0.3, yHi: 1.5, rapid: 2, cancel: { jc: 'contact' }, hipsIn: 0.85, pose: 'airJab', by: 'armL' },
    jB: { name: 'Floating Kick', cmd: 'j.B', st: 7, ac: 4, rc: 12, dmg: 32, reach: 1.2, yLo: -0.5, yHi: 1.0, cancel: { jc: 'contact', dc: true }, hipsIn: 0.55, pose: 'airRound', by: 'legR' },
    jC: { name: 'Midnight Crescent', cmd: 'j.C', st: 9, ac: 5, rc: 14, dmg: 48, lv: 3, reach: 1.9, yLo: -0.4, yHi: 1.6, area: true, cancel: { jc: 'contact' }, pose: 'elAirSweep', fx: 'elLine',
      desc: 'A crescent straight out through the air: long air-to-air reach. Jump- and special-cancels' },
    j2C: { name: 'Falling Reaper', cmd: 'j.2C', st: 11, ac: 5, rc: 14, dmg: 56, lv: 3, reach: 1.4, yLo: -1.4, yHi: 0.6, area: true, blockstun: 22, pose: 'elAirDown', fx: 'elDownBig',
      ai: ['approach'], desc: 'An enormous crescent sweeps down underneath: Elegy’s jump-in, big blockstun' },
    jE: { name: 'Spiral of Thorns', cmd: 'j.E', kind: 'command', st: 10, ac: 12, rc: 16, dmg: 18, lv: 3, hits: 4, reach: 1.25, yLo: -0.9, yHi: 1.9, area: true, both: true, airOnce: 'jE',
      onHit: { launch: [1.5, 2], state: 'reel' }, lastHit: { gb: true, launch: [3, -6], state: 'down' }, cancel: { chain: false, sp: false, su: true }, pose: 'elSpin', fx: 'elSpiral', ai: ['ender'],
      desc: 'A wheel of thorned light turns round Elegy: four hits, the last bounces them off the floor. Once a jump; sets off Blight once' },
    j6C: { name: 'Scarlet Horizon', cmd: 'j.6C', st: 11, ac: 4, rc: 15, dmg: 52, lv: 3, reach: 2.1, yLo: -0.3, yHi: 1.3, area: true, wallDmg: 16, onHit: { launch: [6, 3], state: 'reel' },
      onCH: { launch: [7, 3], wb: true, state: 'reel' }, cancel: { sp: true, su: true }, pose: 'elAirSweep', fx: 'elLineBig', ai: ['ender'],
      desc: 'A long crescent across the air: knocks them away (a counter hit off a wall). Cancels into an air lantern' },

    /* ------------------------------------------------------------ throws (19) -- */
    throw: { name: 'An Elegant Farewell', cmd: ['B+C', '6B+C'], kind: 'throw', st: 2, ac: 2, rc: 24, dmg: 75, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [7, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'A Change of Perspective', cmd: '4B+C', kind: 'throw', st: 2, ac: 2, rc: 24, dmg: 75, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    // (Fallen Angel: the spec gives one name for both directions)
    airThrow: { name: 'Fallen Angel', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 72, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'hard', launch: [1.5, -10] } },

    /* -------------------------------------------- Night Lantern (20, Grave Reaper) -- */
    // (travel: where its moth appears, 4.5 m level, 3.8 m up 15°, 3.2 m up 50° [P]; the charged ones go further)
    lnA: { name: 'Night Lantern', cmd: '236A', ...LAN, st: 13, ac: 2, rc: 20, dmg: 46, travel: 4.5, ...LV('A', [46, 56, 68], [4.5, 5.6, 6.6]), twi: { rc: 14 },
      desc: 'A lantern of crimson fire, level along the stage: a moth where it ends. Hold A to grow it' },
    lnB: { name: 'Night Lantern (rising)', cmd: '236B', ...LAN, ang: -15, st: 14, ac: 2, rc: 22, dmg: 48, travel: 3.8, ...LV('B', [48, 58, 70], [3.8, 4.7, 5.6]), twi: { rc: 16 }, ai: ['zoning', 'antiair', 'setup'],
      desc: 'Up a little: catches jumps, a moth at head height and more' },
    // (in a combo, toward a wall within 2 m, it bounces them off it [P]: the spec's corner route, 4C > 236C > wall bounce. A
    // rival in the air it launches (0.8, 7.5 [P]), so Elegy can jump after them: the spec's "CH 6A > Heavy Grave Reaper >
    // Airborne Follow-Up"); near the wall the bounce wins: no launch, the engine's own wall bounce)
  lnC: { name: 'Night Lantern (ascending)', cmd: '236C', ...LAN, ang: -50, st: 16, ac: 2, rc: 26, dmg: 56, lv: 3, travel: 3.2, ...LV('C', [56, 66, 80], [3.2, 3.9, 4.6]), twi: { rc: 19 },
    onWall: { wb: true, launch: null, state: null }, onAir: { launch: [0.8, 7.5], state: 'launch' }, ai: ['antiair', 'setup'],
      desc: 'Steeply up: an anti-air, and a moth high in the air (Moth Passage to it puts Elegy in the air). A longer recovery' },
    // (aerial, spec 21: once a jump between them; holding slows the fall a little (float), up to 30 frames)
    jlnA: { name: 'Night Lantern (downward)', cmd: 'j.236A', ...LAN, airOnce: 'jLan', ang: 40, st: 12, ac: 2, rc: 14, dmg: 44, travel: 3.6, landRc: 8, float: 0.35, pose: 'elAirCast',
      hold: { btn: 'A', max: 30, col: CRIM, lv: [{ at: 20, name: 'Lantern II', set: { size: 1.35, dur: 2, dmg: 54, hitstun: 24, travel: 4.4 } }] }, desc: 'Down at an angle: a low moth, pressure on landing' },
    jlnB: { name: 'Night Lantern (air)', cmd: 'j.236B', ...LAN, airOnce: 'jLan', st: 12, ac: 2, rc: 14, dmg: 46, travel: 4.2, landRc: 8, float: 0.35, pose: 'elAirCast',
      hold: { btn: 'B', max: 30, col: CRIM, lv: [{ at: 20, name: 'Lantern II', set: { size: 1.35, dur: 2, dmg: 56, hitstun: 24, travel: 5.0 } }] }, desc: 'Level through the air: a floating moth' },
    jlnC: { name: 'Night Lantern (long)', cmd: 'j.236C', ...LAN, airOnce: 'jLan', ang: 18, st: 14, ac: 2, rc: 16, dmg: 52, lv: 3, travel: 5.4, landRc: 10, float: 0.35, pose: 'elAirCast',
      hold: { btn: 'C', max: 30, col: CRIM, lv: [{ at: 20, name: 'Lantern II', set: { size: 1.35, dur: 2, dmg: 62, hitstun: 26, travel: 6.2 } }] }, desc: 'A long shallow diagonal: a moth in an odd place' },

    /* ---------------------------------------------- Silent Wing (22, Unholy Diver) -- */
    owlA: { name: 'Silent Wing', cmd: '214A', ...OWL, st: 16, ac: 2, rc: 20, tapHold: { at: 8, set: { owlStraight: true }, name: 'Straight' },
      desc: 'An owl out of a swirl of feathers flies to Elegy’s newest moth (using it up), or straight ahead (214[A], or no moth). Hit or blocked, it puts Blight on them' },
    jOwl: { name: 'Silent Wing (air)', cmd: 'j.214A', ...OWL, airOnce: 'jOwl', st: 14, ac: 2, rc: 16, landRc: 12, tapHold: { at: 8, set: { owlStraight: true }, name: 'Straight' },
      pose: 'elAirCast', desc: 'From the air: to the moth or straight ahead. Once a jump; a real landing recovery' },

    /* ---------------------------------------------- Moth Passage (23, Possession) -- */
    pass: { name: 'Moth Passage', cmd: '214B', ...PASS, st: 14, ac: 10, rc: 18, twi: { rc: 12 },
      desc: 'Gone in feathers, out of the dark where the newest moth hovered (used up). Hold B (or no moth): False Passage, back where Elegy was. Nothing comes out of it at once' },
    jPass: { name: 'Moth Passage (air)', cmd: 'j.214B', ...PASS, airOnce: 'tele', st: 12, ac: 10, rc: 16, twi: { rc: 11 }, pose: 'elVanish',
      desc: 'From the air, to the moth: once a jump. Elegy’s air actions stay as they were' },

    /* ---------------------------------------------- the sigils (24, Arbiter Sign) -- */
    // (Root Sigil: 14 + 16 frames before it bursts [P]; Crown Sigil: slower, 18 + 22. With the Blight on them, the burst a Root
    // Sigil sets off throws them high (blPop [P]): the spec's "extended offensive conversion", Root Sigil > burst > 236C)
    sigC: { name: 'Root Sigil', cmd: '214C', ...SIG, st: 14, ac: 2, rc: 24, dmg: 52, lv: 3, guard: 'low', sigil: { min: 1.2, max: 6.5, y: 0.45 }, r: 0.62, impSt: 16, impAc: 6,
      onHit: { kd: 'soft', launch: [0.5, 6], state: 'lift' }, blPop: { launch: [0.3, 8.5], state: 'lift' }, impFx: 'rootUp', wind: 'elGesture', pose: 'elPoint', ai: ['mixup'],
      desc: 'A sigil opens on the floor where they stood; roots of crimson burst up out of it: a low (block crouching). Jump or move away' },
    sigE: { name: 'Crown Sigil', cmd: '214E', ...SIG, st: 18, ac: 2, rc: 26, dmg: 58, lv: 3, guard: 'high', sigil: { min: 1.2, max: 6.5, y: 1.45, top: true }, r: 0.78, impSt: 22, impAc: 6,
      onHit: { launch: [0.5, 3], state: 'down', kd: 'soft' }, onCH: { gb: true, state: 'down' }, impFx: 'crownDown', wind: 'elRaise', pose: 'elRaise', ai: ['mixup'],
      desc: 'A ring of light opens over where they stood; crimson claws come down out of it: an overhead (block standing). Slower than the low one; a counter hit bounces them' },

    /* ------------------------------------------- Scarlet Thorn (25, S07) -- */
    thA: { name: 'Scarlet Thorn', cmd: '623A', kind: 'special', st: 6, ac: 4, rc: 20, dmg: 50, lv: 2, reach: 1.0, yLo: 0.6, yHi: 2.5, area: true, inv: { upper: [1, 8] },
      onHit: { launch: [1.5, 7], state: 'lift' }, cancel: SP_C, wind: 'crouch', pose: 'elRise', fx: 'elThorns', ai: ['antiair', 'reversal'], desc: 'Thorns of crimson spring up close: quick, the upper body out of reach' },
    thB: { name: 'Scarlet Thorn (tall)', cmd: '623B', kind: 'special', st: 9, ac: 5, rc: 24, dmg: 58, lv: 3, reach: 1.2, yLo: 0.2, yHi: 3.2, area: true, inv: { upper: [1, 10] },
      onHit: { launch: [1, 10.5], state: 'launch' }, cancel: SP_C, wind: 'crouch', pose: 'elRise', fx: 'elThornsBig', ai: ['antiair', 'launcher'], desc: 'Taller thorns: launches them; anti-air conversions' },
    thC: { name: 'Scarlet Thorn (thicket)', cmd: '623C', kind: 'special', st: 12, ac: 9, rc: 30, dmg: 32, lv: 3, hits: 3, reach: 1.7, yLo: 0.1, yHi: 3.0, area: true, scaleOnce: true,
      onHit: { launch: [0.6, 3], state: 'lift' }, lastHit: { launch: [2, 9.5], state: 'launch' }, cancel: { chain: false, sp: false, su: false }, wind: 'crouch', pose: 'elRise', fx: 'elThornsBig',
      ai: ['antiair'], desc: 'A thicket: three rising thorns, wide, high damage. A long recovery; no super out of it' },

    /* ------------------------------------------- Garden of Thorns (25, S08) -- */
    // (a flower, thorns 40 frames later (the spec's) standing to 180 frames in all (the spec's); one hit. A projectile only
    // while it grows; one garden at a time)
    gdA: { name: 'Garden of Thorns (near)', cmd: '22A', kind: 'special', type: 'summon', beast: 'garden', place: 1.2, grp: 'garden', st: 12, ac: 2, rc: 16, cancel: SP_C, ...NOFD,
      wind: 'elGesture', pose: 'elPlant', ai: ['setup'], desc: 'A crimson flower close by: 40 frames later thorns spring up there and stand until they catch someone (3 s in all). One garden at a time' },
    gdB: { name: 'Garden of Thorns', cmd: '22B', kind: 'special', type: 'summon', beast: 'garden', place: 2.6, grp: 'garden', st: 13, ac: 2, rc: 17, cancel: SP_C, ...NOFD,
      wind: 'elGesture', pose: 'elPlant', ai: ['setup'], desc: 'Mid-screen' },
    gdC: { name: 'Garden of Thorns (far)', cmd: '22C', kind: 'special', type: 'summon', beast: 'garden', place: 4.2, grp: 'garden', st: 15, ac: 2, rc: 19, cancel: SP_C, ...NOFD,
      wind: 'elGesture', pose: 'elPlant', ai: ['setup'], desc: 'Far: cuts off their retreat' },

    /* -------------------------------------- Feathered Retreat, Scarlet Dance (25) -- */
    ret: { name: 'Feathered Retreat', cmd: '421A', kind: 'special', type: 'move', st: 3, ac: 12, rc: 14, glide: { dx: -2.0, from: 3, to: 13 }, inv: { upper: [1, 12] },
      cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'elVanish', pose: 'elGlideBack', fx: 'elFeathers', ai: ['retreat'],
      desc: 'Elegy comes apart into feathers and glides back 2 m: the upper body out of reach. A low or a throw still catches them' },
    dance: { name: 'Scarlet Dance', cmd: '421B', kind: 'special', type: 'move', st: 5, ac: 14, rc: 16, glide: { dx: 2.8, from: 5, to: 18 }, ghostW: [6, 16],
      follow: ['danceA', 'danceB', 'danceC'], fwin: [8, 26], cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'elGlideWind', pose: 'elGlide', fx: 'elRibbons', trailCol: [CRIM, VIO, INK],
      ai: ['approach'], desc: 'A gliding step forward in crimson ribbons, through them up close. A (Ribbon), B (Low Step, a low) or C (Curtain Fall, an overhead) as it goes, or nothing' },
    // (the follow-ups' names are ours: the spec gives none)
    danceA: { ...DANCE, name: 'Ribbon', cmd: 'A', st: 6, ac: 3, rc: 16, dmg: 40, lv: 2, reach: 1.6, yLo: 0.6, yHi: 1.6, area: true, pose: 'elSweep', fx: 'elLine', ai: ['combo'],
      desc: 'A quick crescent out of the Dance' },
    danceB: { ...DANCE, name: 'Low Step', cmd: 'B', st: 8, ac: 3, rc: 18, dmg: 42, guard: 'low', reach: 1.2, yHi: 0.5, lunge: 0.6, hipsIn: 0.6, pose: 'shinKick', by: 'legL', ai: ['mixup'],
      desc: 'An advancing low kick out of the Dance' },
    danceC: { ...DANCE, name: 'Curtain Fall', cmd: 'C', st: 16, ac: 4, rc: 22, dmg: 62, lv: 3, guard: 'high', reach: 1.4, yLo: 0.2, yHi: 2.5, area: true, onHit: { kd: 'soft', launch: [2, 5], state: 'lift' },
      pose: 'elDown', fx: 'elDown', ai: ['mixup'], desc: 'A crescent brought down out of the Dance: an overhead, slow and committed' },

    /* ---------------------------------------- Crimson Funeral, Midnight Bloom (25) -- */
    fun: { name: 'Crimson Funeral', cmd: '41236C', kind: 'special', type: 'shot', proj: 'crescent', size: 1, speed: 12, life: 0.7, oyAt: 1.0, hitY: 0.7, st: 22, ac: 4, rc: 32, dmg: 96, lv: 4, dur: 3,
      wallDmg: 24, onHit: { launch: [6.5, 3.5], state: 'reel' }, onCH: { launch: [7, 4], wb: true, state: 'reel' }, bigCH: true, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'elHarvestWind', pose: 'elSweep', shake: 0.15, ai: ['punish', 'ender'],
      desc: 'An enormous curved wave of crimson rolls out across the stage: big damage, carries them to the wall. Slow to start, a long recovery' },
    bloom: { name: 'Midnight Bloom', cmd: '22E', kind: 'special', prio: 60, type: 'impact', at: 'anchor', anchorUse: 'consume', st: 10, ac: 2, rc: 14, dmg: 58, lv: 3, r: 0.95, impSt: 14, impAc: 6,
      onHit: { launch: [1, 7.5], state: 'lift' }, impFx: 'bloom', impCol: [CRIM, 0xff6a8a, PALE], swallow: true, cancel: SP_C, ...NOFD, wind: 'elGesture', pose: 'elGesture', ai: ['setup'],
      desc: 'The newest moth opens into a crimson flower and bursts: a hit round it, a moment later. Uses the moth up' },

    /* ------------------------------------------------------- EX (26, 25 %) -- */
    // (its hits hold a rival in the air at about its height (onAir.float [P]), so all three land: the spec's EX route)
    lnEX: { name: 'Overdrive Night Lantern', cmd: '236A+C', kind: 'ex', fallback: 'lnA', ...LAN, size: 1.8, st: 10, ac: 2, rc: 20, dmg: 34, lv: 3, dur: 4, multi: { hits: 3, gap: 5, stick: 3 },
      hitstun: 26, travel: 5.5, anchor: { ex: true }, scaleOnce: true, onAir: { float: 1.2 }, lastHit: { launch: [1.5, 6.5], state: 'lift' },
    desc: 'A great lantern, quicker: three hits, very sturdy; its moth lasts 10 s' },
    lnEXj: { name: 'Overdrive Night Lantern (air)', cmd: 'j.236A+C', kind: 'ex', fallback: 'jlnB', ...LAN, airOnce: 'jLan', ang: 25, size: 1.8, st: 10, ac: 2, rc: 14, dmg: 34, lv: 3, dur: 4,
      multi: { hits: 3, gap: 5, stick: 3 }, hitstun: 26, travel: 5, landRc: 8, anchor: { ex: true }, scaleOnce: true, onAir: { float: 1.2 }, pose: 'elAirCast', desc: 'From the air, down at an angle' },
    owlEX: { name: 'Overdrive Silent Wing', cmd: '214A+C', kind: 'ex', fallback: 'owlA', ...OWL, beast: 'owlEx', pair: { gap: 12 }, st: 13, ac: 2, rc: 20,
      desc: 'Two owls, one after the other: the first straight ahead, the second to the newest moth. Their Blight lasts 8 s' },
    passEX: { name: 'Overdrive Passage', cmd: '214B+E', fallback: 'pass', ...PASS, kind: 'ex', tapHold: null, st: 6, ac: 8, rc: 10, inv: 13, fx: 'elEcho',
      desc: 'Quicker, untouchable from the start until Elegy appears, less recovery; an afterimage stays behind' },
    sigEX: { name: 'Overdrive Sigil', cmd: '214C+E', fallback: 'sigC', ...SIG, kind: 'ex', st: 14, ac: 2, rc: 26, dmg: 30, lv: 3, sigil: { min: 1.2, max: 6.5, y: 1.0 }, r: 1.15, impSt: 14, impAc: 22,
      hits: 4, gap: 5, scaleOnce: true, onHit: { launch: [0.3, 2], state: 'lift' }, lastHit: { launch: [0.8, 10], state: 'launch' }, impFx: 'rootUp', wind: 'elGesture', pose: 'elPoint', ai: ['combo'],
      desc: 'A great sigil round where they stood: four hits (mid), the last launches them' },
    thEX: { name: 'Overdrive Scarlet Thorn', cmd: '623A+C', kind: 'ex', fallback: 'thA', st: 8, ac: 12, rc: 34, dmg: 34, lv: 3, hits: 5, reach: 1.4, yLo: 0, yHi: 3.6, area: true, inv: 10,
      scaleOnce: true, onHit: { launch: [0.5, 3], state: 'lift' }, lastHit: { launch: [1.5, 11], state: 'launch' }, cancel: { chain: false, sp: false, su: false }, wind: 'crouch', pose: 'elRise',
      fx: 'elThornsHuge', ai: ['reversal'], desc: 'Untouchable as it starts: a towering eruption of thorns, five hits, launches. Very punishable if blocked or missed' },
    gdEX: { name: 'Overdrive Garden', cmd: '22A+C', kind: 'ex', fallback: 'gdB', type: 'summon', beast: 'gardenEx', places: [1.2, 2.6, 4.0], grp: 'gardenEx', st: 12, ac: 2, rc: 16, cancel: SP_C, ...NOFD,
      wind: 'elGesture', pose: 'elPlant', ai: ['setup'], desc: 'Three flowers across the stage: bigger thorns, more hitstun. One such garden at a time' },
    danceEX: { name: 'Overdrive Dance', cmd: '421A+C', kind: 'ex', fallback: 'dance', type: 'move', st: 3, ac: 12, rc: 12, glide: { dx: 3.4, from: 3, to: 14 }, ghostW: [4, 14], inv: { proj: [1, 16] },
      follow: ['danceA', 'danceB', 'danceC'], fwin: [5, 22], cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'elGlideWind', pose: 'elGlide', fx: 'elRibbons', trailCol: [CRIM, VIO, PALE],
      ai: ['approach'], desc: 'Faster and further, shots pass through Elegy; the same follow-ups sooner. Not out of itself' },
    funEX: { name: 'Eternal Funeral', cmd: '41236A+C', kind: 'ex', fallback: 'fun', type: 'shot', proj: 'crescent', size: 1.25, speed: 13, life: 0.75, oyAt: 1.0, hitY: 0.8, st: 16, ac: 4, rc: 30,
      dmg: 40, lv: 4, dur: 4, multi: { hits: 3, gap: 5, stick: 4 }, scaleOnce: true, wallDmg: 40, onHit: { launch: [1.5, 2], state: 'reel' }, lastHit: { launch: [7, 4], wb: true, state: 'reel' },
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'elHarvestWind', pose: 'elSweep', shake: 0.2, ai: ['punish', 'ender'],
      desc: 'A greater wave: three hits, the last bounces them off the wall; heavy wall damage' },

    /* --------------------------------------------------- supers (27, 50 %) -- */
    // (Nostrovia renamed. 20-27%: 8 hits of 32, scaled once [P]; the last hit (or block) leaves Blight; none of them sets
    // it off. Elegy can move once the recovery is over)
    waltz: { name: 'Moth Waltz', cmd: '236236A', kind: 'super', type: 'summon', beast: 'waltz', st: 10, ac: 2, rc: 26, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'elRaise', pose: 'elGesture', ai: ['ender', 'setup'],
      desc: 'Two great moths, crimson and violet, waltz across the stage: eight hits, they carry them. The last leaves them Blighted. Elegy is free soon after' },
    // (Calamity One renamed. 30-36%: 6 hits of 55, scaled once [P])
    cath: { name: 'Briar Cathedral', cmd: '632146C', kind: 'super', st: 8, ac: 24, rc: 40, dmg: 55, lv: 4, hits: 6, reach: 2.0, yLo: 0, yHi: 4.2, area: true, both: true, inv: 12, scaleOnce: true, noRC: 'fail',
      onHit: { launch: [0.3, 3], state: 'lift' }, lastHit: { launch: [6, 8], state: 'launch', kd: 'hard' }, carry: true, cancel: { chain: false, sp: false, su: false }, ...NOFD,
      wind: 'elKneel', pose: 'elCathedral', fx: 'elCathedral', shake: 0.3, ai: ['reversal', 'antiair'],
      desc: 'Untouchable as it starts: a cathedral of crimson briars and wings erupts round Elegy, both sides, six hits, a great blast at the end. A long recovery if it misses or is blocked' },
    twilight: { name: 'Eternal Twilight', cmd: '214214A', kind: 'super', type: 'form', st: 10, ac: 2, rc: 14, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'twilight', name: 'Eternal Twilight', dur: 480, anchors: 2, anchorK: 1.5, blightK: 1.25, col: CRIM, parts: ['twiWings'], endWord: 'Twilight fades' },
      wind: 'elHat', pose: 'elHat', fx: 'elTwilight', ai: ['setup'],
      desc: '8 s: two moths at a time, which last longer; quicker lanterns, passages and pulses; Blight lasts longer. In it, forward after 214B steps to the farther moth, back to the nearer' },
    // (180 frames, the spec's: six thorn eruptions, each where they stand when its turn comes, all mid, one at a time. The
    // last leaves Blight [P])
    rest: { name: 'Garden of Eternal Rest', cmd: '236236C', kind: 'super', type: 'party', st: 10, ac: 2, rc: 22, dmg: 34, lv: 3, w: 1.4, fx: 'elRest', hitstun: 30, scaleOnce: true,
      party: [{ at: 14, off: 0, kind: 'none', col: CRIM }, { at: 40, off: 1.2, kind: 'none', col: VIO }, { at: 64, off: -1.2, kind: 'none', col: CRIM }, { at: 90, off: 0.6, kind: 'none', col: VIO },
        { at: 116, off: -0.6, kind: 'none', col: CRIM }, { at: 148, off: 0, kind: 'none', col: 0xff6a8a, tele: 20, hit: { blightApply: true, onHit: { launch: [1.5, 8], state: 'launch' } } }],
      cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'elRaise', pose: 'elRaise', ai: ['setup', 'zoning'],
      desc: 'Petals fall; for 3 s great crimson flowers open where they stand, one after another, and burst into thorns: six, all mid. The last leaves them Blighted' },

    /* ------------------------------------------------- ultimate (28, 100 %) -- */
    // (42-47%: 20 + 430; on a Blighted rival 47-52%: 20 + 480, the Blight spent on it (no burst) [P])
    ult: { name: 'Requiem of the Crimson Moon', cmd: '214214C', kind: 'super', ultimate: true, type: 'shot', st: 18, ac: 10, rc: 42, dmg: 20, lv: 4, hitstun: 30, noRC: true,
      beam: { ang: 0, len: 7, w: 0.95, t: 10, tele: 0, col: CRIM, oy: 1.1 }, blight: false, scene: 'elRequiem', sceneDmg: 430, blightScene: 480, sceneRc: 30, sceneEndPose: 'elegy', scaleOnce: true,
      wallDmg: 50, finWin: true, sceneClear: 'ents', sceneOnHit: { kd: 'hard', state: 'down' }, cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'elHat', pose: 'elSweep',
      ai: ['ender'], desc: 'Hat brim lowered: a vast crescent of crimson reaches across the stage. If it catches them: a garden under a crimson moon. More damage if they are Blighted (the Blight is spent on it). Elegy’s moths and gardens go' },

    /* --------------------------------------------- the Blight Burst (13, Stain Pop) -- */
    // (a sub-move: what the burst does, resolved at the rival 8-12 frames after it is set off; a mid; 32 damage [P])
    blBurst: { name: 'Blight Burst', sub: true, kind: 'special', st: 1, ac: 1, rc: 1, dmg: 32, lv: 3, hitstun: 30, blockstun: 18, noCH: true, push: 0.15,
      onHit: { launch: [0.5, 6.5], state: 'lift' }, onAir: { launch: [0.4, 5], state: 'lift' }, blight: false },
  },

  /* ------------------------------------------------------- creatures -- */
  beasts: {
    // the lantern moths (spec 14): they hover, never hit, are never hit, and aren't projectiles
    moth: { name: 'Lantern Moth', model: 'moth', path: 'anchor', free: true, keep: true, hp: 0, life: 1200, box: { w: 0.25, y0: -0.2, y1: 0.2 }, hit: { dmg: 0 } },
    // Silent Wing's owl (spec 22): its hit or block puts Blight on them
    owl: { name: 'Night Owl', model: 'owl', path: 'owl', at: [0.5, 1.25], emerge: 6, speed: 9.5, range: 7.5, life: 150, hp: 1, gap: 8, fade: 6, recall: false,
      box: { w: 0.38, y0: -0.28, y1: 0.28 }, hit: { dmg: 42, lv: 2, hitstun: 20, blockstun: 16, blightApply: true, push: 0.1, onHit: { launch: [1, 3], state: 'reel' } } },
    owlEx: { name: 'Night Owl', model: 'owl', path: 'owl', at: [0.5, 1.25], emerge: 5, speed: 10.5, range: 7.5, life: 150, hp: 2, gap: 8, fade: 6, recall: false,
      box: { w: 0.4, y0: -0.3, y1: 0.3 }, hit: { dmg: 40, lv: 3, hitstun: 24, blockstun: 18, blightApply: { dur: 480 }, push: 0.1, onHit: { launch: [1, 3.5], state: 'reel' } } },
    // the Garden of Thorns (spec S08): a flower, thorns 40 frames later, standing to 180 frames in all
    garden: { name: 'Garden of Thorns', model: 'briar', path: 'pit', show: true, field: true, delay: 40, act: 140, life: 200, hp: 0, gap: 8, col: CRIM, recall: false,
      box: { w: 0.55, y0: 0, y1: 1.6 }, hit: { dmg: 46, lv: 3, hitstun: 24, onHit: { launch: [0.5, 7], state: 'lift' } } },
    gardenEx: { name: 'Overdrive Garden', model: [['briar', 0, 0, 0, 1.2]], path: 'pit', show: true, field: true, delay: 34, act: 146, life: 200, hp: 0, gap: 8, col: CRIM, recall: false,
      box: { w: 0.62, y0: 0, y1: 1.9 }, hit: { dmg: 40, lv: 3, hitstun: 30, onHit: { launch: [0.5, 8], state: 'lift' } } },
    // Moth Waltz (spec 27, Nostrovia; renamed): the two great moths, together one super creature. A rival in the air is
    // held at about their height (onAir.float [P]), and the last hit pops them up close (1.5, 7.5 [P]): the spec's
    // "Nostrovia > familiar follow-up" (a lantern after it sets off the Blight it leaves)
    waltz: { name: 'Moth Waltz', model: [['moth', 0, 0.3, 0.1, 2.2], ['mothV', 0, -0.25, -0.1, 2.2]], path: 'line', at: [0.8, 1.1], emerge: 10, speed: 6.5, life: 160, hp: 0, gap: 5, stick: 0.3,
      keep: true, recall: false, box: { w: 0.6, y0: -0.75, y1: 0.75 },
      hit: { dmg: 32, lv: 3, hits: 8, hitstun: 26, blockstun: 14, kind: 'super', blightApply: true, blightLast: true, scaleOnce: true, push: 0.05, onHit: { launch: [1.2, 1.5], state: 'reel' }, onAir: { float: 1.2 },
        lastHit: { launch: [1.5, 7.5], state: 'launch' } } },
  },
  chase: [{ on: 'reel', name: 'Night Pursuit', mult: 0.66, hits: 1, to: 'down', move: 'elChase' }],
  assist: { name: 'Night Lantern', type: 'shot', proj: 'lantern', speed: 10, dmg: 0.35, pose: 'elCast', wind: 'elCastWind', desc: 'Elegy sends a lantern of crimson fire across the stage.' },
};
