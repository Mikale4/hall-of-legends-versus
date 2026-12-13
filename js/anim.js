/* ============================================================================
   anim.js -- poses for the jointed voxel rigs, and a poser that eases a rig
   from one pose to the next. A pose names joint rotations in radians
   ([x, y, z]); joints it leaves out go back to rest. `drop` lowers the hips
   (metres), for crouches and lunges.

   Conventions (a figure faces +z, +x is its own left):
   arm x < 0 swings forward and up; forearm x < 0 bends the elbow; a weapon
   held in the fist points along +z, so its angle is uArm + fArm + hand (x),
   0 forward, -pi/2 straight up. Thigh x < 0 lifts the knee, shin x > 0
   bends it. Torso x > 0 leans forward, y > 0 turns toward its own left.
   ========================================================================== */
const P = (o) => o;
const R = Math.PI / 180;
const d = (x, y = 0, z = 0) => [x * R, y * R, z * R];

// idle stances by weapon
export const STANCE = {
  katana: P({ drop: 0.04, torso: d(6, -18), head: d(-4, 16), uArmR: d(-24, 0, 6), fArmR: d(-52), handR: d(20), uArmL: d(-30, 0, -14), fArmL: d(-70), thighL: d(-16), shinL: d(20), thighR: d(10), shinR: d(14), hips: d(0, 10) }),
  sword: P({ drop: 0.03, torso: d(4, 10), head: d(-2, -8), uArmR: d(-18, 0, -8), fArmR: d(-50), handR: d(14), uArmL: d(-26, 0, 6), fArmL: d(-40), thighL: d(-14), shinL: d(16), thighR: d(10), shinR: d(10) }),
  axe: P({ drop: 0.05, torso: d(10, 8), head: d(-6, -6), uArmR: d(-10, 0, -14), fArmR: d(-60), handR: d(10), uArmL: d(-30, 0, 8), fArmL: d(-46), thighL: d(-18), shinL: d(22), thighR: d(12), shinR: d(14) }),
  hammer: P({ drop: 0.03, torso: d(4, 6), uArmR: d(-12, 0, -10), fArmR: d(-56), handR: d(-10), uArmL: d(-20, 0, 10), fArmL: d(-40), thighL: d(-12), shinL: d(14), thighR: d(8), shinR: d(10) }),
  spear: P({ drop: 0.05, torso: d(8, 14), head: d(-6, -12), uArmR: d(-20, 0, -12), fArmR: d(-40), handR: d(40), uArmL: d(-40, 0, 4), fArmL: d(-30), thighL: d(-20), shinL: d(18), thighR: d(14), shinR: d(12) }),
  rapier: P({ drop: 0.04, torso: d(2, -24), head: d(0, 22), uArmR: d(-40, 0, -6), fArmR: d(-24), handR: d(30), uArmL: d(-10, 0, 30), fArmL: d(-80), thighL: d(-22), shinL: d(18), thighR: d(14), shinR: d(10) }),
  tanto: P({ drop: 0.09, torso: d(18, -10), head: d(-14, 8), uArmR: d(-30, 0, -10), fArmR: d(-60), handR: d(0), uArmL: d(-36, 0, 12), fArmL: d(-70), thighL: d(-30), shinL: d(40), thighR: d(16), shinR: d(30) }),
  fists: P({ drop: 0.06, torso: d(8, -14), head: d(-6, 12), uArmR: d(-24, 0, -6), fArmR: d(-104), uArmL: d(-44, 0, 6), fArmL: d(-96), thighL: d(-22), shinL: d(22), thighR: d(14), shinR: d(18) }),
  staff: P({ drop: 0.01, torso: d(2), uArmR: d(-14, 0, -12), fArmR: d(-20), handR: d(0), uArmL: d(-24, 0, 8), fArmL: d(-56), thighL: d(-6), shinL: d(6), thighR: d(4), shinR: d(4) }),
  bow: P({ drop: 0.02, torso: d(2, 10), head: d(0, -8), uArmL: d(-20, 0, 6), fArmL: d(-30), handL: d(60), uArmR: d(-8, 0, -8), fArmR: d(-30), thighL: d(-10), shinL: d(10), thighR: d(8), shinR: d(8) }),
  // a giant's guard: wide feet, hunched forward, the gauntlets low and ready
  // the curator: upright and still, arms easy at his sides, one foot a little ahead (Myriad)
  curator: P({ drop: 0.02, torso: d(2, -8), head: d(-2, 8), uArmR: d(-8, 0, -7), fArmR: d(-18), handR: d(6), uArmL: d(-4, 0, 7), fArmL: d(-14), thighL: d(-9), shinL: d(9), thighR: d(6), shinR: d(4), hips: d(0, 4) }),
  // Ordeal: low and hunched, the lead fist forward, the rear fist by the jaw; awakened: upright, arms open and low
  ascetic: P({ drop: 0.11, torso: d(18, -16), head: d(-16, 14), uArmL: d(-52, 0, 8), fArmL: d(-90), uArmR: d(-28, 0, -10), fArmR: d(-108), thighL: d(-32), shinL: d(36), thighR: d(18), shinR: d(30), hips: d(0, 8) }),
  asceticAwake: P({ drop: 0.09, torso: d(8, -8), head: d(-6, 6), uArmL: d(-24, 0, 26), fArmL: d(-36), handL: d(0, 0, 20), uArmR: d(-18, 0, -26), fArmR: d(-32), handR: d(0, 0, -20), thighL: d(-28), shinL: d(28), thighR: d(18), shinR: d(24) }),
  // Caprice: upright and easy, leaning back a little, the baton low and forward, the other hand on the hip
  showman: P({ drop: 0.02, torso: d(-5, -12), head: d(-8, 14), uArmR: d(-30, 0, -8), fArmR: d(-36), handR: d(80), uArmL: d(10, 0, 32), fArmL: d(-82, -24), thighL: d(-12), shinL: d(10), thighR: d(8), shinR: d(4), hips: d(0, 8) }),
  // Halcyon: low and calm, the lead hand open and forward like a blade, the rear fist at the hip
  halcyon: P({ drop: 0.09, torso: d(14, -20), head: d(-12, 18), uArmL: d(-46, 0, 6), fArmL: d(-56), handL: d(0, 0, 10), uArmR: d(-6, 0, -16), fArmR: d(-84), thighL: d(-30), shinL: d(30), thighR: d(18), shinR: d(26), hips: d(0, 10) }),
  // Crucible: square and heavy, the gauntlet low and forward, the natural left fist up by the jaw
  crucible: P({ drop: 0.09, torso: d(12, 16), head: d(-10, -14), uArmR: d(-30, 0, -16), fArmR: d(-58), handR: d(10), uArmL: d(-46, 0, 14), fArmL: d(-112), thighL: d(-26, 0, 10), shinL: d(26), thighR: d(14, 0, -10), shinR: d(20), hips: d(0, 8) }),
  // Exodus (docs/characters/exodus.md): the Cantor upright, the khakkhara held straight up in his right hand (its angle
  // is uArm + fArm + hand: 0 is upright for a staff built along y), the left hand open before his chest; the Colossus
  // hunched and wide, both giant fists up (the small arms stay folded in prayer on his chest)
  cantor: P({ drop: 0.02, torso: d(2, 6), head: d(-4, -6), uArmR: d(-22, 0, -10), fArmR: d(-48), handR: d(70), uArmL: d(-34, 0, 12), fArmL: d(-84, 0), handL: d(0, 0, -10),
    thighL: d(-10, 0, 4), shinL: d(10), thighR: d(6, 0, -4), shinR: d(6) }),
  colossus: P({ drop: 0.12, torso: d(22, 10), head: d(-20, -8), uArmR: d(-40, 0, -22), fArmR: d(-86), uArmL: d(-50, 0, 22), fArmL: d(-92), thighL: d(-30, 0, 14), shinL: d(30), thighR: d(18, 0, -14), shinR: d(24), hips: d(0, 8) }),
  titan: P({ drop: 0.07, torso: d(14, -12), head: d(-12, 10), uArmR: d(-26, 0, -18), fArmR: d(-74), uArmL: d(-38, 0, 18), fArmL: d(-70), thighL: d(-20, 0, 10), shinL: d(22), thighR: d(12, 0, -10), shinR: d(18), hips: d(0, 8) }),
  // Ruckus (docs/characters/ruckus.md): up on her toes, weight on the front foot, the Mitt cocked low at her hip pointing
  // forward, the left hand up loose by her chin (she bounces on it: the unit's idle bob)
  ruckus: P({ drop: 0.06, torso: d(10, -18, -4), head: d(-8, 14, 6), uArmR: d(-36, 0, -16), fArmR: d(-70), uArmL: d(-24, 0, 26), fArmL: d(-118, -20), handL: d(0, 0, 20),
    thighL: d(-26, 0, 8), shinL: d(30), thighR: d(16, 0, -8), shinR: d(22), hips: d(0, 10, 4) }),
  // Elegy (docs/characters/elegy.md): upright and composed, turned a little side-on, the closed parasol resting on their
  // right shoulder (its angle is uArm + fArm + hand: 0 points it straight ahead, -90 up), the left hand at their waist
  elegy: P({ drop: 0.02, torso: d(2, -12), head: d(-2, 10), uArmR: d(-18, 0, -8), fArmR: d(-112), handR: d(-22), uArmL: d(-12, 0, 14), fArmL: d(-74, 0, 10), handL: d(0, 0, 10),
    thighL: d(-8, 0, 4), shinL: d(8), thighR: d(6, 0, -4), shinR: d(4) }),
  // Cinnabar (docs/characters/cinnabar.md): low and hunched, side-on, the hands loose and low with the fingers spread, as if
  // about to pounce; her weight on the back foot
  cinnabar: P({ drop: 0.1, torso: d(16, -14), head: d(-12, 10), uArmR: d(-28, 0, -14), fArmR: d(-44), handR: d(24), uArmL: d(-12, 0, 18), fArmL: d(-58), handL: d(14),
    thighL: d(-24, 0, 6), shinL: d(30), thighR: d(14, 0, -6), shinR: d(26) }),
  // Palimpsest (docs/characters/palimpsest.md): upright and composed, a little side-on, one hand open by the chest ready to
  // write, the other low and open. The Primordial Form: the mass upright, its tendrils floating out and a little forward
  palimpsest: P({ drop: 0.03, torso: d(4, -12), head: d(-2, 10), uArmR: d(-30, 0, -10), fArmR: d(-74), handR: d(-10), uArmL: d(-14, 0, 12), fArmL: d(-30), handL: d(10),
    thighL: d(-12), shinL: d(12), thighR: d(8), shinR: d(8) }),
  primordial: P({ torso: d(6), head: d(-4), uArmR: d(-30, 0, -30), fArmR: d(-30), uArmL: d(-24, 0, 30), fArmL: d(-34) }),
};

// actions (used across stances)
export const POSE = {
  // Myriad: a hand strike, an arm out that becomes a beast, the mantle flung open, creatures sent out
  claw: P({ drop: 0.03, torso: d(6, 22), head: d(-4, -18), uArmR: d(-82, 0, -4), fArmR: d(-6), handR: d(-10), uArmL: d(-8, 0, 8), fArmL: d(-20), thighL: d(-14), shinL: d(12), thighR: d(10), shinR: d(6) }),
  reach: P({ drop: 0.07, torso: d(12, 34), head: d(-8, -28), uArmR: d(-90, 0, 0), fArmR: d(0), uArmL: d(-14, 0, 16), fArmL: d(-40), thighL: d(-36), shinL: d(26), thighR: d(22), shinR: d(8) }),
  skyCatch: P({ drop: 0.04, torso: d(-14), head: d(-24), uArmR: d(-132, 0, -8), fArmR: d(-4), handR: d(-10), uArmL: d(-126, 0, 8), fArmL: d(-4), handL: d(-10), thighL: d(-50), shinL: d(60), thighR: d(-10), shinR: d(40) }),
  devour: P({ drop: 0.05, torso: d(-4), head: d(-12), uArmR: d(-104, 0, -22), fArmR: d(-6), uArmL: d(-104, 0, 22), fArmL: d(-6), thighL: d(-26), shinL: d(18), thighR: d(14), shinR: d(8) }),
  gore: P({ drop: 0.12, torso: d(30, 30), head: d(-20, -24), uArmR: d(-74, 0, -10), fArmR: d(-4), uArmL: d(-10, 0, 30), fArmL: d(-50), thighL: d(-56), shinL: d(40), thighR: d(30), shinR: d(10) }),
  coatOpen: P({ drop: 0.02, torso: d(-4), head: d(-6), uArmR: d(-30, 0, -55), fArmR: d(-20), uArmL: d(-30, 0, 55), fArmL: d(-20), thighL: d(-10), shinL: d(8), thighR: d(8), shinR: d(4) }),
  sendOut: P({ drop: 0.04, torso: d(6, 20), head: d(-6, -16), uArmR: d(-80, 0, -20), fArmR: d(-10), uArmL: d(-30, 0, 50), fArmL: d(-20), thighL: d(-20), shinL: d(14), thighR: d(12), shinR: d(6) }),
  spread: P({ drop: 0.02, torso: d(-10), head: d(-14), uArmR: d(-120, 0, -70), fArmR: d(-10), uArmL: d(-120, 0, 70), fArmL: d(-10), thighL: d(-16), shinL: d(10), thighR: d(10), shinR: d(6) }),
  wingUp: P({ drop: 0.02, torso: d(-10, 24), head: d(-24, -14), uArmR: d(-160, 0, -20), fArmR: d(-20), uArmL: d(-20, 0, 20), fArmL: d(-40), thighL: d(-24), shinL: d(12), thighR: d(16), shinR: d(14) }),
  beckon: P({ torso: d(0, 10), head: d(-6, -8), uArmR: d(-130, 0, -10), fArmR: d(-60), handR: d(-30), uArmL: d(-6, 0, 8), fArmL: d(-16), thighL: d(-8), shinL: d(6), thighR: d(6), shinR: d(4) }),
  jawsUp: P({ drop: 0.02, torso: d(-18), head: d(-30), uArmR: d(-160, 0, -8), fArmR: d(-6), uArmL: d(-160, 0, 8), fArmL: d(-6), thighL: d(-30), shinL: d(20), thighR: d(14), shinR: d(16) }),
  jawsFwd: P({ drop: 0.05, torso: d(-6, 30), head: d(-20, -24), uArmR: d(-130, 0, -4), fArmR: d(-4), uArmL: d(-20, 0, 30), fArmL: d(-50), thighL: d(-34), shinL: d(24), thighR: d(20), shinR: d(10) }),
  handChest: P({ drop: 0.01, torso: d(-4), head: d(4), uArmR: d(-36, 0, 14), fArmR: d(-116, -20), handR: d(0, 0, 10), uArmL: d(-6, 0, 8), fArmL: d(-16), thighL: d(-6), shinL: d(4), thighR: d(4), shinR: d(2) }),
  adjust: P({ torso: d(-2), head: d(10), uArmR: d(-30, 0, 14), fArmR: d(-124), uArmL: d(-30, 0, -14), fArmL: d(-124), thighL: d(-4), shinL: d(3), thighR: d(3), shinR: d(2) }),
  perch: P({ torso: d(-4, 10), head: d(14, -26), uArmR: d(-74, 0, -14), fArmR: d(-34, 0), handR: d(-6, 0, 20), uArmL: d(-2, 0, 4), fArmL: d(-8), thighL: d(-3), shinL: d(2), thighR: d(2), shinR: d(1) }),
  still: P({ torso: d(-3), head: d(-2), uArmR: d(-2, 0, -4), fArmR: d(-6), uArmL: d(-2, 0, 4), fArmL: d(-6), thighL: d(-2), shinL: d(2), thighR: d(2), shinR: d(1) }),
  reachOut: P({ drop: 0.05, torso: d(10, 26), head: d(-10, -20), uArmR: d(-84, 0, -6), fArmR: d(-10), uArmL: d(-30, 0, 30), fArmL: d(-30), thighL: d(-30), shinL: d(20), thighR: d(18), shinR: d(8) }),
  run: P({ torso: d(22), head: d(-14), uArmR: d(-40, 0, -6), fArmR: d(-60), uArmL: d(-30, 0, 6), fArmL: d(-70), drop: 0.04 }),
  crouch: P({ drop: 0.2, torso: d(28), head: d(-20), thighL: d(-70), shinL: d(110), thighR: d(-50), shinR: d(100), uArmR: d(20, 0, -20), fArmR: d(-40), uArmL: d(20, 0, 20), fArmL: d(-40) }),
  leap: P({ torso: d(-6), thighL: d(-80), shinL: d(110), thighR: d(-40), shinR: d(90), uArmR: d(-150, 0, -10), fArmR: d(-20), uArmL: d(-60, 0, 30), fArmL: d(-30) }),
  raise: P({ drop: 0.04, torso: d(-10, 18), head: d(-10), uArmR: d(-165, 0, -6), fArmR: d(-30), handR: d(-20), uArmL: d(-110, 0, 10), fArmL: d(-40), thighL: d(-20), shinL: d(20), thighR: d(12), shinR: d(10) }),
  chop: P({ drop: 0.12, torso: d(34, -8), head: d(14), uArmR: d(-56, 0, -4), fArmR: d(-4), handR: d(40), uArmL: d(-40, 0, 14), fArmL: d(-20), thighL: d(-50), shinL: d(50), thighR: d(22), shinR: d(20) }),
  slashIn: P({ drop: 0.06, torso: d(10, 40), head: d(0, -30), uArmR: d(-70, 0, 40), fArmR: d(-30), handR: d(10), uArmL: d(-20, 0, 20), fArmL: d(-60), thighL: d(-30), shinL: d(30), thighR: d(16), shinR: d(10) }),
  slashOut: P({ drop: 0.1, torso: d(18, -46), head: d(0, 30), uArmR: d(-80, 0, -60), fArmR: d(-6), handR: d(0), uArmL: d(-10, 0, 30), fArmL: d(-50), thighL: d(-46), shinL: d(44), thighR: d(26), shinR: d(14) }),
  iaiReady: P({ drop: 0.16, torso: d(30, 30), head: d(-20, -24), uArmR: d(10, 0, 30), fArmR: d(-60), handR: d(70), uArmL: d(0, 0, 20), fArmL: d(-70), thighL: d(-60), shinL: d(80), thighR: d(30), shinR: d(40) }),
  upper: P({ drop: 0.02, torso: d(-14, -20), head: d(-20, 10), uArmR: d(-170, 0, -20), fArmR: d(-10), handR: d(-30), uArmL: d(-30, 0, 40), fArmL: d(-30), thighL: d(-30), shinL: d(10), thighR: d(10), shinR: d(30) }),
  low: P({ drop: 0.18, torso: d(36, 20), head: d(-24), uArmR: d(20, 0, -10), fArmR: d(-20), handR: d(60), uArmL: d(-20, 0, 20), fArmL: d(-50), thighL: d(-70), shinL: d(90), thighR: d(30), shinR: d(60) }),
  thrust: P({ drop: 0.14, torso: d(22, -30), head: d(-16, 24), uArmR: d(-88, 0, 0), fArmR: d(0), handR: d(0), uArmL: d(-10, 0, 40), fArmL: d(-30), thighL: d(-60), shinL: d(40), thighR: d(36), shinR: d(4) }),
  draw: P({ drop: 0.02, torso: d(0, 40), head: d(0, -40), uArmL: d(-88, 0, 10), fArmL: d(0), handL: d(0), uArmR: d(-86, 0, -40), fArmR: d(-120), thighL: d(-10), shinL: d(10), thighR: d(16), shinR: d(6) }),
  drawUp: P({ drop: 0.02, torso: d(-14, 40), head: d(-30, -40), uArmL: d(-130, 0, 10), fArmL: d(0), handL: d(0), uArmR: d(-126, 0, -40), fArmR: d(-110), thighL: d(-10), shinL: d(10), thighR: d(16), shinR: d(6) }),
  loose: P({ drop: 0.02, torso: d(0, 36), head: d(0, -36), uArmL: d(-88, 0, 10), fArmL: d(0), uArmR: d(-60, 0, -70), fArmR: d(-40), thighL: d(-10), shinL: d(10), thighR: d(16), shinR: d(6) }),
  cast: P({ drop: 0.03, torso: d(-6, -10), head: d(-6), uArmR: d(-120, 0, -10), fArmR: d(-10), handR: d(-60), uArmL: d(-84, 0, 20), fArmL: d(0), thighL: d(-16), shinL: d(10), thighR: d(10), shinR: d(6) }),
  castHigh: P({ drop: 0, torso: d(-16), head: d(-30), uArmR: d(-170, 0, -10), fArmR: d(0), handR: d(-10), uArmL: d(-150, 0, 30), fArmL: d(0), thighL: d(-6), shinL: d(4) }),
  punchR: P({ drop: 0.08, torso: d(14, 40), head: d(-8, -34), uArmR: d(-90, 0, 0), fArmR: d(-4), uArmL: d(-50, 0, 4), fArmL: d(-110), thighL: d(-40), shinL: d(30), thighR: d(26), shinR: d(10) }),
  punchL: P({ drop: 0.08, torso: d(14, -40), head: d(-8, 34), uArmL: d(-90, 0, 0), fArmL: d(-4), uArmR: d(-50, 0, -4), fArmR: d(-110), thighL: d(-40), shinL: d(30), thighR: d(26), shinR: d(10) }),
  palmUp: P({ drop: 0.0, torso: d(-16, 30), head: d(-26), uArmR: d(-160, 0, -4), fArmR: d(-10), uArmL: d(-20, 0, 30), fArmL: d(-60), thighL: d(-40), shinL: d(10), thighR: d(20), shinR: d(20) }),
  palmLow: P({ drop: 0.2, torso: d(30, 30), head: d(-10, -20), uArmR: d(-80, 0, -4), fArmR: d(-10), uArmL: d(-20, 0, 30), fArmL: d(-90), thighL: d(-80), shinL: d(80), thighR: d(40), shinR: d(60) }),
  kick: P({ drop: -0.02, torso: d(-30, 10), head: d(10), uArmR: d(-30, 0, -60), fArmR: d(-40), uArmL: d(-30, 0, 60), fArmL: d(-40), thighR: d(-150), shinR: d(10), thighL: d(10), shinL: d(20) }),
  bash: P({ drop: 0.12, torso: d(26, 46), head: d(-14, -40), uArmL: d(-74, 0, -20), fArmL: d(-30), uArmR: d(10, 0, -16), fArmR: d(-40), thighL: d(-56), shinL: d(36), thighR: d(30), shinR: d(10) }),
  scoop: P({ drop: 0.18, torso: d(38, 30), head: d(-10, -20), uArmL: d(-40, 0, -10), fArmL: d(-10), uArmR: d(-10, 0, -16), fArmR: d(-60), thighL: d(-70), shinL: d(70), thighR: d(30), shinR: d(60) }),
  hurt: P({ drop: 0.04, torso: d(-22), head: d(-24), uArmL: d(-30, 0, 40), fArmL: d(-30), uArmR: d(-30, 0, -40), fArmR: d(-30), thighL: d(-10), shinL: d(16), thighR: d(10), shinR: d(10) }),
  air: P({ torso: d(-20), head: d(-20), uArmL: d(-120, 0, 50), fArmL: d(-30), uArmR: d(-120, 0, -50), fArmR: d(-30), thighL: d(-50), shinL: d(80), thighR: d(-20), shinR: d(50) }),
  lie: P({ head: d(10, 20), uArmL: d(-20, 0, 60), fArmL: d(-20), uArmR: d(-10, 0, -50), fArmR: d(-30), thighL: d(-10, 0, 6), shinL: d(10), thighR: d(-30, 0, -6), shinR: d(50) }),
  rise: P({ drop: 0.3, torso: d(40), head: d(-20), uArmL: d(10, 0, 20), fArmL: d(-20), uArmR: d(10, 0, -20), fArmR: d(-20), thighL: d(-100), shinL: d(140), thighR: d(-60), shinR: d(120) }),
  charge: P({ drop: 0.1, torso: d(-8), head: d(-16), uArmR: d(-20, 0, -40), fArmR: d(-30), uArmL: d(-20, 0, 40), fArmL: d(-30), thighL: d(-30), shinL: d(30), thighR: d(20), shinR: d(20) }),
  victory: P({ drop: 0, torso: d(-8), head: d(-16), uArmR: d(-172, 0, -8), fArmR: d(-8), handR: d(-30), uArmL: d(-20, 0, 30), fArmL: d(-40), thighL: d(-6), shinL: d(4) }),
  aim: P({ drop: 0.04, torso: d(4, 30), head: d(-4, -30), uArmL: d(-90, 0, -20), fArmL: d(0), handL: d(0), uArmR: d(-30, 0, -10), fArmR: d(-60), thighL: d(-20), shinL: d(10), thighR: d(16), shinR: d(6) }),
  spin: P({ drop: 0.08, torso: d(6), uArmR: d(-90, 0, -80), fArmR: d(0), handR: d(0), uArmL: d(-90, 0, 80), fArmL: d(0), thighL: d(-20), shinL: d(20), thighR: d(10), shinR: d(10) }),
  // the grappler's
  hug: P({ drop: 0.08, torso: d(20), head: d(-14), uArmR: d(-84, 0, 26), fArmR: d(-64), uArmL: d(-84, 0, -26), fArmL: d(-64), thighL: d(-26, 0, 8), shinL: d(26), thighR: d(14, 0, -8), shinR: d(16) }),
  slam: P({ drop: 0.32, torso: d(52), head: d(-30), uArmR: d(-64, 0, 8), fArmR: d(-12), uArmL: d(-64, 0, -8), fArmL: d(-12), thighL: d(-70), shinL: d(90), thighR: d(-34), shinR: d(70) }),
  // holding someone: the hands stay on them (the fight puts the held body on the hands, game.js holds)
  hugLow: P({ drop: 0.3, torso: d(26), head: d(-20), uArmR: d(-84, 0, 26), fArmR: d(-64), uArmL: d(-84, 0, -26), fArmL: d(-64), thighL: d(-80), shinL: d(110), thighR: d(-56), shinR: d(100) }),
  hoist: P({ drop: 0.02, torso: d(-8), head: d(-22), uArmR: d(-172, 0, 10), fArmR: d(-16), uArmL: d(-172, 0, -10), fArmL: d(-16), thighL: d(-16), shinL: d(16), thighR: d(8), shinR: d(8) }),
  collar: P({ drop: 0.1, torso: d(16, 18), head: d(-8, -14), uArmR: d(-82, 0, 8), fArmR: d(-22), uArmL: d(-70, 0, -14), fArmL: d(-56), thighL: d(-40), shinL: d(30), thighR: d(22), shinR: d(14) }),
  hammerUp: P({ drop: 0.02, torso: d(-12), head: d(-16), uArmR: d(-172, 0, -12), fArmR: d(-34), uArmL: d(-172, 0, 12), fArmL: d(-34), thighL: d(-40), shinL: d(50), thighR: d(-20), shinR: d(40) }),
  hammerDown: P({ drop: 0.16, torso: d(38), head: d(-20), uArmR: d(-74, 0, -4), fArmR: d(-8), uArmL: d(-74, 0, 4), fArmL: d(-8), thighL: d(-50), shinL: d(50), thighR: d(24), shinR: d(20) }),
  shoulder: P({ drop: 0.06, torso: d(26, 56), head: d(-10, -40), uArmL: d(-24, 0, 34), fArmL: d(-96), uArmR: d(-14, 0, -30), fArmR: d(-96), thighL: d(-56), shinL: d(44), thighR: d(24), shinR: d(24) }),
  flop: P({ drop: 0.42, torso: d(78), head: d(-46), uArmR: d(-160, 0, -16), fArmR: d(-10), uArmL: d(-160, 0, 16), fArmL: d(-10), thighL: d(-10), shinL: d(30), thighR: d(10), shinR: d(20) }),
  guardUp: P({ drop: 0.08, torso: d(12), head: d(-6), uArmR: d(-56, 0, -14), fArmR: d(-118), uArmL: d(-62, 0, 14), fArmL: d(-118), thighL: d(-24, 0, 8), shinL: d(26), thighR: d(14, 0, -8), shinR: d(18) }),
  // strikes that reach: the limb points where the hitbox is (the contact rule)
  boot: P({ drop: 0.02, torso: d(-16, 14), head: d(8, -10), uArmR: d(-30, 0, -40), fArmR: d(-60), uArmL: d(-40, 0, 40), fArmL: d(-70), thighR: d(-96), shinR: d(4), thighL: d(14), shinL: d(16), hips: d(0, -10) }),
  airBoot: P({ torso: d(-10, 10), head: d(4), uArmR: d(-60, 0, -40), fArmR: d(-40), uArmL: d(-70, 0, 40), fArmL: d(-40), thighR: d(-62), shinR: d(2), thighL: d(-90), shinL: d(120) }),
  lowBoot: P({ drop: 0.25, fwd: 0.1, torso: d(-10, 16), head: d(4, -10), uArmR: d(25, 0, -20), fArmR: d(-60), uArmL: d(10, 0, 30), fArmL: d(-70), thighR: d(-50), shinR: d(10), thighL: d(-96), shinL: d(124), hips: d(0, -14) }),
  sweepLeg: P({ drop: 0.3, fwd: 0.3, torso: d(25, 30), head: d(-20, -20), uArmR: d(20, 0, -30), fArmR: d(-30), uArmL: d(-10, 0, 40), fArmL: d(-40), thighR: d(-75, 0, -6), shinR: d(12), thighL: d(-110), shinL: d(150), hips: d(0, -20) }),
  uppercut: P({ drop: 0.15, fwd: 0.28, torso: d(35, 40), head: d(-24, -28), uArmR: d(-60, 0, -6), fArmR: d(-80), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-36), shinL: d(26), thighR: d(20), shinR: d(18) }),
  forearm: P({ drop: 0.15, fwd: 0.28, torso: d(35, 35), head: d(-24, -22), uArmR: d(-90, 0, -14), fArmR: d(-55), uArmL: d(-30, 0, 30), fArmL: d(-70), thighL: d(-28), shinL: d(20), thighR: d(14), shinR: d(14) }),
  // Furnace Grip's catch: the hand high, where the caught body is held
  catchHigh: P({ drop: 0.04, torso: d(-12, 28), head: d(-14, -20), uArmR: d(-150, 0, -24), fArmR: d(-86), uArmL: d(-30, 0, 30), fArmL: d(-70), thighL: d(-28), shinL: d(20), thighR: d(14), shinR: d(14) }),
  knee: P({ drop: -0.02, torso: d(-8), head: d(-4), uArmR: d(-40, 0, -30), fArmR: d(-60), uArmL: d(-40, 0, 30), fArmL: d(-60), thighR: d(-104), shinR: d(96), thighL: d(6), shinL: d(10) }),
  straight: P({ drop: 0.16, torso: d(28, 52), head: d(-14, -42), uArmR: d(-92, 0, 0), fArmR: d(0), uArmL: d(-40, 0, 20), fArmL: d(-100), thighL: d(-64), shinL: d(52), thighR: d(38), shinR: d(6) }),
  flick: P({ drop: 0.08, torso: d(16, 34), head: d(-10, -28), uArmR: d(-88, 0, 6), fArmR: d(-6), handR: d(-30), uArmL: d(-30, 0, 24), fArmL: d(-80), thighL: d(-36), shinL: d(30), thighR: d(22), shinR: d(10) }),
  stomp: P({ drop: 0.1, torso: d(18), head: d(-10), uArmR: d(-30, 0, -30), fArmR: d(-60), uArmL: d(-30, 0, 30), fArmL: d(-60), thighR: d(-70, 0, -6), shinR: d(20), thighL: d(-10), shinL: d(20) }),
  // Ordeal (WRATHFUL_ASCETIC): his strikes, the energy, the vault and glide, the ritual, the finishing pose
  swiftFist: P({ drop: 0.1, torso: d(14, -30), head: d(-10, 26), uArmL: d(-90, 0, 2), fArmL: d(-4), uArmR: d(-34, 0, -10), fArmR: d(-110), thighL: d(-40), shinL: d(34), thighR: d(24), shinR: d(16) }),
  checkKick: P({ drop: 0.02, torso: d(-14, -10), head: d(10, 8), uArmL: d(-50, 0, 14), fArmL: d(-96), uArmR: d(-30, 0, -14), fArmR: d(-104), thighL: d(-80), shinL: d(6), thighR: d(10), shinR: d(14) }),
  palmWind: P({ drop: 0.1, torso: d(10, -26), head: d(-8, 22), uArmR: d(-20, 0, -10), fArmR: d(-100), handR: d(-40), uArmL: d(-50, 0, 10), fArmL: d(-90), thighL: d(-34), shinL: d(30), thighR: d(20), shinR: d(20) }),
  crushPalm: P({ drop: 0.12, torso: d(18, 30), head: d(-12, -26), uArmR: d(-84, 0, 4), fArmR: d(-12), handR: d(-50), uArmL: d(-40, 0, 16), fArmL: d(-100), thighL: d(-46), shinL: d(40), thighR: d(28), shinR: d(12) }),
  kickWind: P({ drop: 0.02, torso: d(-6, 20), head: d(4, -16), uArmL: d(-40, 0, 20), fArmL: d(-90), uArmR: d(-30, 0, -20), fArmR: d(-90), thighR: d(-90), shinR: d(100), thighL: d(6), shinL: d(12) }),
  roundhouse: P({ drop: 0.0, torso: d(-22, 30), head: d(16, -26), uArmL: d(-40, 0, 40), fArmL: d(-70), uArmR: d(-10, 0, -50), fArmR: d(-40), thighR: d(-92, 0, -8), shinR: d(4), thighL: d(8), shinL: d(10), hips: d(0, 20) }),
  straightWind: P({ drop: 0.1, torso: d(6, -30), head: d(-6, 26), uArmR: d(-10, 0, -20), fArmR: d(-110), uArmL: d(-56, 0, 10), fArmL: d(-80), thighL: d(-30), shinL: d(30), thighR: d(16), shinR: d(24) }),
  destroyer: P({ drop: 0.16, torso: d(26, 50), head: d(-14, -40), uArmR: d(-92, 0, 0), fArmR: d(0), uArmL: d(-36, 0, 22), fArmL: d(-104), thighL: d(-62), shinL: d(50), thighR: d(36), shinR: d(6) }),
  crescent1: P({ drop: 0.0, torso: d(-26, 24), head: d(20, -20), uArmL: d(-40, 0, 40), fArmL: d(-70), uArmR: d(-20, 0, -50), fArmR: d(-40), thighR: d(-112, 0, -10), shinR: d(6), thighL: d(8), shinL: d(10), hips: d(0, 16) }),
  crescent2: P({ drop: 0.0, torso: d(-34, 40), head: d(26, -34), uArmL: d(-30, 0, 50), fArmL: d(-60), uArmR: d(-20, 0, -60), fArmR: d(-30), thighR: d(-135, 0, -12), shinR: d(2), thighL: d(10), shinL: d(12), hips: d(0, 28) }),
  axeUp: P({ drop: 0.0, torso: d(-18), head: d(8), uArmL: d(-50, 0, 30), fArmL: d(-80), uArmR: d(-50, 0, -30), fArmR: d(-80), thighR: d(-165, 0, -4), shinR: d(0), thighL: d(6), shinL: d(8) }),
  axeDown: P({ drop: 0.08, torso: d(14), head: d(-6), uArmL: d(-40, 0, 30), fArmL: d(-80), uArmR: d(-40, 0, -30), fArmR: d(-80), thighR: d(-72, 0, -4), shinR: d(2), thighL: d(-6), shinL: d(20) }),
  crouchJab: P({ drop: 0.3, torso: d(24, -26), head: d(-20, 22), uArmL: d(-80, 0, 4), fArmL: d(-4), uArmR: d(-30, 0, -10), fArmR: d(-110), thighL: d(-80), shinL: d(110), thighR: d(-46), shinR: d(100) }),
  shinKick: P({ drop: 0.3, fwd: 0.1, torso: d(12, -14), head: d(-8, 12), uArmL: d(-40, 0, 16), fArmL: d(-100), uArmR: d(-24, 0, -14), fArmR: d(-104), thighL: d(-62, 0, 4), shinL: d(14), thighR: d(-60), shinR: d(130) }),
  bodyBlow: P({ drop: 0.28, torso: d(26, 34), head: d(-22, -28), uArmR: d(-86, 0, 2), fArmR: d(-6), uArmL: d(-30, 0, 16), fArmL: d(-110), thighL: d(-80), shinL: d(100), thighR: d(-40), shinR: d(100) }),
  lowPierce: P({ drop: 0.42, fwd: 0.05, torso: d(-6, 12), head: d(10, -10), uArmR: d(20, 0, -24), fArmR: d(-60), uArmL: d(14, 0, 30), fArmL: d(-70), thighR: d(-78, 0, -4), shinR: d(6), thighL: d(-100), shinL: d(140), hips: d(0, -10) }),
  risingFist: P({ drop: 0.1, torso: d(6, 30), head: d(-24, -20), uArmR: d(-128, 0, -6), fArmR: d(-6), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-46), shinL: d(36), thighR: d(16), shinR: d(30) }),
  reapSweep: P({ drop: 0.32, fwd: 0.3, torso: d(25, 30), head: d(-20, -20), uArmR: d(20, 0, -30), fArmR: d(-30), uArmL: d(-10, 0, 40), fArmL: d(-40), thighR: d(-78, 0, -6), shinR: d(8), thighL: d(-110), shinL: d(150), hips: d(0, -20) }),
  ascPalm: P({ drop: 0.04, torso: d(4, 28), head: d(-20, -18), uArmR: d(-124, 0, -6), fArmR: d(-8), handR: d(-40), uArmL: d(-30, 0, 30), fArmL: d(-80), thighL: d(-40), shinL: d(20), thighR: d(18), shinR: d(20) }),
  chopDown: P({ drop: 0.12, torso: d(30, 24), head: d(-6, -20), uArmR: d(-70, 0, -4), fArmR: d(-6), handR: d(30), uArmL: d(-36, 0, 20), fArmL: d(-90), thighL: d(-52), shinL: d(46), thighR: d(26), shinR: d(14) }),
  avalanche: P({ drop: 0.2, fwd: 0.15, torso: d(32, 46), head: d(-20, -38), uArmR: d(-94, 0, 0), fArmR: d(0), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-72), shinL: d(60), thighR: d(44), shinR: d(4) }),
  axeRise: P({ drop: 0.0, torso: d(-20, 16), head: d(12, -14), uArmL: d(-40, 0, 30), fArmL: d(-80), uArmR: d(-40, 0, -30), fArmR: d(-80), thighR: d(-140, 0, -6), shinR: d(10), thighL: d(6), shinL: d(10) }),
  axeFall: P({ drop: 0.04, torso: d(6, 10), head: d(-4, -8), uArmL: d(-40, 0, 30), fArmL: d(-80), uArmR: d(-40, 0, -30), fArmR: d(-80), thighR: d(-100, 0, -4), shinR: d(4), thighL: d(-4), shinL: d(14) }),
  cleaver: P({ drop: 0.16, torso: d(36, 20), head: d(-18, -16), uArmR: d(-70, 0, -4), fArmR: d(-10), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-56), shinL: d(50), thighR: d(26), shinR: d(18) }),
  kneeUp: P({ drop: -0.02, torso: d(-12, 10), head: d(-4, -8), uArmR: d(-60, 0, -20), fArmR: d(-90), uArmL: d(-60, 0, 20), fArmL: d(-90), thighR: d(-112), shinR: d(100), thighL: d(4), shinL: d(10) }),
  airJab: P({ torso: d(18, -26), head: d(-14, 22), uArmL: d(-58, 0, 4), fArmL: d(-4), uArmR: d(-40, 0, -20), fArmR: d(-100), thighL: d(-50), shinL: d(80), thighR: d(-20), shinR: d(60) }),
  airCheck: P({ torso: d(-10, -10), head: d(6, 8), uArmL: d(-60, 0, 30), fArmL: d(-80), uArmR: d(-60, 0, -30), fArmR: d(-80), thighL: d(-70), shinL: d(10), thighR: d(-30), shinR: d(80) }),
  airRound: P({ torso: d(-14, 26), head: d(10, -22), uArmL: d(-50, 0, 50), fArmL: d(-60), uArmR: d(-30, 0, -50), fArmR: d(-40), thighR: d(-90, 0, -8), shinR: d(4), thighL: d(-40), shinL: d(90) }),
  airStraight: P({ torso: d(24, 40), head: d(-18, -34), uArmR: d(-62, 0, 0), fArmR: d(0), uArmL: d(-40, 0, 20), fArmL: d(-100), thighL: d(-50), shinL: d(80), thighR: d(-10), shinR: d(50) }),
  fallingHeel: P({ torso: d(16, 14), head: d(-8, -10), uArmL: d(-60, 0, 40), fArmL: d(-60), uArmR: d(-60, 0, -40), fArmR: d(-60), thighR: d(-62, 0, -6), shinR: d(0), thighL: d(-60), shinL: d(110) }),
  diveKick: P({ torso: d(-30, 10), head: d(20, -8), uArmL: d(-120, 0, 30), fArmL: d(-30), uArmR: d(-20, 0, -40), fArmR: d(-50), thighR: d(-55, 0, -4), shinR: d(0), thighL: d(-70), shinL: d(120) }),
  orbGather: P({ drop: 0.1, torso: d(8, 40), head: d(-6, -36), uArmR: d(10, 0, -16), fArmR: d(-80), handR: d(0, 0, 30), uArmL: d(-10, 0, 10), fArmL: d(-90), handL: d(0, 0, -30), thighL: d(-40), shinL: d(36), thighR: d(24), shinR: d(18) }),
  orbPush: P({ drop: 0.12, torso: d(12, -6), head: d(-8, 4), uArmR: d(-88, 0, 8), fArmR: d(-6), handR: d(-60), uArmL: d(-88, 0, -8), fArmL: d(-6), handL: d(-60), thighL: d(-50), shinL: d(44), thighR: d(28), shinR: d(12) }),
  airPush: P({ torso: d(20), head: d(-10), uArmR: d(-55, 0, 8), fArmR: d(-4), handR: d(-50), uArmL: d(-55, 0, -8), fArmL: d(-4), handL: d(-50), thighL: d(-50), shinL: d(80), thighR: d(-20), shinR: d(60) }),
  summit: P({ drop: -0.04, torso: d(12, 30), head: d(-22, -20), uArmR: d(-114, 0, -4), fArmR: d(-6), uArmL: d(-20, 0, 40), fArmL: d(-70), thighL: d(-70), shinL: d(80), thighR: d(10), shinR: d(20) }),
  cyclone: P({ torso: d(-6), uArmL: d(-20, 0, 60), fArmL: d(-40), uArmR: d(-20, 0, -60), fArmR: d(-40), thighR: d(-90, 0, -10), shinR: d(4), thighL: d(-30), shinL: d(70) }),
  cyclone2: P({ torso: d(-6), uArmL: d(-20, 0, 60), fArmL: d(-40), uArmR: d(-20, 0, -60), fArmR: d(-40), thighL: d(90, 0, 10), shinL: d(4), thighR: d(-30), shinR: d(70), hips: d(0, 180) }),
  kilnWind: P({ drop: 0.12, torso: d(10, -36), head: d(-8, 30), uArmR: d(20, 0, -20), fArmR: d(-90), uArmL: d(-60, 0, 10), fArmL: d(-60), thighL: d(-36), shinL: d(30), thighR: d(20), shinR: d(24) }),
  kilnPalm: P({ drop: 0.18, fwd: 0.1, torso: d(26, 50), head: d(-16, -40), uArmR: d(-92, 0, 2), fArmR: d(-2), handR: d(-60), uArmL: d(-20, 0, 30), fArmL: d(-70), thighL: d(-64), shinL: d(52), thighR: d(40), shinR: d(6) }),
  secondFiring: P({ drop: 0.18, fwd: 0.12, torso: d(26, -50), head: d(-16, 40), uArmL: d(-92, 0, -2), fArmL: d(-2), handL: d(-60), uArmR: d(-20, 0, -30), fArmR: d(-70), thighL: d(-64), shinL: d(52), thighR: d(40), shinR: d(6) }),
  vaultTuck: P({ torso: d(30), head: d(20), uArmL: d(-60, 0, 20), fArmL: d(-100), uArmR: d(-60, 0, -20), fArmR: d(-100), thighL: d(-120), shinL: d(140), thighR: d(-120), shinR: d(140) }),
  vaultPalm: P({ torso: d(40), head: d(-10), uArmR: d(-40, 0, -4), fArmR: d(-4), handR: d(-70), uArmL: d(-50, 0, 30), fArmL: d(-60), thighL: d(-80), shinL: d(110), thighR: d(-40), shinR: d(80) }),
  glide: P({ drop: 0.3, fwd: 0.1, torso: d(40), head: d(-34), uArmL: d(30, 0, 20), fArmL: d(-20), uArmR: d(30, 0, -20), fArmR: d(-20), thighL: d(-60), shinL: d(70), thighR: d(10), shinR: d(50) }),
  meditate: P({ drop: 0.72, torso: d(4), head: d(8), uArmL: d(-30, 0, 20), fArmL: d(-40), uArmR: d(-30, 0, -20), fArmR: d(-40), thighL: d(-80, -20, 50), shinL: d(150), thighR: d(-80, 20, -50), shinR: d(150) }),
  kneel: P({ drop: 0.45, torso: d(10), head: d(10), uArmL: d(-20, 0, 14), fArmL: d(-40), uArmR: d(-20, 0, -14), fArmR: d(-40), thighL: d(-90), shinL: d(90), thighR: d(0), shinR: d(90) }),
  breakerWind: P({ drop: 0.16, torso: d(16, -40), head: d(-10, 34), uArmR: d(30, 0, -30), fArmR: d(-100), uArmL: d(-70, 0, 20), fArmL: d(-50), thighL: d(-50), shinL: d(46), thighR: d(30), shinR: d(20) }),
  breakerFist: P({ drop: 0.14, fwd: 0.1, torso: d(10, 50), head: d(-24, -40), uArmR: d(-110, 0, 0), fArmR: d(-2), uArmL: d(-20, 0, 30), fArmL: d(-80), thighL: d(-60), shinL: d(50), thighR: d(36), shinR: d(8) }),
  pyreRaise: P({ drop: 0.06, torso: d(-10, 20), head: d(-24, -16), uArmR: d(-175, 0, -10), fArmR: d(-10), handR: d(-20), uArmL: d(-40, 0, 30), fArmL: d(-70), thighL: d(-30), shinL: d(24), thighR: d(16), shinR: d(18) }),
  pyreBlast: P({ drop: 0.16, fwd: 0.1, torso: d(20, 50), head: d(-16, -40), uArmR: d(-100, 0, 2), fArmR: d(-2), handR: d(-70), uArmL: d(-20, 0, 30), fArmL: d(-70), thighL: d(-60), shinL: d(50), thighR: d(36), shinR: d(6) }),
  pillarFist: P({ drop: 0.5, torso: d(50, 10), head: d(-30), uArmR: d(-30, 0, -6), fArmR: d(-4), uArmL: d(-30, 0, 40), fArmL: d(-60), thighL: d(-90), shinL: d(100), thighR: d(10), shinR: d(110) }),
  emblemBack: P({ drop: 0, torso: d(-2), head: d(4), uArmL: d(-6, 0, 14), fArmL: d(-12), uArmR: d(-6, 0, -14), fArmR: d(-12), thighL: d(-2, 0, 4), shinL: d(2), thighR: d(-2, 0, -4), shinR: d(2) }),
  crossArms: P({ torso: d(-4), head: d(-6), uArmL: d(-40, 0, 20), fArmL: d(-120, -40), uArmR: d(-40, 0, -20), fArmR: d(-120, 40), thighL: d(-4, 0, 6), shinL: d(2), thighR: d(-4, 0, -6), shinR: d(2) }),
  fistOut: P({ torso: d(4, 30), head: d(-4, -24), uArmR: d(-88), fArmR: d(-2), uArmL: d(-10, 0, 10), fArmL: d(-20), thighL: d(-10), shinL: d(6), thighR: d(6), shinR: d(4) }),
  treadL: P({ drop: 0.06, torso: d(14), head: d(10), uArmL: d(14, 0, 10), fArmL: d(-20), uArmR: d(-14, 0, -10), fArmR: d(-24), thighL: d(-34), shinL: d(22), thighR: d(16), shinR: d(14) }),
  treadR: P({ drop: 0.06, torso: d(14), head: d(10), uArmL: d(-14, 0, 10), fArmL: d(-24), uArmR: d(14, 0, -10), fArmR: d(-20), thighR: d(-34), shinR: d(22), thighL: d(16), shinL: d(14) }),
  bowed: P({ drop: 0.03, torso: d(10), head: d(26), uArmL: d(-4, 0, 10), fArmL: d(-10), uArmR: d(-4, 0, -10), fArmR: d(-10), thighL: d(-4, 0, 4), shinL: d(4), thighR: d(-2, 0, -4), shinR: d(2) }),
  introClench: P({ torso: d(-6), head: d(-14), uArmR: d(-60, 0, -10), fArmR: d(-110), uArmL: d(-6, 0, 10), fArmL: d(-14) }),
  toss: P({ drop: 0.02, torso: d(-24, -20), head: d(-24), uArmR: d(-150, 0, -10), fArmR: d(-20), handR: d(-50), uArmL: d(-60, 0, 30), fArmL: d(-30), thighL: d(-40), shinL: d(20), thighR: d(16), shinR: d(20) }),

  // Caprice (AZURE_HERETIC): casual, theatrical strikes; the baton (right hand) points along hand x + forearm + arm
  capJab: P({ drop: 0.04, torso: d(6, -28), head: d(-6, 24), uArmL: d(-88, 0, 2), fArmL: d(-4), uArmR: d(-24, 0, -12), fArmR: d(-46), handR: d(80), thighL: d(-26), shinL: d(20), thighR: d(14), shinR: d(10) }),
  capKick: P({ drop: 0.0, torso: d(-18, 12), head: d(10, -10), uArmR: d(-18, 0, -34), fArmR: d(-36), handR: d(70), uArmL: d(10, 0, 34), fArmL: d(-82, -24), thighR: d(-84, 0, -6), shinR: d(6), thighL: d(8), shinL: d(10), hips: d(0, 12) }),
  capTwist: P({ drop: 0.08, torso: d(10, -42), head: d(-8, 34), uArmR: d(22, 0, -20), fArmR: d(-92), handR: d(40), uArmL: d(-50, 0, 14), fArmL: d(-80), thighL: d(-34), shinL: d(28), thighR: d(20), shinR: d(20) }),
  curtainCall: P({ drop: 0.02, torso: d(-6, 38), head: d(-22, -28), uArmR: d(-148, 0, -6), fArmR: d(-8), handR: d(40), uArmL: d(-20, 0, 34), fArmL: d(-60), thighL: d(-32), shinL: d(20), thighR: d(10), shinR: d(18) }),
  batonThrust: P({ drop: 0.1, fwd: 0.3, torso: d(16, 66), head: d(-10, -44), uArmR: d(-96, 0, 0), fArmR: d(0), handR: d(86), uArmL: d(-12, 0, 40), fArmL: d(-48), thighL: d(-60), shinL: d(44), thighR: d(40), shinR: d(4) }),
  finaleUp: P({ drop: 0.0, torso: d(-22, 20), head: d(-14, -14), uArmR: d(-176, 0, -14), fArmR: d(-20), handR: d(30), uArmL: d(-40, 0, 36), fArmL: d(-40), thighL: d(-24), shinL: d(12), thighR: d(12), shinR: d(10) }),
  finaleDown: P({ drop: 0.14, torso: d(34, 26), head: d(-14, -20), uArmR: d(-74, 0, -4), fArmR: d(-6), handR: d(80), uArmL: d(10, 0, 40), fArmL: d(-40), thighL: d(-54), shinL: d(48), thighR: d(26), shinR: d(14) }),
  capLow: P({ drop: 0.32, fwd: 0.08, torso: d(8, -16), head: d(-6, 14), uArmL: d(-30, 0, 18), fArmL: d(-90), uArmR: d(-16, 0, -14), fArmR: d(-60), handR: d(80), thighL: d(-64, 0, 4), shinL: d(10), thighR: d(-62), shinR: d(132) }),
  slyLow: P({ drop: 0.4, fwd: 0.12, torso: d(-8, 14), head: d(12, -12), uArmR: d(24, 0, -26), fArmR: d(-50), handR: d(60), uArmL: d(16, 0, 32), fArmL: d(-70), thighR: d(-80, 0, -4), shinR: d(4), thighL: d(-100), shinL: d(140), hips: d(0, -10) }),
  improv: P({ drop: 0.06, torso: d(2, 32), head: d(-26, -22), uArmR: d(-150, 0, -4), fArmR: d(-4), handR: d(20), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-50), shinL: d(40), thighR: d(18), shinR: d(32) }),
  curtainSweep: P({ drop: 0.34, fwd: 0.3, torso: d(22, 30), head: d(-18, -20), uArmR: d(20, 0, -30), fArmR: d(-30), handR: d(60), uArmL: d(-10, 0, 40), fArmL: d(-40), thighR: d(-80, 0, -6), shinR: d(6), thighL: d(-112), shinL: d(150), hips: d(0, -20) }),
  monologue: P({ drop: 0.04, torso: d(-2, -30), head: d(-22, 20), uArmL: d(-134, 0, 6), fArmL: d(-8), uArmR: d(-30, 0, -24), fArmR: d(-50), handR: d(80), thighL: d(-38), shinL: d(22), thighR: d(18), shinR: d(20) }),
  dancingStep: P({ drop: 0.0, fwd: 0.1, torso: d(-22, 26), head: d(16, -22), uArmR: d(-60, 0, -50), fArmR: d(-20), handR: d(70), uArmL: d(-30, 0, 60), fArmL: d(-30), thighR: d(-96, 0, -8), shinR: d(4), thighL: d(10), shinL: d(14), hips: d(0, 18) }),
  mainEvent: P({ drop: 0.2, fwd: 0.16, torso: d(30, 50), head: d(-18, -40), uArmR: d(-94, 0, 0), fArmR: d(0), handR: d(90), uArmL: d(-20, 0, 40), fArmL: d(-40), thighL: d(-72), shinL: d(58), thighR: d(44), shinR: d(4) }),
  retreatKick: P({ drop: 0.02, torso: d(-24, 14), head: d(14, -10), uArmR: d(-10, 0, -40), fArmR: d(-40), handR: d(60), uArmL: d(10, 0, 40), fArmL: d(-60), thighR: d(-78, 0, -6), shinR: d(8), thighL: d(14), shinL: d(16), hips: d(0, 12) }),
  capAirJab: P({ torso: d(16, -26), head: d(-14, 22), uArmL: d(-62, 0, 4), fArmL: d(-4), uArmR: d(-40, 0, -24), fArmR: d(-60), handR: d(70), thighL: d(-50), shinL: d(80), thighR: d(-20), shinR: d(60) }),
  capAirKick: P({ torso: d(-14, 24), head: d(10, -20), uArmL: d(-40, 0, 50), fArmL: d(-60), uArmR: d(-30, 0, -50), fArmR: d(-40), handR: d(70), thighR: d(-88, 0, -8), shinR: d(4), thighL: d(-40), shinL: d(90) }),
  descent: P({ torso: d(26, 30), head: d(-16, -24), uArmR: d(-50, 0, -4), fArmR: d(-4), handR: d(80), uArmL: d(-40, 0, 40), fArmL: d(-60), thighL: d(-50), shinL: d(90), thighR: d(-20), shinR: d(60) }),
  punchlineDive: P({ torso: d(30, 10), head: d(-10, -8), uArmR: d(-30, 0, -6), fArmR: d(-4), handR: d(80), uArmL: d(-120, 0, 30), fArmL: d(-30), thighL: d(-80), shinL: d(110), thighR: d(-40), shinR: d(80) }),
  airFinale: P({ torso: d(-20, 30), head: d(14, -26), uArmL: d(-50, 0, 50), fArmL: d(-60), uArmR: d(-20, 0, -60), fArmR: d(-30), handR: d(60), thighR: d(-92, 0, -10), shinR: d(2), thighL: d(-50), shinL: d(100), hips: d(0, 20) }),
  // the targeting: the baton up and conducting; the shoulder and arm point it (game.js aimArmAdd)
  conduct: P({ drop: 0.02, torso: d(-8, 20), head: d(-10, -16), uArmR: d(-120, 0, -16), fArmR: d(-30), handR: d(40), uArmL: d(10, 0, 32), fArmL: d(-82, -24), thighL: d(-14), shinL: d(10), thighR: d(8), shinR: d(4), hips: d(0, 8) }),
  conduct2: P({ drop: 0.03, torso: d(-4, 30), head: d(-6, -24), uArmR: d(-96, 0, -4), fArmR: d(-6), handR: d(90), uArmL: d(-30, 0, 40), fArmL: d(-50), thighL: d(-18), shinL: d(12), thighR: d(10), shinR: d(6), hips: d(0, 10) }),
  windWatch: P({ drop: 0.03, torso: d(6, -8), head: d(18, 6), uArmL: d(-50, 0, -10), fArmL: d(-90, 20), handL: d(0, 0, 20), uArmR: d(-40, 0, 8), fArmR: d(-100, -20), handR: d(40), thighL: d(-10), shinL: d(8), thighR: d(6), shinR: d(4) }),
  betweenActs: P({ drop: 0.04, torso: d(-10), head: d(-16), uArmR: d(-30, 0, -40), fArmR: d(-60), handR: d(30), uArmL: d(-30, 0, 40), fArmL: d(-60), thighL: d(-8), shinL: d(6), thighR: d(6), shinR: d(4) }),
  lob: P({ drop: 0.04, torso: d(-14, 24), head: d(-16, -20), uArmL: d(-120, 0, 10), fArmL: d(-20), handL: d(-30), uArmR: d(-24, 0, -20), fArmR: d(-40), handR: d(70), thighL: d(-26), shinL: d(16), thighR: d(14), shinR: d(10) }),
  pratfall: P({ drop: 0.62, fwd: 0.1, torso: d(70), head: d(-20), uArmL: d(-120, 0, 20), fArmL: d(-90), uArmR: d(-120, 0, -20), fArmR: d(-90), handR: d(0), thighL: d(-130), shinL: d(150), thighR: d(-130), shinR: d(150) }),
  bowLow: P({ drop: 0.04, torso: d(42), head: d(10), uArmR: d(-60, 0, 10), fArmR: d(-90, -20), handR: d(90), uArmL: d(30, 0, 40), fArmL: d(-30), thighL: d(-20), shinL: d(10), thighR: d(16), shinR: d(6) }),
  leanBack: P({ drop: 0.03, torso: d(-30, -10), head: d(-10, 10), uArmR: d(-20, 0, -40), fArmR: d(-30), handR: d(70), uArmL: d(-20, 0, 40), fArmL: d(-30), thighL: d(-30), shinL: d(30), thighR: d(30), shinR: d(20) }),
  placeMark: P({ drop: 0.02, torso: d(6, 30), head: d(-6, -24), uArmR: d(-80, 0, -10), fArmR: d(-10), handR: d(60), uArmL: d(10, 0, 32), fArmL: d(-82, -24), thighL: d(-20), shinL: d(14), thighR: d(10), shinR: d(6) }),
  starBurst: P({ torso: d(-10), head: d(16), uArmR: d(-10, 0, -60), fArmR: d(-10), handR: d(80), uArmL: d(-10, 0, 60), fArmL: d(-10), thighL: d(-60), shinL: d(90), thighR: d(-60), shinR: d(90) }),
  snapUp: P({ drop: 0.0, torso: d(-6, 16), head: d(-10, -14), uArmL: d(-150, 0, 20), fArmL: d(-40), handL: d(-20), uArmR: d(-30, 0, -10), fArmR: d(-40), handR: d(80), thighL: d(-10), shinL: d(8), thighR: d(8), shinR: d(4) }),
  oneFinger: P({ drop: 0.0, torso: d(-2, 10), head: d(-4, -6), uArmL: d(-100, 0, 10), fArmL: d(-90), handL: d(-20), uArmR: d(-20, 0, -10), fArmR: d(-40), handR: d(80), thighL: d(-6), shinL: d(4), thighR: d(4), shinR: d(2) }),
  laugh: P({ drop: 0.02, torso: d(-16, 6), head: d(-30, -4), uArmL: d(-24, 0, 8), fArmL: d(-110, 30), uArmR: d(-40, 0, -30), fArmR: d(-40), handR: d(70), thighL: d(-8), shinL: d(6), thighR: d(6), shinR: d(4) }),
  monocle: P({ drop: 0.0, torso: d(-4), head: d(6, -6), uArmL: d(-30, 0, 10), fArmL: d(-80, -10), uArmR: d(-70, 0, 26), fArmR: d(-130, -10), handR: d(10), thighL: d(-6), shinL: d(4), thighR: d(4), shinR: d(2) }),
  strollB: P({ drop: 0.02, torso: d(-6, 6), head: d(-4, 10), uArmR: d(-20, 0, -8), fArmR: d(-30), handR: d(80), uArmL: d(16, 0, 30), fArmL: d(-82, -24), thighL: d(18), shinL: d(10), thighR: d(-26), shinR: d(14) }),
  shrug: P({ drop: 0.0, torso: d(-4), head: d(-6, 0, 12), uArmL: d(0, 0, 48), fArmL: d(-80), handL: d(0, 0, -20), uArmR: d(0, 0, -48), fArmR: d(-80), handR: d(70), thighL: d(-4), shinL: d(2), thighR: d(4), shinR: d(2) }),
  // his entrance, looking the wrong way: a hand shading his eyes, peering one way, then the other
  peer: P({ drop: 0.0, torso: d(-2, 12), head: d(-8, 28), uArmR: d(-118, 0, 12), fArmR: d(-104), handR: d(10), uArmL: d(14, 0, 30), fArmL: d(-92, -20), thighL: d(-6), shinL: d(4), thighR: d(4), shinR: d(2) }),
  peer2: P({ drop: 0.0, torso: d(-2, -12), head: d(-8, -28), uArmR: d(-118, 0, 12), fArmR: d(-104), handR: d(10), uArmL: d(14, 0, 30), fArmL: d(-92, -20), thighL: d(-6), shinL: d(4), thighR: d(4), shinR: d(2) }),
  // victory 2: in the conjured chair, legs crossed, talking the fight over (drop set to the seat by the show)
  sitCross: P({ drop: 0.42, torso: d(-10), head: d(-6, 8), uArmL: d(-14, 0, 24), fArmL: d(-56), handL: d(10), uArmR: d(-30, 0, -14), fArmR: d(-84), handR: d(50), thighL: d(-88, 0, -4), shinL: d(88), thighR: d(-100, 0, 14), shinR: d(62) }),
  sitTalk: P({ drop: 0.42, torso: d(-6, 6), head: d(-10, 14), uArmL: d(-14, 0, 24), fArmL: d(-56), handL: d(10), uArmR: d(-66, 0, -30), fArmR: d(-44), handR: d(70), thighL: d(-88, 0, -4), shinL: d(88), thighR: d(-100, 0, 14), shinR: d(62) }),
  // Halcyon: a Streak (flat and low, the lead hand cutting ahead, the other swept back), rising and diving ones
  streakDash: P({ drop: 0.32, fwd: 0.15, torso: d(50, 12), head: d(-40, -10), uArmL: d(-72, 0, 8), fArmL: d(-6), handL: d(0, 0, 10), uArmR: d(40, 0, -24), fArmR: d(-10), thighL: d(-70), shinL: d(64), thighR: d(30), shinR: d(40) }),
  streakRise: P({ torso: d(8, 20), head: d(-22, -10), uArmR: d(-150, 0, -6), fArmR: d(-6), uArmL: d(30, 0, 20), fArmL: d(-20), thighL: d(-84), shinL: d(96), thighR: d(10), shinR: d(30) }),
  streakDive: P({ torso: d(58), head: d(-46), uArmL: d(-62, 0, 10), fArmL: d(-4), uArmR: d(32, 0, -20), fArmR: d(-10), thighL: d(-30), shinL: d(44), thighR: d(10), shinR: d(30) }),
  // a dart: the hand cocked across the body, then flicked out
  dartWind: P({ drop: 0.06, torso: d(6, 36), head: d(-6, -30), uArmR: d(-60, 0, 40), fArmR: d(-110), handR: d(0, 0, 20), uArmL: d(-30, 0, 20), fArmL: d(-70), thighL: d(-24), shinL: d(24), thighR: d(14), shinR: d(16) }),
  dartFlick: P({ drop: 0.07, torso: d(10, -30), head: d(-8, 26), uArmR: d(-86, 0, -6), fArmR: d(-4), handR: d(-20), uArmL: d(-10, 0, 30), fArmL: d(-60), thighL: d(-30), shinL: d(28), thighR: d(18), shinR: d(18) }),
  // Still Water: upright and still, the lead palm raised flat like a mirror, the other low; Mirror Lake's palm out of it
  stillWater: P({ drop: 0.08, torso: d(2, -12), head: d(-4, 10), uArmL: d(-74, 0, -12), fArmL: d(-44), handL: d(-50), uArmR: d(-26, 0, -20), fArmR: d(-74), handR: d(0, 0, -30), thighL: d(-26), shinL: d(26), thighR: d(16), shinR: d(20) }),
  mirrorLake: P({ drop: 0.14, fwd: 0.08, torso: d(20, -40), head: d(-14, 34), uArmL: d(-92, 0, -2), fArmL: d(-2), handL: d(-70), uArmR: d(-20, 0, -30), fArmR: d(-80), thighL: d(-56), shinL: d(50), thighR: d(34), shinR: d(8) }),
  // his victories: hands pressed together at the chest, then a bow over them
  palmsTogether: P({ drop: 0.0, torso: d(-2), head: d(0), uArmL: d(-40, 0, -22), fArmL: d(-96, 30), handL: d(0, 0, -20), uArmR: d(-40, 0, 22), fArmR: d(-96, -30), handR: d(0, 0, 20), thighL: d(-4, 0, 4), shinL: d(2), thighR: d(-4, 0, -4), shinR: d(2) }),
  palmsBow: P({ drop: 0.02, torso: d(30), head: d(16), uArmL: d(-40, 0, -22), fArmL: d(-96, 30), handL: d(0, 0, -20), uArmR: d(-40, 0, 22), fArmR: d(-96, -30), handR: d(0, 0, 20), thighL: d(-8, 0, 4), shinL: d(4), thighR: d(-8, 0, -4), shinR: d(4) }),
  // an install: arms open wide and up, chest lifted
  jadeRise: P({ drop: 0.02, torso: d(-12), head: d(-20), uArmL: d(-120, 0, 50), fArmL: d(-20), uArmR: d(-120, 0, -50), fArmR: d(-20), thighL: d(-6, 0, 6), shinL: d(4), thighR: d(-6, 0, -6), shinR: d(4) }),
  // a wall: climbing it (turned to face it, hand over hand, a knee up), then crouched against it looking out, a hand behind on it
  wallClimb: P({ hips: d(0, 180), torso: d(6), head: d(-20), uArmL: d(-160, 0, 14), fArmL: d(-20), uArmR: d(-100, 0, -14), fArmR: d(-60), thighL: d(-80), shinL: d(100), thighR: d(-10), shinR: d(40) }),
  wallClimb2: P({ hips: d(0, 180), torso: d(6), head: d(-20), uArmL: d(-100, 0, 14), fArmL: d(-60), uArmR: d(-160, 0, -14), fArmR: d(-20), thighL: d(-10), shinL: d(40), thighR: d(-80), shinR: d(100) }),
  wallCling: P({ drop: 0.1, torso: d(16, -14), head: d(-14, 12), uArmL: d(-50, 0, 10), fArmL: d(-60), uArmR: d(50, 0, -30), fArmR: d(-30), handR: d(40), thighL: d(-90), shinL: d(110), thighR: d(-50), shinR: d(90) }),
  // Crucible: Forge Drive (the gauntlet drawn back low, then driven out flat with everything behind it), Quench Guard
  // (the gauntlet across his upper body, crouched behind it), a punch into the floor, the kinetic burst off the left
  // palm, a backward-leaning elbow, Dominion Step, the gauntlet's grab, Overclocked Systems (the gauntlet raised to
  // his face), Unbreakable Will (the fist raised), Heaven's Anvil's drop (gauntlet first, straight down)
  forgeDraw: P({ drop: 0.24, torso: d(26, -44), head: d(-22, 40), uArmR: d(38, 0, -22), fArmR: d(-96), uArmL: d(-64, 0, 16), fArmL: d(-50), thighL: d(-64), shinL: d(62), thighR: d(38), shinR: d(28), hips: d(0, 10) }),
  forgeDrive: P({ drop: 0.22, fwd: 0.2, torso: d(38, 40), head: d(-32, -34), uArmR: d(-94, 0, 0), fArmR: d(-2), uArmL: d(14, 0, 30), fArmL: d(-50), thighL: d(-72), shinL: d(60), thighR: d(44), shinR: d(8) }),
  quench: P({ drop: 0.16, torso: d(14, 26), head: d(-12, -20), uArmR: d(-80, 0, 8), fArmR: d(-96, 44), uArmL: d(-26, 0, 22), fArmL: d(-104), thighL: d(-36, 0, 12), shinL: d(40), thighR: d(22, 0, -12), shinR: d(30) }),
  earthPunch: P({ drop: 0.42, fwd: 0.1, torso: d(48, 18), head: d(-30, -12), uArmR: d(-36, 0, -8), fArmR: d(-6), uArmL: d(-10, 0, 34), fArmL: d(-60), thighL: d(-84, 0, 8), shinL: d(88), thighR: d(26), shinR: d(104) }),
  burstWind: P({ drop: 0.06, torso: d(6, 30), head: d(-6, -26), uArmL: d(-50, 0, -36), fArmL: d(-110), handL: d(0, 0, -20), uArmR: d(-26, 0, -18), fArmR: d(-66), thighL: d(-24), shinL: d(24), thighR: d(14), shinR: d(16) }),
  burstPalm: P({ drop: 0.08, torso: d(8, -32), head: d(-8, 28), uArmL: d(-88, 0, 4), fArmL: d(-6), handL: d(-60), uArmR: d(-26, 0, -18), fArmR: d(-70), thighL: d(-32), shinL: d(28), thighR: d(18), shinR: d(18) }),
  elbowCheck: P({ drop: 0.05, torso: d(-8, -36), head: d(-4, 30), uArmL: d(-82, 0, -20), fArmL: d(-136), uArmR: d(-24, 0, -16), fArmR: d(-64), thighL: d(-12), shinL: d(14), thighR: d(20), shinR: d(18) }),
  domStep: P({ drop: 0.14, fwd: 0.1, torso: d(20, 30), head: d(-16, -24), uArmR: d(-60, 0, 6), fArmR: d(-100, 40), uArmL: d(-40, 0, 16), fArmL: d(-100), thighL: d(-50), shinL: d(46), thighR: d(30), shinR: d(20) }),
  gauntletGrip: P({ drop: 0.1, fwd: 0.1, torso: d(18, 34), head: d(-14, -28), uArmR: d(-84, 0, -2), fArmR: d(-14), handR: d(-10), uArmL: d(-30, 0, 26), fArmL: d(-80), thighL: d(-40), shinL: d(36), thighR: d(26), shinR: d(14) }),
  overclock: P({ drop: 0.04, torso: d(-6, 10), head: d(-4, 14), uArmR: d(-60, 0, -10), fArmR: d(-112, 30), handR: d(0, 0, -20), uArmL: d(-10, 0, 20), fArmL: d(-20), thighL: d(-14, 0, 8), shinL: d(12), thighR: d(-14, 0, -8), shinR: d(12) }),
  willRaise: P({ drop: 0.0, torso: d(-12), head: d(-22), uArmR: d(-160, 0, -10), fArmR: d(-20), uArmL: d(-10, 0, 30), fArmL: d(-90), thighL: d(-12, 0, 8), shinL: d(8), thighR: d(-12, 0, -8), shinR: d(8) }),
  anvilDrop: P({ torso: d(66), head: d(-50), uArmR: d(-64, 0, -6), fArmR: d(-4), uArmL: d(20, 0, 30), fArmL: d(-40), thighL: d(-30), shinL: d(56), thighR: d(10), shinR: d(44) }),
  // Exodus: the Cantor's staff and energy work (exArc/exReach/exRise: the energy drawn is the hitbox), the Colossus's smites
  exGuard: P({ drop: 0.06, torso: d(8, 10), head: d(-6, -8), uArmR: d(-26, 0, -10), fArmR: d(-56), handR: d(80), uArmL: d(-78, 0, 6), fArmL: d(-40), handL: d(-50), thighL: d(-18, 0, 8), shinL: d(18), thighR: d(10, 0, -8), shinR: d(12) }),
  exVolley: P({ drop: 0.08, torso: d(10, 34), head: d(-8, -30), uArmR: d(-92, 0, 4), fArmR: d(-4), handR: d(70), uArmL: d(-30, 0, 24), fArmL: d(-96), thighL: d(-34), shinL: d(28), thighR: d(22), shinR: d(14) }),
  exWall: P({ drop: 0.04, torso: d(0, -14), head: d(-6, 10), uArmR: d(-24, 0, -10), fArmR: d(-48), handR: d(70), uArmL: d(-140, 0, 10), fArmL: d(-14), handL: d(-40), thighL: d(-22), shinL: d(16), thighR: d(14), shinR: d(10) }),
  exLob: P({ drop: 0.06, torso: d(-4, 20), head: d(-10, -16), uArmR: d(-150, 0, -6), fArmR: d(-10), handR: d(150), uArmL: d(-40, 0, 26), fArmL: d(-80), thighL: d(-28), shinL: d(22), thighR: d(16), shinR: d(12) }),
  exArc: P({ drop: 0.06, torso: d(-8, 30), head: d(-22, -24), uArmR: d(-160, 0, -10), fArmR: d(-6), handR: d(160), uArmL: d(-30, 0, 30), fArmL: d(-80), thighL: d(-36), shinL: d(30), thighR: d(20), shinR: d(14) }),
  exDraw: P({ drop: 0.08, torso: d(6, -36), head: d(-6, 32), uArmR: d(-40, 0, -24), fArmR: d(-70), handR: d(110), uArmL: d(-60, 0, 10), fArmL: d(-60), thighL: d(-24), shinL: d(20), thighR: d(16), shinR: d(14) }),
  exReach: P({ drop: 0.14, fwd: 0.12, torso: d(20, 40), head: d(-16, -34), uArmR: d(-92, 0, 0), fArmR: d(-2), handR: d(184), uArmL: d(-20, 0, 34), fArmL: d(-70), thighL: d(-60), shinL: d(50), thighR: d(34), shinR: d(8) }),
  exRise: P({ drop: 0.12, torso: d(14, 20), head: d(-26, -14), uArmR: d(-60, 0, -14), fArmR: d(-40), handR: d(100), uArmL: d(-150, 0, 16), fArmL: d(-10), handL: d(-60), thighL: d(-40), shinL: d(34), thighR: d(18), shinR: d(20) }),
  exAirDown: P({ torso: d(30, 20), head: d(-10, -14), uArmR: d(-40, 0, -6), fArmR: d(-10), handR: d(140), uArmL: d(-30, 0, 30), fArmL: d(-80), thighL: d(-60), shinL: d(80), thighR: d(-20), shinR: d(60) }),
  exDrift: P({ drop: 0.02, torso: d(-10, 10), head: d(-4, -6), uArmR: d(-22, 0, -14), fArmR: d(-48), handR: d(70), uArmL: d(-20, 0, 40), fArmL: d(-30), thighL: d(-8), shinL: d(30), thighR: d(-4), shinR: d(40) }),
  exHorizon: P({ drop: 0.02, torso: d(-14), head: d(-26), uArmR: d(-170, 0, -6), fArmR: d(-4), handR: d(170), uArmL: d(-40, 0, 40), fArmL: d(-40), handL: d(-40), thighL: d(-8, 0, 8), shinL: d(6), thighR: d(-8, 0, -8), shinR: d(6) }),
  exChange: P({ drop: 0.16, torso: d(30), head: d(-30), uArmR: d(-30, 0, -40), fArmR: d(-60), uArmL: d(-30, 0, 40), fArmL: d(-60), thighL: d(-30, 0, 14), shinL: d(36), thighR: d(-30, 0, -14), shinR: d(36) }),
  exGather: P({ drop: 0.1, torso: d(4, -20), head: d(-10, 16), uArmR: d(-50, 0, 10), fArmR: d(-60, -20), uArmL: d(-50, 0, -10), fArmL: d(-60, 20), thighL: d(-30, 0, 10), shinL: d(26), thighR: d(18, 0, -10), shinR: d(18) }),
  exJab: P({ drop: 0.1, torso: d(16, -30), head: d(-10, 24), uArmL: d(-88, 0, 4), fArmL: d(-6), uArmR: d(-40, 0, -22), fArmR: d(-90), thighL: d(-40), shinL: d(34), thighR: d(24), shinR: d(16) }),
  exSmiteR: P({ drop: 0.16, fwd: 0.14, torso: d(26, 48), head: d(-16, -40), uArmR: d(-90, 0, 0), fArmR: d(0), uArmL: d(-40, 0, 26), fArmL: d(-96), thighL: d(-60), shinL: d(48), thighR: d(36), shinR: d(8) }),
  exSmiteL: P({ drop: 0.16, fwd: 0.14, torso: d(26, -48), head: d(-16, 40), uArmL: d(-90, 0, 0), fArmL: d(0), uArmR: d(-40, 0, -26), fArmR: d(-96), thighL: d(-60), shinL: d(48), thighR: d(36), shinR: d(8) }),
  exSmiteBig: P({ drop: 0.2, fwd: 0.2, torso: d(30, 30), head: d(-20, -24), uArmR: d(-92, 0, 4), fArmR: d(0), uArmL: d(-84, 0, -10), fArmL: d(-6), thighL: d(-70), shinL: d(56), thighR: d(40), shinR: d(6) }),
  exLowFist: P({ drop: 0.4, fwd: 0.1, torso: d(44, 30), head: d(-30, -24), uArmR: d(-50, 0, -4), fArmR: d(-4), uArmL: d(-20, 0, 30), fArmL: d(-80), thighL: d(-80, 0, 8), shinL: d(84), thighR: d(26), shinR: d(100) }),
  exLowSweep: P({ drop: 0.44, fwd: 0.1, torso: d(46, 50), head: d(-30, -40), uArmR: d(-48, 0, -30), fArmR: d(-2), uArmL: d(-20, 0, 30), fArmL: d(-80), thighL: d(-84, 0, 8), shinL: d(88), thighR: d(28), shinR: d(104) }),
  stroll: P({ drop: 0.02, torso: d(-6, -6), head: d(-4, 10), uArmR: d(-20, 0, -8), fArmR: d(-30), handR: d(80), uArmL: d(16, 0, 30), fArmL: d(-82, -24), thighL: d(-26), shinL: d(14), thighR: d(18), shinR: d(10) }),
  // Ruckus: the Mitt aimed (level, up, down) and drawn back for it; an upward swing of a construct off the Mitt (the
  // construct drawn is the hitbox: area); a toss, a wave, the leap's tuck, the dial turned for a Remix, her laugh, a
  // shy toss for the ultimate, sitting on the floor after it; her guard behind the Mitt
  rkGuard: P({ drop: 0.1, torso: d(12, 14), head: d(-6, -12), uArmR: d(-76, 0, 12), fArmR: d(-96, 36), uArmL: d(-50, 0, -6), fArmL: d(-118), thighL: d(-26, 0, 10), shinL: d(28), thighR: d(16, 0, -10), shinR: d(20) }),
  rkAimWind: P({ drop: 0.08, torso: d(4, -30), head: d(-6, 26), uArmR: d(14, 0, -22), fArmR: d(-96), uArmL: d(-64, 0, 18), fArmL: d(-56), thighL: d(-24), shinL: d(24), thighR: d(16), shinR: d(16) }),
  rkAim: P({ drop: 0.08, fwd: 0.06, torso: d(8, 32), head: d(-6, -26), uArmR: d(-90, 0, -2), fArmR: d(-4), uArmL: d(-62, 0, 34), fArmL: d(-70, -30), thighL: d(-32), shinL: d(26), thighR: d(20), shinR: d(14), hips: d(0, 14) }),
  rkAimUp: P({ drop: 0.06, torso: d(-10, 26), head: d(-24, -20), uArmR: d(-136, 0, -4), fArmR: d(-4), uArmL: d(-40, 0, 34), fArmL: d(-80), thighL: d(-28), shinL: d(22), thighR: d(16), shinR: d(12) }),
  rkAimDown: P({ torso: d(22, 26), head: d(12, -20), uArmR: d(-52, 0, -4), fArmR: d(-4), uArmL: d(-30, 0, 40), fArmL: d(-70), thighL: d(-64), shinL: d(84), thighR: d(-30), shinR: d(72) }),
  rkCharge: P({ drop: 0.12, torso: d(10, -24), head: d(-8, 22), uArmR: d(-30, 0, -22), fArmR: d(-104), uArmL: d(-66, 0, -26), fArmL: d(-84, 30), thighL: d(-34, 0, 10), shinL: d(34), thighR: d(22, 0, -10), shinR: d(22) }),
  rkUpSwing: P({ drop: 0.04, torso: d(-10, 20), head: d(-24, -14), uArmR: d(-158, 0, -8), fArmR: d(-10), uArmL: d(-20, 0, 30), fArmL: d(-74), thighL: d(-30), shinL: d(20), thighR: d(10), shinR: d(10) }),
  rkTossWind: P({ drop: 0.08, torso: d(14, -22), head: d(-10, 18), uArmR: d(34, 0, -14), fArmR: d(-30), uArmL: d(-44, 0, 20), fArmL: d(-74), thighL: d(-26), shinL: d(26), thighR: d(16), shinR: d(18) }),
  rkWave: P({ drop: 0.02, torso: d(-6, -10), head: d(-12, 10), uArmL: d(-150, 0, 24), fArmL: d(-34), handL: d(0, 0, 20), uArmR: d(-30, 0, -14), fArmR: d(-64), thighL: d(-10, 0, 6), shinL: d(8), thighR: d(-6, 0, -6), shinR: d(6) }),
  rkHop: P({ torso: d(34), head: d(12), uArmR: d(-64, 0, -30), fArmR: d(-104), uArmL: d(-64, 0, 30), fArmL: d(-104), thighL: d(-104), shinL: d(124), thighR: d(-92), shinR: d(124) }),
  rkRemix: P({ drop: 0.06, torso: d(8, -12), head: d(14, 10), uArmR: d(-62, 0, 14), fArmR: d(-92, -30), uArmL: d(-58, 0, -24), fArmL: d(-82, 34), thighL: d(-18, 0, 8), shinL: d(20), thighR: d(12, 0, -8), shinR: d(14) }),
  rkShowWind: P({ drop: 0.08, torso: d(4, -24), head: d(-6, 20), uArmR: d(-40, 0, 20), fArmR: d(-120, -20), uArmL: d(-30, 0, 30), fArmL: d(-90), thighL: d(-22), shinL: d(22), thighR: d(14), shinR: d(14) }),
  rkShow: P({ drop: 0.02, torso: d(-6, 28), head: d(-12, -24), uArmR: d(-112, 0, -6), fArmR: d(0), uArmL: d(10, 0, 40), fArmL: d(-104), thighL: d(-22, 0, 8), shinL: d(14), thighR: d(10, 0, -8), shinR: d(8) }),
  rkLaugh: P({ drop: 0.02, torso: d(-20), head: d(-30), uArmR: d(12, 0, -40), fArmR: d(-104), uArmL: d(12, 0, 40), fArmL: d(-104), thighL: d(-6, 0, 12), shinL: d(4), thighR: d(-6, 0, -12), shinR: d(4) }),
  rkPeek: P({ drop: 0.04, torso: d(12), head: d(14), uArmR: d(-40, 0, 12), fArmR: d(-112, -30), uArmL: d(-40, 0, -12), fArmL: d(-112, 30), thighL: d(-10, 0, -4), shinL: d(10), thighR: d(-10, 0, 4), shinR: d(10) }),
  rkSit: P({ drop: 0.42, torso: d(-14), head: d(-16, 10), uArmL: d(20, 0, 30), fArmL: d(-20), uArmR: d(20, 0, -30), fArmR: d(-20), thighL: d(-80, 0, 30), shinL: d(120), thighR: d(-80, 0, -30), shinR: d(120) }),
  // Elegy: the parasol pointed (a cast, a sigil, a plant), swept (level, low, rising, diagonal, down), raised; a wing over
  // the raised left arm; gliding forward and back; coming apart into feathers; kneeling; spreading their arms for the
  // cathedral; a hand at the hat's brim; a bow; a rose. Their crescents bloom from the parasol's tip (the drawn crescent is
  // the hitbox: area)
  elGuard: P({ drop: 0.06, torso: d(8, 16), head: d(-6, -12), uArmR: d(-58, 0, 10), fArmR: d(-74), handR: d(-50), uArmL: d(-44, 0, 4), fArmL: d(-104), thighL: d(-20, 0, 8), shinL: d(22), thighR: d(12, 0, -8), shinR: d(14) }),
  elCastWind: P({ drop: 0.04, torso: d(2, -26), head: d(-4, 22), uArmR: d(-130, 0, -12), fArmR: d(-40), handR: d(10), uArmL: d(-40, 0, 20), fArmL: d(-60), thighL: d(-14), shinL: d(14), thighR: d(10), shinR: d(8) }),
  elCast: P({ drop: 0.04, fwd: 0.04, torso: d(6, 26), head: d(-4, -22), uArmR: d(-86, 0, -4), fArmR: d(-4), handR: d(90), uArmL: d(0, 0, 34), fArmL: d(-40), thighL: d(-24), shinL: d(18), thighR: d(16), shinR: d(10), hips: d(0, 12) }),
  elAirCast: P({ torso: d(10, 24), head: d(-6, -20), uArmR: d(-86, 0, -4), fArmR: d(-4), handR: d(90), uArmL: d(-10, 0, 40), fArmL: d(-50), thighL: d(-70), shinL: d(80), thighR: d(-30), shinR: d(70) }),
  elRaise: P({ drop: 0.02, torso: d(-8, 10), head: d(-18, -8), uArmR: d(-162, 0, -10), fArmR: d(-6), handR: d(0), uArmL: d(-30, 0, 40), fArmL: d(-30), handL: d(0, 0, -20), thighL: d(-10, 0, 6), shinL: d(8), thighR: d(6, 0, -6), shinR: d(6) }),
  elGesture: P({ drop: 0.02, torso: d(2, 18), head: d(-4, -14), uArmL: d(-84, 0, 10), fArmL: d(-8), handL: d(-30, 0, -10), uArmR: d(-12, 0, -10), fArmR: d(-24), handR: d(110), thighL: d(-12, 0, 6), shinL: d(10), thighR: d(8, 0, -6), shinR: d(6) }),
  elBeckon: P({ drop: 0.02, torso: d(-2, 10), head: d(-6, -10), uArmL: d(-60, 0, 12), fArmL: d(-96), handL: d(-40), uArmR: d(-12, 0, -10), fArmR: d(-24), handR: d(110), thighL: d(-8), shinL: d(8), thighR: d(6), shinR: d(4) }),
  elPoint: P({ drop: 0.03, torso: d(4, 24), head: d(-2, -20), uArmR: d(-74, 0, -4), fArmR: d(-2), handR: d(86), uArmL: d(-20, 0, 30), fArmL: d(-70), thighL: d(-18), shinL: d(14), thighR: d(12), shinR: d(8) }),
  elPlant: P({ drop: 0.1, torso: d(18, 16), head: d(-10, -12), uArmR: d(-46, 0, -4), fArmR: d(-8), handR: d(118), uArmL: d(-20, 0, 30), fArmL: d(-80), thighL: d(-30), shinL: d(30), thighR: d(18), shinR: d(22) }),
  elVanish: P({ drop: 0.12, torso: d(16, -10), head: d(10, 10), uArmR: d(-56, 0, 24), fArmR: d(-112), handR: d(-20), uArmL: d(-56, 0, -24), fArmL: d(-112), thighL: d(-22, 0, -4), shinL: d(26), thighR: d(-14, 0, 4), shinR: d(22) }),
  elLowWind: P({ drop: 0.2, torso: d(24, -24), head: d(-14, 20), uArmR: d(24, 0, -16), fArmR: d(-24), handR: d(90), uArmL: d(-40, 0, 20), fArmL: d(-70), thighL: d(-44), shinL: d(50), thighR: d(26), shinR: d(40) }),
  elRise: P({ drop: 0.02, fwd: 0.06, torso: d(-12, 22), head: d(-22, -16), uArmR: d(-158, 0, -6), fArmR: d(-6), handR: d(30), uArmL: d(-4, 0, 34), fArmL: d(-50), thighL: d(-30), shinL: d(16), thighR: d(10), shinR: d(14) }),
  elSweepWind: P({ drop: 0.06, torso: d(4, -38), head: d(-4, 32), uArmR: d(-74, 0, 36), fArmR: d(-50), handR: d(40), uArmL: d(-30, 0, 30), fArmL: d(-60), thighL: d(-22, 0, 6), shinL: d(20), thighR: d(14, 0, -6), shinR: d(14) }),
  elSweep: P({ drop: 0.06, fwd: 0.08, torso: d(8, 34), head: d(-6, -28), uArmR: d(-90, 0, -4), fArmR: d(0), handR: d(90), uArmL: d(20, 0, 40), fArmL: d(-30), thighL: d(-32), shinL: d(22), thighR: d(22), shinR: d(14), hips: d(0, 14) }),
  elHarvestWind: P({ drop: 0.1, torso: d(6, -52), head: d(-6, 44), uArmR: d(-70, 0, 50), fArmR: d(-30), handR: d(30), uArmL: d(-50, 0, 10), fArmL: d(-80), thighL: d(-28, 0, 8), shinL: d(28), thighR: d(18, 0, -8), shinR: d(20), hips: d(0, -14) }),
  elDiag: P({ drop: 0.04, fwd: 0.12, torso: d(10, 30), head: d(-10, -24), uArmR: d(-118, 0, -4), fArmR: d(0), handR: d(70), uArmL: d(10, 0, 40), fArmL: d(-30), thighL: d(-40), shinL: d(26), thighR: d(26), shinR: d(14), hips: d(0, 14) }),
  elDown: P({ drop: 0.08, fwd: 0.06, torso: d(22, 24), head: d(-2, -18), uArmR: d(-62, 0, -4), fArmR: d(0), handR: d(74), uArmL: d(20, 0, 36), fArmL: d(-40), thighL: d(-36), shinL: d(30), thighR: d(22), shinR: d(16), hips: d(0, 12) }),
  elLow: P({ drop: 0.36, fwd: 0.08, torso: d(36, 34), head: d(-24, -26), uArmR: d(-70, 0, -4), fArmR: d(-2), handR: d(108), uArmL: d(-10, 0, 36), fArmL: d(-70), thighL: d(-80, 0, 8), shinL: d(86), thighR: d(24), shinR: d(98), hips: d(0, -16) }),
  elWing: P({ drop: 0.04, torso: d(-14, -16), head: d(-26, 12), uArmL: d(-158, 0, 14), fArmL: d(-8), handL: d(0, 0, -20), uArmR: d(-10, 0, -20), fArmR: d(-40), handR: d(110), thighL: d(-24), shinL: d(14), thighR: d(10), shinR: d(14) }),
  elAirSweep: P({ torso: d(10, 30), head: d(-8, -24), uArmR: d(-90, 0, -4), fArmR: d(0), handR: d(90), uArmL: d(10, 0, 40), fArmL: d(-40), thighL: d(-60), shinL: d(70), thighR: d(-20), shinR: d(60) }),
  elAirDown: P({ torso: d(26, 20), head: d(6, -16), uArmR: d(-44, 0, -4), fArmR: d(0), handR: d(110), uArmL: d(-10, 0, 40), fArmL: d(-60), thighL: d(-80), shinL: d(90), thighR: d(-40), shinR: d(80) }),
  elSpin: P({ torso: d(6, 40), head: d(-6, -30), uArmR: d(-90, 0, -70), fArmR: d(0), handR: d(90), uArmL: d(-90, 0, 70), fArmL: d(0), thighL: d(-50), shinL: d(70), thighR: d(-40), shinR: d(70) }),
  elGlideWind: P({ drop: 0.1, torso: d(14, -10), head: d(-6, 8), uArmR: d(20, 0, -24), fArmR: d(-20), handR: d(60), uArmL: d(20, 0, 24), fArmL: d(-20), thighL: d(-30), shinL: d(34), thighR: d(18), shinR: d(26) }),
  elGlide: P({ drop: 0.04, torso: d(26, 8), head: d(-16, -6), uArmR: d(46, 0, -30), fArmR: d(-10), handR: d(60), uArmL: d(46, 0, 30), fArmL: d(-10), thighL: d(-22), shinL: d(34), thighR: d(26), shinR: d(50) }),
  elGlideBack: P({ drop: 0.02, torso: d(-16, -6), head: d(10, 6), uArmR: d(-40, 0, -52), fArmR: d(-10), handR: d(100), uArmL: d(-40, 0, 52), fArmL: d(-10), thighL: d(-34), shinL: d(30), thighR: d(-8), shinR: d(40) }),
  elKneel: P({ drop: 0.5, torso: d(30, -10), head: d(20, 8), uArmR: d(-40, 0, -10), fArmR: d(-10), handR: d(120), uArmL: d(-60, 0, 20), fArmL: d(-90), thighL: d(-86), shinL: d(86), thighR: d(10), shinR: d(118) }),
  elCathedral: P({ drop: 0.02, torso: d(-14), head: d(-30), uArmR: d(-150, 0, -36), fArmR: d(-6), handR: d(-10), uArmL: d(-150, 0, 36), fArmL: d(-6), handL: d(0, 0, -20), thighL: d(-10, 0, 10), shinL: d(6), thighR: d(-10, 0, -10), shinR: d(6) }),
  elHat: P({ drop: 0.02, torso: d(4, -6), head: d(12, 8), uArmL: d(-120, 0, 30), fArmL: d(-108), handL: d(-20), uArmR: d(-12, 0, -10), fArmR: d(-24), handR: d(110), thighL: d(-8, 0, 4), shinL: d(8), thighR: d(6, 0, -4), shinR: d(4) }),
  elBow: P({ drop: 0.12, torso: d(34), head: d(16), uArmR: d(-12, 0, -24), fArmR: d(-20), handR: d(110), uArmL: d(-40, 0, 14), fArmL: d(-90), handL: d(-20), thighL: d(-16, 0, -6), shinL: d(30), thighR: d(18, 0, 6), shinR: d(36) }),
  elRose: P({ drop: 0.02, torso: d(-4, -8), head: d(14, 14), uArmL: d(-70, 0, -10), fArmL: d(-120), handL: d(-30), uArmR: d(-12, 0, -10), fArmR: d(-24), handR: d(110), thighL: d(-8, 0, 4), shinL: d(8), thighR: d(6, 0, -4), shinR: d(4) }),
  // Cinnabar: her claws are the right hand's (cnClawR; both for the two-handed ones), her threads come from her fingers
  cnGuard: P({ drop: 0.12, torso: d(14, 16), head: d(-8, -12), uArmR: d(-62, 0, 14), fArmR: d(-84), handR: d(-30), uArmL: d(-50, 0, -4), fArmL: d(-100), thighL: d(-22, 0, 8), shinL: d(26), thighR: d(12, 0, -8), shinR: d(18) }),
  cnClawWind: P({ drop: 0.1, torso: d(12, -34), head: d(-10, 28), uArmR: d(26, 0, -34), fArmR: d(-64), handR: d(30), uArmL: d(-56, 0, 12), fArmL: d(-80), thighL: d(-26, 0, 6), shinL: d(26), thighR: d(16, 0, -6), shinR: d(20) }),
  cnClaw: P({ drop: 0.1, fwd: 0.07, torso: d(16, 32), head: d(-10, -26), uArmR: d(-86, 0, -6), fArmR: d(-4), handR: d(12), uArmL: d(-56, 0, 30), fArmL: d(-44), thighL: d(-40), shinL: d(30), thighR: d(24), shinR: d(18), hips: d(0, 12) }),
  cnRaise: P({ drop: 0.04, torso: d(-8, 10), head: d(-12, -8), uArmR: d(-168, 0, -10), fArmR: d(-12), handR: d(10), uArmL: d(-30, 0, 30), fArmL: d(-50), thighL: d(-14, 0, 6), shinL: d(12), thighR: d(8, 0, -6), shinR: d(8) }),
  cnClawDown: P({ drop: 0.12, fwd: 0.07, torso: d(28, 22), head: d(-14, -16), uArmR: d(-54, 0, -4), fArmR: d(0), handR: d(26), uArmL: d(10, 0, 34), fArmL: d(-50), thighL: d(-38), shinL: d(32), thighR: d(22), shinR: d(18), hips: d(0, 12) }),
  cnLowClaw: P({ drop: 0.38, fwd: 0.1, torso: d(38, 32), head: d(-26, -24), uArmR: d(-46, 0, -4), fArmR: d(0), handR: d(30), uArmL: d(-10, 0, 36), fArmL: d(-70), thighL: d(-80, 0, 8), shinL: d(84), thighR: d(26), shinR: d(98), hips: d(0, -14) }),
  cnSweep: P({ drop: 0.42, fwd: 0.1, torso: d(40, 40), head: d(-28, -30), uArmR: d(-40, 0, -36), fArmR: d(0), handR: d(20), uArmL: d(-10, 0, 40), fArmL: d(-60), thighL: d(-84, 0, 10), shinL: d(90), thighR: d(30), shinR: d(100), hips: d(0, -18) }),
  cnClawUp: P({ drop: 0.04, fwd: 0.07, torso: d(-6, 26), head: d(-18, -20), uArmR: d(-142, 0, -6), fArmR: d(-8), handR: d(20), uArmL: d(-6, 0, 34), fArmL: d(-56), thighL: d(-32), shinL: d(18), thighR: d(14), shinR: d(14) }),
  cnRise: P({ drop: 0.02, fwd: 0.05, torso: d(-14, 22), head: d(-22, -16), uArmR: d(-164, 0, -8), fArmR: d(-6), handR: d(24), uArmL: d(-4, 0, 34), fArmL: d(-50), thighL: d(-30), shinL: d(16), thighR: d(10), shinR: d(14) }),
  cnThreadWind: P({ drop: 0.06, torso: d(4, -16), head: d(-6, 12), uArmR: d(-56, 0, -22), fArmR: d(-96), handR: d(-34, 0, -20), uArmL: d(-50, 0, 22), fArmL: d(-90), handL: d(-30, 0, 20), thighL: d(-16, 0, 6), shinL: d(16), thighR: d(10, 0, -6), shinR: d(12) }),
  cnDrill: P({ drop: 0.06, fwd: 0.05, torso: d(8, 26), head: d(-10, -20), uArmR: d(-112, 0, -4), fArmR: d(0), handR: d(0), uArmL: d(-20, 0, 34), fArmL: d(-70), thighL: d(-30), shinL: d(22), thighR: d(18), shinR: d(14) }),
  cnLaunch: P({ drop: 0.04, torso: d(-10, 6), head: d(-20), uArmR: d(-166, 0, -16), fArmR: d(-8), handR: d(20), uArmL: d(-166, 0, 16), fArmL: d(-8), handL: d(20), thighL: d(-22), shinL: d(14), thighR: d(12), shinR: d(10) }),
  cnFlipWind: P({ drop: 0.24, torso: d(30, -8), head: d(-20, 6), uArmR: d(20, 0, -20), fArmR: d(-40), uArmL: d(20, 0, 20), fArmL: d(-40), thighL: d(-50), shinL: d(70), thighR: d(-10), shinR: d(70) }),
  cnFlip: P({ drop: 0.02, fwd: 0.1, torso: d(42, 8), head: d(-30, -4), uArmR: d(30, 0, -40), fArmR: d(-30), uArmL: d(30, 0, 40), fArmL: d(-30), thighR: d(-128), shinR: d(6), thighL: d(24), shinL: d(46) }),
  cnLunge: P({ drop: 0.22, fwd: 0.16, torso: d(30, 30), head: d(-22, -24), uArmR: d(-86, 0, -4), fArmR: d(0), handR: d(10), uArmL: d(20, 0, 36), fArmL: d(-40), thighL: d(-64), shinL: d(54), thighR: d(42), shinR: d(14), hips: d(0, 14) }),
  cnSnap: P({ drop: 0.06, torso: d(4, 18), head: d(-6, -14), uArmR: d(-80, 0, -22), fArmR: d(-104), handR: d(-20), uArmL: d(-12, 0, 16), fArmL: d(-56), thighL: d(-16, 0, 6), shinL: d(16), thighR: d(10, 0, -6), shinR: d(12) }),
  cnAirClaw: P({ torso: d(10, 32), head: d(-8, -24), uArmR: d(-92, 0, -12), fArmR: d(-4), handR: d(10), uArmL: d(-84, 0, 32), fArmL: d(-10), handL: d(10), thighL: d(-64), shinL: d(80), thighR: d(-26), shinR: d(66) }),
  cnAirFlip: P({ torso: d(40, 6), head: d(-28, -4), uArmR: d(24, 0, -40), fArmR: d(-30), uArmL: d(24, 0, 40), fArmL: d(-30), thighR: d(-142), shinR: d(8), thighL: d(-60), shinL: d(92) }),
  cnAirDown: P({ torso: d(28, 18), head: d(4, -14), uArmR: d(-40, 0, -4), fArmR: d(0), handR: d(36), uArmL: d(-10, 0, 40), fArmL: d(-60), thighL: d(-82), shinL: d(92), thighR: d(-40), shinR: d(82) }),
  cnOrbit: P({ torso: d(8, 44), head: d(-6, -32), uArmR: d(-92, 0, -72), fArmR: d(0), handR: d(10), uArmL: d(-92, 0, 72), fArmL: d(0), handL: d(10), thighL: d(-52), shinL: d(72), thighR: d(-40), shinR: d(72) }),
  cnCallWind: P({ drop: 0.06, torso: d(2, -14), head: d(-4, 10), uArmR: d(-36, 0, -30), fArmR: d(-104), handR: d(-60), uArmL: d(-12, 0, 18), fArmL: d(-50), thighL: d(-14, 0, 6), shinL: d(14), thighR: d(8, 0, -6), shinR: d(10) }),
  cnCall: P({ drop: 0.08, torso: d(12, 22), head: d(-8, -16), uArmR: d(-62, 0, -12), fArmR: d(-8), handR: d(44), uArmL: d(-10, 0, 24), fArmL: d(-56), thighL: d(-24), shinL: d(20), thighR: d(14), shinR: d(14) }),
  cnCast: P({ drop: 0.04, fwd: 0.04, torso: d(6, 28), head: d(-6, -22), uArmR: d(-96, 0, -10), fArmR: d(0), handR: d(-14, 0, -10), uArmL: d(-28, 0, 32), fArmL: d(-56), thighL: d(-26), shinL: d(18), thighR: d(16), shinR: d(10) }),
  cnConduct: P({ drop: 0.02, torso: d(-6), head: d(-14), uArmR: d(-124, 0, -40), fArmR: d(-40), handR: d(-20), uArmL: d(-104, 0, 42), fArmL: d(-50), handL: d(-20), thighL: d(-10, 0, 8), shinL: d(8), thighR: d(-6, 0, -8), shinR: d(6) }),
  cnClench: P({ drop: 0.06, torso: d(6, 22), head: d(-10, -16), uArmR: d(-84, 0, -10), fArmR: d(-74), handR: d(-46), uArmL: d(-14, 0, 20), fArmL: d(-56), thighL: d(-20, 0, 6), shinL: d(18), thighR: d(12, 0, -6), shinR: d(12) }),
  cnLance: P({ drop: 0.12, fwd: 0.1, torso: d(32, 12), head: d(-20, -8), uArmR: d(-88, 0, -4), fArmR: d(0), handR: d(0), uArmL: d(34, 0, 30), fArmL: d(-20), thighL: d(-30), shinL: d(40), thighR: d(30), shinR: d(54) }),
  cnLowWind: P({ drop: 0.2, torso: d(24, -24), head: d(-14, 20), uArmR: d(24, 0, -18), fArmR: d(-26), handR: d(80), uArmL: d(-40, 0, 20), fArmL: d(-70), thighL: d(-44), shinL: d(50), thighR: d(26), shinR: d(40) }),
  cnPalmDown: P({ drop: 0.16, torso: d(22, 16), head: d(-12, -12), uArmR: d(-50, 0, -4), fArmR: d(-6), handR: d(110), uArmL: d(-20, 0, 30), fArmL: d(-80), thighL: d(-34), shinL: d(36), thighR: d(20), shinR: d(26) }),
  cnDiveWind: P({ torso: d(24, -6), head: d(-14, 4), uArmR: d(-20, 0, -30), fArmR: d(-90), uArmL: d(-20, 0, 30), fArmL: d(-90), thighL: d(-84), shinL: d(110), thighR: d(-70), shinR: d(110) }),
  cnDive: P({ torso: d(58, 6), head: d(-40, -4), uArmR: d(-126, 0, -10), fArmR: d(-4), handR: d(16), uArmL: d(-120, 0, 12), fArmL: d(-6), handL: d(16), thighL: d(18), shinL: d(26), thighR: d(30), shinR: d(14) }),
  cnVanish: P({ drop: 0.14, torso: d(18, -10), head: d(10, 10), uArmR: d(-56, 0, 24), fArmR: d(-112), handR: d(-20), uArmL: d(-56, 0, -24), fArmL: d(-112), thighL: d(-22, 0, -4), shinL: d(28), thighR: d(-14, 0, 4), shinR: d(24) }),
  cnGlideBack: P({ drop: 0.04, torso: d(-16, -6), head: d(10, 6), uArmR: d(-40, 0, -52), fArmR: d(-10), handR: d(60), uArmL: d(-40, 0, 52), fArmL: d(-10), thighL: d(-34), shinL: d(30), thighR: d(-8), shinR: d(40) }),
  cnSurge: P({ drop: 0.1, torso: d(34, 8), head: d(-22, -6), uArmR: d(50, 0, -26), fArmR: d(-12), handR: d(40), uArmL: d(50, 0, 26), fArmL: d(-12), thighL: d(-24), shinL: d(36), thighR: d(30), shinR: d(56) }),
  cnHunger: P({ drop: 0.08, fwd: 0.06, torso: d(22, 8), head: d(-14, -6), uArmR: d(-92, 0, -14), fArmR: d(-12), handR: d(10), uArmL: d(-90, 0, 14), fArmL: d(-12), handL: d(10), thighL: d(-36), shinL: d(28), thighR: d(22), shinR: d(18) }),
  cnThreadOut: P({ drop: 0.04, torso: d(-6), head: d(-10), uArmR: d(-84, 0, -74), fArmR: d(-4), handR: d(-20), uArmL: d(-84, 0, 74), fArmL: d(-4), handL: d(-20), thighL: d(-12, 0, 10), shinL: d(8), thighR: d(-8, 0, -10), shinR: d(6) }),
  cnHandHead: P({ drop: 0.08, torso: d(14, -8), head: d(16, 12), uArmL: d(-150, 0, 30), fArmL: d(-112), handL: d(-20), uArmR: d(-24, 0, -20), fArmR: d(-40), handR: d(30), thighL: d(-16, 0, 6), shinL: d(18), thighR: d(10, 0, -6), shinR: d(16) }),
  cnBoil: P({ drop: 0.1, torso: d(-16), head: d(-28), uArmR: d(-44, 0, -54), fArmR: d(-40), handR: d(-30), uArmL: d(-44, 0, 54), fArmL: d(-40), handL: d(-30), thighL: d(-18, 0, 12), shinL: d(22), thighR: d(-10, 0, -12), shinR: d(20) }),
  cnBow: P({ drop: 0.08, torso: d(28), head: d(12), uArmR: d(-20, 0, -16), fArmR: d(-30), handR: d(20), uArmL: d(-56, 0, 10), fArmL: d(-110), handL: d(-20), thighL: d(-10, 0, -6), shinL: d(20), thighR: d(14, 0, 6), shinR: d(24) }),
  cnRead: P({ drop: 0.02, torso: d(6, -10), head: d(18, 8), uArmL: d(-70, 0, 6), fArmL: d(-100), handL: d(-40), uArmR: d(-62, 0, -10), fArmR: d(-96), handR: d(-30), thighL: d(-8, 0, 4), shinL: d(8), thighR: d(6, 0, -4), shinR: d(4) }),
  cnLick: P({ drop: 0.06, torso: d(4, 14), head: d(-6, -20), uArmR: d(-112, 0, -6), fArmR: d(-118), handR: d(-20), uArmL: d(-12, 0, 18), fArmL: d(-60), thighL: d(-14, 0, 6), shinL: d(14), thighR: d(8, 0, -6), shinR: d(10) }),
  // her homunculi
  phCrouch: P({ drop: 0.34, torso: d(40, 0), head: d(-32), uArmR: d(-56, 0, -22), fArmR: d(-40), handR: d(20), uArmL: d(-56, 0, 22), fArmL: d(-40), handL: d(20), thighL: d(-72, 0, 8), shinL: d(100), thighR: d(-60, 0, -8), shinR: d(100) }),
  phClawA: P({ drop: 0.22, fwd: 0.06, torso: d(30, 32), head: d(-22, -24), uArmR: d(-90, 0, -6), fArmR: d(0), handR: d(10), uArmL: d(-30, 0, 30), fArmL: d(-64), thighL: d(-52), shinL: d(52), thighR: d(22), shinR: d(44) }),
  phClawB: P({ drop: 0.22, fwd: 0.06, torso: d(30, -32), head: d(-22, 24), uArmL: d(-90, 0, 6), fArmL: d(0), handL: d(10), uArmR: d(-30, 0, -30), fArmR: d(-64), thighL: d(-40), shinL: d(52), thighR: d(10), shinR: d(44) }),
  phRush: P({ drop: 0.16, torso: d(42, 10), head: d(-30, -6), uArmR: d(40, 0, -22), fArmR: d(-30), handR: d(30), uArmL: d(40, 0, 22), fArmL: d(-30), thighL: d(-64), shinL: d(72), thighR: d(32), shinR: d(62) }),
  phRushHit: P({ drop: 0.04, fwd: 0.06, torso: d(8, 30), head: d(-16, -24), uArmR: d(-152, 0, -8), fArmR: d(-10), handR: d(20), uArmL: d(-10, 0, 34), fArmL: d(-50), thighL: d(-42), shinL: d(30), thighR: d(20), shinR: d(22) }),
  phStand: P({ drop: 0.02, torso: d(8), head: d(-6), uArmR: d(-16, 0, -14), fArmR: d(-30), uArmL: d(-16, 0, 14), fArmL: d(-30), thighL: d(-6, 0, 6), shinL: d(6), thighR: d(4, 0, -6), shinR: d(4) }),
  phStepA: P({ drop: 0.04, torso: d(12, 6), head: d(-8), uArmR: d(-26, 0, -14), fArmR: d(-30), uArmL: d(10, 0, 14), fArmL: d(-30), thighL: d(-32), shinL: d(20), thighR: d(18), shinR: d(30) }),
  phStepB: P({ drop: 0.04, torso: d(12, -6), head: d(-8), uArmR: d(10, 0, -14), fArmR: d(-30), uArmL: d(-26, 0, 14), fArmL: d(-30), thighL: d(18), shinL: d(30), thighR: d(-32), shinR: d(20) }),
  phWind: P({ drop: 0.08, torso: d(-6, -32), head: d(-4, 26), uArmR: d(-152, 0, -24), fArmR: d(-62), handR: d(0), uArmL: d(-40, 0, 20), fArmL: d(-60), thighL: d(-26, 0, 6), shinL: d(22), thighR: d(16, 0, -6), shinR: d(18) }),
  phSmash: P({ drop: 0.12, fwd: 0.1, torso: d(26, 32), head: d(-16, -26), uArmR: d(-90, 0, -4), fArmR: d(0), handR: d(0), uArmL: d(10, 0, 36), fArmL: d(-40), thighL: d(-46), shinL: d(34), thighR: d(28), shinR: d(18), hips: d(0, 12) }),
  phConduct: P({ drop: 0.02, torso: d(-4), head: d(-12), uArmR: d(-104, 0, -50), fArmR: d(-30), handR: d(-20), uArmL: d(-104, 0, 50), fArmL: d(-30), handL: d(-20), thighL: d(-8, 0, 8), shinL: d(6), thighR: d(-6, 0, -8), shinR: d(6) }),
  phCast: P({ drop: 0.04, fwd: 0.04, torso: d(10, 22), head: d(-8, -16), uArmR: d(-92, 0, -6), fArmR: d(0), handR: d(-10), uArmL: d(-30, 0, 30), fArmL: d(-50), thighL: d(-24), shinL: d(16), thighR: d(14), shinR: d(10) }),
  // Palimpsest, the Humanoid Form
  psGuard: P({ drop: 0.06, torso: d(8, 16), head: d(-6, -12), uArmR: d(-70, 0, 20), fArmR: d(-110), handR: d(-30), uArmL: d(-60, 0, -10), fArmL: d(-100), thighL: d(-20, 0, 8), shinL: d(22), thighR: d(12, 0, -8), shinR: d(14) }),
  psAirDown: P({ torso: d(26, 14), head: d(-16, -8), uArmR: d(-40, 0, -8), fArmR: d(-6), handR: d(24), uArmL: d(-30, 0, 30), fArmL: d(-60), thighL: d(-60), shinL: d(70), thighR: d(-30), shinR: d(60) }),   // j.2A: a hand thrust down and ahead
  psTap: P({ drop: 0.05, fwd: 0.04, torso: d(6, 24), head: d(-4, -18), uArmR: d(-86, 0, -4), fArmR: d(-6), handR: d(-20), uArmL: d(-20, 0, 14), fArmL: d(-60), thighL: d(-20), shinL: d(18), thighR: d(12), shinR: d(10) }),
  psPalmL: P({ drop: 0.07, fwd: 0.06, torso: d(8, -26), head: d(-6, 20), uArmL: d(-88, 0, 4), fArmL: d(-4), handL: d(-24), uArmR: d(-26, 0, -14), fArmR: d(-70), thighL: d(-28), shinL: d(24), thighR: d(16), shinR: d(14) }),
  psRiseHand: P({ drop: 0.02, torso: d(-6, 16), head: d(-14, -10), uArmR: d(-160, 0, -12), fArmR: d(-10), handR: d(-30), uArmL: d(-20, 0, 24), fArmL: d(-50), thighL: d(-16), shinL: d(14), thighR: d(10), shinR: d(8) }),
  psPalm: P({ drop: 0.08, fwd: 0.06, torso: d(12, 30), head: d(-8, -24), uArmR: d(-88, 0, -2), fArmR: d(0), handR: d(-34), uArmL: d(-30, 0, 26), fArmL: d(-80), thighL: d(-30), shinL: d(28), thighR: d(20), shinR: d(16) }),
  psCrescent: P({ drop: 0.05, fwd: 0.05, torso: d(8, 34), head: d(-6, -28), uArmR: d(-90, 0, -10), fArmR: d(-4), handR: d(0, 0, -20), uArmL: d(-12, 0, 30), fArmL: d(-60), thighL: d(-24), shinL: d(20), thighR: d(16), shinR: d(12) }),
  psFistWind: P({ drop: 0.07, torso: d(4, -30), head: d(-4, 24), uArmR: d(30, 0, -24), fArmR: d(-70), uArmL: d(-60, 0, 14), fArmL: d(-60), thighL: d(-20), shinL: d(20), thighR: d(14), shinR: d(12) }),
  psFist: P({ drop: 0.12, fwd: 0.1, torso: d(18, 34), head: d(-12, -28), uArmR: d(-92, 0, -4), fArmR: d(0), handR: d(0), uArmL: d(10, 0, 30), fArmL: d(-50), thighL: d(-44), shinL: d(36), thighR: d(28), shinR: d(20) }),
  psCastHigh: P({ drop: 0.02, torso: d(-8), head: d(-14), uArmR: d(-160, 0, -20), fArmR: d(-20), handR: d(-10), uArmL: d(-150, 0, 24), fArmL: d(-24), handL: d(-10), thighL: d(-8, 0, 6), shinL: d(6), thighR: d(6, 0, -6), shinR: d(6) }),
  psRuneDown: P({ drop: 0.08, fwd: 0.06, torso: d(20, 20), head: d(-14, -14), uArmR: d(-60, 0, -6), fArmR: d(-4), handR: d(40), uArmL: d(-30, 0, 24), fArmL: d(-60), thighL: d(-30), shinL: d(26), thighR: d(18), shinR: d(16) }),
  psLowTap: P({ drop: 0.3, torso: d(30, 20), head: d(-22, -14), uArmR: d(-70, 0, -4), fArmR: d(-6), handR: d(-10), uArmL: d(-30, 0, 20), fArmL: d(-80), thighL: d(-70, 0, 6), shinL: d(80), thighR: d(20), shinR: d(96) }),
  psLowSweep: P({ drop: 0.36, torso: d(38, 34), head: d(-28, -26), uArmR: d(-40, 0, -30), fArmR: d(0), handR: d(30), uArmL: d(-20, 0, 30), fArmL: d(-70), thighL: d(-80, 0, 8), shinL: d(86), thighR: d(26), shinR: d(100), hips: d(0, -12) }),
  psRise: P({ drop: 0.1, torso: d(-4, 20), head: d(-22, -16), uArmR: d(-166, 0, -8), fArmR: d(-6), handR: d(-20), uArmL: d(-30, 0, 26), fArmL: d(-60), thighL: d(-36), shinL: d(40), thighR: d(16), shinR: d(30) }),
  psHandUp: P({ drop: 0.04, torso: d(-4, 14), head: d(-14, -10), uArmR: d(-140, 0, -20), fArmR: d(-30), handR: d(-30), uArmL: d(-120, 0, 20), fArmL: d(-40), thighL: d(-14), shinL: d(12), thighR: d(8), shinR: d(8) }),
  psStarDown: P({ drop: 0.12, fwd: 0.08, torso: d(28, 22), head: d(-18, -16), uArmR: d(-40, 0, -6), fArmR: d(0), handR: d(30), uArmL: d(-20, 0, 30), fArmL: d(-60), thighL: d(-40), shinL: d(36), thighR: d(26), shinR: d(22) }),
  psRingWind: P({ drop: 0.08, torso: d(6, -40), head: d(-4, 30), uArmR: d(-60, 0, -40), fArmR: d(-40), uArmL: d(-60, 0, 40), fArmL: d(-40), thighL: d(-20, 0, 8), shinL: d(20), thighR: d(12, 0, -8), shinR: d(14) }),
  psRing: P({ drop: 0.08, torso: d(6, 50), head: d(-4, -40), uArmR: d(-90, 0, -70), fArmR: d(0), handR: d(0), uArmL: d(-90, 0, 70), fArmL: d(0), handL: d(0), thighL: d(-20, 0, 8), shinL: d(20), thighR: d(12, 0, -8), shinR: d(14) }),
  psSlide: P({ drop: 0.5, torso: d(-20), head: d(16), uArmR: d(30, 0, -30), fArmR: d(-20), uArmL: d(30, 0, 30), fArmL: d(-20), thighL: d(-90), shinL: d(10), thighR: d(-20), shinR: d(90) }),
  psPillar: P({ drop: 0.2, torso: d(10, 20), head: d(-18, -14), uArmR: d(-120, 0, -10), fArmR: d(-10), handR: d(-30), uArmL: d(-20, 0, 26), fArmL: d(-70), thighL: d(-56), shinL: d(60), thighR: d(24), shinR: d(60) }),
  psPulse: P({ drop: 0.06, fwd: 0.06, torso: d(14, 4), head: d(-10), uArmR: d(-88, 0, 12), fArmR: d(-4), handR: d(-30), uArmL: d(-88, 0, -12), fArmL: d(-4), handL: d(-30), thighL: d(-30), shinL: d(28), thighR: d(20), shinR: d(16) }),
  psDissolve: P({ drop: 0.18, torso: d(-24, -10), head: d(18, 8), uArmR: d(-20, 0, -40), fArmR: d(-30), uArmL: d(-20, 0, 40), fArmL: d(-30), thighL: d(-30), shinL: d(40), thighR: d(10), shinR: d(40) }),
  psAirCrescent: P({ torso: d(10, 36), head: d(-8, -28), uArmR: d(-80, 0, -30), fArmR: d(0), handR: d(0, 0, -20), uArmL: d(-20, 0, 30), fArmL: d(-60), thighL: d(-60), shinL: d(70), thighR: d(-30), shinR: d(70) }),
  psAirFist: P({ torso: d(30, 24), head: d(-20, -18), uArmR: d(-50, 0, -4), fArmR: d(0), handR: d(10), uArmL: d(-10, 0, 30), fArmL: d(-60), thighL: d(-70), shinL: d(80), thighR: d(-30), shinR: d(76) }),
  psAirPush: P({ torso: d(16, 8), head: d(-12), uArmR: d(-90, 0, 10), fArmR: d(0), handR: d(-30), uArmL: d(-90, 0, -10), fArmL: d(0), handL: d(-30), thighL: d(-50), shinL: d(70), thighR: d(-20), shinR: d(60) }),
  psDrop: P({ torso: d(20), head: d(-10), uArmR: d(-30, 0, -40), fArmR: d(-90), uArmL: d(-30, 0, 40), fArmL: d(-90), thighL: d(-90), shinL: d(110), thighR: d(-90), shinR: d(110) }),
  psCast: P({ drop: 0.06, torso: d(4, -24), head: d(-4, 18), uArmR: d(-40, 0, -30), fArmR: d(-110), handR: d(-30), uArmL: d(-30, 0, 20), fArmL: d(-70), thighL: d(-18), shinL: d(16), thighR: d(12), shinR: d(10) }),
  psCastOut: P({ drop: 0.06, fwd: 0.04, torso: d(8, 30), head: d(-6, -24), uArmR: d(-92, 0, -4), fArmR: d(0), handR: d(-30), uArmL: d(-24, 0, 30), fArmL: d(-60), thighL: d(-26), shinL: d(22), thighR: d(16), shinR: d(12) }),
  psCastLow: P({ drop: 0.2, torso: d(30, 20), head: d(-20, -14), uArmR: d(-50, 0, -4), fArmR: d(0), handR: d(60), uArmL: d(-20, 0, 30), fArmL: d(-70), thighL: d(-50), shinL: d(54), thighR: d(24), shinR: d(40) }),
  psAirCast: P({ torso: d(14, 24), head: d(-10, -18), uArmR: d(-70, 0, -4), fArmR: d(0), handR: d(-10), uArmL: d(-20, 0, 30), fArmL: d(-60), thighL: d(-60), shinL: d(70), thighR: d(-24), shinR: d(64) }),
  psPoint: P({ drop: 0.03, torso: d(-4, 20), head: d(-10, -14), uArmR: d(-130, 0, -6), fArmR: d(-4), handR: d(-20), uArmL: d(-20, 0, 24), fArmL: d(-50), thighL: d(-12), shinL: d(10), thighR: d(8), shinR: d(8) }),
  psWindUp: P({ drop: 0.04, torso: d(-10, 20), head: d(-20, -14), uArmR: d(-170, 0, -10), fArmR: d(-4), handR: d(-10), uArmL: d(-40, 0, 30), fArmL: d(-40), thighL: d(-50), shinL: d(60), thighR: d(10), shinR: d(30) }),
  psWindVortex: P({ drop: 0.04, torso: d(-6, 40), head: d(-16, -30), uArmR: d(-150, 0, -40), fArmR: d(-10), uArmL: d(-150, 0, 40), fArmL: d(-10), thighL: d(-30), shinL: d(30), thighR: d(-10), shinR: d(30) }),
  psAbsorbWind: P({ drop: 0.08, torso: d(10, -10), head: d(-6, 8), uArmR: d(-50, 0, 20), fArmR: d(-100), handR: d(-40), uArmL: d(-50, 0, -20), fArmL: d(-100), handL: d(-40), thighL: d(-20), shinL: d(20), thighR: d(12), shinR: d(14) }),
  psAbsorb: P({ drop: 0.06, torso: d(6), head: d(-4), uArmR: d(-80, 0, -30), fArmR: d(-20), handR: d(-40), uArmL: d(-80, 0, 30), fArmL: d(-20), handL: d(-40), thighL: d(-20, 0, 6), shinL: d(20), thighR: d(12, 0, -6), shinR: d(14) }),
  psAbsorbHand: P({ drop: 0.08, fwd: 0.06, torso: d(14, 30), head: d(-10, -24), uArmR: d(-90, 0, -4), fArmR: d(-6), handR: d(-50), uArmL: d(-30, 0, 30), fArmL: d(-70), thighL: d(-34), shinL: d(30), thighR: d(22), shinR: d(18) }),
  psVortex: P({ drop: 0.06, torso: d(4, 10), head: d(-4, -6), uArmR: d(-70, 0, -50), fArmR: d(-50), handR: d(-30), uArmL: d(-100, 0, 40), fArmL: d(-40), handL: d(-30), thighL: d(-20, 0, 8), shinL: d(20), thighR: d(12, 0, -8), shinR: d(14) }),
  psPortalWind: P({ drop: 0.03, torso: d(2, -16), head: d(-4, 12), uArmR: d(-110, 0, -30), fArmR: d(-60), handR: d(-30), uArmL: d(-20, 0, 16), fArmL: d(-50), thighL: d(-10), shinL: d(8), thighR: d(6), shinR: d(6) }),
  psPortal: P({ drop: 0.06, fwd: 0.06, torso: d(18, 10), head: d(-10, -8), uArmR: d(-60, 0, -30), fArmR: d(-40), uArmL: d(-40, 0, 30), fArmL: d(-40), thighL: d(-40), shinL: d(30), thighR: d(24), shinR: d(20) }),
  psWard: P({ drop: 0.04, torso: d(-4), head: d(-8), uArmR: d(-110, 0, -50), fArmR: d(-40), handR: d(-20), uArmL: d(-110, 0, 50), fArmL: d(-40), handL: d(-20), thighL: d(-10, 0, 8), shinL: d(10), thighR: d(-6, 0, -8), shinR: d(8) }),
  psGravity: P({ drop: 0.08, torso: d(16, 26), head: d(-10, -20), uArmR: d(-80, 0, -6), fArmR: d(-20), handR: d(40), uArmL: d(-30, 0, 30), fArmL: d(-60), thighL: d(-30), shinL: d(26), thighR: d(20), shinR: d(16) }),
  psCallFam: P({ drop: 0.03, torso: d(0, -20), head: d(-8, 24), uArmL: d(-120, 0, 20), fArmL: d(-90), handL: d(-20), uArmR: d(-20, 0, -14), fArmR: d(-40), thighL: d(-10), shinL: d(8), thighR: d(6), shinR: d(6) }),
  psRecon: P({ drop: 0.12, torso: d(-4), head: d(10), uArmR: d(-60, 0, 20), fArmR: d(-100), handR: d(-30), uArmL: d(-60, 0, -20), fArmL: d(-100), handL: d(-30), thighL: d(-30, 0, 8), shinL: d(40), thighR: d(-10, 0, -8), shinR: d(40) }),
  psAscend: P({ torso: d(-14), head: d(-26), uArmR: d(-150, 0, -50), fArmR: d(-10), uArmL: d(-150, 0, 50), fArmL: d(-10), thighL: d(-6, 0, 8), shinL: d(6), thighR: d(-4, 0, -8), shinR: d(4) }),
  psRewrite: P({ drop: 0.06, fwd: 0.06, torso: d(10, 40), head: d(-6, -32), uArmR: d(-96, 0, -60), fArmR: d(-4), handR: d(0, 0, -30), uArmL: d(-30, 0, 30), fArmL: d(-60), thighL: d(-30), shinL: d(26), thighR: d(18), shinR: d(16) }),
  psConvWind: P({ drop: 0.06, torso: d(-4, -10), head: d(-10, 6), uArmR: d(-60, 0, 30), fArmR: d(-110), handR: d(-30), uArmL: d(-60, 0, -30), fArmL: d(-110), handL: d(-30), thighL: d(-20, 0, 10), shinL: d(20), thighR: d(10, 0, -10), shinR: d(16) }),
  psArchiveWind: P({ drop: 0.08, torso: d(0, -36), head: d(-4, 30), uArmR: d(20, 0, -40), fArmR: d(-60), uArmL: d(-70, 0, 20), fArmL: d(-40), handL: d(-30), thighL: d(-24), shinL: d(22), thighR: d(16), shinR: d(14) }),
  psAbyssWind: P({ drop: 0.04, torso: d(-6), head: d(-12), uArmR: d(-30, 0, -60), fArmR: d(-20), handR: d(-60), uArmL: d(-30, 0, 60), fArmL: d(-20), handL: d(-60), thighL: d(-10, 0, 8), shinL: d(10), thighR: d(-6, 0, -8), shinR: d(8) }),
  psShiftWind: P({ drop: 0.14, torso: d(24), head: d(-14), uArmR: d(-40, 0, 30), fArmR: d(-120), uArmL: d(-40, 0, -30), fArmL: d(-120), thighL: d(-40), shinL: d(60), thighR: d(-20), shinR: d(60) }),
  psShift: P({ drop: 0.24, torso: d(34), head: d(-20), uArmR: d(-20, 0, 40), fArmR: d(-130), uArmL: d(-20, 0, -40), fArmL: d(-130), thighL: d(-60), shinL: d(90), thighR: d(-40), shinR: d(90) }),
  psRepWind: P({ drop: 0.04, torso: d(0, -12), head: d(-6, 8), uArmR: d(-100, 0, -30), fArmR: d(-50), handR: d(-30), uArmL: d(-90, 0, 30), fArmL: d(-50), handL: d(-30), thighL: d(-14), shinL: d(12), thighR: d(8), shinR: d(8) }),
  psBowHead: P({ drop: 0.04, torso: d(16), head: d(24), uArmR: d(-10, 0, -10), fArmR: d(-20), uArmL: d(-60, 0, 10), fArmL: d(-110), handL: d(-30), thighL: d(-8, 0, -6), shinL: d(10), thighR: d(10, 0, 6), shinR: d(12) }),
  psStudy: P({ drop: 0.02, torso: d(6, 10), head: d(20, -8), uArmR: d(-70, 0, -10), fArmR: d(-110), handR: d(-50), uArmL: d(-20, 0, 20), fArmL: d(-90), handL: d(-20), thighL: d(-8), shinL: d(8), thighR: d(6), shinR: d(6) }),
  psThrone: P({ drop: 0.36, torso: d(-14), head: d(-6, 14), uArmR: d(-40, 0, -30), fArmR: d(-30), handR: d(20), uArmL: d(-50, 0, 24), fArmL: d(-90), handL: d(-40), thighL: d(-90, 0, -10), shinL: d(80), thighR: d(-96, 0, 14), shinR: d(100) }),
  psOffer: P({ drop: 0.03, torso: d(10, 14), head: d(-4, -10), uArmR: d(-60, 0, -10), fArmR: d(-30), handR: d(-70), uArmL: d(-10, 0, 14), fArmL: d(-30), thighL: d(-10), shinL: d(10), thighR: d(6), shinR: d(6) }),
  // Palimpsest, the Primordial Form (no legs: only the mass, its point and its tendrils move; the pool stays on the floor)
  pmGuard: P({ torso: d(14), head: d(10), uArmR: d(-60, 0, 40), fArmR: d(-90), uArmL: d(-60, 0, -40), fArmL: d(-90) }),
  pmCrouch: P({ drop: 0.03, torso: d(30), head: d(-14), uArmR: d(-30, 0, -30), fArmR: d(-40), uArmL: d(-30, 0, 30), fArmL: d(-40) }),
  pmRun: P({ fwd: 0.06, torso: d(40), head: d(-24), uArmR: d(40, 0, -20), fArmR: d(-10), uArmL: d(40, 0, 20), fArmL: d(-10) }),
  pmLeap: P({ torso: d(-10), head: d(-6), uArmR: d(-40, 0, -50), fArmR: d(-20), uArmL: d(-40, 0, 50), fArmL: d(-20) }),
  pmHurt: P({ torso: d(-24), head: d(-20), uArmR: d(30, 0, -40), fArmR: d(-20), uArmL: d(30, 0, 40), fArmL: d(-20) }),
  pmCharge: P({ torso: d(-8), head: d(-12), uArmR: d(-20, 0, -40), fArmR: d(-30), uArmL: d(-20, 0, 40), fArmL: d(-30) }),
  pmRise: P({ drop: 0.03, torso: d(40), head: d(-20), uArmR: d(10, 0, -30), fArmR: d(-20), uArmL: d(10, 0, 30), fArmL: d(-20) }),
  pmTap: P({ torso: d(10, 16), head: d(-6, -10), uArmR: d(-88, 0, -4), fArmR: d(0), handR: d(0), uArmL: d(-30, 0, 30), fArmL: d(-30) }),
  pmTendril: P({ fwd: 0.06, torso: d(14, 24), head: d(-8, -16), uArmR: d(-90, 0, -2), fArmR: d(0), handR: d(0), uArmL: d(-20, 0, 34), fArmL: d(-40) }),
  pmSwell: P({ fwd: 0.08, torso: d(26), head: d(-10), uArmR: d(-80, 0, 10), fArmR: d(-10), uArmL: d(-80, 0, -10), fArmL: d(-10) }),
  pmGather: P({ drop: 0.03, torso: d(-14), head: d(10), uArmR: d(-20, 0, 10), fArmR: d(-100), uArmL: d(-20, 0, -10), fArmL: d(-100) }),
  pmSlam: P({ fwd: 0.08, torso: d(30, 16), head: d(-14, -10), uArmR: d(-50, 0, -6), fArmR: d(0), handR: d(30), uArmL: d(-20, 0, 30), fArmL: d(-30) }),
  pmLow: P({ drop: 0.04, fwd: 0.06, torso: d(40, 20), head: d(-20, -14), uArmR: d(-30, 0, -6), fArmR: d(0), handR: d(10), uArmL: d(-10, 0, 30), fArmL: d(-30) }),
  pmUp: P({ torso: d(-16), head: d(-24), uArmR: d(-170, 0, -10), fArmR: d(0), uArmL: d(-170, 0, 10), fArmL: d(0) }),
  pmSpread: P({ drop: 0.04, torso: d(-6), head: d(-10), uArmR: d(-20, 0, -80), fArmR: d(0), uArmL: d(-20, 0, 80), fArmL: d(0) }),
  pmLunge: P({ fwd: 0.1, torso: d(40, 10), head: d(-24, -6), uArmR: d(-100, 0, -6), fArmR: d(0), uArmL: d(-60, 0, 30), fArmL: d(-20) }),
  pmCompress: P({ drop: 0.06, torso: d(24), head: d(-6), uArmR: d(-10, 0, 40), fArmR: d(-60), uArmL: d(-10, 0, -40), fArmL: d(-60) }),
  pmArc: P({ torso: d(-8, 20), head: d(-16, -14), uArmR: d(-140, 0, -6), fArmR: d(-20), uArmL: d(-20, 0, 30), fArmL: d(-40) }),
  pmDrip: P({ torso: d(20), head: d(-6), uArmR: d(-10, 0, -20), fArmR: d(0), uArmL: d(-10, 0, 20), fArmL: d(0) }),
  pmDive: P({ torso: d(50), head: d(-30), uArmR: d(-60, 0, -6), fArmR: d(0), uArmL: d(-40, 0, 20), fArmL: d(0) }),
  pmWave: P({ drop: 0.04, fwd: 0.12, torso: d(56), head: d(-34), uArmR: d(30, 0, -30), fArmR: d(0), uArmL: d(30, 0, 30), fArmL: d(0) }),
  pmEngulf: P({ fwd: 0.1, torso: d(30), head: d(-16), uArmR: d(-90, 0, 30), fArmR: d(-50), handR: d(-30), uArmL: d(-90, 0, -30), fArmL: d(-50), handL: d(-30) }),
  pmSplit: P({ torso: d(14, -20), head: d(-6, 14), uArmR: d(-50, 0, -30), fArmR: d(0), uArmL: d(-30, 0, 30), fArmL: d(-30) }),
  pmBounce: P({ drop: 0.04, torso: d(-6), head: d(-14), uArmR: d(-150, 0, -40), fArmR: d(-10), uArmL: d(-150, 0, 40), fArmL: d(-10) }),
};

// beasts: a few poses each, on their own joints
export const BEAST_POSE = {
  idle: { griffin: { wingL: d(0, 0, 20), wingR: d(0, 0, -20), head: d(-6) }, wolf: { head: d(6), tail: d(20) }, golem: { uArmL: d(-6, 0, 10), uArmR: d(-6, 0, -10), fArmL: d(-14), fArmR: d(-14) } },
  flapUp: { griffin: { wingL: d(0, 0, 70), wingR: d(0, 0, -70), body: d(-14), head: d(-20), legFL: d(-30), legFR: d(-30) } },
  flapDown: { griffin: { wingL: d(0, 0, -30), wingR: d(0, 0, 30), body: d(10), head: d(10), legFL: d(-60), legFR: d(-60) } },
  dive: { griffin: { wingL: d(0, 30, 20), wingR: d(0, -30, -20), body: d(30), head: d(30), legFL: d(-80), legFR: d(-80), legBL: d(40), legBR: d(40) } },
  pounce: { wolf: { body: d(-20), head: d(-10), legFL: d(-70), legFR: d(-70), legBL: d(50), legBR: d(50), tail: d(-10) } },
  bite: { wolf: { body: d(14), head: d(30), legFL: d(-20), legFR: d(-20), legBL: d(-20), legBR: d(-20) } },
  stompUp: { golem: { hips: d(-6), torso: d(-14), uArmL: d(-150, 0, 20), uArmR: d(-150, 0, -20), fArmL: d(-20), fArmR: d(-20), legR: d(-60) } },
  stomp: { golem: { torso: d(24), uArmL: d(-40, 0, 30), uArmR: d(-40, 0, -30), fArmL: d(-10), fArmR: d(-10), legR: d(-6) } },
};

const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = t => 1 - (1 - t) ** 3;

/* the poser: eases the joints of one rig from where they are to a pose */
export class Poser {
  constructor(rig) {
    this.rig = rig; this.j = rig.parts; this.rest = rig.rest;
    this.cur = {}; this.from = {}; this.to = {}; this.t = 1; this.dur = 0; this.fn = ease;
    this.names = Object.keys(this.j).filter(n => !n.startsWith('wpn') && n !== 'eyes' && n !== 'mouth' && n !== 'shield' && n !== 'crest' && n !== 'tails' && n !== 'bandTail');
    for (const n of this.names) this.cur[n] = [0, 0, 0];
    this.cur.drop = 0; this.cur.fwd = 0; this.extra = null;
  }
  set(pose, dur = 0.2, fast) {
    this.from = {}; for (const n of this.names) this.from[n] = this.cur[n].slice(); this.from.drop = this.cur.drop; this.from.fwd = this.cur.fwd;
    this.to = {}; for (const n of this.names) this.to[n] = pose[n] ? pose[n].slice() : [0, 0, 0];
    this.to.drop = pose.drop || 0; this.to.fwd = pose.fwd || 0;
    this.t = 0; this.dur = Math.max(0.0001, dur); this.fn = fast ? easeOut : ease;
  }
  // jump to the end of the current blend (an attack's impact frame shows the full swing)
  finish() { if (this.t < 1) this.update(this.dur * (1 - this.t) + 1e-6); }
  update(dt, add) {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.dur);
      const k = this.fn(this.t);
      for (const n of this.names) { const a = this.from[n], b = this.to[n], c = this.cur[n]; c[0] = a[0] + (b[0] - a[0]) * k; c[1] = a[1] + (b[1] - a[1]) * k; c[2] = a[2] + (b[2] - a[2]) * k; }
      this.cur.drop = this.from.drop + (this.to.drop - this.from.drop) * k;
      this.cur.fwd = this.from.fwd + (this.to.fwd - this.from.fwd) * k;
    }
    for (const n of this.names) {
      const c = this.cur[n], o = add && add[n], J = this.j[n];
      J.rotation.set(c[0] + (o ? o[0] : 0), c[1] + (o ? o[1] : 0), c[2] + (o ? o[2] : 0));
    }
    const hips = this.rig.frames.hips;
    if (hips && this.rest.hips) { hips.position.y = this.rest.hips.y - this.cur.drop - (add && add.drop || 0); hips.position.z = this.rest.hips.z + this.cur.fwd; }
  }
}
