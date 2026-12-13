/* ============================================================================
   crucible.js -- Crucible, the Forge Marshal: the owner's sixth fighter
   (spec IRON_DOMINION; an original character: the name, the look and the
   move names marked below are ours, the gameplay is the spec's). A cyber
   bruiser with one enormous forge-built gauntlet: a charged punch that
   crosses the stage (Forge Drive), a leap that comes down on the rival
   (Anvil Fall), a rising blow (Bellows Rise), a stance that takes hits on the
   gauntlet and turns them into a Temper that powers the next punch (Quench
   Guard), temporary health won by landing his abilities (Overhealth), short
   bursts of kinetic energy on a stock, and an aimed landing from above the
   stage (Heaven's Anvil). docs/characters/crucible.md walks every decision.

   Frames at 60 FPS (engine.js). The spec's 115% individual damage is in these
   numbers (an average fighter's value times 1.15); nothing multiplies them
   again. Values the spec doesn't give are untuned starting values (no
   balance changes until the owner's group has played the full roster).

   Data keys this fighter uses (game.js "the cyber bruiser"):
     oh, ohGain          Overhealth (character oh; a move's ohGain: a share of max health, once a use, on a hit)
     gauge               the Temper gauge: absorbs fill it; full, he is Tempered and the next Forge Drive is the
                         empowered one (empower: the id it becomes; that move's empUse spends the Temper)
     cool, coolKey, coolAt: 'commit'   cooldowns that start when the ability commits (its active frame or its leap)
     hold.cancel         D calls off a Forge Drive charge (a part of the cooldown; the Temper is kept)
     travelJc            a jump out of a travelling Forge Drive (Rocket jump: part of its speed carried)
     airCancel           D calls off an Anvil Fall in the air (part of the momentum kept)
     wave                the landing hit of an Anvil Fall that didn't connect on the way down (a sub-move)
     onAir               what a hit does to a rival who was in the air (in place of onHit; Anvil Fall)
     type 'absorb'       Quench Guard (absorb {}, held with holdAc); fneed 'absorb' on its follow-up
     onHit.wst           frames of wall stagger (once a combo; the empowered Forge Drive)
     type 'meteor'       Heaven's Anvil (meteor {})
     falloff             a shot weaker the further it went (the kinetic bursts)
   ========================================================================== */

const FORGE = 0xff9a3a, FORGE_L = 0xffd08a, TEMPER = 0x58c8ff;
const NOFD = { fd: { onBlock: null, onHit: null } };
const TRAIL = [FORGE, FORGE_L, 0x6a4a2a], TRAIL_E = [TEMPER, 0xe0f6ff, 0x2a4a6a];
const FD_IDS = ['rpA', 'rpB', 'rpC', 'rpEX'];

// Forge Drive (spec section 17: Rocket Punch; renamed): A short, B medium, C long. Held, it charges (Charge 2, then
// Full charge; the thresholds and the longest hold by strength); D while charging calls it off. It commits on its
// first active frame (the cooldown starts, an empowered one spends the Temper); jump during the travel and he leaps
// out of it (Rocket jump). A hit carries them; a charged one bounces them off the wall.
const KB = (vx, vy, wb, extra) => ({ launch: [vx, vy], state: 'reel', ...(wb ? { wb: true } : {}), ...(extra || {}) });
const drive = (name, cmd, btn, o, emp) => ({
  name, cmd, ...(emp ? { sub: true, kind: 'special', noList: true, empUse: true } : { empower: o.emp }),
  st: o.st, ac: o.ac, rc: o.rc, dmg: o.dmg, lv: 3, reach: 1.2, yLo: 0.6, yHi: 1.9,
  glide: { dx: o.dx, from: o.st, to: o.st + o.ac - 1, stop: true, drag: true, wallRc: 12 }, trailCol: emp ? TRAIL_E : TRAIL,
  cool: 120, coolKey: 'rp', coolAt: 'commit', ohGain: emp ? 0.07 : 0.03, wallDmg: o.wd, onHit: o.kb, ...(emp ? { guardDmg: 30, hitstun: 30 } : {}),
  hold: { btn, max: o.max, col: emp ? TEMPER : FORGE, cancel: { btn: 'D', rc: 12, cool: 0.5 },
    lv: [{ at: o.at[0], name: 'Charge 2', set: o.l2 }, { at: o.at[1], name: 'Full charge', set: o.l3 }] },
  travelJc: { win: [o.st + 1, o.st + o.ac - 3], keep: 0.75 },
  cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'forgeDraw', pose: 'forgeDrive', by: 'armR', fx: emp ? 'forgeHitE' : 'forgeHit', shake: 0.15,
  ai: ['approach', 'ender', 'poke'], desc: o.desc,
});
// in the air (spec 19 and Mechanic 02: "Aerial Rocket Punch where eligible"): only after a Slam cancel, no charge and no
// rocket jump; it flies nearly level (no gravity on the way) and leaves him falling. Forge Drive's cooldown [A]
const jdrive = (name, cmd, btn, o, emp) => {
  const { hold, travelJc, ...m } = drive(name, cmd, btn, o, emp);
  return { ...m, airAfter: 'acancel', float: 0, yLo: 0.3, glide: { ...m.glide, dy: -0.3 }, landRc: 14, ai: ['combo'] };
};
// the empowered versions: 1.3× the damage, 1.25× the travel, more hitstun and guard damage, Overhealth 7%, and the
// wall stagger (36 frames, once a combo) on a wall hit
const E = (s, k = {}) => ({ ...s, ...k });
const RP = {
  A: { st: 12, ac: 10, rc: 18, max: 40, at: [12, 28], dmg: 60, dx: 2.2, wd: 12, kb: KB(5, 3, true),
    l2: { dmg: 72, glide: { dx: 2.8, from: 12, to: 21, stop: true, drag: true, wallRc: 12 }, onHit: KB(6.5, 3.5, true), wallDmg: 16 },
    l3: { dmg: 90, glide: { dx: 3.4, from: 12, to: 21, stop: true, drag: true, wallRc: 12 }, onHit: KB(8, 4, true), wallDmg: 26, ohGain: 0.05, rc: 22 } },
  B: { st: 14, ac: 13, rc: 22, max: 50, at: [15, 35], dmg: 70, dx: 3.0, wd: 14, kb: KB(6, 3, true),
    l2: { dmg: 84, glide: { dx: 3.8, from: 14, to: 26, stop: true, drag: true, wallRc: 12 }, onHit: KB(7.5, 3.5, true), wallDmg: 18 },
    l3: { dmg: 105, glide: { dx: 4.6, from: 14, to: 26, stop: true, drag: true, wallRc: 12 }, onHit: KB(9, 4, true), wallDmg: 30, ohGain: 0.05, rc: 28 } },
  C: { st: 17, ac: 16, rc: 28, max: 60, at: [15, 35], dmg: 80, dx: 3.6, wd: 16, kb: KB(7, 3, true),
    l2: { dmg: 96, glide: { dx: 4.6, from: 17, to: 32, stop: true, drag: true, wallRc: 12 }, onHit: KB(8, 3.5, true), wallDmg: 22 },
    l3: { dmg: 120, glide: { dx: 5.8, from: 17, to: 32, stop: true, drag: true, wallRc: 12 }, onHit: KB(10, 4, true), wallDmg: 34, ohGain: 0.05, rc: 34 } },
};
const WST = { wst: 36 };
const RPE = {
  A: E(RP.A, { dmg: 78, dx: 2.75, wd: 20, kb: KB(6.5, 3.5, true, WST),
    l2: { dmg: 94, glide: { dx: 3.5, from: 12, to: 21, stop: true, drag: true, wallRc: 12 }, onHit: KB(8, 4, true, WST), wallDmg: 26 },
    l3: { dmg: 117, glide: { dx: 4.25, from: 12, to: 21, stop: true, drag: true, wallRc: 12 }, onHit: KB(9.5, 4.5, true, WST), wallDmg: 36, rc: 22 } }),
  B: E(RP.B, { dmg: 91, dx: 3.75, wd: 22, kb: KB(7.5, 3.5, true, WST),
    l2: { dmg: 109, glide: { dx: 4.75, from: 14, to: 26, stop: true, drag: true, wallRc: 12 }, onHit: KB(9, 4, true, WST), wallDmg: 30 },
    l3: { dmg: 137, glide: { dx: 5.75, from: 14, to: 26, stop: true, drag: true, wallRc: 12 }, onHit: KB(10.5, 4.5, true, WST), wallDmg: 40, rc: 28 } }),
  C: E(RP.C, { dmg: 104, dx: 4.5, wd: 24, kb: KB(8.5, 3.5, true, WST),
    l2: { dmg: 125, glide: { dx: 5.75, from: 17, to: 32, stop: true, drag: true, wallRc: 12 }, onHit: KB(10, 4, true, WST), wallDmg: 34 },
    l3: { dmg: 156, glide: { dx: 7.25, from: 17, to: 32, stop: true, drag: true, wallRc: 12 }, onHit: KB(11.5, 4.5, true, WST), wallDmg: 46, rc: 34 } }),
};

// Anvil Fall (spec section 19: Seismic Slam; renamed): a leap that comes down gauntlet first. The descent is an
// overhead; on a standing rival it leaves them reeling long enough for a 5A after he lands (a confirm), on one in the air
// it bounces them off the floor. It can hit only from the top of the leap (its startup is the leap and the rise).
// If the descent didn't connect (it lands only in front: a rival he has leapt past is the wave's), the landing wave is the
// hit (mid, both sides). D in the air calls it off. Its cooldown starts at the leap.
const ANVIL = { lv: 3, guard: 'high', reach: 1.15, rear: -0.35, yLo: -0.9, yHi: 1.2, airCancel: { btn: 'D', keep: 0.5, keepY: 0.5 }, cool: 180, coolKey: 'slam', coolAt: 'commit', ohGain: 0.04,
  onAir: { gb: true, state: 'down' }, onCH: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, ...NOFD,
  wind: 'hammerUp', pose: 'hammerDown', hipsIn: 0.7, by: 'armR', fx: 'anvilHit', shake: 0.18, ai: ['approach', 'mixup'] };
const anvil = (name, cmd, o) => ({ name, cmd, ...ANVIL, ac: 2, rc: 2, ...o });
// the landing wave: a sub-move (no command of its own); its recovery is the landing
const wave = (dmg, r, rc, extra = {}) => ({ name: 'Anvil Wave', sub: true, kind: 'special', noList: true, st: 1, ac: 3, rc, dmg, lv: 2, area: true, both: true, reach: r, yLo: 0, yHi: 0.8,
  ohGain: 0.04, onHit: { launch: [2.5, 4.5], state: 'lift' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, pose: 'earthPunch', ...extra });

// Bellows Rise (spec section 20: Rising Uppercut; renamed): up with the gauntlet; a hit takes him up after them, free
// to act in the air (air normals, the air burst, an air Anvil Fall)
const RISE = { lv: 3, reach: 1.05, yLo: 0.3, cool: 150, coolKey: 'up', coolAt: 'commit', ohGain: 0.03, follow: true, cancel: { chain: false, sp: false, su: true },
  wind: 'crouch', hipsIn: 0.7, pose: 'summit', by: 'armR', fx: 'forgeHit', ai: ['antiair', 'launcher'] };

// the kinetic bursts: short-lived clusters of gold energy off his left hand (game.js PROJ.kinetic); several small
// hits that weaken with distance
// (a short freeze on each hit, so a burst of several plays out in about a third of a second [P])
const KIN = { type: 'shot', proj: 'kinetic', lv: 1, push: 0.12, hitstop: 5, cancel: { sp: true, su: true }, wind: 'burstWind', pose: 'burstPalm' };

export const CRUCIBLE = {
  name: 'Crucible', title: 'The Forge Marshal', role: 'Bruiser', hue: '#e8873a', look: 'crucible', stance: 'crucible',
  hp: 1150, defMod: 1, atk: 115, def: 40, reach: 1.25,
  archetype: 'Cyber bruiser: a charged punch across the stage, a leap that lands on you, hits taken on the gauntlet and paid back, health won by attacking',
  strengths: 'The highest damage, Overhealth from his abilities, absorbs hits for a stronger punch, huge wall carry, a big ultimate that refills everything',
  weaknesses: 'His best tools are on cooldowns, slow heavy normals, missed punches and leaps are punished hard, little at full screen',
  quote: 'The hammer doesn’t ask the iron.',
  intro: 'crucibleIntro', wins: ['crucibleAdversity', 'crucibleFolded', 'crucibleCharge'],   // spec section 37 (game.js SHOW)
  finShow: { anvil: 'crucibleCrater' },                                            // won by Heaven's Anvil
  bio: 'A foundry marshal who lost his right arm in the furnace collapse he walked back into three times. The arm they built him was meant to lift girders. He found other uses for it, and a following that calls him the Forge.',
  ai: { style: 'rush' },
  size: { h: 1.18, w: 1.15 },
  // spec section 11: Overhealth (20% of his health at most, 3 s before it wears away at 2% a second; each further award
  // in one combo is worth 75% of the last: proposed), the Temper gauge (the Gauntlet gauge: 100, Forge Drive's
  // cooldown back when it fills), the kinetic stocks (4, one back every 45 frames, a 20-frame pause after a spend)
  oh: { max: 0.2, delay: 180, decay: 0.02, combo: 0.75 },
  gauge: { name: 'Temper', on: 'Tempered', max: 100, restore: ['rp'], word: 'Tempered!', tip: 'Temper: absorbed attacks fill it; full, the next Forge Drive is Tempered' },
  resource: { name: 'Kinetic', max: 4, start: 4, regen: 45, pause: 20, pips: true, col: 'gold' },
  // the HUD's ability lamps (game.js meterUI, spec 39: ready, in use, cooling down with the time left, back) and the
  // Tempered gauntlet (grateB in place of grateO)
  lamps: [{ key: 'rp', name: 'Forge Drive', s: 'FD' }, { key: 'slam', name: 'Anvil Fall', s: 'AF' }, { key: 'pb', name: 'Quench Guard', s: 'QG' }, { key: 'up', name: 'Bellows Rise', s: 'BR' }],
  hideParts: ['grateB'], empParts: { on: ['grateB'], off: ['grateO'] },
  // spec section 7: walk 90%, back 80%, dash 105%, backdash 90%, air dash 105%, gravity a little above, jump start-up a
  // little slower; double jump, air dash, super jump; momentum: a dash's jump keeps 70% (section 26), carried speed
  // capped, an air leap keeps half a rise; air acceleration "moderate": the engine's default air drift (move.airDrift 3)
  move: { walk: 2.97, back: 2.08, dash: 'run', runV: 7.35, dashV: 12.6, backdash: 'hop', bdK: 0.9, jump: 9.6, jumpX: 3.1, grav: 25.5, pre: 5, jumps: 2, airdash: 1, airBack: true,
    superJump: true, airV: 8.9, dashJump: 0.7, vxMax: 10, upCarry: 0.5, heavy: true, gait: 'march', step: 1.2 },
  techniques: [
    { name: 'Overhealth', cmd: '', desc: 'Forge Drive, Anvil Fall, Bellows Rise, Ground Zero, the grab, the EX moves and the supers add temporary health when they hit (blue on the health bar, spent first). Up to 20%. After 3 s without one it wears away' },
    { name: 'Temper', cmd: '', desc: 'Quench Guard fills it as it takes hits. Full: Tempered (blue gauntlet), Forge Drive’s cooldown is back, and the next Forge Drive is the empowered one. Kept until that punch comes out' },
    { name: 'Forge Drive cancel', cmd: '236A/B/C (hold), D', desc: 'D while charging calls it off: no hit, half the cooldown, the Temper kept' },
    { name: 'Rocket jump', cmd: 'Forge Drive, then 8', desc: 'A jump out of the travel: he keeps 75% of its speed. Once a punch; its cooldown still runs' },
    { name: 'Anvil cancel', cmd: 'Anvil Fall, then D', desc: 'In the air, D calls off the descent: half the momentum kept, then a double jump, air dash or air attack' },
    { name: 'Cooldowns', cmd: '', desc: 'Forge Drive 2 s, Anvil Fall 3 s, Quench Guard 3 s, Bellows Rise 2.5 s, from when each commits. The EX versions work through them (and start them again)' },
    { name: 'Kinetic stocks', cmd: '', desc: 'The four gold pips: 5E and j.E spend one, Kinetic Volley two. One back every 0.75 s' },
  ],
  // what Palimpsest copies (js/palimpsest.js addReplicas): his Forge Drive (B), uncharged, a fist of liquid (85%)
  replica: { name: 'Liquid Drive', src: 'rpB', cat: 'movement strike',
    move: { st: 14, ac: 13, rc: 22, dmg: 60, lv: 3, reach: 1.2, yLo: 0.6, yHi: 1.9, glide: { dx: 3.0, from: 14, to: 26, stop: true, drag: true }, wallDmg: 12,
      onHit: { launch: [6, 3], wb: true, state: 'reel' }, pose: 'psFist', by: 'armR', hipsIn: 0.9, ai: ['approach', 'punish'] },
    ex: { st: 12, dmg: 63, glide: { dx: 3.4, from: 12, to: 24, stop: true, drag: true } },
    desc: 'His Forge Drive without the charge: a rushing fist of liquid that bounces them off a wall (60). EX: quicker, further (63)' },
  moves: {
    /* ---------------------------------------------------------- standing -- */
    // (the jab and kicks are his natural left arm and his legs; C is the gauntlet)
    '5A': { name: 'Commanding Jab', cmd: '5A', st: 5, ac: 2, rc: 9, dmg: 25, reach: 1.0, yLo: 0.9, yHi: 1.95, rapid: 2, hipsIn: 0.4, pose: 'swiftFist', by: 'armL', ai: ['poke'] },
    '5B': { name: 'Dominating Kick', cmd: '5B', st: 8, ac: 3, rc: 14, dmg: 41, reach: 1.35, yLo: 0.5, yHi: 1.4, wind: 'kickWind', hipsIn: 0.54, pose: 'checkKick', by: 'legL', ai: ['poke', 'combo'] },
    cC: { name: 'Iron Authority', cmd: 'c.5C', st: 9, ac: 4, rc: 14, dmg: 64, lv: 3, reach: 1.05, yLo: 0.6, yHi: 2.4, blockstun: 24, hitstun: 24, bigCH: true, cancel: { jc: 'hit' },
      wind: 'crouch', hipsIn: 0.5, pose: 'uppercut', by: 'armR', fx: 'forgeHit', ai: ['combo'] },
    fC: { name: 'Extended Dominion', cmd: 'f.5C', st: 12, ac: 4, rc: 24, dmg: 62, lv: 3, reach: 1.7, yLo: 0.8, yHi: 1.8, bigCH: true, wind: 'straightWind', hipsIn: 0.85, pose: 'destroyer', by: 'armR',
      fx: 'forgeHit', ai: ['poke'] },
    burst: { name: 'Kinetic Burst', cmd: '5E', kind: 'command', ...KIN, res: { cost: 1 }, st: 8, ac: 2, rc: 16, dmg: 11, speed: 10, life: 0.42, multi: { hits: 3, gap: 4, stick: 3 }, hitstun: 14,
      falloff: [1.2, 3.4, 0.4], ai: ['poke', 'zoning'], desc: 'A cluster of gold energy off his left hand: three small hits, strongest up close. One kinetic stock' },
    // (prio: a dust ranks below command normals, so 6E would read as the 5E burst without it; input only)
    dust: { name: 'Crushing Descent', cmd: '6E', kind: 'dust', prio: 60, st: 22, ac: 4, rc: 24, dmg: 69, lv: 3, guard: 'high', reach: 1.25, yLo: 0.4, yHi: 2.6, guardDmg: 20,
      hold: { btn: 'E', max: 26, lv2: 26 }, onCharged: { dmg: 92, homing: true, onHit: { launch: [0, 13], untech: 60, state: 'launch' } },
      cancel: { chain: false, sp: false, su: true }, wind: 'hammerUp', hipsIn: 0.5, pose: 'hammerDown', by: 'armR', fx: 'anvilHit', shake: 0.2, ai: ['mixup'],
      desc: 'His Dust: the gauntlet brought down overhead. Hold E: it launches, and up follows them' },

    /* --------------------------------------------------------- crouching -- */
    '2A': { name: 'Crouching Jab', cmd: '2A', st: 5, ac: 2, rc: 9, dmg: 23, reach: 0.95, yLo: 0.3, yHi: 1.3, rapid: 2, hipsIn: 0.55, pose: 'crouchJab', by: 'armL', ai: ['poke'] },
    '2B': { name: 'Low Command', cmd: '2B', st: 6, ac: 3, rc: 12, dmg: 37, guard: 'low', reach: 1.2, yHi: 0.5, hipsIn: 0.5, pose: 'shinKick', by: 'legL', ai: ['poke'] },
    '2C': { name: 'Rising Titan', cmd: '2C', st: 9, ac: 4, rc: 26, dmg: 62, lv: 3, reach: 1.05, yLo: 0.3, yHi: 3.0, onHit: { launch: [0.6, 10.5], state: 'launch' }, cancel: { jc: 'hit' },
      wind: 'crouch', hipsIn: 0.7, pose: 'risingFist', by: 'armR', fx: 'forgeHit', ai: ['launcher', 'antiair'] },
    sweep: { name: 'Earth Sweep', cmd: '2E', kind: 'dust', st: 12, ac: 4, rc: 24, dmg: 64, lv: 3, guard: 'low', reach: 1.7, yHi: 0.6, onHit: { kd: 'hard', state: 'down' },
      cancel: { chain: false, sp: ['slamA', 'slamB', 'slamC', 'slamEX'], su: true }, wind: 'crouch', hipsIn: 0.85, pose: 'reapSweep', by: 'legR', ai: ['ender', 'poke'] },
    '3B': { name: 'Advancing Low Strike', cmd: '3B', st: 10, ac: 5, rc: 18, dmg: 41, guard: 'low', reach: 1.4, yHi: 0.5, lunge: 1.2, cancel: { sp: true, su: true, hitOnly: true },
      hipsIn: 0.8, pose: 'lowPierce', by: 'legR', ai: ['approach', 'poke'] },

    /* ----------------------------------------------------------- command -- */
    '6A': { name: 'Sky Breaker', cmd: '6A', st: 10, ac: 4, rc: 18, dmg: 48, lv: 2, reach: 1.0, yLo: 0.9, yHi: 3.0, inv: { upper: [4, 14] }, onHit: { launch: [1.2, 6.5], state: 'lift' },
      wind: 'crouch', hipsIn: 0.65, pose: 'ascPalm', by: 'armR', ai: ['antiair'] },
    // ("can challenge selected low attacks": the knee is up over lows from frame 5 through its active frames [P]; a
    // super's low still hits)
    '6B': { name: 'Conquering Knee', cmd: '6B', st: 13, ac: 3, rc: 15, dmg: 46, reach: 0.95, yLo: 0.6, yHi: 1.6, lunge: 0.9, inv: { low: [5, 16] },
      cancel: { chain: ['cC', 'fC'], sp: true, su: true }, wind: 'crouch', hipsIn: 0.62, pose: 'kneeUp', by: 'legR', ai: ['approach'] },
    '6C': { name: 'Overwhelming Force', cmd: '6C', st: 18, ac: 5, rc: 28, dmg: 87, lv: 4, reach: 1.35, yLo: 0.7, yHi: 1.9, lunge: 1.4, wallDmg: 22, bigCH: true, chainIn: false,
      onCH: { launch: [2.4, 6], wb: true, state: 'reel' }, cancel: { chain: false, sp: true, su: true }, wind: 'breakerWind', hipsIn: 0.7, pose: 'breakerFist', by: 'armR', fx: 'forgeHit',
      shake: 0.2, ai: ['poke'], desc: 'His whole weight behind the gauntlet. A counter hit lifts them and bounces them off a wall in reach' },
    '4B': { name: 'Retaliating Elbow', cmd: '4B', st: 9, ac: 3, rc: 14, dmg: 37, reach: 0.95, yLo: 0.8, yHi: 1.8, lunge: -0.5, hipsIn: 0.75, pose: 'elbowCheck', by: 'armL', ai: ['poke'] },
    '4C': { name: 'Breaker’s Fist', cmd: '4C', st: 22, ac: 4, rc: 32, dmg: 115, lv: 4, reach: 1.45, yLo: 0.6, yHi: 2.0, hitstop: 16, wallDmg: 30, guardCrush: true, bigCH: true, chainIn: false,
      onCH: { crumple: 40 }, cancel: { chain: false, sp: false, su: true }, wind: 'breakerWind', hipsIn: 0.7, pose: 'breakerFist', by: 'armR', fx: 'forgeHitBig', shake: 0.3, ai: ['poke'],
      desc: 'Slow and enormous: crushes the guard; a counter hit leaves them crumpling' },
    '3C': { name: 'Ground Fracture', cmd: '3C', st: 13, ac: 4, rc: 24, dmg: 64, lv: 3, reach: 1.25, yLo: 0.0, yHi: 1.6, lunge: 0.4, onHit: { gb: true, state: 'down' },
      cancel: { sp: true, su: true, hitOnly: true }, wind: 'hammerUp', hipsIn: 0.6, pose: 'earthPunch', by: 'armR', fx: 'anvilHit', ai: ['combo'],
      desc: 'Down into the floor at their feet: they bounce off it' },

    /* --------------------------------------------------------------- air -- */
    jA: { name: 'Air Jab', cmd: 'j.A', st: 5, ac: 3, rc: 9, dmg: 25, reach: 1.0, yLo: -0.3, yHi: 1.6, rapid: 2, cancel: { jc: 'hit' }, hipsIn: 0.9, stretch: { len: 0, max: 0, limb: 'L', aim: 50 }, pose: 'airJab', by: 'armL' },
    jB: { name: 'Aerial Knee', cmd: 'j.B', st: 7, ac: 4, rc: 11, dmg: 37, reach: 1.1, yLo: -0.6, yHi: 1.2, cancel: { jc: 'hit' }, hipsIn: 0.55, pose: 'kneeUp', by: 'legR' },
    jC: { name: 'Falling Gauntlet', cmd: 'j.C', st: 10, ac: 4, rc: 15, dmg: 60, lv: 3, reach: 1.2, yLo: -1.0, yHi: 1.3, blockstun: 20, bigCH: true, hipsIn: 0.6, pose: 'airStraight', by: 'armR', fx: 'forgeHit' },
    j2C: { name: 'Weight of the World', cmd: 'j.2C', st: 10, ac: 6, rc: 8, dmg: 61, lv: 3, guard: 'high', reach: 1.05, yLo: -1.3, yHi: 0.8, diving: true, dive: [0.8, -11.5], airOnce: true, landRc: 22,
      onHit: { gb: true, state: 'down' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'hammerUp', hipsIn: 0.6, pose: 'hammerDown', by: 'armR', fx: 'anvilHit', ai: ['ender'],
      desc: 'Straight down, gauntlet first: an overhead; they bounce off the floor. Once a jump, a long landing on a miss' },
    j6C: { name: 'Sky Dominion', cmd: 'j.6C', st: 11, ac: 4, rc: 15, dmg: 61, lv: 3, reach: 1.35, yLo: -0.5, yHi: 1.3, wallDmg: 18, onHit: { launch: [6, 3], wb: true, state: 'reel' },
      cancel: { sp: true }, hipsIn: 0.6, pose: 'airStraight', by: 'armR', fx: 'forgeHit', ai: ['ender'], desc: 'Sideways across them: off the wall they come' },
    jBurst: { name: 'Aerial Kinetic Burst', cmd: 'j.E', kind: 'command', ...KIN, res: { cost: 1 }, airMax: 2, ang: 35, speed: 10, life: 0.42, st: 8, rc: 12, dmg: 12, multi: { hits: 2, gap: 4, stick: 3 },
      falloff: [1.2, 3.4, 0.4], float: 0.5, landRc: 6, ai: ['zoning'], desc: 'Down at an angle; his fall slows a little. Twice a jump, a stock each' },

    /* ------------------------------------------------------------ throws -- */
    // (range: the spec's "above average"; 1.1 m against the standard 0.95 [P])
    throw: { name: 'Assertion', cmd: ['B+C', '6B+C'], kind: 'throw', range: 1.1, st: 2, ac: 2, rc: 25, dmg: 95, lv: 3, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [6.5, 4.5], state: 'reel' }, ai: ['mixup'] },
    backThrow: { name: 'Overthrow', cmd: '4B+C', kind: 'throw', range: 1.1, st: 2, ac: 2, rc: 25, dmg: 95, lv: 3, behind: true, wind: 'collar', pose: 'collar', onHit: { kd: 'hard', launch: [5, 4.5], state: 'reel' } },
    airThrow: { name: 'Earthbound', cmd: ['j.B+C', 'j.6B+C', 'j.4B+C'], kind: 'throw', st: 2, ac: 2, rc: 20, dmg: 88, lv: 3, airThrow: true, comboGrab: true, wind: 'leap', pose: 'airStraight',
      onHit: { kd: 'hard', launch: [1.5, -10] } },

    /* --------------------------------------------- Forge Drive (spec 17-18) -- */
    rpA: drive('Forge Drive (short)', '236A', 'A', { ...RP.A, emp: 'rpAE', desc: 'Across the floor behind the gauntlet: the shortest and quickest. Hold A to charge it (two levels: further, harder, off the wall). D while charging calls it off. 2 s cooldown' }),
    rpB: drive('Forge Drive', '236B', 'B', { ...RP.B, emp: 'rpBE', desc: 'Further: carries them to the corner. Hold B to charge it. Tempered, it is the empowered one' }),
    rpC: drive('Forge Drive (long)', '236C', 'C', { ...RP.C, emp: 'rpCE', desc: 'The longest and hardest: the best wall hit, the longest charge, the longest recovery' }),
    rpAE: drive('Tempered Forge Drive (short)', null, 'A', RPE.A, true),
    rpBE: drive('Tempered Forge Drive', null, 'B', RPE.B, true),
    rpCE: drive('Tempered Forge Drive (long)', null, 'C', RPE.C, true),
    jrpA: jdrive('Air Forge Drive (short)', 'j.236A', 'A', { ...RP.A, emp: 'jrpAE', desc: 'After a Slam cancel: across the air behind the gauntlet, nearly level. No charge. Forge Drive’s cooldown' }),
    jrpB: jdrive('Air Forge Drive', 'j.236B', 'B', { ...RP.B, emp: 'jrpBE', desc: 'Further across the air' }),
    jrpC: jdrive('Air Forge Drive (long)', 'j.236C', 'C', { ...RP.C, emp: 'jrpCE', desc: 'The longest, off the wall' }),
    jrpAE: jdrive('Tempered Air Forge Drive (short)', null, 'A', RPE.A, true),
    jrpBE: jdrive('Tempered Air Forge Drive', null, 'B', RPE.B, true),
    jrpCE: jdrive('Tempered Air Forge Drive (long)', null, 'C', RPE.C, true),

    /* --------------------------------------------- Anvil Fall (spec 19) -- */
    slamA: anvil('Anvil Fall (short)', '214A', { st: 20, dmg: 55, hitstun: 26, leap: { at: 6, vx: 3.0, vy: 6.5 }, dive: [2.4, -9], landRc: 10, wave: 'waveA', desc: 'A low leap, a quick landing. Overhead coming down; if it misses, the landing wave hits (mid). D in the air calls it off. 3 s cooldown' }),
    slamB: anvil('Anvil Fall', '214B', { st: 25, dmg: 65, hitstun: 30, leap: { at: 7, vx: 4.6, vy: 8.0 }, dive: [3.6, -10], landRc: 14, wave: 'waveB', desc: 'Further and higher; a hit leaves them for a combo' }),
    slamC: anvil('Anvil Fall (long)', '214C', { st: 29, dmg: 75, hitstun: 36, wallDmg: 20, leap: { at: 8, vx: 6.4, vy: 9.4 }, dive: [5.0, -11], landRc: 20, wave: 'waveC', desc: 'Across the stage, high: the biggest wave, the longest landing' }),
    jSlamA: anvil('Air Anvil Fall (short)', 'j.214A', { st: 5, dmg: 55, hitstun: 28, diving: true, dive: [1.5, -12], landRc: 12, wave: 'waveA', desc: 'Straight down from where he is' }),
    jSlamB: anvil('Air Anvil Fall', 'j.214B', { st: 6, dmg: 65, hitstun: 30, diving: true, dive: [4.2, -10], landRc: 14, wave: 'waveB', desc: 'Down and forward' }),
    jSlamC: anvil('Air Anvil Fall (long)', 'j.214C', { st: 11, dmg: 75, hitstun: 34, leap: { at: 4, vx: 6.0, vy: 3.5 }, landRc: 18, wave: 'waveC', desc: 'Forward through the air, then down' }),
    waveA: wave(40, 1.3, 10), waveB: wave(46, 1.5, 14), waveC: wave(52, 1.8, 20, { wallDmg: 16 }),

    /* -------------------------------------------- Bellows Rise (spec 20) -- */
    upA: { name: 'Bellows Rise (light)', cmd: '623A', ...RISE, reach: 0.95, st: 6, ac: 8, rc: 16, dmg: 70, yHi: 2.7, rise: 6.5, vx: 0.8, landRc: 10, onHit: { launch: [1.2, 8], state: 'launch' },
      desc: 'Up with the gauntlet: quick, low. A hit takes him up after them. 2.5 s cooldown' },
    upB: { name: 'Bellows Rise', cmd: '623B', ...RISE, st: 7, ac: 10, rc: 20, dmg: 80, yHi: 2.9, inv: { upper: [3, 12] }, rise: 9, vx: 1.0, landRc: 14, onHit: { launch: [1.4, 9.5], state: 'launch' },
      desc: 'Higher; the upper body is protected at first: the anti-air' },
    upC: { name: 'Bellows Rise (heavy)', cmd: '623C', ...RISE, reach: 0.95, st: 9, ac: 12, rc: 24, hits: 2, carry: true, dmg: 48, yHi: 3.1, rise: 11, vx: 1.2, landRc: 20, wallDmg: 20, bigCH: true,
      onHit: { launch: [1.6, 10.5], state: 'launch' }, desc: 'The highest, two hits; a long recovery on a miss' },
    // in the air (spec 19 and Mechanic 02: "Rising Uppercut where eligible"): only after a Slam cancel; Bellows Rise's
    // cooldown [A]
    jupA: { name: 'Air Bellows Rise (light)', cmd: 'j.623A', ...RISE, airAfter: 'acancel', reach: 0.95, st: 6, ac: 8, rc: 16, dmg: 70, yLo: 1.0, yHi: 2.7, rise: 6.5, vx: 0.8, landRc: 10, onHit: { launch: [1.2, 8], state: 'launch' },
      desc: 'After a Slam cancel: up again with the gauntlet. A hit takes him up after them' },
    jupB: { name: 'Air Bellows Rise', cmd: 'j.623B', ...RISE, airAfter: 'acancel', st: 7, ac: 10, rc: 20, dmg: 80, yLo: 1.0, yHi: 2.9, inv: { upper: [3, 12] }, rise: 9, vx: 1.0, landRc: 14, onHit: { launch: [1.4, 9.5], state: 'launch' },
      desc: 'Higher, the upper body protected at first' },
    jupC: { name: 'Air Bellows Rise (heavy)', cmd: 'j.623C', ...RISE, airAfter: 'acancel', reach: 0.95, st: 9, ac: 12, rc: 24, hits: 2, carry: true, dmg: 48, yLo: 1.3, yHi: 3.1, rise: 11, vx: 1.2, landRc: 20, wallDmg: 20, bigCH: true,
      onHit: { launch: [1.6, 10.5], state: 'launch' }, desc: 'The highest, two hits' },

    /* -------------------------------------------- Quench Guard (spec 21) -- */
    pb: { name: 'Quench Guard', cmd: '214D', type: 'absorb', st: 6, ac: 20, rc: 20, holdAc: { max: 90, btn: 'D', rcK: 0 }, cool: 180, coolKey: 'pb', coolAt: 'commit',
      absorb: { cut: 0.7, perfect: 5, perfK: 1.5, gain: { light: 12, medium: 25, heavy: 45, special: 40, ex: 60, super: 100 }, more: 0.25, rcOk: 12, rcPerfect: 6 },
      follow: ['retal'], fneed: 'absorb', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'quench', pose: 'quench', fx: 'quench', ai: ['absorb'],
      desc: 'The gauntlet across him: hits from the front do 30% and fill the Temper (heavier hits more). Hold D, up to 1.5 s. The first 5 frames are a Perfect Quench: more Temper, less recovery. Not throws, grabs, unblockables or anything from behind. 3 s cooldown' },
    retal: { name: 'Retaliation', cmd: 'C', only: 'follow', st: 8, perfSt: 4, ac: 4, rc: 18, dmg: 60, lv: 3, reach: 1.15, yLo: 0.6, yHi: 1.9, lunge: 0.8, hitstun: 30, push: 0.6,
      cancel: { chain: false, sp: FD_IDS, su: true }, wind: 'forgeDraw', pose: 'forgeDrive', by: 'armR', fx: 'forgeHit',
      desc: 'After Quench Guard took a hit: a short, heavy punch (faster after a Perfect Quench). Into Forge Drive' },

    /* -------------------------------------- more specials (spec 22) -- */
    volley: { name: 'Kinetic Volley', cmd: '236E', ...KIN, res: { cost: 2 }, st: 11, ac: 2, rc: 20, dmg: 13, lv: 2, speed: 9, life: 0.45, size: 1.3, multi: { hits: 4, gap: 4, stick: 2 }, hitstun: 20,
      falloff: [1.4, 3.8, 0.5], ai: ['combo', 'zoning'], desc: 'A bigger burst: four hits, strong up close. Two kinetic stocks' },
    gz: { name: 'Ground Zero', cmd: '22C', st: 16, ac: 6, rc: 28, dmg: 70, lv: 3, area: true, both: true, reach: 1.6, yLo: 0, yHi: 1.6, ohGain: 0.02, onCH: { gb: true, state: 'down' },
      cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'hammerUp', pose: 'earthPunch', fx: 'groundZero', shake: 0.2, ai: ['antiair', 'ender'],
      desc: 'The gauntlet into the floor: a ring of energy round him, both sides (against a cross-up). A counter hit bounces them' },
    dstep: { name: 'Dominion Step', cmd: '22B', type: 'move', st: 3, ac: 10, rc: 8, glide: { dx: 1.6, from: 3, to: 12 }, cool: 30, coolKey: 'dstep',
      cancel: { chain: false, sp: false, su: false, free: ['5A', '5B', 'cC', 'fC', '2A', '2B', '2C', '6B', '3B', 'throw', 'crush'] }, ...NOFD, wind: 'crouch', pose: 'domStep', ai: ['approach'],
      desc: 'A quick step in, the gauntlet across him. Any ground normal, a throw or the grab out of it. Not twice in a row' },
    crush: { name: 'Gravitational Crush', cmd: '632146B', type: 'grab', st: 6, ac: 3, rc: 40, dmg: 165, reach: 0.95, noRC: 'fail', scene: 'crush', sceneRc: 16, sceneEndPose: 'crucible',
      ohGain: 0.03, grabPose: 'gauntletGrip', onHit: { kd: 'hard', state: 'down' }, wind: 'gauntletGrip', pose: 'gauntletGrip', ai: ['mixup'],
      desc: 'The gauntlet closes on them, lifts and slams them down. A command grab: not in the air, not out of stun, can’t be teched. Short reach' },

    /* --------------------------------------------------- EX (spec 23) -- */
    rpEX: { ...drive('Overdrive Forge Drive', '236A+C', 'A', { ...RP.B, dmg: 115, dx: 5.0, wd: 30, kb: KB(9.5, 4, true) }), kind: 'ex', fallback: 'rpA', empower: undefined, hold: undefined,
      st: 12, ac: 14, rc: 24, glide: { dx: 5.0, from: 12, to: 25, stop: true, drag: true, wallRc: 12 }, travelJc: { win: [13, 23], keep: 0.75 }, coolFree: true, ohGain: 0.05, fx: 'forgeHitE',
      desc: 'Fully charged at once, further and harder, off the wall. Works through the cooldown (and starts it again). Keeps the Temper' },
    slamEX: anvil('Overdrive Anvil Fall', '214A+C', { kind: 'ex', fallback: 'slamA', coolFree: true, st: 22, dmg: 85, onHit: { launch: [0.6, 7], state: 'lift' }, ohGain: 0.05, wallDmg: 24, leap: { at: 4, vx: 5.2, vy: 8.6 }, dive: [4.0, -11], landRc: 14,
      wave: 'waveEX', onAir: { gb: true, state: 'launch' }, onCH: { gb: true, state: 'launch' }, desc: 'Faster off the floor, a bigger wave, a stronger bounce. Works through the cooldown' }),
    jSlamEX: anvil('Air Overdrive Anvil Fall', 'j.214A+C', { kind: 'ex', fallback: 'jSlamA', coolFree: true, st: 4, dmg: 85, onHit: { launch: [0.6, 7], state: 'lift' }, ohGain: 0.05, wallDmg: 24, diving: true, dive: [3.5, -13], landRc: 14,
      wave: 'waveEX', onAir: { gb: true, state: 'launch' }, onCH: { gb: true, state: 'launch' } }),
    waveEX: wave(60, 2.3, 14, { ohGain: 0.05, onHit: { launch: [1, 8], state: 'launch' } }),
    upEX: { name: 'Overdrive Bellows Rise', cmd: '623A+C', kind: 'ex', fallback: 'upA', ...RISE, reach: 0.95, coolFree: true, ohGain: 0.05, st: 5, ac: 14, rc: 28, hits: 3, carry: true, dmg: 40, yHi: 3.2, inv: 8,
      rise: 11.5, vx: 1.0, landRc: 22, wallDmg: 18, onHit: { launch: [1.5, 10.5], state: 'launch' }, fx: 'forgeHitE', ai: ['reversal', 'antiair'],
      desc: 'Invulnerable as it starts, three hits, high: his reversal. Works through the cooldown' },
    pbEX: { name: 'Absolute Quench', cmd: '214B+D', kind: 'ex', fallback: 'pb', type: 'absorb', st: 3, ac: 20, rc: 16, holdAc: { max: 90, btn: 'D', rcK: 0 }, cool: 180, coolKey: 'pb', coolAt: 'commit',
      coolFree: true, absorb: { cut: 0.85, perfect: 6, perfK: 1.6, gain: { light: 15, medium: 31, heavy: 56, special: 50, ex: 75, super: 100 }, more: 0.25, rcOk: 6, rcPerfect: 3 },
      follow: ['retal'], fneed: 'absorb', cancel: { chain: false, sp: false, su: false }, ...NOFD, wind: 'quench', pose: 'quench', fx: 'quenchEX', ai: ['absorb'],
      desc: 'Up faster: hits do 15%, more Temper, a short recovery after it takes one. Still not throws or unblockables. Works through the cooldown' },
    barrage: { name: 'Kinetic Barrage', cmd: '236B+E', kind: 'ex', fallback: 'volley', ...KIN, st: 10, ac: 2, rc: 22, dmg: 14, lv: 3, speed: 10, life: 0.55, size: 1.6, multi: { hits: 6, gap: 3, stick: 2 },
      hitstun: 22, falloff: [1.6, 4.4, 0.6], onHit: { launch: [1, 7], state: 'lift' }, ai: ['combo'], desc: 'Six hits; the last one lifts them. No stocks needed' },
    shatter: { name: 'Earth Shatter', cmd: '22A+C', kind: 'ex', fallback: 'gz', st: 12, ac: 12, rc: 26, hits: 3, dmg: 32, lv: 3, area: true, both: true, reach: 2.2, yLo: 0, yHi: 1.9, wallDmg: 30, ohGain: 0.05,
      onHit: { gb: true, state: 'launch' }, cancel: { chain: false, sp: false, su: true }, ...NOFD, wind: 'hammerUp', pose: 'earthPunch', fx: 'shatter', shake: 0.3, ai: ['ender', 'combo'],
      desc: 'A wider ring, three hits: they go up off the floor' },
    overclock: { name: 'Overclocked Systems', cmd: '421A+C', kind: 'ex', type: 'refill', refill: { res: 2, cut: { rp: 0.5, slam: 0.5, pb: 0.5, up: 0.5 } }, st: 14, ac: 2, rc: 20, ...NOFD,
      cancel: { chain: false, sp: false, su: false }, wind: 'introClench', pose: 'overclock', ai: ['setup'],
      desc: 'Every cooldown halved and two kinetic stocks back. Refused when there is nothing to give back' },

    /* -------------------------------------------- supers (spec 24) -- */
    fist: { name: 'Fist of Dominion', cmd: '236236C', kind: 'super', st: 12, ac: 14, rc: 34, dmg: 50, lv: 4, reach: 1.2, yLo: 0.4, yHi: 2.0, glide: { dx: 4.8, from: 12, to: 25, stop: true },
      trailCol: TRAIL_E, noRC: true, scene: 'dominion', sceneDmg: 300, sceneRc: 20, sceneEndPose: 'crucible', scaleOnce: true, wallDmg: 40, ohGain: 0.06,
      sceneOnHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'forgeDraw', pose: 'forgeDrive', by: 'armR', fx: 'forgeHitE', ai: ['ender'],
      desc: 'He plants his feet and goes: if the punch lands, the whole gauntlet goes into them and across the stage into a barrier of light' },
    // in the air (Mechanic 01's "designated aerial super" after a rocket jump; section 24: "can confirm from Rising
    // Uppercut"): only in an airtime that began with one of those; it flies nearly level and the scene ends on the floor [A]
    jFist: { name: 'Air Fist of Dominion', cmd: 'j.236236C', kind: 'super', airAfter: ['rj', 'rise'], st: 10, ac: 14, rc: 34, dmg: 50, lv: 4, reach: 1.2, yLo: 0.2, yHi: 2.0, float: 0,
      glide: { dx: 4.8, dy: -0.4, from: 10, to: 23, stop: true }, landRc: 20,
      trailCol: TRAIL_E, noRC: true, scene: 'dominionAir', sceneDmg: 300, sceneRc: 20, sceneEndPose: 'crucible', scaleOnce: true, wallDmg: 40, ohGain: 0.06,
      sceneOnHit: { kd: 'hard', state: 'down' }, ...NOFD, wind: 'forgeDraw', pose: 'forgeDrive', by: 'armR', fx: 'forgeHitE', ai: ['ender'],
      desc: 'After a rocket jump, or off a Bellows Rise that hit: the same punch from the air, and the same ride into the barrier' },
    will: { name: 'Unbreakable Will', cmd: ['214214D', '214214A'], kind: 'super', type: 'form', st: 10, ac: 2, rc: 16, ...NOFD, cancel: { chain: false, sp: false, su: false },
      formStart: { kind: 'will', name: 'Unbreakable Will', dur: 480, cdRate: 1.5, ohMax: 0.25, ohDecayK: 0.5, absorbK: 1.5, emp: true, restore: ['rp'], col: TEMPER,
        boost: { ids: ['cC', 'fC', '6C', '4C'], dmg: 1.1 }, endWord: 'Will spent' },
      wind: 'introClench', pose: 'willRaise', fx: 'willAura', ai: ['setup'],
      desc: '8 seconds: Tempered at once and Forge Drive back, cooldowns run faster, Overhealth up to 25% and slower to wear away, more Temper from Quench Guard, heavier heavies' },
    catastrophe: { name: 'Rising Catastrophe', cmd: '236236B', kind: 'super', st: 6, ac: 10, rc: 30, dmg: 40, lv: 4, reach: 0.85, yLo: 0.2, yHi: 3.2, inv: 9, rise: 12, vx: 0.5, landRc: 24,
      noRC: true, scene: 'catastrophe', sceneDmg: 270, sceneRc: 20, sceneEndPose: 'crucible', scaleOnce: true, wallDmg: 30, ohGain: 0.05, sceneOnHit: { kd: 'hard', state: 'down' },
      onHit: { launch: [1, 10], state: 'launch' }, ...NOFD, wind: 'crouch', hipsIn: 0.7, pose: 'summit', by: 'armR', fx: 'forgeHitE', ai: ['antiair', 'reversal', 'ender'],
      desc: 'Invulnerable as he leaves the floor: up through them, then blow after blow above the stage and down into the ground' },

    /* --------------------------------------------- ultimate (spec 25) -- */
    anvil: { name: 'Heaven’s Anvil', cmd: '214214C', kind: 'super', ultimate: true, type: 'meteor', st: 20, ac: 2, rc: 40, lv: 4, wallDmg: 60, fallPose: 'anvilDrop', landPose: 'earthPunch',
      meteor: { up: 16, aim: 120, speed: 6.5, lock: { A: 6, B: 30, C: 16 }, fall: 10, h: 9, yMax: 1.6, rc: 40, restore: ['rp', 'slam', 'pb', 'up'],
        zones: [
          { r: 0.9, dmg: 450, lv: 4, oh: 0.08, wallDmg: 60, onHit: { launch: [2, 11], kd: 'hard', state: 'launch' } },
          { r: 1.9, dmg: 285, lv: 4, oh: 0.05, wallDmg: 30, onHit: { launch: [6, 5], kd: 'soft', state: 'reel' } },
          { r: 3.0, dmg: 130, lv: 3, oh: 0.02, wallDmg: 10, push: 1.2, hitstun: 20 },
        ] },
      finWin: true, ...NOFD, cancel: { chain: false, sp: false, su: false }, wind: 'introClench', pose: 'anvilDrop', ai: ['setup'],
      desc: 'Up off the top of the stage; a ring marks where he’ll land. Left and right move it; A drops at once, B a moment later, C the standard drop; E brings it back. Two seconds, then it drops by itself. The strongest zone they stand in hits. Landing gives back every cooldown, every stock and the Temper' },
  },
  chase: [{ on: 'reel', name: 'Pursuing Drive', mult: 0.66, hits: 1, to: 'down', move: 'driveChase' }],
  assist: { name: 'Forge Drive', type: 'rush', lunge: 3, dmg: 0.5, pose: 'forgeDrive', wind: 'forgeDraw', desc: 'He crosses the stage behind the gauntlet.' },
};
