# Ordeal: the Wrath Beneath the Mountain

The owner's third fighter, from the WRATHFUL_ASCETIC specification (`spec-wrathful_ascetic.txt`). In code the key
is `ordeal`, data in `js/ordeal.js`, his body and gear in `js/gear.js`, poses in `js/anim.js`, the ritual, the
cinematics, the effects, the intro and victories in `js/game.js`.

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Street Fighter's Akuma: the dark gi and rope belt, the wooden prayer beads, the
kanji on the back, the Raging Demon on A A 6 4A C with its black screen, the rice-ball awakening, and the move
names (Dark Surge, Ascending Dragon, Hurricane Demon Kick, Demon Raid, Ashen Migration, Raging Demon...). The
gameplay is kept; the identity is changed:

- **Name: Ordeal**, "The Wrath Beneath the Mountain". He walked into the mountain to find the end of strength
  and came back down with ash in his hair.
- **Look**: bare-chested under a dark grey-brown fur mantle; ash-white mane and beard; crimson eyes; ash
  markings on the forearms that glow at low health; a hide sash with an iron buckle and a rope; torn
  charcoal-indigo trousers; wrapped ankles, bare feet; an iron chain of **seven river stones** in place of
  prayer beads (one for each year he did not speak).
- **Emblem**: a broken ring crossed by a falling stroke, burning on his back when he is awakened and after the
  Last Ordeal (instead of the kanji).
- **Awakening ritual**: the **Vigil of Seven Stones** (hold 2+D+E; the seven stones rise and circle him while
  he sits) instead of the rice ball.
- **Ultimate**: **Last Ordeal**, typed A > 4A > 6 > B > C (also A > 4A > 6B > C, or 6321463214E) instead of
  A A 6 4A C; the world drains to **ash-white**, not black, with a crimson crack across the screen at every blow.
- **Renamed moves**:

| Spec | Ours |
|---|---|
| Dark Surge (236) | Cinder Orb |
| Aerial Dark Surge (j.236) | Falling Cinder |
| Ascending Dragon (623) | Summit Fist |
| Hurricane Demon Kick (214, j.214) | Ash Cyclone, Air Ash Cyclone |
| Adamant Flame / Second Impact (41236, 6C) | Kiln Palm / Second Firing |
| Demon Raid (421) | Ridge Vault |
| Demon Palm / Dive / Cleaver / Sweep / Throw / Air Shot | Vault Palm / Dive / Hammer / Reaper / Seizure / Cinder |
| Ashen Migration (22) | Hollow Drift |
| Obscure Death (B+C out of the drift) | Hollow Grasp |
| EX Dark Surge | Black Cinder |
| Annihilating Dark Surge (236236A) | Pyre Comet |
| Heavenly Dark Surge (j.236236A) | Ashfall Rain |
| Empyrean's End (214214B) | Summit Breaker |
| Sip of Calamity (236236C) | Thousand Penances |
| Raging Demon | Last Ordeal |
| Forbidden Awakening | Vigil of Seven Stones |
| Heaven-Shattering Eruption (222C) | Earthsunder Pillar |
| Wrath of the Heavens (214214C) | Hand of the Pyre |
| Double Aerial Dark Surge | Twin Falling Cinders |
| Demon's Advance (6C) | Avalanche Step |
| Demon's Cleaver (4C) | Ironwood Cleaver |
| Demon's Wrath (5C > 6C) | Unbroken Wrath |
| Demon's Heel (j.E) | Falling Heel |
| Reverse Demon Throw (4B+C) | Reverse Landslide |
| EX Demon Raid | Ridge Vault (EX), with Vault Shift (j.A+E) |

The descriptive names the spec gives its normals (Destructive Straight, Low Piercing Kick, Crushing Overhead and
the like) are generic and kept.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above. A little above average size (1.02 × height, 1.06 × width), lean and
   corded; the mantle swings with his speed. [S] the build, a dark martial artist with supernatural energy;
   [A] the look is original.
2. **Personality.** Silent, merciless, without pride: strength as a debt paid in pain. Quote: "The mountain
   does not forgive. Neither do I." [S]
3. **Archetype.** All-range glass cannon. [S]
4. **Gameplay identity.** Spheres of energy that can be charged and aimed from the air, a punishing uppercut,
   spinning kicks, a vaulting somersault with seven ways down, a ghosting glide with a command grab out of it,
   enormous damage and the lowest health in the game. [S]
5. **Strengths and weaknesses.** On the select screen and move list. [S]
6. **Movement.** Spec section 5, against the game's standard [S]; the standard itself is [P]:
   - health 850 (85 % of 1000) [S];
   - walk 3.8 m/s (115 %), back 2.86 m/s (110 %), run 8.05 m/s (115 %), backdash ×1.1 (110 %) [S];
   - dash and backdash, one air dash (forward or back), one double jump, super jump, air block [S].
7. **Standing normals.** 5A Swift Fist (4 f, rapid), c.B Crushing Palm, f.B Horizontal Roundhouse, 5C
   Destructive Straight (big hitstop, big counter hit), 5E Heaven-Splitting Axe (the Dust: overhead, hold E to
   charge it into a homing launcher). [S]; frame values the spec doesn't give are [P].
8. **Crouching normals.** 2A, 1A Low Shin Kick (a fast low that chains into his crouching and close normals),
   2B Crushing Body Blow, 3B Low Piercing Kick (long, low, low profile), 2C Rising Iron Fist (anti-air
   launcher, jump-cancelable on hit), 2E Reaping Sweep (hard knockdown). [S]
9. **Jumping normals.** j.A (rapid), j.4A, j.B (cross-up), j.6B (special-cancelable), j.C Descending Hammer
   (ground bounce on counter hit), j.E Falling Heel, j.2C Piercing Dive Kick (needs height, once a jump). [S]
10. **Command normals.** 6A Ascending Palm (anti-air, upper-body invulnerable), 6B Crushing Overhead, 6C
    Avalanche Step, 4A Checking Kick, 4B Rising Axe Kick (two hits, jump-cancelable on hit), 4C Ironwood
    Cleaver (crumple on counter hit: the one state the Last Ordeal takes them from), 3C Ascending Knee, 6E Twin
    Crescent (two high kicks; the second passes over a crouch). Target combos (spec section 12): c.B > B Twin
    Fangs, 5C > 6C Unbroken Wrath, 4B > 6E Heaven and Earth, 6C > 4C Broken Spirit, each only once the first
    has hit or been blocked. [S]
11. **Proximity normals.** c.B and f.B. [S]
12. **Ground throws.** B+C Shoulder Breaker, 4B+C Reverse Landslide. [S]
13. **Air throws.** j.B+C Falling Judgment. It ends air combos (`comboGrab`: out of an air normal that hit, it
    takes a rival out of hitstun), as the spec's launcher route asks. [S]
14. **Specials.** Cinder Orb (236A/B/C: slow, steady, fast; hold the button for level 2 at 20 f and level 3 at
    45 f), Falling Cinder (j.236A/B/C: aimed down steep, mid, shallow), Summit Fist (623A/B/C), Ash Cyclone
    (214A/B/C, and in the air), Kiln Palm (41236A/B/C) with Second Firing (6C), Ridge Vault (421A/B/C) with its
    seven follow-ups (j.A palm, j.B dive, j.C hammer: overheads; j.E sweep on landing: a low; j.B+C grab on
    landing; j.236A/B/C a shot; nothing: he lands), Hollow Drift (22A short, 22B long, 22C back) with Hollow
    Grasp (B+C out of a forward drift). [S]
15. **EX specials** (25 Tension, A+C): Black Cinder, Twin Falling Cinders (EX), Summit Fist (EX, invulnerable
    from frame 1), Ash Cyclone (EX), Air Ash Cyclone (EX), Kiln Palm (EX) and its Second Firing, Ridge Vault
    (EX, projectile-invulnerable, adds Vault Shift), Hollow Drift (EX). Without the Tension each does its plain
    version. [S]
16. **Supers** (50 Tension unless marked): Pyre Comet 236236A, Ashfall Rain j.236236A, Summit Breaker 214214B
    (hold B for the wall-bounce version), Thousand Penances 236236C (75 Tension, a cinematic; at a quarter
    health or less it ends harder). [S]
17. **Ultimate.** Last Ordeal: at a quarter health or less with full Tension, typed through the normals as they
    come out; a glide, then a grab that only takes a rival standing, crouching or crumpling; can't be blocked
    or teched; jump it. 515 damage. [S] the conditions, the unblockable grab, the crumple conversion; [A] the
    input and presentation are original.
18. **Unique mechanics.** Smouldering Wrath (spec section 23, visual only: a flicker in the eyes above half
    health; dark wisps and crimson sparks at half; at a quarter it burns and the ash marks glow; awakened, it
    burns at its fullest). The Vigil of Seven Stones (spec section 21): hold 2+D+E through 60 frames of
    start-up, then he sits for 1500 frames (25 s), open to anything; a hit ends it, D gets him up, letting go
    during the start-up abandons it; once a round; if it runs its course he is awakened for the rest of the
    round: Twin Falling Cinders on j.236C, the Earthsunder Pillar on 222C (an area burst all round him), the
    Hand of the Pyre on 214214C, faster and longer-burning orb charges, the awakened stance, the emblem.
    Options → Hidden techniques turns it off for competitive play (on by default). [S] the mechanic and the
    awakened techniques (spec section 22); [A] the ritual's look and input; [P] the durations.
19. **Character resource.** None: Tension only. [S]
20. **Armour and invulnerability.** No armour (spec: "do not compensate for his low health"). Invulnerability:
    Summit Fist A/B/C upper body (B also air), the EX fully from frame 1; 6A and 2C upper body; the drifts
    strike- and projectile-invulnerable through the glide; Thousand Penances and the Earthsunder Pillar
    through their start-up. [S] which moves, [P] the frames.
21. **Cancel routes.** Spec section 24: Reverse Beat chains, special-cancelable normals, conditional cancels
    (f.B, the sweep: only into the listed specials), jump cancels (2C, 3C, 4B on hit; j.A, j.B on hit). The
    light Ash Cyclone cancels into Summit Fist on contact ("can lead into Ascending Dragon"); 6E chains into 5C
    (its "limited Reverse Beat access"). [S]
22. **Combos.** All 18 routes of spec section 26 tested in the engine; see "Combo routes". [S]
23. **Pressure.** Orbs to walk behind, the vault's high/low/throw mix, the drift through, 6B and the Dust
    overheads, 1A and 3B lows, frame traps out of Second Firing's delay window. [S]
24. **Defence.** Summit Fist EX as the reversal (no Roman Cancel out of it unless it hit), 6A and 2C anti-air,
    the universal Shield, Faultless Defense and Burst. [S]
25. **Advanced techniques** (move list → Techniques): charged orbs, the vault's follow-ups, Hollow Grasp, the
    Last Ordeal's input, the Vigil. [S]
26. **Animation.** His own poses for the stance, awakened stance, every normal, special, super, the vault's somersault,
    the drift, the Vigil, the cinematics, intro and victories). [S] described; [A] drawn.
27. **Visual effects.** Violet-and-crimson cinders with black shells that grow with each charge level; ember
    bursts on his strikes; the kiln's flame burst; the eruption of the Summit Breaker and Hand of the Pyre at
    the striking hand; the crimson-violet pillar; the drift's shadow trail; the Vigil's circling stones; the
    ash-white veil and crimson cracks of the Last Ordeal. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects (hit, boom, magic, whoosh, thud, steam). [A] no recorded audio.
29. **Frame data.** Generated from the data, below. [P] where the spec gives none.
30. **Balance.** Damage 110 % is built into the numbers (an average fighter's value × 1.1); supers take the
    spec's suggested shares of 1000 health. Nothing has been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 33 (see "Validation").
    [S]
32. **Input compatibility.** Spec section 34: see "Input". [S]
33. **Implementation.** Data in `js/ordeal.js`, presentation in `js/game.js`, `js/anim.js`, `js/gear.js`;
    checks in `tests/browser/ordeal/`. [S]

## Input (specification section 34)

- **Priority** [S]: Last Ordeal sequence, then the vault, drift and Kiln Palm follow-ups, then supers, EX,
  half-circles, 623, quarter-circles, 22, button chords, **then target combo continuations**, then command,
  proximity and plain normals. Target combos rank below every motion (`prio` −650 on the four continuations),
  so 41236C typed during a 5C's hitstop is Kiln Palm, not 5C > 6C; a plain 6C after 5C is still the target
  combo.
- **Forward-walk correction** [S] (engine, every fighter; `input.js`, `MOTIONS[623].walk`): walking forward
  (6 held 8 frames or more) into 236 with the stick back on 6 at the press reads as 6-2-3, and is the fireball,
  not the uppercut. The same from down-forward: a 236 rolled out of a 3 (after a 3B) reads as 3-2-3; with the
  stick on 6 at the press and no forward just before that 3, it is the fireball too. A quick 6236, a walk into
  623 ending on 3, the 3-2-3 shortcut pressed on 3, and 6-3-2-3-6 all stay 623.
- **Triple-down** [S]: 222C is the Earthsunder Pillar only when awakened; otherwise it is the 22C drift.
- **Vault follow-ups** [S]: B+C during the vault is the Vault Seizure, during a forward drift the Hollow Grasp,
  otherwise the throw.
- **EX** [S]: A+C during a special motion; without the Tension, the plain version, never a throw.
- **Holding a button** for a charged orb does not block other commands [S].
- **Tension** is spent only when the parser commits to a move [S]. The projectile rule refuses a second
  projectile move with its Tension unspent (below).
- **Input history**: the training display shows each press and the frame gaps. [S]

## Projectile rule (owner, every fighter)

His projectiles: the Cinder Orb (all levels), Black Cinder, the Falling Cinders and the vault's air shots,
Twin Falling Cinders (EX and awakened: each pair is one volley), Pyre Comet, Ashfall Rain (five shots, one
volley). While one of his is out, another projectile move is refused with "Still out" and costs nothing.
The spec's "fire, then fire again" pressure (orb, then a Falling Cinder from the vault before the first has
landed) therefore waits for the first to resolve. Strikes, the vault itself, the drift and the supers that
aren't shots are unaffected.

## Intro and victories (specification section 31)

- **Intro**: out of drifting dust he walks in, stops, raises his head; his eyes light; he clenches a fist and a
  burst of violet throws the dust off him; his stance.
- **Victories** (one at random): he turns his back, arms folded, the wind in his mane ("Strength is paid for in
  pain."); his fist held out, the dark coming off his knuckles, then he walks away; he sits and meditates while
  the aura slows and goes still.
- **The Last Ordeal's own victory**: the finishing pose held, his back to us, the emblem burning, the smoke
  thinning.

## Frame data

Generated from the data (`tests/unit/fdtable-ordeal.mjs`), 60 FPS. Shots, the vault and the drifts show "—"
where the advantage depends on where they meet the rival.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Swift Fist | `5A` | 4 | 2 | 8 | 0 | +3 | 24 | mid |  |
| Checking Kick | `4A` | 5 | 3 | 10 | -3 | 0 | 28 | mid |  |
| Crushing Palm | `c.5B` | 6 | 3 | 10 | -1 | +2 | 40 | mid | target combo: only on contact |
| Horizontal Roundhouse | `f.5B` | 8 | 4 | 14 | -6 | -3 | 42 | mid |  |
| Destructive Straight | `5C` | 9 | 4 | 18 | -5 | -2 | 66 | mid | target combo: only on contact |
| Twin Crescent | `6E` | 12 | 10 | 22 | -15 | +5 | 2×36 | mid | 2 hits |
| Heaven-Splitting Axe | `5E` | 20 | 4 | 22 | -9 | -6 | 60 | high | hold E: charged at 26f (most 26f) |
| Crouching Jab | `2A` | 4 | 2 | 8 | 0 | +3 | 22 | mid |  |
| Low Shin Kick | `1A` | 5 | 2 | 10 | -2 | +1 | 24 | low |  |
| Crushing Body Blow | `2B` | 6 | 3 | 12 | -3 | 0 | 37 | mid |  |
| Low Piercing Kick | `3B` | 8 | 4 | 16 | -8 | +2 | 38 | low | low profile f3-14 |
| Rising Iron Fist | `2C` | 7 | 4 | 24 | -11 | — | 58 | mid | upper inv f3-10 |
| Reaping Sweep | `2E` | 10 | 4 | 24 | -11 | — | 60 | low |  |
| Ascending Palm | `6A` | 9 | 4 | 18 | -8 | — | 44 | mid | upper inv f4-13 |
| Crushing Overhead | `6B` | 18 | 3 | 16 | -5 | -2 | 44 | high |  |
| Avalanche Step | `6C` | 14 | 4 | 22 | -9 | -6 | 70 | mid | target combo: only on contact |
| Rising Axe Kick | `4B` | 8 | 8 | 16 | -12 | — | 2×26 | mid | 2 hits; target combo: only on contact |
| Ironwood Cleaver | `4C` | 16 | 4 | 26 | -11 | -8 | 80 | mid |  |
| Ascending Knee | `3C` | 9 | 4 | 18 | -5 | — | 50 | mid |  |
| Twin Fangs | `B` | 8 | 3 | 16 | -2 | +1 | 45 | mid | follow-up |
| Unbroken Wrath | `6C` | 12 | 4 | 24 | -9 | — | 70 | mid | follow-up |
| Heaven and Earth | `6E` | 10 | 10 | 26 | -19 | — | 2×38 | mid | follow-up; 2 hits |
| Broken Spirit | `4C` | 14 | 4 | 28 | -13 | — | 80 | mid | follow-up |
| Air Jab | `j.A` | 4 | 3 | 8 | -1 | +2 | 20 | mid |  |
| Air Checking Kick | `j.4A` | 5 | 3 | 9 | -2 | +1 | 24 | mid |  |
| Air Roundhouse | `j.B` | 7 | 4 | 10 | -2 | +1 | 32 | mid |  |
| Air Straight | `j.6B` | 7 | 3 | 12 | -3 | 0 | 36 | mid |  |
| Descending Hammer | `j.C` | 9 | 4 | 14 | +1 | +2 | 50 | mid |  |
| Falling Heel | `j.E` | 10 | 4 | 16 | -3 | — | 55 | mid |  |
| Piercing Dive Kick | `j.2C` | 9 | 8 | 4 | — | — | 48 | high | needs 1.2 m of height; once a jump |
| Shoulder Breaker | `B+C / 6B+C` | 2 | 2 | 25 | — | — | 88 | throw |  |
| Reverse Landslide | `4B+C` | 2 | 2 | 25 | — | — | 88 | throw |  |
| Falling Judgment | `j.B+C / j.6B+C / j.4B+C` | 2 | 2 | 20 | — | — | 82 | throw |  |
| Cinder Orb (slow) | `236A` | 13 | 2 | 22 | -10 | -7 | 50 | mid | shot; hold A: Level 2 at 20f, Level 3 at 45f (most 60f) |
| Cinder Orb | `236B` | 13 | 2 | 26 | -14 | -11 | 55 | mid | shot; hold B: Level 2 at 20f, Level 3 at 45f (most 60f) |
| Cinder Orb (fast) | `236C` | 14 | 2 | 30 | -15 | -12 | 66 | mid | shot; hold C: Level 2 at 20f, Level 3 at 45f (most 60f) |
| Falling Cinder (steep) | `j.236A` | 10 | 2 | 14 | -2 | +1 | 48 | mid | shot; needs 0.9 m of height; once a jump |
| Falling Cinder | `j.236B` | 10 | 2 | 14 | -2 | +1 | 48 | mid | shot; needs 0.9 m of height; once a jump |
| Falling Cinder (shallow) | `j.236C` | 10 | 2 | 14 | -2 | +1 | 48 | mid | shot; needs 0.9 m of height; once a jump |
| Summit Fist (light) | `623A` | 4 | 8 | 16 | -7 | — | 80 | mid | upper inv f1-8 |
| Summit Fist | `623B` | 5 | 10 | 20 | -13 | — | 100 | mid | upper inv f1-12; air inv f1-12 |
| Summit Fist (heavy) | `623C` | 6 | 12 | 26 | -21 | — | 3×43 | mid | 3 hits; upper inv f1-9 |
| Ash Cyclone (light) | `214A` | 9 | 10 | 18 | — | — | 2×28 | mid | 2 hits |
| Ash Cyclone | `214B` | 9 | 15 | 18 | — | — | 3×26 | mid | 3 hits |
| Ash Cyclone (heavy) | `214C` | 9 | 25 | 26 | — | — | 5×24 | mid | 5 hits |
| Air Ash Cyclone (light) | `j.214A` | 7 | 10 | 10 | — | — | 2×24 | mid | 2 hits; once a jump |
| Air Ash Cyclone | `j.214B` | 7 | 15 | 10 | — | — | 3×22 | mid | 3 hits; once a jump |
| Air Ash Cyclone (heavy) | `j.214C` | 7 | 20 | 10 | — | — | 4×22 | mid | 4 hits; once a jump |
| Kiln Palm (light) | `41236A` | 12 | 4 | 18 | -5 | — | 60 | mid |  |
| Kiln Palm | `41236B` | 15 | 4 | 20 | -7 | — | 72 | mid |  |
| Kiln Palm (heavy) | `41236C` | 18 | 4 | 24 | -9 | — | 95 | mid |  |
| Second Firing | `6C` | 10 | 4 | 24 | -9 | — | 80 | mid | follow-up |
| Ridge Vault (short) | `421A` | 8 | 2 | 2 | — | — | — | — | vault; follow-ups f9-120, +14f landing if none |
| Ridge Vault | `421B` | 8 | 2 | 2 | — | — | — | — | vault; follow-ups f9-120, +14f landing if none |
| Ridge Vault (long) | `421C` | 8 | 2 | 2 | — | — | — | — | vault; follow-ups f9-120, +14f landing if none |
| Vault Palm | `j.A` | 6 | 6 | 8 | — | — | 50 | high | follow-up |
| Vault Dive | `j.B` | 5 | 8 | 6 | — | — | 55 | high | follow-up |
| Vault Hammer | `j.C` | 12 | 6 | 8 | — | — | 75 | high | follow-up |
| Vault Reaper | `j.E` | 4 | 4 | 24 | -11 | — | 60 | low | follow-up |
| Vault Seizure | `j.B+C` | 3 | 3 | 40 | — | — | 120 | throw | follow-up; no RC unless it hit |
| Vault Cinder (steep) | `j.236A` | 10 | 2 | 14 | -2 | +1 | 48 | mid | follow-up; shot; needs 0.9 m of height; once a jump |
| Vault Cinder | `j.236B` | 10 | 2 | 14 | -2 | +1 | 48 | mid | follow-up; shot; needs 0.9 m of height; once a jump |
| Vault Cinder (shallow) | `j.236C` | 10 | 2 | 14 | -2 | +1 | 48 | mid | follow-up; shot; needs 0.9 m of height; once a jump |
| Hollow Drift (short) | `22A` | 6 | 14 | 12 | — | — | — | — | strike inv f7-18; proj inv f7-18; glides 2.2 m |
| Hollow Drift (long) | `22B` | 6 | 22 | 12 | — | — | — | — | strike inv f7-26; proj inv f7-26; glides 4 m |
| Hollow Drift (back) | `22C` | 6 | 16 | 12 | — | — | — | — | strike inv f7-20; proj inv f7-20; glides -3 m back |
| Hollow Grasp | `B+C` | 4 | 3 | 36 | — | scene | 190 | throw | follow-up; no RC unless it hit; cinematic |
| Black Cinder | `236A+C` | 10 | 2 | 22 | -7 | — | 30 | mid | 25 Tension; shot; no Tension: Cinder Orb (slow) |
| Twin Falling Cinders (EX) | `j.236A+C` | 10 | 2 | 14 | +1 | +4 | 45 | mid | 25 Tension; shot ×2; needs 0.9 m of height; once a jump; no Tension: Falling Cinder |
| Summit Fist (EX) | `623A+C` | 4 | 14 | 30 | -25 | — | 5×32 | mid | 5 hits; strike inv f1-9; throw inv f1-9; 25 Tension; no RC unless it hit; no Tension: Summit Fist (light) |
| Ash Cyclone (EX) | `214A+C` | 7 | 30 | 18 | — | — | 6×24 | mid | 6 hits; 25 Tension; no Tension: Ash Cyclone (light) |
| Air Ash Cyclone (EX) | `j.214A+C` | 7 | 25 | 10 | — | — | 5×22 | mid | 5 hits; 25 Tension; once a jump; no Tension: Air Ash Cyclone (light) |
| Kiln Palm (EX) | `41236A+C` | 10 | 4 | 22 | -3 | — | 100 | mid | 25 Tension; no Tension: Kiln Palm (light) |
| Second Firing (EX) | `6C` | 9 | 4 | 22 | -7 | — | 95 | mid | follow-up |
| Ridge Vault (EX) | `421A+C` | 5 | 2 | 2 | — | — | — | — | proj inv f1-30; 25 Tension; vault; follow-ups f7-120, +14f landing if none; no Tension: Ridge Vault (short) |
| Vault Shift | `j.A+E` | 3 | 2 | 2 | — | — | — | — | follow-up |
| Hollow Drift (EX) | `22A+C` | 4 | 16 | 6 | — | — | — | — | strike inv f1-22; proj inv f1-22; throw inv f5-20; 25 Tension; glides 3.6 m; no Tension: Hollow Drift (short) |
| Pyre Comet | `236236A` | 10 | 2 | 36 | -19 | — | 55 | mid | 50 Tension; shot |
| Ashfall Rain | `j.236236A` | 8 | 2 | 18 | -1 | — | 58 | mid | 50 Tension; shot ×5 |
| Summit Breaker | `214214B` | 6 | 6 | 40 | -27 | — | 5×63 | mid | 5 hits; 50 Tension; hold B: Gathered at 12f (most 24f) |
| Thousand Penances | `236236C` | 8 | 4 | 50 | -35 | scene | 30 | mid | strike inv f1-9; throw inv f1-9; 75 Tension; no RC; cinematic on hit (370, more at low health) |
| Last Ordeal | `A>4A>6>B>C / A>4A>6B>C / 6321463214E` | 6 | 26 | 50 | — | scene | 515 | throw | strike inv f1-6; 100 Tension; glides 4.4 m; no RC; cinematic; needs 25% health or less |
| Twin Falling Cinders | `j.236C` | 10 | 2 | 14 | -2 | +1 | 48 | mid | awakened only; shot ×2; needs 0.9 m of height; once a jump |
| Earthsunder Pillar | `222C` | 8 | 18 | 44 | -43 | — | 6×46 | mid | 6 hits; strike inv f1-12; throw inv f1-12; 50 Tension; awakened only; area: hits both sides |
| Hand of the Pyre | `214214C` | 14 | 6 | 40 | -27 | — | 4×75 | mid | 4 hits; 50 Tension; awakened only |
| Shield Counter | `D` | 7 | 4 | 22 | -9 | — | 55 | mid |  |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them.

- **Move data** (documented at the top of `js/engine.js`): `glide` (a slide over chosen frames, through the
  rival while `ghostW` lasts, stopping at the wall), `fall` / `fallTo: 'behind'` (an air move that drops,
  landing just behind the rival), `onLand` (start-up waits for the floor), `float`, `minY` (an air move that
  needs height), `lowHp` (only at or below a share of health), `awake` (only once awakened), `prio` (added to
  a move's priority), `seqCancel` with button sequences (`A>4A>6>B>C`, typed through the normals as they come
  out), `hitY` (each hit's own height band), `grabStates` (a grab that takes a rival out of the states it
  names), `sceneLow` / `lowAt` / `lowMul` (a low-health version of a cinematic), `noRC: 'fail'` (no Roman Cancel
  unless it hit), `type: 'move'` (movement, no hitbox), `type: 'vigil'` (a hidden ritual), aimed shots (`ang`,
  `angs` for a volley), shot durability (`dur`: two shots that meet wear each other down), `boom` (bursts on
  the floor), `oyAt`, `multi.stick`, charge levels (`hold.lv` with `awakeK`), `fcon` (a target combo only on
  contact), `fxHit` (an effect at the limb on contact), `area` (a hit carried by a drawn field).
- **Input**: button-sequence commands (`btnseq`), 222 (triple down), a full circle and a half back
  (6321463214), and the forward-walk correction (above).
- **Scenes play out**: a cinematic's blows before its last can't knock out (`keep1`); only its last blow ends
  the round, so the whole scene is seen. A move's own victory (`finWin`, `finShow`) plays when it wins the match.
- **Training**: Your health: Full / 25 % (refills to that; 25 % opens low-health moves such as the Last Ordeal);
  the HUD names a ritual in progress; the training line shows the Vigil's state and frame gaps between attacks.
- **Engine bug fixed** (found by a CPU match): a projectile hit that clears every shot (a wall break, a scene
  starting) while the shot loop was still running read an emptied slot and stopped the match with an error.
  The shot, drop, trap and creature loops now skip emptied slots (`projStep` and its neighbours in game.js).

## Contact (owner rule: every hit, grab and throw visibly touches)

All visual: no frame, damage, hitbox, hurtbox or movement value changed for it, except one fit made before he
shipped (below).

- **hipsIn** on every strike that needed it (0.38 m for 5A up to 0.85 m for 3B and the sweep).
- **Shoulder aim** (`stretch.aim`): Summit Fist A 40°, B 55°, C 75°, EX 70°; j.A and j.6B 30°.
- **Pose tilts** so the fist rises into the face: the Summit Fist, 2C, 6A, j.A, j.6B.
- **The Earthsunder Pillar** is an `area` hit: the drawn pillar (its columns spread to the move's reach) is
  what touches them, so no limb is put on them.
- **Hand of the Pyre**: the eruption is drawn at the striking hand on contact (`fxHit`), not at the wind-up.
- **Summit Fist (EX)**: reach 1.1 → 1.05 m (as A, B and C). Its last active frames reached 1.65 m with him
  1.6 m up, past the fist. The spec gives no metres; changed before he shipped.
- **Checked** (`tests/browser/contact.js ordeal testbed2`, every strike swept over distance):
  - raw far-range gap at most 0.39 m (Summit Fist EX); j.A 0.35, Summit Fist C 0.34, j.6B 0.34, the rest
    0.30 or less;
  - shown gap about 0 everywhere (at most 0.017 m on the cyclones). Before the fix below, one distance of two
    spinning kicks showed a gap: the light Ash Cyclone at 1.95 m (0.14 m) and the medium at 2.1 m (0.11 m).
  - awakened (`AWAKE=1`): Hand of the Pyre far gap 0.19 m, shown 0.046 m; the pillar is an area hit;
  - impact screenshots (`tests/browser/ordshot.js`): Summit Fist at far range (fist into the face), 3B at far
    range (foot on the shin), the pillar, Hand of the Pyre (hand on the chest, the eruption at the hand), the
    Penances scene;
  - grabs: the throws, Hollow Grasp, the Vault Seizure, Thousand Penances and the Last Ordeal hold the body on
    his hands (the shared hold system).

## Gait (owner rule: movement looks like the speed)

`gait: 'prowl', step: 0.95`: a low, guarded prowl, weight forward; a leaning run. Measured
(`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.72 m/s | 3.13 in 2.98 m (about 0.95 m a step) | low, guarded, purposeful |
| Run (66) | 7.88 m/s | 4.99 in 6.31 m (about 1.26 m a step) | leaning in, arms back |

## Combo routes (specification section 26)

Tested in `tests/browser/ordeal/combo.js`: a driver presses each part as a player would (motions typed during
the hitstop of the hit before, links after recovery or landing). All 18 connect. Two connect differently from
the text, because of universal rules:

| Route | Result |
|---|---|
| Light confirm: 5A > 5A > 2A > 623A | Connects, 122 |
| Low confirm: 1A > 2A > 2B > 214A > 623B | Connects, 183 |
| Medium confirm: c.B > 2B > 236B | Connects, 140 (c.B > B comes out as Twin Fangs, the target combo) |
| 3B > 236C | Connects, 104 (and 3B > 214A, 94) |
| Heavy punish: 5C > 214A > 623C | Connects, 233 |
| Launcher: 5A > c.B > 2C > jc > j.A > j.B > j.C > air throw | Connects, 230 |
| Jump-in: j.C > 5C > 214A > 623C | Connects, 272 |
| Aerial: 2C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.214C | Connects, 254 |
| Overhead: CH 6B > c.B > 5C > 214A > 623B | Connects, 283 (c.B is a link after the counter hit) |
| Heavy punish: 6E > 5C > 214A > 623C | Connects, 242 ("Reverse Beat") |
| Corner: j.C > 5C > 41236C > 6C > wall bounce > 623C | Connects, 385 |
| EX: c.B > 5C > 214A+C > 623C | Connects, 291 (the 623C after landing) |
| Roman Cancel: 5C > 214C > RRC > dash > 5C > 2C > air | Connects, 238, "Red Roman Cancel" |
| Air orb: j.236A+C > land > dash > c.B > 5C > 214A > 623C | Connects, 262 |
| Vault: 421B > B > land > c.B > 5C > 214A > 623C | Connects, 319 (after the dive he lands just out of c.B range: f.B) |
| Super: 5C > 214A > 623A > 236236A | Connects, 7 hits, 337, into Pyre Comet (a super cancelled out of a rising Summit Fist below 1 m is the ground super, from the floor) |
| Advanced corner: 5C > 41236A+C > 6C > wall bounce > 5C > 214A > 214214B > 623C | Connects through the Summit Breaker (11 hits, 615). The route fills the wall gauge before the super (EX Kiln Palm 26, its Second Firing and bounce to 70, 5C 86, the cyclone to 100), so the Breaker's last hit breaks the wall (the combat spec's wall break ends the combo with a Positive Bonus) and the closing 623C has nothing to follow. A question for the owner: the wall's durability is the same for every fighter |
| Cinematic: j.C > 5C > 214A > 236236C | Connects, 284, into Thousand Penances |

### Spec route fits (before he shipped)

The first run had 8 of the 18 connecting. Each fix below puts in a property the spec gives that the data had
missed; no number the spec states was changed, and nothing shipped has been retuned.

| Fix | Spec source | Label |
|---|---|---|
| Target combo continuations rank below every motion special (`prio` −650): 41236C during a 5C's hitstop was read as 5C > 6C | Section 34: target combos 13th, half-circles 8th | [S] |
| A 236 rolled out of a 3 (3-2-3-6) is the fireball, not the uppercut (engine, every fighter) | Section 34: walking forward into a projectile input must not give the uppercut; 3B > 236C | [S] |
| The light Ash Cyclone stays on the floor and cancels into Summit Fist on contact (it hopped, so no ground move or super could follow) | 214A: "Can lead into Ascending Dragon"; five routes 214A > 623X / supers | [S] |
| The air throw ends air combos (`comboGrab`) | The launcher route ends "> Air Throw" | [S] |
| 6E chains into 5C, and is +5 on hit (was −5) | 6E: "Limited Reverse Beat access", "Significant advantage after a clean standing connection" | [S] property, [P] the +5 |
| 3B is +2 on hit (was −5), so an orb cancelled from it arrives in time | 3B: "Can confirm into projectiles and spinning kicks" | [S] property, [P] the +2 |
| Kiln Palm (heavy) start-up 22 → 18 frames (its follow-up window moves with it), still the slowest of the three | Corner route 5C > 41236C; "slow, committed start-up" | [P] |

The route test also checks that 5C > 6C is still the target combo.

## Validation (combat-spec section 12 and specification section 37)

All automated, in the repository's `tests/` (`tests/browser/ordeal/`, 132 scenarios; `tests/browser/mech.js`, 55
universal ones; Bulwark's 133 and Myriad's 137 rerun after every engine change):

| Check | Result |
|---|---|
| Every normal, command normal, jumping attack and throw comes out from its command and hits | Pass |
| Every special, EX and super, plain and charged; the orb's three levels; Falling Cinder's three angles | Pass |
| The vault's seven endings and the EX vault's Vault Shift; the drifts pass through strikes and shots; Hollow Grasp only out of a forward drift, and it whiffs on anyone in the air or in stun | Pass |
| Target combos only on contact | Pass |
| Last Ordeal: only at a quarter health with full Tension; each typed form; through a crumple; unblockable, untechable, jumpable; its own victory | Pass |
| Thousand Penances and its low-health version; damage 400 and 428 | Pass |
| The Vigil: hold, abandon, a hit breaks it, D breaks it, once a round, the awakened moves only once awakened, off with hidden techniques off | Pass |
| Input conflicts (section 34): 41236A, 236A, 623A, 421A, 214A, 22A, 222C each read as themselves; walking forward into 236 is the orb; holding A doesn't block 623B; A+B+C is Roman Cancel | Pass |
| Universal: Roman Cancel (none during Penances, none from a whiffed Summit Fist EX), Shield and Shield Counter, Psych Burst, both facings (9 checks), one double jump and one air dash | Pass |
| Projectile rule: no second orb; a super with Tension unspent; the vault's air shot waits too | Pass |
| The spec's 18 combo routes | Pass (two as noted above) |
| CPU Ordeal (Hard, 40 s): uses his specials, never starts the Vigil | Pass |
| Validator (`tests/unit/validate-ordeal.mjs`): errors and warnings | None |
| CPU matches: Ordeal vs Ordeal, vs Myriad, vs Bulwark | Clean, no page errors |
| Contact audit, gait | Above |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for: the frame data above except the suggested start-ups of 5A
(4), c.B (6), 5C (9), 2A (4), 1A (5) and 2B (6), the orb's charge levels (20 and 45 frames) and the Vigil's hold
(60 frames), which are the spec's; the orb's auto-release (60 frames) and speeds; the vault's arc and follow-up
window; the drifts' distances and invulnerable frames; the Vigil's 1,500-frame sitting (the spec suggests
1,200-1,800: the middle); the CPU's habits; the assist (a Cinder Orb).
The normals' and specials' damage is the spec's 110 % applied to this game's averages [S] (the exact numbers
[P]); the supers and Hollow Grasp take the middle of the spec's suggested shares of average health (1,000) [S]:
Hollow Grasp 190 (17-21 %), Pyre Comet 5 × 55 (25-30 %), Ashfall Rain 5 × 58 (26-32 %), Summit Breaker
5 × 63 (28-35 %), Thousand Penances 400 (38-43 %), Last Ordeal 515 (48-55 %).

## Fixed after he shipped (owner request: fix what doesn't work; not balance)

- **Charged Cinder Orb blockstun.** The charge levels' blockstun (level 2: 18 frames, level 3: 20) was in the
  data but the engine kept the uncharged orb's (13): a charge level's `set` wrote the raw frame count over the
  compiled one. Charge levels now compile what they set (blockstun, hitstun, hit-stop, recovery, attack level),
  for every fighter (game.js `lvSet`). Checked: blocked, level 2 holds them 18 frames, level 3 20, uncharged 13.
- **The super route** (5C > 214A > 623A > 236236A) gave Ashfall Rain, the air super, because he is off the floor
  when the Summit Fist connects. A super cancelled out of a rising ground uppercut below 1 m (`UNI.riseSuperY`)
  is now read as the ground super and starts from the floor (engine, every fighter): Pyre Comet, 7 hits, 337.
  Commands that exist only in the air still come out in the air.
- **Contact: the light and medium Ash Cyclone** at one distance each. The hips' lean into a long kick
  (`hipsIn`) estimated the offset from how fast the gap closed; with the kick sliding under a raised hand and
  then into the body the estimate overshot back and forth and gave up short. It now halves the range when that
  happens (engine, every fighter; visual only). Shown gap 0.14 / 0.11 m → under 0.02 m.

## Not done, or done differently

- **The spec's two-at-once projectile pressure** (an orb and a Falling Cinder out together) is refused by the
  owner's projectile rule, which is newer.
- **The advanced corner route** ends at the wall break (above): the combat spec's wall rule, the same for every
  fighter. Whether to make the wall last longer is the owner's call (it would change every fighter's corner).
- **Sound**: synthesised effects only.
