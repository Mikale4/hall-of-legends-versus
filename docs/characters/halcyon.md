# Halcyon: the Kingfisher Circuit

The owner's fifth fighter, from the EMERALD_CIRCUIT specification (`spec-emerald_circuit.txt`). In code the key is
`halcyon`, data in `js/halcyon.js` (its new data keys are documented at the top of that file), his body and gear in
`js/gear.js`, poses in `js/anim.js`, and the wall, cooldowns, Streaks and resets, the reflect stance, the installs,
effects, HUD, training line, intro and victories in `js/game.js`.

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Overwatch's Genji: the white cyborg ninja with a green visor slit and a trailing
headband, Swift Strike (a dash that cuts through and resets on a kill), Deflect, the shuriken (a triple throw and a
fan), and Dragonblade with its dragon spirit. The gameplay is kept: the dash-through on one charge that earned
resets bring back, a reflect with a perfect window, triple and fan projectiles, wall climb and cling, a double jump,
an install that trades the ranged game for wide strikes. The identity is changed:

- **Name: Halcyon**, "The Kingfisher Circuit". He was rebuilt after an accident no one talks about, and spent the
  first year relearning how to stand still. A kingfisher waits on the branch for as long as it takes; then it is in
  the water and back before the ripples close. He fights the same way. (The spec's calm, disciplined, introspective
  personality is kept: "Stillness first. Then the strike.")
- **Look**: a lean cyborg (0.86 × width, average height) in **teal-black plating with copper trim**, emerald
  channels glowing along the chest, forearms and shins.
  - A closed helmet whose face is a **copper plate with a short beak-like ridge and two round emerald lenses**: no
    visor slit. A small swept crest at the back of the helmet, like a kingfisher's.
  - A **pale grey sash** knotted at the back of the waist, its two tails trailing: no headband, no scarf.
  - Hidden until his installs: **wings of jade light** on his back and **talon blades of light** along the forearms.
  - The spec's pearl white and silver armour, the narrow visor, the charcoal headband and the dragon are all gone.
    His energy is still emerald (the spec's own colour); its shape is a kingfisher, not a dragon.
- **The dragon becomes a kingfisher of light** everywhere it appears: the meditation victory, the Jade Wings aura, the
  plunge, the finisher's scene.
- **Renamed moves** (the names that echo Genji's kit or the dragon; the rest are kept, being generic):

| Spec | Ours |
|---|---|
| Swift Strike (Horizontal / Rising / Extended; Air / Rising Air / Descending Air) | Streak (Horizontal / Rising / Long; Air / Rising Air / Diving) |
| Phantom Strike (EX) | Phantom Streak |
| Cybernetic Dash Charge | Dash Charge |
| Deflect | Still Water |
| Emerald Reprisal | Ripple Palm |
| Absolute Reflection (EX) | Mirror Lake |
| Quick Projection (5E) | Feather Dart |
| Airborne Projection (j.E) | Falling Feather |
| Triad / Fan / Piercing Projection (and the air versions) | Feather Darts / Feather Fan / Quill Lance (and Air ...) |
| Emerald Storm (EX) | Plume Storm |
| Cybernetic Ascent / Emerald Ascent (EX) | Updraft / Emerald Updraft |
| the Ascent's Diving Talon and Aerial Projection | Updraft Talon and Updraft Feather (j.2B is already Diving Talon) |
| Forward / Backward Skyfall | Stooping Catch (one air throw, both directions) |
| Dragon's Crescent (EX) | Wheeling Crescent |
| Rising Dragon (2C) | Rising Wing |
| Dragonblade | Jade Wings |
| Dragon's Horizon / Ascending Dragon / Dragon's Advance / Dragonfall | Wing Horizon / Ascending Wing / Diving Advance / Kingfisher Plunge |
| The Dragon's Judgment | The Last Plunge |

Kept, being generic: the normals' names (Cybernetic Jab, Circuit Kick, Emerald Fang, Horizon Break, Descending
Crescent, Sweeping Wind, Sliding Step, Skyward Intercept, Flashing Horizon, Spiral Crescent and the rest), Flowing
Current, Reversal of Fortune, Phantom Exit, Emerald Palm, Spirit Crash, Spiritual Crescent, Phantom Step, Wall Rebound,
Spiritual Meditation, Overclock, Thousand Emerald Stars, Phantom Execution, Spiritual Transcendence and the install's
Emerald Flash, Heavenly Rend, Low Flash, Earth Divider, Spirit Wave, Sky Crescent and Heaven's Descent.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above. Average height, lean. [S] the build; [A] the look is original.
2. **Personality.** Calm, disciplined, respectful, introspective, quietly confident. Quote: "Stillness first. Then
   the strike." [S]
3. **Archetype.** High-mobility rushdown, then aerial specialist, then technical reset character. [S]
4. **Gameplay identity.** Always moving: darts to make them act, a Streak through them, air strings that earn the
   Streak back, walls to climb and spring from, shots sent back. [S]
5. **Strengths and weaknesses.** On the select screen and move list. [S]
6. **Movement.** Spec section 5, against the game's standard (walk 3.3, back 2.6, run 7) [S]; the standard itself
   is [P]:
   - health 900 (90 %) [S];
   - walk 3.96 m/s (120 %), back 2.86 m/s (110 %), run 9.1 m/s (130 %), backdash ×1.2 (120 %), air dash 10.6 m/s
     (125 %) [S];
   - gravity 22 against the standard 24 ("slightly below average") [S] the direction, [P] the value; a jump of 9.8
     and 3 pre-jump frames ("jump start-up: fast") [P];
   - dash and backdash, a double jump (two jumps), one air dash a jump (forward or back), super jump [S];
   - **wall climb** (jump into the wall and hold toward it: he takes hold and climbs for up to 30 frames), **wall
     cling** (then holds still for up to 24 frames while you hold toward it), **wall jump** (up: off it, away from
     it), once a jump [S] the frames; any air move comes off the wall [S];
   - **fast fall** (j.22, no button; once a jump) [S];
   - air acceleration "above average": his air control (`move.airDrift`) 4 against the engine's moderate 3 [S] the
     direction, [P] the value (added after he shipped).
7. **Standing normals.** 5A Cybernetic Jab (4 f, rapid), 5B Circuit Kick (jump-cancelable on hit), c.C Emerald Fang
   (lifts; jump-cancelable on contact), f.C Horizon Break, 5E Feather Dart (a quick dart, 20 frames between),
   6E Descending Crescent (his Dust: an overhead heel; hold E to charge it into a launch). [S]
8. **Crouching normals.** 2A, 2B Low Ascent (low), 2C Rising Wing (anti-air launcher, upper body invulnerable
   frames 3-10, jump-cancelable on hit), 2E Sweeping Wind (his sweep: a hard knockdown; cancels into a Streak or an
   Updraft), 3B Sliding Step (a long low slide, low profile). [S]
9. **Jumping normals.** j.A, j.B Flying Crescent (jump- and air-dash-cancelable), j.C Descending Fang, j.2B Diving
   Talon (a dive kick: an overhead, once a jump, needs 1 m of height), j.2C Falling Comet (down hard: a ground bounce
   in a combo), j.6C Aerial Horizon (knocks away; a counter hit, or a combo hit with them
   within 2 m of the wall, bounces them off it: section 13's "qualifying" hit and the corner routes), j.E Falling Feather (a dart
   down at an angle, twice a jump). [S]
10. **Command normals.** 6A Skyward Intercept (anti-air, upper body invulnerable 4-13), 6B Cybernetic Knee
    (advancing; chains into c.C and f.C), 6C Flashing Horizon (advancing heavy; a counter hit lifts them; wall
    damage), 4B Retreating Talon (kicks as it steps back), 4C Spiral Crescent (a three-hit spin that hits both
    sides), 3C Ascending Current (a launcher). [S]
11. **Proximity normals.** c.C and f.C (close inside 1.25 m). [S]
12. **Ground throws.** 6B+C (and B+C) Flowing Current, 4B+C Reversal of Fortune. Range 0.88 m against the standard
    0.95 ("slightly below average"). [S] the direction, [P] the value.
13. **Air throws.** j.B+C (j.6B+C, j.4B+C) Stooping Catch. It ends air combos (`comboGrab`), as the routes ask. [S]
    the two directions; [A] one move with three commands.
14. **Specials.**
    - Feather Darts (236A): three darts one after another. Feather Fan (236B): three at once, up, straight and down,
      short range. Quill Lance (236C): one heavy quill, tougher than other shots; hold C to charge it (bigger, two
      hits, a knockdown). The air versions (j.236A/B/C) aim down; one air shot special a jump.
    - The Streaks (623A Horizontal, 623B Rising, 623C Long; j.623A, j.623B, j.623C Diving): one Dash Charge each,
      through the rival and out the other side. See "Dash Charge and resets".
    - Still Water (214D or 214A, held for longer), with Ripple Palm (B) and Phantom Exit (4B) after it has worked.
      See "Still Water".
    - Updraft (214B): a somersault forward over lows and over them. A: Emerald Palm, B: Updraft Talon, C: Spirit
      Crash (overheads), E: Updraft Feather (a dart); nothing: he lands (10 frames).
    - Spiritual Crescent (214C): a ring of light round him, three hits, both sides, a knockdown.
    - Phantom Step (22A): a short step back with an afterimage; highs miss him (lows don't); not twice in a row.
    - Wall Rebound (j.236B from the wall): off it at them in a line of light, an overhead. No Dash Charge.
    - Spiritual Meditation (22C, 22[C] up to a second in all): the Dash Charge and Still Water come back three times
      faster while he sits.
    - [S]
15. **EX specials** (25 Tension):
    - Plume Storm 236A+C (j.236A+C in the air): five darts on spreading lines, tougher than ordinary shots.
    - Phantom Streak 623A+C (j.623A+C): a faster Streak with afterimages that needs no Dash Charge (it still counts
      in the combo's limit).
    - Mirror Lake 214A+C: Still Water that comes up faster and also answers a close strike, a low too, with a palm of
      light that launches. Usable while Still Water cools down; it starts the cooldown again.
    - Emerald Updraft 421A+C: faster and further, shots pass through him at first, the follow-ups hit harder (×1.2).
    - Wheeling Crescent 41236A+C: a wider ring, four hits, a wall bounce.
    - Overclock 22A+C: the Dash Charge back at once and Still Water's cooldown halved; refused when there is
      nothing to give back.
    - Without the Tension each does its plain version (Overclock has none: it is refused). [S] the inputs, costs and
      properties.
16. **Supers** (50 Tension):
    - Thousand Emerald Stars 236236A: a ring of light behind him empties twelve darts across the stage (300 when all
      land; 26-32 % in the spec).
    - Phantom Execution 236236B: a Streak; if it lands he is everywhere at once, then one blow from above (320;
      30-35 % in the spec). The Dash Charge back at the end. No Roman Cancel once it connects.
    - Spiritual Transcendence 214214A: 8 s (480 frames). Faster on his feet and in the air (×1.15), the Dash Charge
      and Still Water come back ×1.6 faster, afterimages, the charge back at once; talons of light. Not with Jade
      Wings. [S] the duration and effects; [P] the ×1.15 and ×1.6.
17. **Ultimate.** Jade Wings 214214C (full Tension): 7 s (420 frames). Wings and talons of light; his normals become
    wide arcs of light (spec section 23's table); the darts are put away ("Wings out"), Spirit Wave takes 5E's place;
    Streaks hit ×1.2 harder, come back ×1.4 faster, and the combo allows four Streaks and three resets. The charge
    back at once. Its finisher, **The Last Plunge** (236236C, only in Jade Wings), spends what is left: a Streak; if
    it lands, the kingfisher of light passes through them again and again, then one blow. More time left, more
    damage (309 full, 202 nearly out; 20-32 % in the spec). The wings fold even if it misses. [S]; [A] the scene's
    look; [P] the ×1.2, ×1.4 and the damage curve (×0.625 to ×1).
18. **Unique mechanics.** The Dash Charge with earned resets, Still Water, the wall. See the sections below. [S]
19. **Character resources.** The Dash Charge (one, back 180 frames after it is spent; it keeps counting through
    hitstun, so it is a cooldown, not a stock) and Still Water's cooldown (150 frames). The diamond under his health
    fills from the bottom as the charge comes back and flashes on a reset; Still Water's circle sits beside it. [S]
    the values and the display; [A] counting through hitstun.
20. **Armour and invulnerability.** No armour. Invulnerability: 2C upper body (3-10), 6A upper body (4-13),
    Phantom Step upper body (2-12), 3B low profile (3-14), Emerald Updraft projectile-invulnerable (1-14). Still
    Water isn't invulnerable: it turns things aside. [S] which moves, [P] the frames.
21. **Cancel routes.** Spec section 25-26: Reverse Beat chains among the normals, special and super cancels.
    - The lights (5A, 2A, j.A) cancel into a Streak only on hit (`spHit`).
    - A Streak cancels only on a hit: on the ground into lights, mediums, c.C, f.C, 2C, a jump, a special or a
      super; in the air into air normals, a double jump, an air dash or another Streak. A blocked or missed Streak
      has its full recovery.
    - 6C has limited access: it doesn't chain into other normals, and normals don't chain into it.
    - The darts cancel into a Streak or a super.
    - [S]
22. **Combos.** All 22 routes of spec sections 28-30 tested in the engine; see "Combo routes". [S]
23. **Pressure.** Darts and the fan to make them act, the Streak through them (a cross-up), Updraft's overheads
    against crouching, 3B and 2B low, j.2B and the Wall Rebound from above, Phantom Step against highs, the 4C spin
    against a cross-up. [S]
24. **Defence.** Below average, by design: low health, 2C and 6A as anti-airs, Phantom Step, Still Water against
    shots and highs and mids, Mirror Lake with Tension, the universal Shield (distinct from Still Water: it works
    during Still Water's cooldown), Faultless Defense and Burst. [S]
25. **Advanced techniques** (move list → Techniques): wall climb, fast fall, the Dash Charge, Dash Reset, Still Water
    and what comes after it. Spec section 25's movement chains (Streak > air normals > Streak, wall climb > wall jump
    > air attack, double jump > air dash > dive kick) work. [S]
26. **Animation.** His own poses: the low stance with the lead hand open, every normal, the Streaks (flat, rising,
    diving), the dart flick, the still stance, the somersault, the spin, the sit, the wall cling, the intro and
    victories. [S] described; [A] drawn.
27. **Visual effects.** Jade trails behind the Streaks; feather darts of light and the quill; the still stance's
    shifting geometric barrier and a jade burst on a reflect (brighter when perfect); afterimages (Phantom Step,
    Phantom Exit, Phantom Streak, Transcendence); the crescent rings; the star ring behind him; the wings opening;
    the kingfisher plunge; the diamond's flash on a reset. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [P] where the spec gives none.
30. **Balance.** Physical damage 90 % is built into the numbers (an average fighter's value × 0.9). The supers take
    the spec's suggested shares of 1000 health (above). Nothing has been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 38 (see "Validation"). [S]
32. **Input compatibility.** Spec section 39: see "Input". [S]
33. **Implementation.** Data in `js/halcyon.js`, presentation and systems in `js/game.js`, `js/anim.js`,
    `js/gear.js`; checks in `tests/browser/circuit/`. [S]

## Dash Charge and resets (specification sections 9, 16, 17)

- **One charge** [S]. Each ordinary Streak spends it; with none, a Streak is refused ("No dash charge") and the press is
  used up. It comes back 180 frames after it was spent [S], and keeps counting while he is hit [A].
- **Resets** (`streak` in his data) give it back at once, with the diamond's flash, a jade pulse, a sound and a
  "◆ Reset" pop-up [S]:
  1. a Streak that lands as a counter hit (once a combo) [S];
  2. three air normals after a Streak in the same combo (623B > j.A > j.B > j.C) [S];
  3. a perfect reflect whose returned shot hits them (then 120 frames before that one can reset again) [S] the rule,
     [P] the 120;
  4. a wall break [S];
  5. starting either install [S];
  6. a new round (the charge starts full) [S].
- **Limits** [S]: two earned resets a combo (three in Jade Wings), three Streaks a combo (four in Jade Wings). A
  reset past the limit is refused ("Reset limit"; a Streak past its limit: "Combo limit"), and one while the charge is already full is not counted.
  Each Streak after the first scales the rest of the combo ×0.88 and adds 0.1 to the weight of their fall [S] the rule,
  [P] the numbers.
- **No reset** from a blocked or missed Streak, a whiff, plain movement, a shot's hits, a plain reflect, or a Roman
  Cancel [S].
- **The Streak itself** [S]: it goes through the rival (the body is the hitbox, both sides), and turns to face them
  as soon as its recovery starts, so whatever cancels it goes back at them. Glides keep their line when he turns
  (`gdir`).

## Still Water (specification section 18)

- **214D or 214A**; held, it stays up longer, up to 60 frames in all, and recovers more (×0.5 of the extra) [S].
- **Shots from the front go back**: the shot becomes his (the projectile rule counts it as his, and it can hit its
  old owner) [S]. Supers are not sent back [S].
- **Highs and mids from the front are turned aside** (no damage, "Deflected"); lows, throws, command grabs and
  supers are not [S].
- **Perfect**: the first 4 active frames [S]. The shot goes back ×1.5 harder (×1.2 for a plain reflect) and ×1.3
  faster, the recovery is 6 frames instead of 12, and if it then hits them the Dash Charge comes back [S] the rules,
  [P] the numbers.
- **After it has worked**: B Ripple Palm (an advancing palm that confirms into normals or a Streak), 4B Phantom Exit
  (away, leaving an afterimage) [S]. Without a reflect, B is just 5B.
- **Cooldown** 150 frames, shown as the circle by the diamond; refused while it runs ("Not ready") [S].
  Mirror Lake can still be used then, for 25 Tension, and starts the cooldown again [S].
- **Shield is not Still Water**: the universal Shield keeps its own rules and doesn't touch the cooldown [S].

## Input (specification section 39)

- **Priority** [S]: universal defensive overrides, then The Last Plunge in Jade Wings, the ultimate, supers, EX,
  Still Water's follow-ups, Updraft's follow-ups, wall-only commands, the Streaks, other specials, button chords,
  command normals, proximity normals, plain normals.
- **Conflicts checked**: 41236A+C is Wheeling Crescent, not Plume Storm (the longer motion wins); 236236C outside
  Jade Wings is not The Last Plunge; j.236B away from the wall is the Air Feather Fan, not Wall Rebound; 6E is the
  Dust, not the 5E dart (the Dust ranks above command normals); B after a reflect is Ripple Palm, B otherwise 5B.
- **Wall Rebound** reads j.236B while he is on the wall and for 12 frames after the stick leaves it (the 236 takes
  the stick off the wall) [A].
- **Fast fall** is j.22 with no button [S].
- **Both facings** [S]: facing left the Streak goes through and turns round, darts fly left, Updraft goes left.
- **Tension and the charge** are spent only when a move commits [S]. A refused press costs nothing and says why:
  "No dash charge", "Combo limit" (Streaks), "Reset limit", "Not ready" (a cooldown: Still Water, the dart, Phantom
  Step, Spirit Wave), "Already full" (Overclock), "Wings out" (a dart in Jade Wings), "Still out" (the projectile
  rule).

## Projectile rule (owner, every fighter)

His projectiles are the darts (5E, j.E, the three darts, the fan, the quill, the air versions and Updraft Feather),
Plume Storm, Thousand Emerald Stars and Jade Wings' Spirit Wave. A volley (three darts, the fan, the storm's five, the
stars' twelve) is one move. While one is unresolved, another projectile move is refused with "Still out": the press
is used up and nothing is spent. A shot he sends back with Still Water is his, so it counts too.

What the rule changes against the spec:

- **Falling Feather "twice a jump"**: the second waits until the first has resolved.
- **Darts into the stars**: the projectile super route (236B > 236236A) works, because the fan's three darts have
  hit before the stars go; from a distance the stars wait for the darts.
- **The Streaks, Wall Rebound, the crescents and his strikes** are not projectiles and are never held up.

## Intro and victories (specification section 35)

- **Intro**:
  1. The stage is empty; a jade streak crosses it.
  2. He drops from above and lands kneeling, a ring of light under him.
  3. He stands; his lenses light.
  4. A brief bow toward the rival, palms together.
  5. His stance.
  - [S] every beat; [A] the lenses in place of the visor.
- **Victories** (one at random):
  - Hands together, a bow ("Thank you for the lesson."); the lenses dim. [S]
  - He sits in meditation; a small kingfisher of light circles him and dissolves into motes ("Stillness first.").
    [S]; [A] the kingfisher in place of the dragon.
  - He vanishes, leaving afterimages, and stands calmly on the other side ("Already here."). [S]
- **Won in Jade Wings, or by The Last Plunge**: the wings and talons stay lit, a burst, then the wings fold and he
  bows ("Let it go."). [S]; [A] the wings in place of the dragon.

## Frame data

Generated from the data (`tests/unit/fdtable-halcyon.mjs`), 60 FPS. A Streak's recovery is the whiff's (it cancels on
a hit); "glides" is how far it carries him. Moves that strike nothing, and the moves whose advantage depends on where
they meet the rival (Streaks, dives, Updraft's follow-ups), show "—". The last twelve rows are Jade Wings' table.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Cybernetic Jab | `5A` | 4 | 2 | 8 | 0 | +3 | 20 | mid |  |
| Circuit Kick | `5B` | 6 | 3 | 12 | -3 | 0 | 32 | mid |  |
| Emerald Fang | `c.5C` | 7 | 4 | 12 | +6 | — | 50 | mid |  |
| Horizon Break | `f.5C` | 10 | 4 | 20 | -7 | -4 | 48 | mid |  |
| Feather Dart | `5E` | 9 | 2 | 15 | -5 | -4 | 16 | mid | shot |
| Descending Crescent | `6E` | 20 | 4 | 22 | -9 | -6 | 54 | high | hold E: charged at 26f (most 26f) |
| Low Circuit Jab | `2A` | 4 | 2 | 8 | 0 | +3 | 18 | mid |  |
| Low Ascent | `2B` | 5 | 3 | 11 | -2 | +1 | 29 | low |  |
| Rising Wing | `2C` | 7 | 4 | 24 | -11 | — | 48 | mid | upper inv f3-10 |
| Sweeping Wind | `2E` | 10 | 4 | 24 | -11 | — | 50 | low |  |
| Sliding Step | `3B` | 9 | 6 | 16 | -10 | -7 | 32 | low | low profile f3-14 |
| Skyward Intercept | `6A` | 9 | 4 | 17 | -7 | — | 38 | mid | upper inv f4-13 |
| Cybernetic Knee | `6B` | 12 | 3 | 14 | -5 | -2 | 36 | mid |  |
| Flashing Horizon | `6C` | 15 | 4 | 24 | -9 | -6 | 68 | mid |  |
| Retreating Talon | `4B` | 8 | 3 | 14 | -5 | -2 | 29 | mid |  |
| Spiral Crescent | `4C` | 12 | 15 | 22 | -20 | — | 3×20 | mid | 3 hits |
| Ascending Current | `3C` | 11 | 4 | 20 | -7 | — | 47 | mid |  |
| Air Jab | `j.A` | 4 | 3 | 8 | -1 | +2 | 18 | mid |  |
| Flying Crescent | `j.B` | 6 | 4 | 10 | -2 | +1 | 29 | mid |  |
| Descending Fang | `j.C` | 8 | 4 | 14 | +1 | +2 | 45 | mid |  |
| Diving Talon | `j.2B` | 7 | 8 | 6 | — | — | 36 | high | needs 1 m of height; once a jump |
| Falling Comet | `j.2C` | 9 | 6 | 6 | — | — | 48 | mid | once a jump |
| Aerial Horizon | `j.6C` | 9 | 4 | 14 | -1 | — | 48 | mid |  |
| Falling Feather | `j.E` | 8 | 2 | 12 | -2 | +1 | 14 | mid | shot |
| Flowing Current | `B+C / 6B+C` | 2 | 2 | 25 | — | — | 72 | throw |  |
| Reversal of Fortune | `4B+C` | 2 | 2 | 25 | — | — | 72 | throw |  |
| Stooping Catch | `j.B+C / j.6B+C / j.4B+C` | 2 | 2 | 20 | — | — | 68 | throw |  |
| Feather Darts | `236A` | 12 | 2 | 26 | -16 | -13 | 14 | mid | shot ×3 |
| Feather Fan | `236B` | 10 | 2 | 24 | -14 | -11 | 17 | mid | shot ×3 |
| Quill Lance | `236C` | 18 | 2 | 30 | -15 | -1 | 50 | mid | shot; hold C: Full charge at 30f (most 40f) |
| Air Feather Darts | `j.236A` | 9 | 2 | 14 | -4 | -1 | 13 | mid | shot ×3; once a jump |
| Air Feather Fan | `j.236B` | 8 | 2 | 14 | -4 | -1 | 15 | mid | shot ×3; once a jump |
| Air Quill Lance | `j.236C` | 14 | 2 | 16 | -1 | +11 | 52 | mid | shot; once a jump |
| Horizontal Streak | `623A` | 6 | 10 | 16 | — | — | 45 | mid | glides 3.6 m; area: hits both sides; 1 cue |
| Rising Streak | `623B` | 6 | 10 | 14 | — | — | 42 | mid | glides 2.2 m; area: hits both sides; 1 cue |
| Long Streak | `623C` | 8 | 16 | 22 | — | — | 55 | mid | glides 5.4 m; area: hits both sides; 1 cue |
| Air Streak | `j.623A` | 5 | 10 | 14 | — | — | 42 | mid | glides 3.4 m; area: hits both sides; 1 cue |
| Rising Air Streak | `j.623B` | 5 | 10 | 14 | — | — | 40 | mid | glides 2 m; area: hits both sides; 1 cue |
| Diving Streak | `j.623C` | 5 | 10 | 10 | — | — | 45 | mid | glides 3 m; area: hits both sides; 1 cue |
| Still Water | `214D / 214A` | 3 | 30 | 22 | — | — | — | — |  |
| Ripple Palm | `B` | 6 | 3 | 14 | 0 | +3 | 41 | mid | follow-up |
| Phantom Exit | `4B` | 1 | 10 | 10 | — | — | — | — | follow-up; glides -2.4 m back |
| Updraft | `214B` | 7 | 2 | 2 | — | — | — | — | vault; follow-ups f8-120, +10f landing if none |
| Emerald Palm | `j.A` | 5 | 6 | 8 | — | — | 41 | high | follow-up |
| Updraft Talon | `j.B` | 5 | 8 | 6 | — | — | 45 | high | follow-up |
| Spirit Crash | `j.C` | 11 | 6 | 8 | — | — | 68 | high | follow-up |
| Updraft Feather | `j.E` | 6 | 2 | 12 | -2 | +1 | 18 | mid | follow-up; shot; once a jump |
| Spiritual Crescent | `214C` | 10 | 15 | 26 | — | — | 3×30 | mid | 3 hits; area: hits both sides |
| Phantom Step | `22A` | 2 | 12 | 10 | — | — | — | — | upper inv f2-12; glides -1.4 m back |
| Wall Rebound | `j.236B` | 4 | 14 | 12 | — | — | 45 | high | glides 4.2 m; area: hits both sides |
| Spiritual Meditation | `22C` | 6 | 24 | 12 | — | — | — | — | hold C: charged at 18f (most 18f) |
| Plume Storm | `236A+C` | 10 | 2 | 26 | -16 | -7 | 16 | mid | 25 Tension; shot ×5; no Tension: Feather Darts |
| Air Plume Storm | `j.236A+C` | 8 | 2 | 14 | -4 | +5 | 15 | mid | 25 Tension; shot ×5; once a jump; no Tension: Air Feather Darts |
| Phantom Streak | `623A+C` | 4 | 10 | 14 | — | — | 55 | mid | 25 Tension; glides 4.2 m; no Tension: Horizontal Streak; area: hits both sides |
| Air Phantom Streak | `j.623A+C` | 4 | 10 | 12 | — | — | 52 | mid | 25 Tension; glides 4 m; no Tension: Air Streak; area: hits both sides |
| Mirror Lake | `214A+C` | 2 | 30 | 28 | — | — | 60 | mid | 25 Tension; no Tension: Still Water |
| Emerald Updraft | `421A+C` | 5 | 2 | 2 | — | — | — | — | proj inv f1-14; 25 Tension; vault; follow-ups f8-120, +10f landing if none; no Tension: Updraft |
| Wheeling Crescent | `41236A+C` | 8 | 20 | 28 | — | — | 4×30 | mid | 4 hits; 25 Tension; no Tension: Spiritual Crescent; area: hits both sides |
| Overclock | `22A+C` | 6 | 2 | 18 | — | — | — | — | 25 Tension |
| Thousand Emerald Stars | `236236A` | 10 | 2 | 34 | -17 | -14 | 25 | mid | 50 Tension; shot ×12 |
| Phantom Execution | `236236B` | 8 | 12 | 30 | — | scene | 40 | mid | 50 Tension; glides 3.4 m; no RC; cinematic on hit (280); area: hits both sides |
| Spiritual Transcendence | `214214A` | 8 | 2 | 16 | — | — | — | — | 50 Tension |
| Jade Wings | `214214C` | 10 | 2 | 18 | — | — | — | — | 100 Tension |
| Emerald Flash | `5A` | 4 | 3 | 9 | -2 | +1 | 26 | mid | area: hits both sides |
| Wing Horizon | `5B` | 7 | 4 | 14 | -6 | +5 | 45 | mid | area: hits both sides |
| Heavenly Rend | `5C` | 11 | 5 | 26 | -12 | — | 75 | mid | area: hits both sides |
| Low Flash | `2A` | 5 | 3 | 9 | -2 | +1 | 24 | mid | area: hits both sides |
| Earth Divider | `2B` | 6 | 4 | 13 | -5 | -2 | 38 | low | area: hits both sides |
| Ascending Wing | `2C` | 8 | 5 | 24 | -12 | — | 60 | mid | area: hits both sides |
| Spirit Wave | `5E` | 10 | 2 | 18 | -6 | -3 | 35 | mid | shot |
| Diving Advance | `6C` | 12 | 5 | 24 | -10 | — | 70 | mid | area: hits both sides |
| Sky Crescent | `j.B` | 6 | 4 | 10 | -2 | +1 | 40 | mid | area: hits both sides |
| Heaven’s Descent | `j.C` | 9 | 5 | 14 | +2 | +1 | 60 | mid | area: hits both sides |
| Kingfisher Plunge | `j.2C` | 9 | 8 | 6 | — | — | 70 | mid | once a jump; area: hits both sides |
| The Last Plunge | `236236C` | 8 | 12 | 34 | — | scene | 40 | mid | glides 3.4 m; no RC; cinematic on hit (280); area: hits both sides |

The Updraft follow-ups' EX versions (after Emerald Updraft) hit ×1.2 harder and are not listed separately.

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of
`js/halcyon.js`.

- **The wall** (`move.wall: { climb, cling }`): in the air, toward the wall: he takes hold and climbs, then clings
  while held; up is a wall jump away from it; letting go drops him; once a jump. Any air move comes off it.
  `wallOnly` moves (Wall Rebound) only from the wall, read for 12 frames after the stick leaves it.
- **Fast fall** (`move.ffall`): j.22 with no button, once a jump.
- **Cooldowns** (`cool`, `coolKey`, `coolFree`): a move can't be used again for that many frames after it ends; moves
  can share one; `coolFree` moves (Mirror Lake) work while it runs. Meditation and installs speed them up.
- **Streaks and dash resets** (`streak` on a move, `streak: { ss, dr, scale, grav, airN, prrCd }` on the character):
  the combo's Streak and reset limits, the extra scaling and gravity, the earned resets above. A Streak turns to face
  the rival when its recovery starts (`turnRc`) and keeps its line (`gdir`).
- **Reflect stance** (`type: 'reflect'`): held for longer (`holdAc`), a perfect window (`perfect`, `perfMul`,
  `perfV`), recovery after a reflect (`rcOk`, `rcPerfect`), turning aside highs and mids (`parry: 'negate'`) or
  answering close strikes (`parry: 'counter'`), follow-ups only after it worked (`fneed: 'refl'`). A reflected shot
  belongs to the reflector.
- **Meditation** (`type: 'meditate'`, `medK`), **refill** (`type: 'refill'`: Overclock).
- **Installs with their own move table** (`type: 'form'`, `formStart`): a duration, speed, cooldown and resource
  rates, the moves it replaces (`off`) and adds (`form`), projectiles put away (`noProj`), its own Streak limits,
  parts of the body it shows (`parts`, `hideParts`), and a finisher that spends what is left (`formEnd`,
  `formScale`). An attack that started before the install ends finishes as it began. Installs don't stack.
- **`airMax` / `airKey`**: n uses a jump. **`freshAir`**: the air string starts afresh after the move (an air
  Streak; spec Mechanic 02: air normals again after a Streak that connected).
- **Glides stop on a cancel and on a Roman Cancel** (`endGlide`): a cancelled Streak no longer carries him on at its
  speed. A glide's own follow-up keeps it (Ordeal's Hollow Grasp out of Hollow Drift, as before).
- **Volleys at once** (`gap: 0`): the fan's three darts leave on the same frame.
- **The HUD diamond** (`resource.diamond`, `cdShow`): the Dash Charge fills from the bottom and flashes on a reset,
  the cooldown circle beside it. `resource.always`: the charge counts through hitstun.
- **Victory per install** (`winForm`, `finShow`), and a Streak-style assist chase (`streakChase`).
- **Training line**: the charge and its refill, Streaks and resets this combo against their limits, the last reset
  and why (or why not), the cooldowns, the install's time, the last reflect (perfect or not, on which frame), why
  the last press was refused (spec section 37).
- **Move list**: tags for cooldowns, Streaks, wall-only, n a jump, installs and finishers, refills, perfect windows,
  turning aside, holds, cancels on hit only; a section per install.
- **CPU**: rushdown with his kit; the installs from a safe distance or on a knockdown, a sit or Overclock to bring
  the charge back (far away, or while the rival is down).

## Contact (owner rule: every hit, grab and throw visibly touches)

All visual: no frame, damage, hitbox, hurtbox or movement value changed for it.

- **hipsIn** on every strike (0.38 m for 5A up to 0.9 m for f.C).
- **f.C (Horizon Break)** and **6C (Flashing Horizon)**: their hipsIn were raised (f.C 0.51 → 0.9, 6C 0.5 → 0.65) so
  the fist reaches at their full reach; they had shown 0.10 m and 0.069 m gaps.
- **The Streaks, Jade Wings' arcs, the crescents, Wall Rebound, Phantom Execution and The Last Plunge**: area hits.
  His body or the drawn arc is the hitbox, so no limb is put on them.
- **Checked** (`tests/browser/contact.js halcyon testbed2`, every strike swept over distance): worst shown gap
  0.044 m (f.C); air to air (`BAIR=1.4`) 0.016 m. In two of three full sweeps a single sample of 6B (at 1.5 m) read
  0.16 m raw and 0.084 m shown, nearest the rival's hand; in the third, alone, and after any of the moves swept
  before it, 6B reads 0.014 m or less at every distance. It is that one sample, not the pose.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| j.A | 0.34 | -0.140 (overlap) |
| j.B | 0.29 | 0.018 |
| j.C | 0.29 | -0.118 (overlap) |
| 2E (sweep) | 0.26 | 0.018 |
| j.2C | 0.19 | -0.084 (overlap) |
| j.2B | 0.14 | 0.018 |
| 3B | 0.13 | 0.012 |
| j.6C | 0.12 | 0.011 |
| 5B | 0.09 | 0.016 |
| f.C | 0.07 | 0.044 |
| the rest | 0.06 or less | about 0 |

- **Throws** (`tests/browser/grabshot.js`): Flowing Current and Reversal of Fortune hold the rival by the collar;
  the palms are 0.19-0.25 m from the grip through the hold (Caprice 0.21-0.26, Ordeal 0.22-0.30). Stooping Catch:
  0.18-0.26 m.

## Gait (owner rule: movement looks like the speed)

`gait: 'prowl', step: 0.95`: a low, light prowl, knees bent, the lead hand forward; his run leans in hard.
Measured (`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.88 m/s | 4.1 a second (about 0.95 m a step) | a quick, low prowl |
| Walk back | 2.8 m/s | 2.95 a second | the same, careful |
| Run (66) | 8.91 m/s | 7.2 a second (about 1.24 m a step) | a sprint, leaning in |

## Combo routes (specification sections 28-30)

Tested in `tests/browser/circuit/combo.js`: a driver presses each part as a player would (motions typed during the
hitstop of the hit before, links after recovery; a Rising Streak's cancel waits until its glide has finished, so he
has risen with them). All 22 connect. The damage is counted up to the last hit before any scene.

| Route | Result |
|---|---|
| Basic light: 5A > 5A > 5B > 214C | Connects, 6 hits, 127 |
| Basic low: 2A > 2B > 2E | Connects, 3 hits, 86 |
| Basic launcher: 5A > 5B > c.C > 2C | Connects, 4 hits, 128 (from point blank: c.C needs them within 1.25 m) |
| Basic aerial: 2C > jc > j.A > j.B > j.C > air throw | Connects, 5 hits, 195, then the throw |
| Extended aerial: 5B > c.C > 2C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.2C | Connects, 9 hits, 276 |
| Projectile confirm: 236B > 623A > c.C > 214C | Connects, 8 hits, 201 |
| Ground-to-air Streak: 5A > 5B > c.C > 623B > j.A > j.B > j.C > air throw | Connects, 8 hits, 221 (a reset on the way) |
| Dive kick: j.2B > 2A > 5B > c.C > 214C | Connects, 6 hits, 154 |
| Counter-hit conversion: CH 6C > 623A > 5B > 2C > aerial | Connects, 6 hits, 251 |
| Corner: j.C > 5B > c.C > 214C > Red RC > 2C > j.B > j.C > j.6C > wall bounce > 623A | Connects, 10 hits, 273, "Red Roman Cancel", "Wall bounce!". The rival starts in the corner (the jump-in lands in front of them; the old check had him crossing over into the corner himself) |
| EX: 5A > 5B > c.C > 41236A+C > 2C > j.B > j.C > j.2C | Connects near the corner, 8 hits, 301 (Wheeling Crescent's wall bounce) |
| Metered: 5B > c.C > 623A > 236236B | Connects, 8 hits, 240 before the scene |
| Projectile super: 2A > 2B > 5B > 236B > 236236A | Connects, 12 hits, 421 |
| Reset 01: 5B > c.C > 623B > j.A > j.B > j.C > DR > j.623A > j.B > j.C > air throw | Connects, 10 hits and the air throw, 291. The reset Streak connects as its dash starts; letting it carry him in for three frames before the j.B keeps them in the throw's reach (cancelled at once, they end 1.2 m away) |
| Reset 02: CH 623A > DR > c.C > 2C > jc > j.A > j.B > j.C > j.623B > j.B > j.2C | Connects, 9 hits, 288 |
| Reset 03: perfect Still Water > the shot connects > DR > 623A > c.C > 2C ("Rising Current") > aerial | Connects, 5 hits, 209. The spec's "Rising Current" isn't a move name: 2C (Rising Wing) is used |
| Reset 04: 236B > 623A > 2C > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 214C | Connects, 13 hits, 265 |
| Reset 05 (corner): j.C > 5B > c.C > 3C > 623B > j.A > j.B > j.C > DR > j.623A > Red RC > j.B > j.6C > wall bounce > EX Swift Strike > Phantom Execution | Connects in full, 14 hits and the scene, with the training refill. After 3C > 623B they float 1.2 m above him: the double jump he still has takes him back up after the Red RC. The j.6C fills the wall and still bounces them (the wall now breaks on the next wall event). The EX Streak from the floor as they come down, Phantom Execution once it has turned round. It needs 125 Tension (RC 50, EX 25, super 50); without the refill he has 36 at the super (the hits before the RC land on a full bar) and it is refused: the spec's own rule ("Do not permit a route that requires more meter than the character can legally possess or generate") |
| Jade Wings basic: 5A > 5B > 5C > 623A > 5B > 2C | Connects, 6 hits, 237 |
| Jade Wings aerial: 2B > 2C > jc > j.B > j.C > j.623B > j.B > j.C > Kingfisher Plunge | Connects, 8 hits, 340 |
| Jade Wings reset: 5B > 5C > 623B > j.A > j.B > j.C > DR > j.623C > ground bounce > 5B > 6C | Connects, 9 hits, 359 |
| Jade Wings finisher: 5A > 5B > 5C > 623A > The Last Plunge | Connects, 8 hits, 249 before the scene |

### Spec route fits (before he shipped)

Each fix below puts in a property the spec gives that the data had missed. No number the spec states was changed,
and nothing shipped has been retuned.

| Fix | Spec source | Label |
|---|---|---|
| A Streak's ground cancels include 2C and the heavies, and Jade Wings' normals in the install | Reset 04 (Horizontal Streak > 2C); section 30's routes (Streak > transformed 5B, 2C) | [S] |
| An air Streak starts the air string afresh (`freshAir`) | Mechanic 02: "airborne successful connection: aerial light/medium/heavy"; Reset 01 and 02 (Streak > j.B) | [S] |
| Jade Wings' 6C (Diving Advance) can be chained into | The Jade Wings reset route ends 5B > 6C | [S] |
| A cancelled glide stops (`endGlide`), and a Red RC stops a Streak | Every route that cancels a Streak; the corner routes' RC | [S] |
| The fan's three darts leave at once (`gap: 0`) | "Three at once": Fan Projection | [S] |

## Validation (combat-spec section 12 and specification section 43)

All automated, in the repository's `tests/`: `tests/browser/circuit/`, 184 scenarios, and `tests/browser/mech.js`,
55 universal ones. Bulwark's 133, Myriad's 137, Ordeal's 131 and Caprice's 159 are rerun after every engine change.

| Check | Result |
|---|---|
| Every standing, crouching, command and jumping normal and throw comes out from its command (both proximity C's; 6E the Dust, held to launch); Updraft's four follow-ups and the empty landing; the palm is an overhead | Pass |
| Every projection: three darts one move, the fan three at once, the quill held to full charge, the air versions distinct from the ground ones (one air shot special a jump), Falling Feather twice a jump, Plume Storm five, the stars twelve | Pass |
| Double jump (two, not three), air dash forward and back once a jump, fast fall (once a jump), wall climb, wall cling, letting go, wall jump, once a jump, Wall Rebound (from the wall only, not later in the fall), any air attack off the wall | Pass |
| Every Streak direction; the charge spent and back after 180 frames, counting through hitstun; refused with none; Phantom Streak needs none; through the rival and facing them; the turn at once so a cancel goes back at them | Pass |
| Resets: counter hit (once), three air normals, perfect reflect that lands (a plain one doesn't), none when full, two a combo then "Reset limit"; three Streaks a combo then "Combo limit"; ×0.88 scaling and heavier falls; three resets and four Streaks in Jade Wings | Pass |
| A blocked Streak earns no reset and can't be cancelled; lights cancel into a Streak only on hit | Pass |
| Still Water: sends a shot back (his now, and it hits), the perfect window (×1.5 against ×1.2), Ripple Palm and Phantom Exit only after it worked, turns aside a mid, not a low, not a throw, held longer with more recovery, the 2.5 s cooldown; supers aren't sent back; a sent-back shot counts for the projectile rule | Pass |
| Mirror Lake works during the cooldown and starts it again; answers a close strike, a low too | Pass |
| Shield is distinct from Still Water (it works during the cooldown and doesn't start it) | Pass |
| Cooldowns: the dart (20 f), Phantom Step (not twice; highs miss him, lows don't), Spirit Wave (40 f); Overclock (and refused with nothing to give back); Meditation ×3 | Pass |
| Every EX spends 25 Tension; without it each does its plain version | Pass |
| Supers: the stars (26-32 %, most from across the stage), Phantom Execution (30-35 %, the scene, blocked: none, no Roman Cancel once it connects, the charge back) | Pass |
| Spiritual Transcendence: 50 Tension, 8 s, ×1.15, ×1.6, the charge back, talons only, ends; doesn't stack with Jade Wings | Pass |
| Jade Wings: needs full Tension; 7 s; the charge back; the darts put away, Spirit Wave; the arcs reach further; Streaks ×1.2; it ends; ending mid-attack leaves the attack as it began | Pass |
| The Last Plunge: only in Jade Wings, the scene, the wings fold, more time more damage (20-32 %), missed or blocked: no scene and the wings fold | Pass |
| Spiritual Crescent and Wheeling Crescent hit both sides; the wheel's wall bounce | Pass |
| Roman Cancel gives no Dash Charge back (red or blue) | Pass |
| Input conflicts (section 39): 41236A+C, 236236C outside the Wings, j.236B away from the wall, 6E against 5E | Pass |
| Both facings: the Streak, the darts, Updraft | Pass |
| Walk speeds (120 % and 110 %) | Pass |
| The spec's 22 combo routes | Pass (as noted above) |
| No infinites: the Streak and reset limits, one wall climb, one fast fall, one air shot special and two Falling Feathers a jump, cooldowns that a cancel can't shorten (they are set when the move starts), the engine's ground and wall bounce limits | Pass (each a check above) |
| Validator (`tests/unit/validate-halcyon.mjs`): errors and warnings | None |
| CPU (`circuit/ai.js`, `sim.js`): Streaks and specials; Jade Wings opened and its moves used; a sit or Overclock with the charge spent. Matches against Caprice (2-0, 2-1, 2-0), himself (2-0), Bulwark (1-2), Ordeal (2-0), Myriad (0-2) | Clean, no page errors |
| CPU against projectiles (`aiproj.js`): Halcyon vs Myriad, Caprice vs Halcyon | No errors |
| Contact audit, throws, gait | Above |
| The move list matches section 38 (generated from the data) | Pass |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for:

- the frame data above;
- the gravity (22), the jump (9.8), the 3 pre-jump frames and the 0.88 m throw range;
- the Streak's extra scaling (×0.88) and gravity (+0.1), and the perfect reflect reset's 120-frame cooldown;
- the reflect's ×1.5 / ×1.2 damage, ×1.3 speed, the recovery after it (12, perfect 6) and the hold's extra recovery;
- the cooldowns of the dart (20), Phantom Step (20) and Spirit Wave (40); Meditation's ×3;
- Transcendence's ×1.15 speed and ×1.6 cooldowns; Jade Wings' ×1.1 speed, ×1.3 cooldowns, ×1.4 charge, ×1.2 Streaks;
- the damage of every move (90 % of an average fighter's) and of the supers inside the spec's shares;
- The Last Plunge's curve (×0.625 nearly out to ×1 full);
- the stars' 4-frame hitstop;
- the CPU's habits;
- the assist (three darts);
- (after he shipped) the air control's rate 4 ("above average"), and j.6C's corner bounce reaching 2 m from the wall.

The spec's own values [S]: health 90 %, the movement percentages, one Dash Charge and its 180 frames, Still Water's 150
frames, 30-frame stance (60 held) and 4-frame perfect window, two resets and three Streaks a combo (three and four in
Jade Wings), the wall's 30 and 24 frames, Meditation's 60 frames, 480 and 420 frames for the installs, 25 / 50 / 100
Tension, the supers' shares.

## Fixed after it shipped (owner request: everything the spec says should work)

- **j.6C's wall bounce** (spec section 13: "wall bounce on qualifying counter hit"; the corner routes bounce it
  mid-combo): a counter hit anywhere, or a combo hit (not the first) with the rival within 2 m of the wall it sends
  them to. A new move key, `onWall` (what a combo hit does toward a near wall), on the engine. [S] the routes, [A] the
  reading of "qualifying", [P] the 2 m.
- **The wall breaks on the next wall event, as documented**: the hit that fills the wall's gauge used to break it on
  its own bounce; now that hit bounces or splats them, and the next wall bounce, splat or super breaks it. Engine-wide.
- **A dash cancel he couldn't make** (an air move that hit, cancelled with 66 and no air dash left) left him in an
  attack with no move, and the game stopped with an error. The move now carries on. Engine-wide; found tracing
  Reset 05.
- **Air acceleration "above average"**: his air control is now quicker than the moderate default (`move.airDrift` 4).
- **The corner route and Reset 05** now start with the rival in the corner; **Reset 01**'s air throw lands; Reset 05
  runs in full (see "Combo routes"). Every route in sections 28-30 now connects.

## Not done, or done differently

- **The dragon** is a kingfisher of light, and the look is new (above).
- **Projectile rule**: Falling Feather's second waits for the first; stars and darts don't overlap from a distance.
- **Reset 05's meter**: it needs 125 Tension; it runs in full with the training refill, and without it the super is
  refused, as the spec asks.
- **Mechanic 02** lists lights and mediums after a grounded Streak, but the routes go into c.C and 2C: the routes
  were followed.
- **Sound**: synthesised effects only; no voice.
