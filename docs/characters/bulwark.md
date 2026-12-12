# Bulwark: the super heavyweight grappler

The owner's first fighter, from the ARMORED_TITAN specification (temporary ID ARMORED_TITAN; in code the key is
`bulwark`, data in `js/bulwark.js`, look `bulwarkGear` in `js/gear.js`, stance `titan` in `js/anim.js`).
The owner's full specification is not copied here; this document records how it was built and every decision
made on the way. Labels, as `docs/combat-spec.md` section 12 asks:

- **[S] supplied**: the owner's specification says so.
- **[A] control adaptation**: changed or added so it works with our controls, engine or rules.
- **[P] proposed balance**: a number or detail the specification left open; ours to tune.

## Names

The specification's kit reproduces an existing fighting-game character move for move, including several of
that character's move names. This project builds original characters, so the character got its own name and
look, and the borrowed move names were replaced. The mechanics are unchanged. The owner's original names are
kept wherever they were the owner's own. [A]

| Specification | Bulwark |
|---|---|
| Armored Titan | Bulwark, "The Walking Fortress" |
| Heat Knuckle | Furnace Grip |
| Heat Tackle | Rocket Shoulder |
| Mega Fist Forward / Backward | Twin Hammer / Twin Hammer (back) |
| Slide Head | Earthshaker |
| Hammer Fall / Hammer Fall Break | Steam Ram / Ram Brake |
| F.D.B. | Iron Flick |
| Garuda Impact | Breach Charge |
| Heavenly Titan Buster | Skyfall Buster |
| Giganter-style barrier super | Rampart Wave |
| Titan Buster, Apocalyptic Titan Breaker, all normals (Steel Jab, Heavy Boot, ...) | unchanged |

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** Huge soldier (×1.35 scale) in olive fatigues, gunmetal helmet with a
   horizontal amber slit visor and lens dots, bolted ear joints, jaw vents, shoulder plates, chest straps,
   knee armour; enormous burnt-orange gauntlets with plate seams, pistons, vents and a glowing amber core.
   [S] mechanical gauntlets, armour, steam; [A] visor and colours are original, not the source character's.
2. **Personality.** Calm, reluctant, gentle off duty: keeps a garden and feeds birds. Quote: "Stand down. I
   would rather not do that again." [S] gentle giant; [A] the hobby is original.
3. **Archetype.** Super heavyweight grappler. [S]
4. **Gameplay identity.** Approach, restrict, earn respect, threaten the command grab. [S]
5. **Strengths and weaknesses.** Shown on the select screen and move list. [S]
6. **Movement.** [S] unless marked.
   - Walk 2.15 m/s forward (65 % of the standard 3.3), 1.45 back (55 % of 2.6).
   - No forward dash: 66 and A+B do nothing forward. Backdash 44 or 4+A+B: 6 invulnerable frames, 30 frames
     long (slides for half of it). [P] the frame counts.
   - No air dash. Double jump, super jump, air block, air Shield.
   - Pre-jump 6 frames [P] (standard 4), throw-invulnerable like every jump start-up; landing 4 frames [P].
   - Body: 1.35 × height, 1.4 × width: bigger hurtbox and pushbox, and wider throw and proximity reach.
   - Heavy footsteps and landings shake the camera a little. [S] presentation, [P] amounts.
7. **Standing normals.** 5A, 5B, c.5C, f.5C (the arm hurtbox extends forward on its active frames and
   recovery), 4C, 5E / 5[E]. See the frame-data table. [S] inputs and roles; [P] numbers.
8. **Crouching normals.** 2A, 2B (low), 2C, 3C (launcher), 2E (low sweep, hard knockdown). [S]
9. **Jumping normals.** j.A, j.B, j.C, j.2C, j.E (ground bounce, a small hop). Every air attack is an
   overhead (universal rule). [S]
10. **Command normals.** 6A (upper-body invulnerable frames 4-14), 6B (kara), 6C (wall bounce), 6E (charged
    overhead). [S]
11. **Proximity normals.** c.5C / f.5C. Close is decided by the gap between the two bodies, so a large
    body doesn't turn close C into far C at contact range. [A] (universal change)
12. **Ground throws.** B+C or 6B+C forward, 4B+C backward. 100 damage, range 1.2. [S]; [P] numbers.
13. **Air throws.** j.B+C / j.6B+C forward, j.4B+C backward. 90 damage. [S]; [P] numbers.
14. **Specials.** Titan Buster 632146A, Furnace Grip 623C, Rocket Shoulder 623B, Twin Hammer 236A /
    214A, Earthshaker 236B, Steam Ram [4]6C (25-frame charge) with Ram Brake (A), Iron Flick 214B / 214[B],
    Breach Charge 214C. [S]
15. **EX specials** (25 Tension, A+C on the same motion). [S]
    - Titan Buster EX 632146A+C.
    - Furnace Grip EX 623A+C.
    - Twin Hammer EX 236A+C and 214A+C.
    - Steam Ram EX [4]6A+C: 2 armour hits.
    - Breach Charge EX 214B+C.
    Without the Tension each EX does its ordinary version, and never a throw: 214B+C never back-throws. [S]
16. **Supers** (50 Tension). Skyfall Buster 632146B: anti-air command grab, cinematic. Rampart Wave 632146C:
    an advancing wall that hits six times and eats projectiles. [S]
17. **Ultimate** (100 Tension). Apocalyptic Titan Breaker 6321463214E: a cinematic ground command grab.
    Outranks every other command; misses airborne rivals and rivals in hitstun or blockstun; no Roman
    Cancel. [S]
18. **Unique mechanics.** [S]
    - Armour: tracks hits left, frames, lows and damage taken; breaks on the extra hit.
    - Kara cancels.
    - Exceptional grab range.
    - Heavy body.
    - Charge movement: Steam Ram and Ram Brake replace the dash.
19. **Character resources.** None beyond Tension and Burst. [S]
20. **Armour and invulnerability.** [S]
    - Armour on Earthshaker (frames 6-20, 1 hit) and Steam Ram (frames 1-25, 1 hit, lows go through).
      Steam Ram EX has 2 hits. Throws, command grabs, Overdrives and the extra hit of a multi-hit beat it.
    - Armour takes full damage.
    - Upper-body invulnerability on 6A and Furnace Grip.
    - Skyfall: strike and throw invulnerable frames 1-12.
    - Rampart Wave: strike frames 1-11, projectile frames 1-20.
    - [P] all frame ranges.
21. **Cancel routes.** Normals chain and Reverse Beat by the universal rules; 4C, 6C, 6E, 3C, and both Dusts
    end chains (no Reverse Beat out of them). 3C cancels only into Furnace Grip (EX too) and Rocket
    Shoulder. c.C, 2C, 3C, j.B, j.C jump-cancel on hit. [S]
22. **Combos.** Every route in specification section 20 is tested (see Validation). Data was tuned so they
    connect. [S] routes; [P] the tuning:
    - 4C's counter hit is a 56-frame crumple, so Steam Ram reaches before they fall.
    - j.2C no longer floats Bulwark on a grounded hit (a universal fix).
    - Rocket Shoulder rises to about 1.45 m.
23. **Pressure.** Breach Charge (+14 on block, high guard damage), 6E, c.C (+2), the 3-frame kara step into the
    Buster, Twin Hammer overheads, Steam Ram and Brake to close distance. Throw protection (6 frames after
    hitstun and blockstun) applies to his command grabs too. [S]
24. **Defence.** Universal blocking, Faultless Defense, Shield, Burst. His Shield raises the gauntlets.
    His Shield Counter is a forearm smash with big pushback. Reversals: 6A, Furnace Grip, Rampart Wave.
    Iron Flick reflects projectiles (not Overdrives). [S]
25. **Advanced techniques.** Listed in the move list under Techniques:
    - kara cancels;
    - Ram Brake;
    - charge kept through crouching, blocking, normals, knockdowns and hitstun;
    - a buffered Steam Ram coming out on his first free frame (within the universal 9-frame buffer).
    [S]
26. **Animation.** Poses: hug, slam, hammer up/down, shoulder, flop, guard up, forearm, knee, straight,
    flick, stomp; idle steam. [S]; [A] voxel pose set.
    - **Walk (owner's correction):** a heavy stomp, never a run. `gait: 'stomp', step: 1.4`: each step covers
      1.4 m, so at his walk speed (2.15 m/s, untouched) he takes about 1.5 steps a second forward and 1 a second
      backward; the knee comes up high, the foot lands flat with a thud and dust, the body drops and rocks over
      it and stays upright. The feet stay planted (they move with the ground covered). Visual only. [S]
27. **Visual effects.**
    - Steam from the gauntlets: idle, grabs, Burst, vents.
    - Explosions on Breach Charge and Furnace Grip.
    - Earthshaker's travelling dust rings; Rampart Wave's light wall.
    - Craters, dust and rings on slams; "Armour" and "Armour break" sparks.
    - A setting (Options → Screen shake and flashes: Full / Reduced / Off) scales shake and super flashes.
    [S] incl. the configurable shake; [A] a game-wide setting.
28. **Sound.** Metal clank, steam hiss, heavy footsteps, a thud on landings, a grip sound on catches, booms on
    explosions. Synthesised like the rest of the game. [S]; [A] synthesised, not recorded.
29. **Frame data.** The table below, generated from the data (60 FPS). Measured frame advantage equals the
    data (16 checks). [S] where the specification suggests numbers, otherwise [P].
30. **Balance.** HP 1250 (125 %). Damage values already include his 125 % and nothing multiplies them
    again. Command grabs:
    - Titan Buster 330 (33 % of a standard 1000);
    - Titan Buster EX 380 (38 %);
    - Skyfall Buster 420 (42 %);
    - Apocalyptic Titan Breaker 530 (53 %).
    [S] ranges; [P] exact values.
31. **Command list.** Generated from the data, so it always matches. Every move name was checked against
    the in-game move list. [S]
32. **Input compatibility.** [S] unless marked.
    - Every command uses the shared parser: motions, charge, chords, holds.
    - Both facings are tested.
    - The ultimate's 10-step motion has a 48-frame window [P].
    - Kara recognition: see below.
33. **Implementation.** Data in `js/bulwark.js`; reusable engine features added for him (below). [S]

### Kara recognition [A]

When 6 is held, a button press could be 6B (the kara normal) or the end of a special whose motion ends on 6.
The parser handles it like this:

- If a kara target's motion is complete at that press, it waits up to 3 frames for the second button.
  - If the second button arrives, the kara cancel is done.
  - If it doesn't, the best ordinary reading comes out, 3 frames late. So a plain 632146B with 6 still held
    is a 3-frame-later Skyfall Buster. The spec asks for this ("do not consume super meter until the kara
    recognition window has resolved"); the kara shortcut below is the way round it.
- A kara Titan Buster (632146B~A) never becomes Skyfall Buster.
- No Tension is spent until the reading is settled.
- Kara range: the Buster grabs out to 2.0 m (centre to centre) normally and 2.3 m kara'd. A throw reaches
  1.4 m.
- **The kara shortcut** (the spec's "optional dedicated kara shortcut through an assignable macro"): a Kara action
  on the Controls screen, unbound until the player gives it a key or pad button. Held (or pressed with the button),
  A, B or C plays as B and then that button one frame later, the kara input 6B~X, after the target's motion (every
  one ends on 6). With it let go, nothing changes; for other fighters it does nothing.

### Steam Ram (spec: Hammer Fall) and charge

- Charge builds while holding 4, 1 or 7. It is kept through blocking, crouching, normals, knockdowns and
  hitstun.
- 25 frames for this move [S]; 30 is the universal default.
- A press within the last 9 frames of a recovery or blockstun comes out on the first free frame (tested both
  ways).
- A during the run brakes (Ram Brake).

## Frame data

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Steel Jab | `5A` | 6 | 3 | 10 | -3 | 0 | 28 | mid |  |
| Heavy Boot | `5B` | 9 | 3 | 15 | -6 | -3 | 42 | mid |  |
| Crushing Uppercut | `c.5C` | 8 | 4 | 17 | +2 | +4 | 62 | mid |  |
| Extending Steel Arm | `f.5C` | 13 | 4 | 22 | -9 | -9 | 55 | mid | arm hurtbox extends f13-34 |
| Industrial Straight | `4C` | 17 | 4 | 26 | -11 | — | 95 | mid | CH: crumple 56f |
| Armored Dust | `5E` | 24 | 4 | 26 | -13 | -10 | 70 | high | hold E: charged at 20f |
| Low Steel Jab | `2A` | 5 | 3 | 9 | -2 | +1 | 25 | mid |  |
| Low Boot | `2B` | 8 | 3 | 13 | -4 | -1 | 36 | low |  |
| Rising Steel | `2C` | 10 | 5 | 18 | -6 | 0 | 55 | mid |  |
| Titan Launcher | `3C` | 12 | 5 | 26 | -14 | — | 70 | mid |  |
| Seismic Sweep | `2E` | 13 | 4 | 26 | -13 | — | 70 | low |  |
| Anti-Air Forearm | `6A` | 10 | 4 | 18 | -8 | — | 55 | mid | upper inv f4-14 |
| Advancing Knee | `6B` | 14 | 3 | 16 | -5 | -2 | 50 | mid | kara window 3f |
| Colossal Straight | `6C` | 20 | 5 | 30 | -14 | — | 90 | mid | arm hurtbox extends f20-42 |
| Hydraulic Breaker | `6E` | 26 | 4 | 28 | -15 | -12 | 80 | high | hold E: charged at 24f; guard damage 30 |
| Airborne Jab | `j.A` | 5 | 3 | 9 | -2 | +1 | 26 | mid |  |
| Airborne Boot | `j.B` | 7 | 4 | 11 | -3 | 0 | 36 | mid |  |
| Aerial Steel Arm | `j.C` | 10 | 4 | 14 | -1 | +2 | 55 | mid |  |
| Falling Fortress | `j.2C` | 11 | 6 | 16 | -1 | -2 | 65 | mid |  |
| Aerial Crusher | `j.E` | 14 | 5 | 20 | -8 | — | 70 | high |  |
| Forward Throw | `B+C / 6B+C` | 2 | 2 | 25 | — | — | 100 | throw |  |
| Back Throw | `4B+C` | 2 | 2 | 25 | — | — | 100 | throw |  |
| Air Throw | `j.B+C / j.6B+C` | 2 | 2 | 20 | — | — | 90 | throw |  |
| Air Back Throw | `j.4B+C` | 2 | 2 | 20 | — | — | 90 | throw |  |
| Titan Buster | `632146A` | 5 | 2 | 45 | — | — | 330 | throw | no RC once caught; cinematic |
| Furnace Grip | `623C` | 9 | 6 | 30 | -19 | — | 130 | mid | upper inv f5-14; airborne rivals only; hit-grab |
| Rocket Shoulder | `623B` | 10 | 12 | 22 | -17 | — | 110 | mid |  |
| Twin Hammer | `236A` | 18 | 3 | 4 | -6 | +13 | 85 | high | leaps forward; active until landing, +14f landing |
| Twin Hammer (back) | `214A` | 18 | 3 | 4 | +2 | +13 | 80 | high | leaps back; active until landing, +10f landing |
| Earthshaker | `236B` | 20 | 4 | 34 | — | — | 90 | unblockable | armour 1 hit f6-20; full-screen shockwave |
| Steam Ram | `[4]6C` | 22 | 4 | 26 | -11 | — | 120 | mid | armour 1 hit f1-25 (not vs lows); charge 25f |
| Ram Brake | `A` | 1 | 1 | 14 | — | +5 | 0 | mid |  |
| Iron Flick | `214B` | 12 | 5 | 20 | — | -8 | 50 | mid | reflects shots; hold B: charged at 30f |
| Breach Charge | `214C` | 28 | 3 | 12 | +14 | — | 120 | mid | guard damage 45 |
| Titan Buster EX | `632146A+C` | 5 | 3 | 40 | — | — | 380 | throw | 25 Tension; no RC once caught; cinematic; no Tension: Titan Buster |
| Furnace Grip EX | `623A+C` | 6 | 9 | 28 | -20 | — | 3×55 | mid | 3 hits; upper inv f1-18; 25 Tension; airborne rivals only; hit-grab; no Tension: Furnace Grip |
| Twin Hammer EX | `236A+C` | 15 | 3 | 4 | +1 | — | 100 | high | 25 Tension; leaps forward; active until landing, +12f landing; no Tension: Twin Hammer |
| Twin Hammer (back) EX | `214A+C` | 15 | 3 | 4 | +4 | +13 | 100 | high | 25 Tension; leaps back; active until landing, +8f landing; no Tension: Twin Hammer (back) |
| Steam Ram EX | `[4]6A+C` | 18 | 4 | 22 | -5 | — | 140 | mid | armour 2 hits f1-21 (not vs lows); 25 Tension; charge 25f; no Tension: Steam Ram |
| Ram Brake | `A` | 1 | 1 | 10 | — | +9 | 0 | mid |  |
| Breach Charge EX | `214B+C` | 22 | 6 | 12 | +13 | — | 2×75 | mid | 2 hits; 25 Tension; no Tension: Breach Charge; guard damage 60 |
| Skyfall Buster | `632146B` | 6 | 14 | 30 | — | — | 420 | throw | strike inv f1-12; throw inv f1-12; 50 Tension; grabs airborne only; no RC; cinematic |
| Rampart Wave | `632146C` | 9 | 2 | 40 | -25 | — | 40 | mid | strike inv f1-11; proj inv f1-20; 50 Tension; barrier, 6 hits |
| Apocalyptic Titan Breaker | `6321463214E` | 14 | 3 | 50 | — | — | 530 | throw | 100 Tension; no RC; cinematic |
| Shield Counter | `D` | 7 | 4 | 22 | -9 | — | 60 | mid |  |

On-hit "—" means the move knocks down or launches, so advantage depends on the follow-up; on-block "—"
means a grab, a reflector or a stop. Leaping moves show their advantage at the usual spacing (`fd`).

## Universal changes made for this character

These apply to every fighter and are recorded in `docs/engine-plan.md`.

- **Move data.**
  - Body size: hurtbox, pushbox, and throw and proximity reach.
  - Custom pre-jump, landing and backdash.
  - `dash: 'none'`.
  - Extending hurtboxes, upper-body invulnerability.
  - Armour with lows / damage / break rules.
  - Kara (window, targets, momentum).
  - EX fallback.
  - Per-move charge frames.
  - Ultimate.
  - Leap moves, brake, stop on hit.
  - Airborne-only hits, hit-grabs (capture), grab bands (`grabAir`, `comboGrab`, `grabY`).
  - Cinematic grab scenes.
  - Ground shockwave, reflector, barrier projectile.
  - Per-move special and super cancel lists.
  - Frame-data overrides.
- **Rules.**
  - EX outranks Overdrives in command priority.
  - Charge motions score above plain motions.
  - Every air attack is an overhead.
  - Jump start-up is throw-invulnerable.
  - Walking stops dead when an attack starts; a dash's momentum still carries.
  - An air attack that hits a grounded rival no longer holds the attacker up, so jump-ins keep falling.
  - Close/far normals measure the gap between bodies.
  - Right after a side switch, a motion read in the current facing beats the same-priority reading in the
    old facing.
- **Presentation.**
  - The screen-shake and flash setting.
  - Grab scenes keep the camera on the grabber's height without lag.
  - Steam effects and new sounds.
- **AI.**
  - A grappler style: command grabs and kara grabs at the edge of range.
  - The ultimate when the bar is full.
  - The reflector timed against shots.
  - Jumping a shockwave.
  - Braking out of a charge rush.

## Contact (owner rule: every hit, grab and throw visibly touches)

Added after he first shipped, when the owner saw Titan Buster lifting people "via telepathy". Every change is
visual: a field-by-field comparison with the published data shows no frame, damage, reach, hitbox or movement
value changed, and the fight positions during holds are the published ones (see `docs/engine-plan.md`,
"Contact").

- **Stretching gauntlets** (`stretch`): the piston lets the fist out to the body on contact.
  - Already extending, now with a maximum: f.C (1.2, up to 1.6 m), 4C (0.9 → 1.4), 6C (1.7 → 2.5),
    j.C (0.8 → 1.4).
  - Out only as far as contact needs (`len: 0`): 5A, 2A and j.A (up to 0.7); c.C, 2C, 3C (0.9); 6A and the
    Shield Counter (0.8); Breach Charge and its EX (0.9); Iron Flick (0.6); with both hands (0.8): Armored Dust,
    Hydraulic Breaker (6E), Aerial Crusher, Falling Fortress (j.2C) and Twin Hammer (both ways, and EX).
- **Lunges** (`hipsIn`, metres the hips may slide forward on contact): 5B 0.6, 2B 0.7, the sweep 0.7,
  6B 0.6, Rocket Shoulder 0.6, Earthshaker 0.6, j.A 0.5, 6E 0.4, Armored Dust 0.4; c.C, 2C, 3C and 6A 0.28 (their pose
  already leans that far, so it only pulls back when close).
- **Measured from the kicking leg** (`by: 'legR'`): 5B, 2B, the sweep, 6B and j.B.
- **Poses** (`js/anim.js`): `uppercut` and `forearm` lunge further (fwd 0.28) with the fist up; new `lowBoot`
  (2B) and `sweepLeg` (the sweep) put the foot on the shin and the feet; `catchHigh` is the old forearm pose
  kept for Furnace Grip's catch and its EX, so the hand is drawn exactly where the caught body is held.
- **Grabs and throws**: the held body is drawn on his hands through the whole Titan Buster, its EX, Skyfall,
  the ultimate, both throws and both air throws (palms 0.15-0.38 m from the grip point throughout). Back throws
  turn him to face the thrown body before the blow.
- **Checked**: the contact audit (worst shown gap 0.04 m; worst raw far-range gaps 0.26 m for the sweep and
  6C, 0.21 m for j.B) and screenshot sheets of every strike, grab, throw and catch.

## Validation (combat-spec section 12 and specification section 29)

All automated, in the repository's `tests/` (`tests/browser/titan.js`, 137 scenarios; `tests/browser/mech.js`, 55 universal ones):

| Check | Result |
|---|---|
| Every normal, command normal, jumping attack, throw | Pass: each comes out from its command and hits |
| Every special, EX, both supers, the ultimate | Pass, including Tension spent (25 / 50 / 100) and EX fallbacks |
| Both facings | Pass: specials, command normals and the Buster from the right side |
| Charge | Pass: 25 frames needed, kept through 2A, buffered out of recovery and blockstun |
| Kara | Pass: all six sequences; kara Buster never Skyfall and spends nothing; longer range |
| Armour | Pass: a mid is absorbed (damage taken), a low breaks it, a throw beats it, a multi-hit's second hit breaks it, EX Ram takes 2 |
| Throw protection | Pass: a Buster landing within 5 frames of blockstun's end whiffs; later ones grab |
| Grab immunity | Pass: Buster and ultimate whiff on airborne rivals, on jump start-up and on backdashes |
| Anti-air captures | Pass: Furnace Grip whiffs on the ground, catches jumpers, doesn't catch through an air Shield |
| Ram Brake, reflector, Earthshaker | Pass: brake stops early; reflected shot hits the shooter; quake knocks down a guarding rival full-screen for 0 damage, hurts up close, misses jumpers |
| Shield | Pass: Shield then his Shield Counter |
| Reverse Beat | Pass: the specification's chains (and RB penalties); no chains out of 6C, 3C, 6E, 4C, Steam Ram |
| Roman Cancel | Pass: a whiffed Buster can be cancelled; a caught Buster, Skyfall and the ultimate can't |
| Combo scaling, infinites | Pass: scaled below raw; mashing every normal stays short; Ram > RC loops end (Tension runs out, auto-tech) |
| Movement | Pass: no forward dash (66, A+B), no air dash, heavy invulnerable backdash, double jump, super jump, walk speeds |
| Frame data | Pass: measured advantage equals the data (16 checks) |
| Section 20 combos | Pass: all 11 routes connect (the corner route in the corner; the counter-hit route both midscreen and in the corner). Damage from 131 (2A>2B>2E) to 497 (CH 3C > Skyfall) |
| Wall damage | Pass: 4C, 6C, Rocket Shoulder, Breach Charge, Steam Ram fill the wall |
| Command list | Pass: every move's name appears in the in-game move list |
| Other fighters | Pass: CPU matches against the testbed and a mirror match, no page errors |
| Animations | Checked by screenshots: stance, select, every cinematic, shots, Furnace Grip |

## Owner rules added after release

- **The projectile rule (owner, every fighter):** a projectile must resolve before another projectile move. Bulwark
  has two projectile moves: Earthshaker (236B, for its shockwave along the floor) and Rampart Wave (632146C, the
  barrier). Neither comes out while the other's shockwave or barrier is still out; the press is used up with
  "Still out". Mostly it is Rampart Wave's slow barrier (2.4 s) that holds Earthshaker back. Earthshaker's own
  shockwave (15 m/s, 1 s) has left the screen by the time he recovers from mid-screen, but from his own corner it
  is still running for about a third of a second after he recovers, and after a Roman Cancel. Checked in `titan.js` ("Earthshaker waits while Rampart Wave is
  out"). Nothing else about him changed.

## Fixed later (owner request: fix what doesn't work or isn't there)

- **The kara shortcut** is in (above). Checked: 632146 + Kara+A is the kara Buster (no Skyfall, no Tension), Kara
  pressed in the same frame after the button still counts, 2366 + Kara+B is the kara Slide, and 632146B with the
  key let go is Skyfall again.
- **"The camera rotates around the fighters"** (the ultimate): the cinematic camera can now swing round the
  fighters (a `yaw` on a scene's shot; the hall is built in the round, so it holds up from the side). The
  Apocalyptic Titan Breaker's shot swings round from the first slam, over his shoulder on the second hold, across
  for the launch and the flare, and back to the side for the crater.
- **The CPU and the ultimate.** In about two rounds in three a CPU Bulwark now builds to it: no Tension on EX,
  supers or Roman Cancels, and at a full bar it closes in for the grab, or times it to land as a knocked-down rival
  stands up. If 8 seconds pass at a full bar without it, it spends freely again. In 8 CPU matches against Ordeal it
  reached a full bar in 4, went for the ultimate 4 times and landed it twice (before: no attempt in 6). Only his
  spending changed, none of his moves' numbers.

## Not done, or done differently

- **The cinematics are in-engine keyframed scenes** (positions, poses, effects, camera), not hand-animated.
- **Sounds are synthesised** like the rest of the game.
- **The kara reading delay** (above) is the spec's own rule; the shortcut avoids it.
