# Myriad: the beast summoner

The owner's second fighter, from the BLACK_MENAGERIE specification (`spec-black_menagerie.txt`). In code the key
is `myriad`, data in `js/myriad.js`, creature models and limb heads in `js/beasts.js`, poses in `js/anim.js`,
the creature system, cinematics, intro and victories in `js/game.js`.

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Melty Blood's Nrvnqsr Chaos (a tall man in a black high-collared coat, slicked black
hair, a body holding 666 beasts that burst out of the coat). The gameplay is kept; the identity is changed:

- **Name: Myriad**, "Curator of the Thousand Beasts". No 666: his body holds a countless collection of specimens.
- **Look**: tall and broad, ash-grey hair tied back at the nape and a short grey beard, pale, amber eyes; a long,
  layered, ankle-length mantle in charcoal black with a dark moss-green lining that shows when it opens; a slate
  waistcoat with brass buttons; a high collar open at the throat; specimen tags and bone charms at the belt; a
  bone ribcage clasp at the chest; moss cuffs.
- **Creatures**: ink-black bodies wearing bone-white skull masks, amber eyes, dark crimson mouths.
- **Renamed moves**:
  - the ultimate (spec: "Six Hundred and Sixty-Six") is **Every Living Thing**;
  - the install (spec: "The Hidden Ark") is **Open Collection**;
  - the resource (spec: "The Menagerie", 666 organisms) is **Specimens**.
  The other move names in the specification are the owner's own and are kept.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above: large (1.04 × height, 1.08 × width), the mantle sways but never flies out
   (`capeSwing` 0.45: it is long and heavy). [S] tall, coat, creatures from the body; [A] the look is original.
2. **Personality.** Calm, quiet, a collector: catalogues every living thing he keeps and tags each specimen by
   hand. Quote: "Hold still. Every collection has room for one more." [S] calm and controlled; [A] the collector
   is original.
3. **Archetype.** Long-range summoner and setplay zoner. [S]
4. **Gameplay identity.** Creatures hold the screen on their own while he walks in behind them; long
   transformation normals; layered high, low and cross-up pressure. [S]
5. **Strengths and weaknesses.** Shown on the select screen and move list: the longest normals, creatures that
   hold the screen, layered pressure / slow walk and slow attacks, few fast answers up close, a limited stock. [S]
6. **Movement.** [S] unless marked.
   - Walk 2.64 m/s forward and 2.08 back (both 80 % of the standard).
   - Forward dash is a run (66 or A+B, 6.6 m/s [P]); backdash a hop (44 or 4+A+B) with the universal
     invulnerability.
   - Double jump, super jump, one air dash forward or back.
   - Size 1.04 × 1.08 (bigger hurtbox and pushbox). [P] the exact factors.
   - **Walk (owner's rule):** `gait: 'stride', step: 1.15`: long, unhurried, upright strides, the upper body
     still, about 2.3 steps a second; the run is a real run (about 4.8 steps a second). Filmed both ways.
7. **Standing normals.** 5A (rapid ×2), 5B (a wolf's head out of his sleeve), c.5C (a mass of jaws, 3 hits,
   jump-cancels on hit), f.5C (a serpent's neck, arm hurtbox extends), 4C, 5E (Dust; overhead). [S] inputs,
   roles and transformations; [P] numbers except 5A's 5-frame start-up [S].
8. **Crouching normals.** 2A (rapid ×2), 2B (low), 2C (low, 3 hits, soft knockdown), 3C (launcher), 2E (low
   sweep, hard knockdown). [S]; [P] numbers except 2A's 5-frame start-up [S].
9. **Jumping normals.** j.A, j.B (double-jump cancels on hit), j.C (huge jaws), j.2C (dive, ground bounce),
   j.E (Black Tempest, hits both sides). Every air attack is an overhead (universal rule). [S]
10. **Command normals.** 6A Raven's Wing (anti-air, upper-body invulnerable frames 3-13), 6B Hunting Leap
    (lunges 1.1 m), 6C Bear's Descent (overhead, wall damage), 6E Predatory Command, 4E Return to Darkness. [S]
11. **Proximity normals.** c.5C / f.5C, decided by the gap between the bodies (universal rule). [S]
12. **Ground throws.** Feast (B+C or 6B+C) and Rejection (4B+C), 85 damage. [S]; [P] numbers.
13. **Air throws.** Sky Hunter (j.B+C / j.6B+C) and its back version (j.4B+C), 80 damage. They end air combos
    (`comboGrab`: a normal that hit can cancel into them, and they take a rival out of hitstun), as the spec's
    "can function as an aerial combo ender" asks. [S]; [P] numbers.
14. **Specials.** [S] commands and behaviour; [P] numbers except where noted.
    - Summons, each costing Specimens: Black Crow 236A, Hunting Raven 236B / 236[B] (holds up to 150 frames
      [S]), Murder of Crows 236C (2), Crawling Serpent 214A, Rampaging Stag 214B / 214[B], Hunting Hound 214C,
      Burrowing Viper 22A, Distant Viper 22B, Devouring Pit 22C (2), Aerial Crow j.236A, Descending Raven
      j.236B.
    - Transformations: Great Shark 623A (anti-air hit-grab, upper-body invulnerable), Abyssal Crocodile 623B,
      Beast of the Deep 623C (1 Specimen), Wings of the Swarm j.236C (2).
    - Movement: Dark Migration 421A (back, projectile-invulnerable), Predatory Migration 421B (forward).
    - Command grab: Consumption 632146A, 155 (15.5 %, spec 14-17 % [S]); gives back a Specimen.
15. **EX specials** (25 Tension, A+C): Nightmare Flock 236A+C, Wild Hunt 214A+C, Leviathan 623A+C (strike and
    throw invulnerable 1-10), Abyssal Nest 22A+C, Black Migration 421A+C (strike and throw invulnerable),
    Sky of Fangs j.236A+C. EX summons cost Tension, not Specimens. Without the Tension each does its plain
    version. [S]; [P] numbers.
16. **Supers** (50 Tension). [S] behaviour and the damage ranges; [P] exact values.
    - Throne of the Beasts 236236C: a full-screen stampede, 10 hits, raw 300 (30 %, spec 28-35 %). Like every
      creature move it waits until his last creature has resolved (the owner's projectile rule).
    - Open Collection 214214C: the install, 600 frames (spec: about 600 [S]).
    - Primordial Devourer 632146C: a cinematic command grab, 330 (33 %, spec 30-36 %), +3 Specimens, no RC.
17. **Ultimate** (100 Tension). Every Living Thing 236236E: a wolf-headed arm lunges (strike); on hit a
    cinematic stampede, birds, serpents, a colossus and a great mouth, 500 in all (50 %, spec 45-52 %). No RC;
    blocked, there is no scene. [S]
18. **Unique mechanics.** The creature system (below), held summons, creature commands (6E) and recall (4E),
    guard protection, the install, body transformations (a creature's head on a stretched limb). [S]
19. **Character resource: Specimens.** [S] unless marked.
    - 6 stocks, start full, 1 back every 120 frames; regeneration pauses in hitstun and blockstun and for 30
      frames after a spend [P the 30].
    - Spent when the creature actually appears (a summon that is cancelled or refused costs nothing) [A].
    - Recall (4E) refunds one per creature that hasn't struck.
    - Consumption +1, Primordial Devourer +3.
    - Shown as six dark-red pips under the health bar; a spent one is dark; the next one fills as it regenerates;
      the install shows a bar next to them. It never covers Tension or Burst.
20. **Armour and invulnerability.** No armour. Upper-body invulnerability: 6A (3-13), Great Shark (1-12), Beast
    of the Deep (8-24). Leviathan and Black Migration: strike and throw invulnerable. Dark Migration:
    projectile-invulnerable (1-20). [S]; [P] frame ranges.
21. **Cancel routes.** Universal gatlings and Reverse Beat; 4C, 6C, 3C and both Dusts end strings. Summons can
    go straight into 6E or 4E from their recovery. c.C, 3C, j.A, j.B jump-cancel on hit. [S]
22. **Combos.** The 13 routes of specification section 25 are tested and all connect. Nine did as built; the
    other four, and a fifth that stopped short, were made to connect at the owner's request (see "Owner-requested
    changes"). [S] routes.
23. **Pressure.** Creatures layered with his own strikes: a low serpent or viper with an overhead raven or 6C,
    a crow or murder in front while he walks in, the stag or hound behind a blocked string; 6E fires waiting
    creatures on cue. Guard protection keeps it fair (see the creature system). [S]
24. **Defence.** Universal blocking, Faultless Defense, Shield, Burst. Reversals: Leviathan (EX), Black
    Migration (EX), the anti-airs. Shield Counter: a wolf's head lunge. [S]
25. **Advanced techniques** (in the move list under Techniques): held raven, held stag, Predatory Command,
    Return to Darkness. [S]
26. **Animation.** [S]; [A] the voxel pose set.
    - Every transformation normal shows a creature's head where his hand was, on a stretched black-hide limb:
      wolf, serpent, jaws, stag, crocodile, raven, and claws (a bear's paws on 6C).
    - Summons: the coat opens and the creature comes out of it (the emerge animation scales it up from the
      mantle). Creatures have their own run, flap, dive, burrow and bite animations.
    - Black Tempest and Wings of the Swarm: a ring of crows bursts out of the mantle and wheels round him.
    - Cinematics: Consumption and Primordial Devourer (he becomes a swarm, a great mouth closes on them, he
      reforms and settles his collar); Every Living Thing (stampede, ravens, serpents, surround, colossus, the
      mouth, collapse).
    - **Intro and victories (spec section 30):** see below.
    - The walk: see item 6.
27. **Visual effects.** Ink bursts, glowing eyes in the dark, crimson spatters on bites, dust on eruptions, the
    install's aura. Scaled by the Screen shake and flashes setting. [S]
28. **Sound.** Synthesised like the rest of the game (whooshes for creatures, booms for eruptions, a grip on
    catches); no recorded growls or calls. [S] layered creature sound; [A] synthesised.
29. **Frame data.** The table below, generated from the data (60 FPS). [S] where the specification gives
    numbers (5A, 2A, stocks, hold times, install length, damage ranges), otherwise [P].
30. **Balance.** HP 1100 (110 %), damage 105 % (already in the numbers) [S]. Everything else [P], untuned.
    Damage notes for the playtest:
    - a raw Throne of the Beasts deals about 226 of its 300, and a raw Every Living Thing about 438 of its 500,
      because the universal per-hit combo scaling also applies to multi-hit supers;
    - creature hits count in the combo like any hit (scaling, proration, deterioration).
31. **Command list.** Generated from the data; creature commands have their own section; every move's name is
    in the in-game move list. [S]
32. **Input compatibility.** Every command goes through the shared parser (motions, chords, holds); both
    facings tested. 22 motions: 22A/22B/22C need the stick to pass through neutral between the two downs, so
    holding down through 2A > 2B stays a normal string (releasing down between them reads 22B, by the
    universal priority: specials beat normals). [S]
33. **Implementation.** Data in `js/myriad.js`; the reusable features added for him are listed below. [S]

## The creature system (reusable, every summoner)

- A move of `type: 'summon'` names a creature in the character's `beasts` table. Creatures live in `D.ents`, each
  with its own id, owner, state (emerge, wait, move, aim, attack, recover, return, destroyed, expired), position,
  velocity, facing, hit (a compiled move of the character), durability, life, cost.
- Paths: line (crow, descending raven), dive (hunting raven: climbs, then dives at where the rival was when it
  commits), crawl (serpent), charge (stag), hound (runs, tracks until it commits, then leaps), burrow (viper trap),
  pit (devouring pit at the rival's recorded spot), and grouped models for flocks and stampedes.
- Stocks: the character's `resource` with `regen` (frames per stock), paused in hit/blockstun and briefly after a
  spend; spent when the creature appears.
- One at a time (the owner's projectile rule, every fighter; it replaced the first limits of 3 out, 4 in the
  install): a creature move, the Throne included, is refused while one of his creatures hasn't resolved (landed
  all its hits, been blocked, destroyed, recalled or run out; one leaving after its last hit has resolved). A
  refused summon, or one with no stock, doesn't come out (the press is used up) and a pop-up says why ("Still
  out", "No specimens").
- 6E commands waiting creatures; 4E recalls those that haven't attacked (refund 1 stock each, not for destroyed
  ones). Held summons (236[B], 214[B]) wait while their button is held; release or 6E sends them.
- The summoner hit: waiting, uncommitted creatures vanish ("Scattered"); committed ones finish.
- Creature hits go through the normal hit resolution (combo scaling, proration, deterioration, counter hits).
  Far from the summoner, the hitstop freezes only the victim and the creature.
- Guard protection: a creature hit of the opposite height (high/low) or from the opposite side within 4 frames of
  another hit from the same side is guarded either way. [P] 4 frames.
- Creatures take hits: the rival's strikes and projectiles wear down their durability ("Destroyed"). Two
  summoners' creatures that meet wear each other down.
- The install (`inst` on a buff move): summons recover 30 % faster, 6E starts twice as fast, transformation
  normals deal 10 % more, stocks regenerate twice as fast, 4 creatures may be out. It pauses during cinematics
  and doesn't stack. [S] the effects; [P] the numbers.
- AI: summons are picked by range (crow and murder at mid range, pit and vipers at the rival's spot, hound from
  afar, ravens against the ground); 6E when a waiting creature is next to the rival; the install at range.
- HUD: stock pips and the install bar; training shows creatures out, Specimens, install time, guard protection
  and why a summon was refused.

## Intro and victories (spec section 30)

In-engine shows (`SHOW` in game.js; `intro` and `wins` in his data), played with the fighters frozen and the clock
stopped. [S] the beats; [A] in-engine keyframed shows; [P] the timings.

- **Intro** (before round 1 of a match, not in Training; 2.9 s): hounds run in from both sides, crows and ravens
  fly in and land, a great wolf walks up; they all pour into one point, the mantle forms around them and Myriad
  is standing there, settling his collar.
- **Victories** (one picked at random when he wins the match):
  - *The raven*: he lifts his right hand and a raven flies down to perch on it, then fades into his sleeve.
  - *The wolves*: the coat opens, four hounds step out and circle him; he turns his back and they follow him
    into the dark.
  - *The eyes*: the coat opens a little onto the dark inside it, and in the dark about a hundred pairs of amber
    eyes open, a few at a time (now and then one blinks); the coat closes and he is himself again.
- Filmed frame by frame (session `v4/showfilm.js`).

## Frame data

Generated from the data (`ut/fdtable-myr.mjs`), 60 FPS. Summons show the creature's own hit in the notes; their
advantage depends on where the creature meets the rival, so it reads "—".

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Predator’s Touch | `5A` | 5 | 3 | 9 | -2 | +1 | 23 | mid |  |
| Wolf’s Fang | `5B` | 9 | 4 | 14 | -6 | -3 | 36 | mid |  |
| Devouring Mass | `c.5C` | 9 | 9 | 18 | -6 | — | 3×20 | mid | 3 hits |
| Abyssal Jaws | `f.5C` | 14 | 5 | 24 | -12 | -9 | 58 | mid | arm hurtbox extends f14-32 |
| Horned Execution | `4C` | 18 | 4 | 26 | -11 | — | 82 | mid |  |
| Crown of Teeth | `5E` | 22 | 4 | 24 | -11 | -8 | 63 | high | hold E: charged at 24f |
| Crawling Claw | `2A` | 5 | 3 | 9 | -2 | +1 | 21 | mid |  |
| Serpent’s Bite | `2B` | 8 | 4 | 14 | -6 | -3 | 32 | low | arm hurtbox extends f8-15 |
| Crawling Abomination | `2C` | 11 | 9 | 22 | -14 | — | 3×17 | low | 3 hits |
| Rising Predator | `3C` | 11 | 5 | 26 | -14 | — | 62 | mid |  |
| Swarming Sweep | `2E` | 12 | 5 | 22 | -10 | — | 55 | low |  |
| Raven’s Wing | `6A` | 9 | 5 | 17 | -8 | — | 45 | mid | upper inv f3-13 |
| Hunting Leap | `6B` | 13 | 4 | 17 | -7 | -4 | 40 | mid |  |
| Bear’s Descent | `6C` | 22 | 5 | 28 | -14 | -11 | 82 | high |  |
| Predatory Command | `6E` | 6 | 2 | 12 | — | — | — | — |  |
| Return to Darkness | `4E` | 8 | 2 | 14 | — | — | — | — |  |
| Air Claw | `j.A` | 6 | 3 | 9 | -2 | +1 | 22 | mid |  |
| Flying Hound | `j.B` | 8 | 4 | 12 | -4 | -1 | 34 | mid |  |
| Maw of the Abyss | `j.C` | 10 | 6 | 16 | -3 | -2 | 55 | mid |  |
| Descending Beast | `j.2C` | 10 | 8 | 4 | — | — | 60 | mid |  |
| Black Tempest | `j.E` | 12 | 10 | 18 | -11 | — | 4×18 | mid | 4 hits |
| Feast | `B+C / 6B+C` | 2 | 2 | 25 | — | — | 85 | throw |  |
| Rejection | `4B+C` | 2 | 2 | 25 | — | — | 85 | throw |  |
| Sky Hunter | `j.B+C / j.6B+C` | 2 | 2 | 20 | — | — | 80 | throw |  |
| Sky Hunter (back) | `j.4B+C` | 2 | 2 | 20 | — | — | 80 | throw |  |
| Black Crow | `236A` | 13 | 2 | 18 | — | — | — | — | 1 Specimen; creature: 45 mid lv2 |
| Hunting Raven | `236B` | 14 | 2 | 20 | — | — | — | — | 1 Specimen; creature: 55 high lv2 |
| Murder of Crows | `236C` | 20 | 2 | 24 | — | — | — | — | 2 Specimens; creature: 4×16 mid lv2 |
| Crawling Serpent | `214A` | 14 | 2 | 18 | — | — | — | — | 1 Specimen; creature: 50 low lv2 |
| Rampaging Stag | `214B` | 16 | 2 | 20 | — | — | — | — | 1 Specimen; creature: 75 mid lv3 |
| Hunting Hound | `214C` | 16 | 2 | 20 | — | — | — | — | 1 Specimen; creature: 65 mid lv3 |
| Burrowing Viper | `22A` | 12 | 2 | 18 | — | — | — | — | 1 Specimen; creature: 50 low lv2 |
| Distant Viper | `22B` | 14 | 2 | 18 | — | — | — | — | 1 Specimen; creature: 50 low lv2 |
| Devouring Pit | `22C` | 20 | 2 | 24 | — | — | — | — | 2 Specimens; creature: 3×25 mid lv2 |
| Aerial Crow | `j.236A` | 10 | 2 | 14 | — | — | — | — | 1 Specimen; creature: 42 mid lv2 |
| Descending Raven | `j.236B` | 12 | 2 | 16 | — | — | — | — | 1 Specimen; creature: 50 mid lv2 |
| Great Shark | `623A` | 7 | 6 | 30 | -19 | — | 120 | mid | upper inv f1-12; hit-grab |
| Abyssal Crocodile | `623B` | 13 | 6 | 30 | -19 | — | 90 | mid | arm hurtbox extends f13-30 |
| Beast of the Deep | `623C` | 12 | 12 | 34 | -29 | — | 4×32 | mid | 4 hits; upper inv f8-24; 1 Specimen |
| Wings of the Swarm | `j.236C` | 10 | 14 | 14 | -11 | — | 4×18 | mid | 4 hits; 2 Specimens |
| Dark Migration | `421A` | 6 | 2 | 18 | — | — | — | — | proj inv f1-20; 1 Specimen; moves 2.2 m back |
| Predatory Migration | `421B` | 8 | 2 | 20 | — | — | — | — | 1 Specimen; moves 2.8 m forward |
| Consumption | `632146A` | 8 | 2 | 42 | — | — | 155 | throw | +1 Specimen |
| Nightmare Flock | `236A+C` | 12 | 2 | 18 | — | — | — | — | 25 Tension; no Tension: Black Crow; creature: 6×15 mid lv3 |
| Wild Hunt | `214A+C` | 14 | 2 | 20 | — | — | — | — | 25 Tension; no Tension: Crawling Serpent; creature: 4×25 mid lv3 |
| Leviathan | `623A+C` | 8 | 14 | 36 | -35 | — | 5×30 | mid | 5 hits; strike inv f1-10; throw inv f1-10; 25 Tension; no Tension: Great Shark |
| Abyssal Nest | `22A+C` | 14 | 2 | 20 | — | — | — | — | 25 Tension; no Tension: Burrowing Viper; creature: 5×22 mid lv3 |
| Black Migration | `421A+C` | 6 | 2 | 24 | — | — | — | — | strike inv f1-16; throw inv f1-16; 25 Tension; no Tension: Dark Migration; moves 3.4 m forward |
| Sky of Fangs | `j.236A+C` | 10 | 2 | 16 | — | — | — | — | 25 Tension; no Tension: Aerial Crow; creature: 5×18 mid lv3 |
| Throne of the Beasts | `236236C` | 10 | 2 | 36 | — | — | — | — | 50 Tension; creature: 10×30 mid lv4 |
| Open Collection | `214214C` | 8 | 2 | 24 | — | — | — | — | 50 Tension; install 600f |
| Primordial Devourer | `632146C` | 6 | 3 | 50 | — | scene | 330 | throw | 50 Tension; no RC; cinematic; +3 Specimens |
| Every Living Thing | `236236E` | 20 | 6 | 56 | -43 | scene | 40 | mid | 100 Tension; no RC; cinematic on hit (460); arm hurtbox extends f20-26 |
| Shield Counter | `D` | 7 | 4 | 22 | -9 | — | 55 | mid |  |

On-hit "—" means the move knocks down, launches or sends a creature, so the advantage depends on the follow-up;
"scene" means a cinematic follows.

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later summoner uses them.

- **The creature system** (above): entities, stocks, one at a time, command, recall, held summons, guard protection,
  creature durability, creatures meeting creatures, the AI's summon choices, the training read-outs.
- **An install** (`type: 'buff'`, `inst: frames`): a timed state with its own effects, a HUD bar, paused during
  cinematics.
- **Scene props**: cinematics can place, move and remove models (creatures, mouths, flocks) on their beats.
- **Transformation limbs**: `stretch.head` puts a creature's head (wolf, serpent, maw, stag, crocodile, raven,
  claw) at the end of the stretched arm; `stretchLook` gives the arm its hide.
- **Character resource pips** (`resource.pips`): stocks shown under the health bar.
- **`comboGrab` throws**: a normal that hit can cancel into a throw marked `comboGrab` (same air/ground), and it
  takes a rival out of hitstun. Only moves that ask for it.
- **Intros and victories**: `intro` and `wins` name shows in `SHOW`.
- **Presentation**: `capeSwing` (how far a mantle swings with speed), the `stride` gait.
- **Contact for creatures and swarms**: see below.

## Contact (owner rule: every hit, grab and throw visibly touches)

All visual: no frame, damage, reach, hitbox, hurtbox or movement value is changed by any of it.

- **Creature heads are measured.** The head on a stretched limb is registered as part of his body
  (`stretchHead`, `stretchJaw`), so the contact fit reaches the victim with the jaws, not the wrist.
- **Aim** (`stretch.aim`, degrees): if the stretched limb can't reach the body straight ahead, the arm turns up or
  down (up to that many degrees) until it does; anti-airs aimed at a standing rival no longer bite the air above
  them. 5A, 2A 25; jA 30; 5B, c.C, 4C, 2B, 2C, 6B, Every Living Thing 20; f.C, the sweep 15; 5E 25; 3C 45;
  6C, j.2C 25; j.B 30; j.C 40; the Shield Counter 25; 6A 85; Great Shark 80, Abyssal Crocodile 50, Beast of the
  Deep 80, Leviathan 80.
- **Claws and the raven**: 5A, 2A and j.A grow a short claw; 6A grows a raven's head.
- **Swarms** (`swarm`): Black Tempest (7 crows) and Wings of the Swarm (9) are drawn as a ring of crows bursting
  out of the mantle and wheeling round him; on contact the ring turns so a bird is on the victim.
- **Creatures lean in**: when a creature hits, it leans toward the victim's body by what's left of the gap (at
  most `CONTACT.max`) and eases back.
- **Checked**:
  - Strike audit (`v4/contact.js myriad testbed2`): worst shown gap 0.039 m, flagged none; every raw far-range
    gap at most 0.16 m. Against a jumping dummy (anti-airs): worst 0.010 m.
  - Creature audit (`v4/beastct.js`, every creature at several distances): worst shown gap 0.011 m, flagged
    none (raw gaps up to 0.33 m, closed by the lean).
  - Impact screenshots of the shark, the crocodile, j.A, Black Tempest and 6A.
  - Grabs: Consumption, Primordial Devourer and the throws hold the body on his hands (the shared hold system).

## Gait (owner rule: movement looks like the speed)

`gait: 'stride', step: 1.15`: long, unhurried, upright strides, the upper body still, a small sway, the mantle
swinging only a little (`capeSwing` 0.45). Measured (`v4/walkfilm.js`):

| | Speed | Steps a second | Look |
|---|---|---|---|
| Walk forward | 2.60 m/s | 2.3 | long strides, upright |
| Walk back | 2.04 m/s | 1.8 | the same stride, backward |
| Run (66) | 6.49 m/s | 4.8 | a real run, leaning in |

Filmed forward, backward and running.

## Combo routes (specification section 25)

Tested in `tests/browser/myr/combo.js` with a driver that presses each part as the previous one lands. The
first eight connected as built. The last five didn't; the owner asked for them to be fixed, and what changed
for each is under "Owner-requested changes".

| Route | Result |
|---|---|
| Basic: 5A > 5B > c.C > 2C | Connects, 123 |
| Low confirm: 2A > 2B > 2E | Connects, 108 (hold down between 2A and 2B) |
| Launcher: 5A > 5B > c.C > 3C | Connects, 137 |
| Air: 3C > jc > j.A > j.B > j.C > air throw | Connects, 238 |
| Summon setup: 2A > 2B > 2E > Hunting Raven | Connects, 163 |
| Creature confirm: raven hit > dash > 5B > c.C > 3C > air | Connects, 241 (needs a 20-frame run; a short one makes the press f.C) |
| Metered: 5A > 5B > c.C > 2C > Throne of the Beasts | Connects, 231 |
| Ultimate: CH 4C > wall bounce > dash > c.C > 3C > Every Living Thing | Connects, 200 (the counter hit, the wall bounce and the ultimate all show) |
| Extended air: 5B > c.C > 3C > jc > j.B > j.C > dj > j.B > j.C > j.E | Connects, 289 (was: he landed before the double jump) |
| Ground control: 5B > f.C > Crawling Serpent | Connects, 144 (the serpent pressed during f.C's hitstop; was: it arrived after the rival recovered) |
| Anti-air: CH 6A > 3C > jc > j.B > j.C > air throw | Connects, 266 (was: the air throw whiffed on a rival 1.35 m above him) |
| Corner: j.C > 5B > c.C > 2C > EX Nest > 3C > air | Connects, 259, with "OTG" (was: the nest erupted after the rival had got up) |
| Roman Cancel: 5B > f.C > Stag > RRC > dash > c.C > 3C > air | Connects, 280, "Red Roman Cancel" (was: the stag didn't combo from f.C, and the cancel came out Blue). The dash is the Roman Cancel's own (forward held) and then a short run |

The test also checks what each fix must not do: Sky Hunter's long reach upward works only on a rival in a
combo (a neutral air throw at a rival 1.5 m above still misses), and a summon cancelled before its creature
connects still gives a Purple Roman Cancel.

## Validation (combat-spec section 12 and specification section 35)

All automated, in the repository's `tests/` (`tests/browser/myr/`, 137 scenarios; `tests/browser/mech.js`, 55
universal ones; `tests/browser/titan.js`, Bulwark's 133):

| Check | Result |
|---|---|
| Every normal, command normal, jumping attack, throw | Pass: each comes out from its command and hits |
| Every summon (plain and EX) | Pass: the creature appears, costs its Specimens (EX: Tension instead), and hits as often as it should |
| Aerial summons | Pass: the aerial crow flies level from his height and catches a jumper; the descending raven |
| Stocks | Pass: one back every 120 frames; regeneration pauses after a spend; with none, a summon, Beast of the Deep or a migration is swallowed ("No specimens"); one stock can't pay for the pit |
| One at a time (projectile rule) | Pass: a second creature is refused ("Still out") until the first has hit, been blocked, missed and finished, or been recalled (4E); a held raven holds back every creature move (specials, EX, Throne); the Throne waits with its Tension unspent; Open Collection doesn't lift it; CPU matches (Myriad mirror, Myriad vs Bulwark) never had two out (`v4/projsim.js`) |
| Command and recall | Pass: 6E sets the viper off early and comes straight out of a summon's recovery; 4E takes back what hasn't struck (one Specimen each, none for a creature that hit); with nothing out, 6E and 4E don't turn into Dust, and 5E and 2E are still Dust and the sweep |
| Held summons | Pass: the stag waits and 6E sends it; the raven waits while B is held and dives anyway after 150 frames |
| Summoner hit | Pass: a hit on Myriad scatters a held raven |
| Guard protection | Pass: a blocked viper followed by an overhead within 4 frames is guarded either way |
| Creatures take hits | Pass: a shot destroys a crow, and a destroyed crow deals nothing |
| Expiry | Pass: a viper that misses goes away when its time is up |
| No infinites from summons | Pass: summoning on every free frame for 20 s with stocks kept full: the longest combo lasts 5.1 s (auto-tech is at 8 s) |
| Shield against a creature | Pass: the dummy shields a crow: "Shield!", no damage |
| Roman Cancel and summons | Pass: an RC during a summon's recovery leaves one crow and one Specimen spent |
| Command grab and throw protection | Pass: Consumption whiffs when active 2 or 4 frames after the dummy's blockstun ends, grabs from 6 frames on |
| Reverse Beat | Pass: c.C > 5B > 2B chains with "Reverse Beat"; nothing chains out of 4C or 3C |
| Meter | Pass: each EX spends 25 Tension, each super 50, the ultimate 100 |
| Transformations | Pass: Great Shark catches a jumper and only hits a standing rival; the crocodile; Beast of the Deep and Wings of the Swarm cost 1 and 2 |
| Invulnerability | Pass, each against a control run where the same attack hits a Myriad who does nothing: Dark Migration through a shot (cornered, so it can't simply move away), Black Migration through a 5B, Leviathan through a throw, Great Shark under a jump-in j.C |
| Movement specials | Pass: Dark Migration back, Predatory Migration forward, Black Migration |
| Supers | Pass: Throne (full screen, 10 hits); Open Collection (stocks back, 600 frames, quicker summons, no stacking, paused in cinematics); Primordial Devourer (+3 Specimens, whiffs on a jumper) |
| Ultimate | Pass: Every Living Thing hits for 438 raw with the scene; blocked, no scene |
| Consumption | Pass: 155 damage, a Specimen back (none past 6) |
| Air throw as combo ender | Pass: 3C > j.A > j.B > j.C > Sky Hunter |
| Both facings | Pass: from the right side, facing left: Black Crow, Crawling Serpent, Distant Viper, Abyssal Crocodile, Dark Migration, Consumption, 6A, 4C, Throne |
| 22 motions vs normal strings | Pass: 2A > 2B > 2E with down held stays a string |
| Movement | Pass: walk 2.64 / 2.08 m/s as the data, run (66 and A+B), invulnerable hop backdash, double jump, super jump, one air dash (forward or back, not a second) |
| Frame data | Pass: measured advantage equals the data on block and on hit (5A, 5B, 2A, 2B, f.C, 6B, 6C, 5E: 16 checks) |
| Spec combo routes | 13 of 13 connect (above) |
| 2A > 2B, down released in between | Pass: stays 2A > 2B (a fresh 2, 5, 2 + B is still Distant Viper) |
| The CPU against his creatures | Pass: a Hard CPU sent a stag, a serpent or a crow from range takes at most 1 hit in 10 (guards at the right height, or jumps) |
| Command list | Pass: every move's name appears in the in-game move list |
| Ownership | By construction: a creature only ever tests its owner's rival for a hit (the summoner is never its target), and the mirror match, with both sides' creatures out, ran clean |
| Other fighters | Pass: CPU matches against both test fighters (Myriad on each side) and a mirror match (creatures destroyed each other 21 times), intros and victories included, no page errors. Bulwark's 132 checks and the 48 universal checks still pass |
| Contact | Pass: strike audit 0.039 m, creature audit 0.011 m (above) |
| HUD and screens | Checked by screenshots: Specimen pips (on, refilling, empty), the install bar, the move list |
| Intro and victories | Checked by films |

## Proposed values (untuned [P])

Everything not given by the specification. None is tuned; the owner's group decides after the full roster.

- Frames and damage of every move except those the spec fixes (5A and 2A 5-frame start-up; the damage ranges of
  Consumption, Throne, Primordial Devourer and Every Living Thing; the 600-frame install; 6 stocks, 120-frame
  regeneration, 150-frame raven hold).
- Run speed 6.6, jump 9.4, gravity 24, body size 1.04 × 1.08.
- Specimen pause after a spend: 30 frames. Stocks regenerate twice as fast in the install.
- Install effects (`INST` in game.js): summon recovery ×0.7, 6E start-up ×0.5, transformation normals ×1.1.
- Throne of the Beasts: guard damage 8 a hit, recovery 36. Open Collection recovery 24.
- Every creature's speed, path, durability, lifetime and hit.
- Guard protection window: 4 frames.
- The AI's summon choices and ranges.
- Visual only: aim and swarm values, `capeSwing` 0.45, gait `step` 1.15, the intro and victory timings.

Damage notes for the playtest: universal per-hit combo scaling applies inside multi-hit supers, so a raw Throne
lands about 226 of its 300 and a raw Every Living Thing about 438 of its 500 (spec: 28-35 % and 45-52 % of
1000). The spec's percentages are met by the data, not by the scaled result.

## Owner-requested changes (after release)

The owner asked for these after Myriad shipped; they are not balance passes of ours (CLAUDE.md records the
exception).

- **The projectile rule (owner, every fighter).** "After he has performed a projectile move, the projectile move
  must fully resolve before being able to perform another projectile move", then made universal: "A projectile
  must finish being resolved before another projectile is able to be used." His creatures are his projectiles, so
  he has one out at a time. What changed for him:
  - every summon (specials, air summons, EX summons) and the Throne of the Beasts is refused, with "Still out",
    while a creature of his hasn't resolved;
  - Open Collection no longer gives "room for four creatures" (there's no limit left to raise); it still brings
    back every Specimen, doubles regrowth, quickens summons and commands, and hardens the beast-limb normals;
  - Throne no longer has anything waiting to take back (its `absorb` only collects a creature already leaving);
  - 6E and 4E work on the one creature out; 4E (recall) frees the next summon at once;
  - stocks, damage, speed and every creature's behaviour are unchanged.
- **The spec's combo routes connect** (the owner: "fix these issues"). Each fix is the smallest found that makes
  its route connect at the spec's spacing; nothing else in his data changed:
  - *Extended air*: j.C jump-cancels on hit (`cancel: { jc: 'hit' }`), so the double jump comes before he lands.
  - *Ground control*: f.C's hitstun is 30 frames (was 19, level 3's default) and the Crawling Serpent comes out
    in 4 frames (was 8). Pressed during f.C's hitstop, it reaches the rival in hitstun.
  - *Anti-air*: Sky Hunter (j.B+C, both directions) reaches a rival caught in a combo from 1.2 m below to 1.7 m
    above him (`comboY`; a neutral air throw keeps the ordinary reach). His arms stretch into claws and draw the
    rival in over 6 frames (`draw`, `catchLimb`, the `skyCatch` pose), so the catch touches on screen (contact
    rule). The grab itself is unchanged.
  - *Corner*: the Abyssal Nest erupts 12 frames after it's placed (was 30) and its jaws can pick up a rival on the
    floor (`otg`; the universal limit of three OTG hits a combo applies).
  - *Roman Cancel*: the Rampaging Stag comes out in 4 frames and waits 2 before charging (was 10 and 4), so it
    combos from f.C. And an engine rule (every summoner): a creature that connects while its summoner is still in
    the move that sent it makes that move count as having made contact, so a Roman Cancel there is Red, as after
    any move that hit. Cancels are unchanged (a creature's hit opens no new cancel).
- **2A > 2B no longer reads as Distant Viper (22B).** A 22 now needs its first down to be a fresh one: a down
  held for 2A (released, then down again for 2B) is not the start of a 22. Every other motion is unchanged.
- **An engine bug found on the way** (every fighter): a fall that ended a hair above the floor never landed, so an
  air move could keep playing on the ground. It lands now.
- **Multi-hit supers reach the spec's damage raw.** The combo scaling of a super's own hits brought them under the
  spec's ranges (Throne 226, spec 28-35 %; Every Living Thing 438, spec 45-52 %). A move marked `scaleOnce` now
  keeps the scaling its first hit landed with: Throne 300 raw (all 10 hits land; the stampede pauses on each hit,
  so the full run takes about 5 seconds), Every Living Thing 500 raw. In a combo they still scale from where the
  combo was.

## Fixed later (owner request: fix what doesn't work)

- **The intros can be turned off**: Options, "Intros" (on by default, saved with the other settings). Off, round one
  starts straight away for every fighter. Checked by `tests/browser/ui.js` ("intros option ok").

## Not done, or done differently

- **The cinematics, intro and victories are in-engine keyframed scenes**, not hand-animated.
- **Sounds are synthesised** like the rest of the game; no recorded animal calls.
- **Balance against the owner's other fighters** is untested, as for Bulwark.
