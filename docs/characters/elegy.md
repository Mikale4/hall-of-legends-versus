# Elegy: the Night Gardener

The owner's ninth fighter, from the CRIMSON_REVENANT specification (`spec-crimson_revenant.txt`). In code the key is
`elegy`, data in `js/elegy.js` (its data keys are listed at the top of that file), their body, hat and parasol in
`js/gear.js` (`elegy`), the moths, the owl and the briars in `js/beasts.js` (`moth`, `mothV`, `owl`, `briar`), poses in
`js/anim.js`, and the Blight, the lantern moths, the owl's flight, Moth Passage, the sigils, the gardens, Eternal
Twilight, the scenes, HUD, training readout, CPU, intro and victories in `js/game.js` ("the night gardener").

Elegy is nonbinary and goes by they/them (the spec's "Gender: Nonbinary / Pronouns: They/Them"); every text in the game,
the data and these notes uses it.

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Guilty Gear's Testament: the tall, androgynous, long-haired figure in a gothic top hat, with a
crow, two succubus familiars that mark where their projectiles end, a delayed curse (Stain State), and the move names
Grave Reaper, Unholy Diver, Possession, Arbiter Sign, Nostrovia and Calamity One. The gameplay is kept. The identity is
changed:

- **Name: Elegy**, "The Night Gardener". They keep a garden no one else can find, tended by lantern moths and a patient old
  owl. What grows there blooms only by night, and only once. Courteous, calm and a little sad; never cruel (the spec's
  refined, polite, unhurried manner is kept).
- **Look** (about 185 cm, tall and slender [S]; 1.05 of the standard height, 0.9 of its width): pale, crimson-eyed. Long
  black hair with a violet sheen and **one braid** over the right shoulder tied with a crimson ribbon. In place of the top
  hat, a **wide-brimmed black garden hat** with a crimson band, a crimson rose and a bud, and a short black lace veil over
  the eyes. A high-collared black **coat-dress** lined in crimson, crimson clasps down the front, a rose brooch at the
  throat, its skirt long behind and longer on the left (the tails swing), long black gloves with crimson cuffs, black
  stockings, heeled boots.
- **No scythe.** Every crescent blooms from the tip of a **closed black lace parasol** (a silver crook, crimson ribs, a
  crimson ribbon, a silver tip with a crimson stone).
- **No succubi, no crow.** The two familiars are **lantern moths**, crimson and violet, with lantern-glow bodies; the crow
  is a **night owl**. Moth Waltz's two great moths replace the spec's two succubi.
- **Renamed** (the names that echo Testament's kit; the normals' names are the spec's own and kept, except the one below):

| Spec | Ours |
|---|---|
| Stain State / Stain Pop | Blight / Blight Burst |
| the familiars (anchors) | lantern moths |
| Grave Reaper (and its airborne and charged versions) | Night Lantern (Lantern II, Lantern III) |
| Unholy Diver | Silent Wing (the owl) |
| Possession (and its feint) | Moth Passage (False Passage) |
| Arbiter Sign (low / overhead) | Root Sigil / Crown Sigil |
| Raven's Rebuke (6A) | Rebuking Wing |
| Familiar Command (6E) / Familiar Recall (4E) | Moth's Pulse / Moth Recall |
| Nostrovia | Moth Waltz |
| Calamity One | Briar Cathedral |
| EX moves ("EX ...") | Overdrive ... (the game's word) |

The Scarlet Dance follow-ups (Ribbon, Low Step, Curtain Fall) are ours: the spec gives no names. Kept: Courteous Touch,
Elegant Kick, Crimson Ascension, Reaper's Reach, Crimson Harvest, Blood Moon, Lowered Touch, Low Courtesy, Low Crimson
Crescent, Grave Ascension, Final Rest, Elegant Advance, Reaper's Procession, Graceful Retreat, Crimson Uprising, the air
normals, the throws (An Elegant Farewell, A Change of Perspective, Fallen Angel), Scarlet Thorn, Garden of Thorns,
Feathered Retreat, Scarlet Dance, Crimson Funeral, Midnight Bloom, Eternal Funeral, Eternal Twilight, Garden of Eternal
Rest, Requiem of the Crimson Moon.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above. [S] the height, build, colours (black, crimson, violet, pale skin); [A] the look is
   original.
2. **Personality.** Courteous, composed, melancholy, quietly amused; they speak softly and thank their opponent. [S]
3. **Archetype.** Mid-range control, supernatural zoner, status setplay. [S]
4. **Gameplay identity.** The longest normals in the game hold the middle of the stage; lanterns leave moths that the
   owl, the passage, the pulse and the bloom all use; Blight turns any later hit or block into a delayed burst, so a poke
   becomes a combo and a blockstring becomes a mix-up. [S]
5. **Strengths and weaknesses.** On the select screen and move list, from spec section 1. [S]
6. **Movement** (spec sections 9 and 12) [S] against the game's standard (walk 3.3, back 2.6, run 7, dash 12, air dash
   8.5; the standard is [P]):
   - health 1000 (100 %) [S];
   - walk 3.14 m/s (95 %), back 2.6 (100 %), run 6.65 and dash 11.4 (95 %), backdash 100 %, air dash 8.08 (95 %) [S];
   - gravity 22.5 against 24 ("slightly below average": [S] the direction, [P] the value), air control 3 ("moderate");
   - a double jump, an air dash both ways, a super jump, a **fast fall** (j.22, once a jump, no hitbox) [S]; no wall jump.
7. **Standing normals.** 5A Courteous Touch (5 frames [S]), 5B Elegant Kick (7 [S]), c.C Crimson Ascension (8 [S]; lifts
   them, plus on block, jump-cancels on hit), f.C Reaper's Reach (12 [S]; across half the stage), 4C Crimson Harvest
   (18; enormous, wall damage, a counter hit wall-bounces), 5E Blood Moon (Elegy's Dust: an overhead crescent over them;
   held, Full Blood Moon launches). [S]
8. **Crouching normals.** 2A Lowered Touch (5 [S]), 2B Low Courtesy (6 [S], low), 3B Low Crimson Crescent (a long low),
   2C Grave Ascension (the launcher and best anti-air normal), 2E Final Rest (a long low sweep, a hard knockdown, cancels
   into a lantern or a garden). [S]
9. **Jumping normals.** j.A, j.B, j.C Midnight Crescent (long air-to-air), j.2C Falling Reaper (the jump-in, big
   blockstun), j.6C Scarlet Horizon (knocks them away; a counter hit off a wall), j.E Spiral of Thorns (four hits round
   them, the last bounces them off the floor, once a jump). [S]
10. **Command normals.** 6A Rebuking Wing (anti-air, upper body out of reach 4-13), 6B Elegant Advance (steps over lows
    4-12), 6C Reaper's Procession (glides in behind a diagonal crescent; a counter hit wall-bounces), 4B Graceful Retreat
    (a kick stepping back), 3C Crimson Uprising (an advancing launcher), 6E Moth's Pulse, 4E Moth Recall. [S] the moves;
    [P] the frames.
11. **Proximity normals.** c.C and f.C (close inside 1.25 m). [S]
12. **Ground throws.** B+C / 6B+C An Elegant Farewell, 4B+C A Change of Perspective (hard knockdowns). [S]
13. **Air throws.** j.B+C (j.6B+C, j.4B+C) Fallen Angel, down into the floor; it grabs a rival in hitstun, so it ends air
    combos. [S]
14. **Specials.**
    - Night Lantern 236A / B / C: a lantern of crimson fire level, up a little (15°), or steeply up (50°); a moth where it
      ends. Held: Lantern II at 20 frames, Lantern III at 40 (it goes then) [S]: bigger, sturdier, stronger, more hitstun,
      further. In the air j.236A / B / C (down, level, long and shallow; once a jump between them; held to 30 frames, a
      slower fall). [S] the moves and levels; [P] the angles, travel and frames.
    - Silent Wing 214A: an owl out of a swirl of feathers flies to the newest moth (using it up) or, held (214[A], read
      at frame 8) or with no moth, straight ahead; its hit or block puts Blight on them. j.214A from the air. [S]
    - Moth Passage 214B: gone for 10 frames, out of the dark where the newest moth was (used up): on the floor, or in
      the air under a high one. Held (214[B], frame 8) or with no moth: False Passage, back where Elegy was. j.214B from
      the air, once a jump; air actions stay as they were. [S]
    - Root Sigil 214C (a low) and Crown Sigil 214E (an overhead, slower): where they stood when it was made, 1.2-6.5 m
      from Elegy [P]. [S]
    - Scarlet Thorn 623A / B / C: quick close thorns (upper body out of reach), taller (launches), a three-hit thicket
      (no super out of it). [S]
    - Garden of Thorns 22A / B / C: a crimson flower near, mid-screen or far; thorns 40 frames later [S], standing to
      180 frames in all [S] until they catch someone. One garden at a time. [S]
    - Feathered Retreat 421A (glides back 2 m, upper body out of reach), Scarlet Dance 421B (glides forward through them;
      A Ribbon, B Low Step a low, C Curtain Fall an overhead, or nothing). [S] the moves; the follow-up names are ours.
    - Crimson Funeral 41236C: an enormous rolling wave, big damage, carries them to the wall. [S]
    - Midnight Bloom 22E: the newest moth opens into a flower and bursts (it is used up). [S]
15. **EX specials** (25 Tension): Overdrive Night Lantern 236A+C (three hits, very sturdy; its moth lasts 10 s) and in the
    air, Overdrive Silent Wing 214A+C (two owls: straight, then to the moth; 8 s of Blight), Overdrive Passage 214B+E
    (untouchable 1-13, until Elegy appears; an afterimage), Overdrive Sigil 214C+E (four hits, mid, launches), Overdrive
    Scarlet Thorn 623A+C (untouchable start, five hits), Overdrive Garden 22A+C (three flowers), Overdrive Dance 421A+C
    (further, shots pass through), Eternal Funeral 41236A+C (three hits, a wall bounce, heavy wall damage). Without the
    Tension each does its plain version. [S]
16. **Supers** (50 Tension).
    - Moth Waltz 236236A: two great moths waltz across the stage, eight hits, they carry them; the last leaves Blight;
      Elegy is free soon after. 20-27 % [S].
    - Briar Cathedral 632146C: untouchable as it starts, a cathedral of briars and wings round Elegy, both sides, six
      hits, a blast at the end; 30-36 % [S].
    - Eternal Twilight 214214A: an 8 s install [S]: two moths at a time that last 1.5 × longer, quicker lanterns,
      passages and pulses, Blight 1.25 × longer; forward or back after 214B picks the farther or the nearer moth. [S] the
      install; [P] the factors.
    - Garden of Eternal Rest 236236C: for 3 s (180 frames [S]) six flowers open where they stand, one after another, and
      burst into thorns; all mid; the last leaves Blight. [S]
17. **Ultimate.** Requiem of the Crimson Moon 214214C (full Tension): the hat brim lowered, a vast crescent reaches across
    the stage; if it catches them, a garden under a crimson moon (42-47 % [S]); on a Blighted rival 47-52 % [S], the
    Blight spent on it (no burst). Elegy's moths and gardens go as it starts. A knockout with it has its own victory. [S]
18. **Unique mechanics.** The Blight (a scheduled delayed hit with its own events), lantern moths (anchor entities: one,
    two in the install), a teleport to an anchor and its feint, held charge levels and tap/hold variants,
    position-targeted low and overhead attacks, an independent owl, delayed fields, a familiar install. [S]
19. **Character resources.** A moth pip (two in Eternal Twilight): a ring that empties as its moth's life runs out, gold
    from an Overdrive lantern, dim while an owl flies to it; the Twilight bar while the install runs; the Blight by the
    rival's name (a ring that empties; it pops in, flashes on its burst, fades). [S]
20. **Armour and invulnerability.** No armour [S]. Invulnerability: 6A and Scarlet Thorn (upper body), Feathered Retreat
    (upper body 1-12), Overdrive Passage (1-13), Overdrive Scarlet Thorn (1-10), Briar Cathedral (1-12),
    Overdrive Dance (projectiles 1-16); Moth Passage is untouchable while Elegy is gone. [S] which moves; [P] the frames.
21. **Cancel routes.** Spec section 30: Reverse Beat chains among the normals; special and super cancels. Limited access:
    4C and 6C only from the normals the spec names (`chainIn`: 4C from 3B and c.C; 6C from f.C, c.C and 4C) [S]; 2E into
    a lantern or a garden [S]; c.C, 2C and 3C jump-cancel on hit [S]; j.C and j.6C special-cancel [S]. A Blight Burst
    that hits lets Elegy dash- or jump-cancel what they are doing (the spec's "Stain Pop" conversion) [S].
22. **Combos.** All 28 routes of spec sections 32-35 tested, the 8 setups of section 34 and the 14 setplays of section 36;
    see "Combo routes". [S]
23. **Pressure.** f.C and 3B at range, the sigils high and low at a distance, gardens where they'll walk, the owl's Blight
    then any poke, Moth Passage behind them, False Passage to bait, 6E pulses, Scarlet Dance's three-way mix-up. [S]
24. **Defence.** 6A, 2C, c.C, 236C and Scarlet Thorn against jumps; Feathered Retreat; Overdrive Scarlet Thorn and Briar
    Cathedral as reversals; the universal Shield, Faultless Defense, Burst. [S]
25. **Advanced techniques** (move list → Techniques): Blight, lantern moths, Moth Passage, sigils, charge, fast fall. [S]
26. **Animation.** Their own poses: the upright stance with the parasol, the cast, the low sweep, the rising crescent,
    the diagonal, the wing, the downward crescent, the spin, the gestures (raise, point, plant, beckon), the vanish and
    the glide, the kneel for Briar Cathedral, the hat brim lowered. [S] described; [A] drawn.
27. **Visual effects.** Crimson crescents, lanterns, moths that glow and flicker near their end, feathers and petals,
    crimson roots and claws through sigils, briars, the Blight's crimson-violet sparks and its burst, Twilight's moth wings
    of light, the crimson moon. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [S] the start-ups the spec gives; [P] the rest.
30. **Balance.** Health 100 % [S]; damage as the spec's ranges where it gives them; nothing has been tuned. [S] the
    targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 43 (see "Validation"). [S]
32. **Input compatibility.** Spec section 44: see "Input". [S]
33. **Implementation.** Data in `js/elegy.js`, presentation and systems in `js/game.js`, `js/anim.js`, `js/gear.js`,
    `js/beasts.js`; checks in `tests/browser/night/`, `tests/unit/validate-elegy.mjs`, `tests/unit/fdtable-elegy.mjs`. [S]

## Resources (specification sections 13-14)

- **Blight** (Stain State) [S]: 360 frames (Overdrive Silent Wing 480 [S]; × 1.25 in Eternal Twilight [P]). Put on by
  an owl's hit or block, Moth Waltz's last hit, Garden of Eternal Rest's last flower. Shield, invulnerability and armour
  stop it. Elegy's next eligible hit or block (any damaging move; not a throw, a move that applies it, the burst itself, an
  assist's) sets it off: the Blight Burst hits them where they are 8 (light), 10 (medium, special) or 12 (heavy) frames
  later [S], a mid of 32 [P] with combo scaling, hitstun decay and guard like any hit. One burst a use of a move; it never
  sets itself off; a throw keeps it. On hit it lifts them and Elegy may dash or jump out of what they are doing.
  Training logs each event (applied, refreshed, triggered, consumed, expired, resolved) [S].
- **Lantern moths** (familiar anchors) [S]: where a Night Lantern ends (its travel run out, a hit, a block, the floor, a
  wall; not a clash, a creature, a decoy or a reflect). One at a time (two in Eternal Twilight; a new one replaces the
  oldest), 420 frames [S] (600 from an Overdrive lantern [P]). They hover, never hit, are never hit, and are not
  projectiles. A moth higher than 1.6 m puts Elegy in the air when they step to it [P].
- **Tension**: the universal gauge. Overdrive 25, supers 50, the ultimate 100. [S]

## Input (specification section 44)

The game's universal parser (`js/input.js`). Priorities follow the spec: supers and the ultimate (236236, 632146,
214214) before specials; 41236 before 236 and 214; 623 before 236; 421 before 214; the double-downs (22A/B/C, 22E)
before the crouching normals; 6E / 4E (`prio: 60`) before the Dust; the universal chords. Points:

- **214[A] / 214[B]**: tap or hold, read at start-up frame 8 (`tapHold`) [S] "hold", [P] the frame.
- **236[A/B/C]**: the charge counts after the start-up; levels at 20 and 40 frames held [S].
- **6E and 4E with no moth** are used up ("No moth"), never read as a Dust [A].
- **41236C** came out as 236C: fixed in the parser for every fighter (a motion's steps may be up to 10 frames apart,
  counted from one leaving to the next: `STEP`) [A].
- **22X inside a combo string**: 2A > 2B > 2E isn't read as 22E (a down held for a normal doesn't start a 22) [A].

## Projectile rule (owner, every fighter)

Elegy's projectiles go through the engine-wide rule (one out at a time, "Still out" when refused): Night Lantern (and
Overdrive), Silent Wing's owl (the Overdrive pair is one volley), the sigils, Moth's Pulse and Midnight Bloom (impacts at
the moth), a Garden of Thorns **while it grows** (`field`: the waiting thorns don't count), Crimson Funeral and Eternal
Funeral, Moth Waltz, Garden of Eternal Rest while it rains, and Requiem's crescent. Not projectiles: the moths (they never
hit), the Blight Burst (a status, not something sent), Scarlet Thorn and Briar Cathedral (Elegy's own body).

What changed against the spec (tell the owner): its setplays 06 ("charged Grave Reaper > Unholy Diver") and 10 (a garden,
then a lantern, then the owl) put two or three projectiles out at once; here each waits for the one before to resolve.
Setplay 10's lantern is refused ("Still out") while the garden grows and comes out once the thorns are up. A grown garden
that waits is the same open question as Ruckus's waiting toads: they don't count while they wait.

## Intro and victories (specification section 40)

Adapted: the owl for the raven, the moths for the familiars. **Intro**: lantern moths drift over an empty stage; a
crimson rose grows out of the floor in a circle of light; Elegy comes together out of black feathers, takes the hat out
of the air and puts it on; the owl lands on their shoulder; "Ah. There it is." / "Good evening."; a crescent from the
parasol; stance. **Victories** (one at random): *tea* (a moth beside them is offered a little something: "For you. Don't
tell the owl."); *the owl* on their hand, stroked, gone in motes, the hat settled, they turn away ("There, there.");
*roses*, the two moths bring them a bouquet ("Thank you for a most interesting evening."); *the bench*, an iron garden
bench with a book while the moths settle beside them. **By the ultimate** (Requiem): the moon stays up over the roses, the
owl lands on their shoulder and they walk slowly away through the garden as feathers drift down. [S] described; [A] drawn.

## Frame data

From the data (`node tests/unit/fdtable-elegy.mjs`). Shots, creatures, impacts and moves that only move show "—" where
it depends on where the shot meets them.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Courteous Touch | `5A` | 5 | 2 | 9 | -1 | +2 | 22 | mid |  |
| Elegant Kick | `5B` | 7 | 3 | 13 | -4 | +2 | 36 | mid |  |
| Crimson Ascension | `c.5C` | 8 | 5 | 17 | +1 | — | 56 | mid | carried by its crescent or thorns (area) |
| Reaper’s Reach | `f.5C` | 12 | 4 | 24 | -11 | -8 | 54 | mid | carried by its crescent or thorns (area) |
| Crimson Harvest | `4C` | 18 | 5 | 28 | -14 | -2 | 82 | mid | carried by its crescent or thorns (area) |
| Blood Moon | `5E` | 22 | 4 | 24 | -11 | -8 | 58 | high | hold E: charged at 24f; carried by its crescent or thorns (area) |
| Lowered Touch | `2A` | 5 | 2 | 9 | -1 | +2 | 20 | mid |  |
| Low Courtesy | `2B` | 6 | 3 | 11 | -2 | +1 | 28 | low |  |
| Low Crimson Crescent | `3B` | 10 | 4 | 18 | -10 | +1 | 40 | low | carried by its crescent or thorns (area) |
| Grave Ascension | `2C` | 10 | 5 | 24 | -12 | — | 58 | mid | carried by its crescent or thorns (area) |
| Final Rest | `2E` | 12 | 4 | 22 | -9 | — | 52 | low | carried by its crescent or thorns (area) |
| Rebuking Wing | `6A` | 9 | 4 | 18 | -8 | — | 40 | mid | upper inv f4-13; carried by its crescent or thorns (area) |
| Elegant Advance | `6B` | 13 | 3 | 16 | -7 | -4 | 38 | mid | low inv f4-12 |
| Reaper’s Procession | `6C` | 16 | 5 | 26 | -12 | — | 72 | mid | carried by its crescent or thorns (area) |
| Graceful Retreat | `4B` | 9 | 3 | 14 | -5 | -2 | 32 | mid |  |
| Crimson Uprising | `3C` | 13 | 5 | 22 | -10 | — | 54 | mid | carried by its crescent or thorns (area) |
| Moth’s Pulse | `6E` | 10 | 2 | 16 | — | — | 36 | mid | at the moth (costs it 90f); not again for 90f; Twilight: start-up 6 |
| Moth Recall | `4E` | 8 | 2 | 12 | — | — | — | — |  |
| Airborne Touch | `j.A` | 5 | 3 | 9 | -2 | +1 | 21 | mid |  |
| Floating Kick | `j.B` | 7 | 4 | 12 | -4 | -1 | 32 | mid |  |
| Midnight Crescent | `j.C` | 9 | 5 | 14 | -2 | +1 | 48 | mid | carried by its crescent or thorns (area) |
| Falling Reaper | `j.2C` | 11 | 5 | 14 | +4 | +1 | 56 | mid | carried by its crescent or thorns (area) |
| Spiral of Thorns | `j.E` | 10 | 12 | 16 | -11 | — | 4×18 | mid | 4 hits; once a jump; carried by its crescent or thorns (area) |
| Scarlet Horizon | `j.6C` | 11 | 4 | 15 | -2 | — | 52 | mid | carried by its crescent or thorns (area) |
| An Elegant Farewell | `B+C` / `6B+C` | 2 | 2 | 24 | — | — | 75 | throw |  |
| A Change of Perspective | `4B+C` | 2 | 2 | 24 | — | — | 75 | throw |  |
| Fallen Angel | `j.B+C` / `j.6B+C` / `j.4B+C` | 2 | 2 | 20 | — | — | 72 | throw |  |
| Night Lantern | `236A` | 13 | 2 | 20 | — | — | 46 | mid | leaves a moth; shot; hold A: Lantern II at 20f, Lantern III at 40f; Twilight: recovery 14 |
| Night Lantern (rising) | `236B` | 14 | 2 | 22 | — | — | 48 | mid | leaves a moth; shot; hold B: Lantern II at 20f, Lantern III at 40f; Twilight: recovery 16 |
| Night Lantern (ascending) | `236C` | 16 | 2 | 26 | — | — | 56 | mid | leaves a moth; shot; hold C: Lantern II at 20f, Lantern III at 40f; Twilight: recovery 19 |
| Night Lantern (downward) | `j.236A` | 12 | 2 | 14 | — | — | 44 | mid | leaves a moth; shot; hold A: Lantern II at 20f; once a jump |
| Night Lantern (air) | `j.236B` | 12 | 2 | 14 | — | — | 46 | mid | leaves a moth; shot; hold B: Lantern II at 20f; once a jump |
| Night Lantern (long) | `j.236C` | 14 | 2 | 16 | — | — | 52 | mid | leaves a moth; shot; hold C: Lantern II at 20f; once a jump |
| Silent Wing | `214A` | 16 | 2 | 20 | — | — | 42 | mid | an owl (to the moth, or straight); held at f8: Straight |
| Silent Wing (air) | `j.214A` | 14 | 2 | 16 | — | — | 42 | mid | an owl (to the moth, or straight); held at f8: Straight; once a jump |
| Moth Passage | `214B` | 14 | 10 | 18 | — | — | — | — | to the moth (or a feint); held at f8: False Passage; Twilight: recovery 12 |
| Moth Passage (air) | `j.214B` | 12 | 10 | 16 | — | — | — | — | to the moth (or a feint); held at f8: False Passage; once a jump; Twilight: recovery 11 |
| Root Sigil | `214C` | 14 | 2 | 24 | — | — | 52 | low | where they stood |
| Crown Sigil | `214E` | 18 | 2 | 26 | — | — | 58 | high | where they stood |
| Scarlet Thorn | `623A` | 6 | 4 | 20 | -10 | — | 50 | mid | upper inv f1-8; carried by its crescent or thorns (area) |
| Scarlet Thorn (tall) | `623B` | 9 | 5 | 24 | -12 | — | 58 | mid | upper inv f1-10; carried by its crescent or thorns (area) |
| Scarlet Thorn (thicket) | `623C` | 12 | 9 | 30 | -22 | — | 3×32 | mid | 3 hits; carried by its crescent or thorns (area) |
| Garden of Thorns (near) | `22A` | 12 | 2 | 16 | — | — | 46 | mid | a garden at 1.2 m (thorns after 40f) |
| Garden of Thorns | `22B` | 13 | 2 | 17 | — | — | 46 | mid | a garden at 2.6 m (thorns after 40f) |
| Garden of Thorns (far) | `22C` | 15 | 2 | 19 | — | — | 46 | mid | a garden at 4.2 m (thorns after 40f) |
| Feathered Retreat | `421A` | 3 | 12 | 14 | — | — | — | — | upper inv f1-12 |
| Scarlet Dance | `421B` | 5 | 14 | 16 | — | — | — | — |  |
| Ribbon | `A` | 6 | 3 | 16 | -5 | -2 | 40 | mid | follow-up; carried by its crescent or thorns (area) |
| Low Step | `B` | 8 | 3 | 18 | -4 | -1 | 42 | low | follow-up |
| Curtain Fall | `C` | 16 | 4 | 22 | -9 | — | 62 | high | follow-up; carried by its crescent or thorns (area) |
| Crimson Funeral | `41236C` | 22 | 4 | 32 | — | — | 96 | mid | shot |
| Midnight Bloom | `22E` | 10 | 2 | 14 | — | — | 58 | mid | at the moth (uses it) |
| Overdrive Night Lantern | `236A+C` | 10 | 2 | 20 | — | — | 3×34 | mid | 3 hits; 25 Tension; leaves an Overdrive moth; shot; no Tension: Night Lantern |
| Overdrive Night Lantern (air) | `j.236A+C` | 10 | 2 | 14 | — | — | 3×34 | mid | 3 hits; 25 Tension; leaves an Overdrive moth; shot; once a jump; no Tension: Night Lantern (air) |
| Overdrive Silent Wing | `214A+C` | 13 | 2 | 20 | — | — | 40 | mid | 25 Tension; two owls (straight, then to the moth); no Tension: Silent Wing |
| Overdrive Passage | `214B+E` | 6 | 8 | 10 | — | — | — | — | invulnerable f1-13; 25 Tension; to the moth (or a feint); no Tension: Moth Passage |
| Overdrive Sigil | `214C+E` | 14 | 2 | 26 | — | — | 4×30 | mid | 4 hits; 25 Tension; where they stood; no Tension: Root Sigil |
| Overdrive Scarlet Thorn | `623A+C` | 8 | 12 | 34 | -29 | — | 5×34 | mid | 5 hits; invulnerable f1-10; 25 Tension; no Tension: Scarlet Thorn; carried by its crescent or thorns (area) |
| Overdrive Garden | `22A+C` | 12 | 2 | 16 | — | — | 40 | mid | 25 Tension; gardens at 1.2, 2.6, 4 m (thorns after 34f); no Tension: Garden of Thorns |
| Overdrive Dance | `421A+C` | 3 | 12 | 12 | — | — | — | — | proj inv f1-16; 25 Tension; no Tension: Scarlet Dance |
| Eternal Funeral | `41236A+C` | 16 | 4 | 30 | — | — | 3×40 | mid | 3 hits; 25 Tension; shot; no Tension: Crimson Funeral |
| Moth Waltz | `236236A` | 10 | 2 | 26 | — | — | 8×32 | mid | 50 Tension; Moth Waltz |
| Briar Cathedral | `632146C` | 8 | 24 | 40 | — | — | 6×55 | mid | 6 hits; invulnerable f1-12; 50 Tension; carried by its crescent or thorns (area) |
| Eternal Twilight | `214214A` | 10 | 2 | 14 | — | — | — | — | 50 Tension; 480f install |
| Garden of Eternal Rest | `236236C` | 10 | 2 | 22 | — | — | 34 | mid | 50 Tension; 6 flowers |
| Requiem of the Crimson Moon | `214214C` | 18 | 10 | 42 | — | scene | 20 | mid | 100 Tension; never triggers the Blight; 7 m beam; cinematic |
| Blight Burst | — | 1 | 1 | 1 | +17 | — | 32 | mid | never triggers the Blight |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of `js/elegy.js`
and of game.js's "the night gardener" section.

- **A status with a scheduled hit** (`blight`, `blightApply`, `blightLast`, `blight: false`, `blightScene`): applied,
  refreshed, triggered, consumed, expired and resolved as separate events (`D.blEv`, the training log); the burst is a
  sub-move resolved like any hit; `blPop`, a move's own launch for the burst it sets off.
- **Anchor entities** (`anchors`, a shot's `anchor`, beasts `path: 'anchor'`): left where a shot ends, replaced oldest
  first, a second in an install, expiring with a flicker.
- **An owl that flies to an anchor** (`path: 'owl'`, `owlStraight`, `pair`), reserving it and using it up.
- **Teleports** (`type: 'tele'`): to an anchor or a feint, into the air under a high one (one a jump; air actions kept),
  near / far selection in an install.
- **Tap or hold** (`tapHold`): a move's version chosen at a start-up frame.
- **Impacts at a place** (`at: 'anchor'`, `at: 'sigil'`, `anchorUse`), with their own looks (`impFx`).
- **Fields** (`field`, `grp`): a creature that is a projectile only while it grows; one of a group at a time.
- **An install's move versions** (`twi`, form kind 'twilight', `anchors`, `anchorK`, `blightK`).
- **A scene that clears the caster's creatures** (`sceneClear: 'ents'`).
- **Every fighter**:
  - `chainIn`: the normals a command normal may be chained from (the spec's limited access).
  - `rcFloat`: gravity × through a move's recovery in the air (Moth Passage arriving in the air, 0.2 [P]).
  - `onWall` and `onAir` on shots; `onWall` can clear a launch so the wall bounce wins.
  - The parser's `STEP` (a motion's steps up to 10 frames apart): 41236 is no longer read as 236.
  - A new round clears whatever the last one still had on the stage (props, creatures, shots, traps): see Ruckus's
    toad in `ruckus.md`.

## Contact (owner rule: every hit, grab and throw visibly touches)

Most of Elegy's strikes are crescents, thorns, roots or claws drawn where they hit: area hits, the drawn shape is the
hitbox. The limb strikes:

- **Checked** (`tests/browser/contact.js elegy testbed2`): worst shown gap 0.015 m, nothing flagged.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| j.A | 0.23 | -0.122 (overlap) |
| j.B | 0.16 | 0.010 |
| 4B | 0.08 | -0.161 (overlap) |
| 2B | 0.06 | 0.010 |
| 5A, 5B, 6B, 2A | 0.01 | 0.009, 0.015, 0.008, -0.034 |

- **Throws** (`tests/browser/grabshot.js`): An Elegant Farewell holds them with both palms 0.19-0.25 m from the grip, A
  Change of Perspective 0.20-0.24 m, Fallen Angel 0.18-0.25 m all the way down.
- **Creatures**: the owl and the waltzing moths strike with their own bodies; the moths that mark places never hit.

## Gait (owner rule: movement looks like the speed)

`gait: 'glide', step: 0.78`: upright and unhurried, long steps, little bob, the parasol held still; the run is a gliding
lean with the parasol up. Measured (`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.11 m/s | 4.0 a second (about 0.78 m a step) | an upright long stride |
| Walk back | 2.58 m/s | 3.3 a second (about 0.78 m a step) | the same stride, backing off |
| Run (66) | 5.59 m/s average (6.65 top) | 4.5 a second (about 1.25 m a step) | a gliding run, the parasol up |

## Combo routes (specification sections 32-36)

Tested in `tests/browser/night/combo.js` and `combo2.js` (routes), `setup.js` (section 34's setups) and `setplay.js`
(section 36's setplays): a driver presses each part as a player would. Every route connects in full as one combo. "Hits"
is the combo counter at the end; damage is what they had lost when the check ended.

| Route | Result |
|---|---|
| Light confirm: 5A > 5A > 5B > 236A | 4 hits, 119 |
| Low confirm: 2A > 2B > 2E | 3 hits, 100, a knockdown |
| Knockdown setup: 2B > 2E > 236A | 2 hits, 80; the lantern's moth over them |
| Medium confirm: 5B > 3B > 4C > 236A | 4 hits, 201 |
| Close confirm: c.C > 3B > 4C > 236A | 4 hits, 209 |
| Launcher: 5A > 5B > c.C > 2C | 4 hits, 168 |
| Aerial: 2C > jc > j.A > j.B > j.C > air throw | 5 hits, 218 |
| Extended aerial: c.C > 2C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.E | 11 hits, 293 |
| Jump-in: j.2C > c.C > 3B > 4C > 236A | 5 hits, 257 |
| Anti-air: CH 6A > 236C > jump > j.B > j.C | 4 hits, 177 |
| Heavy counter hit: CH 6C > wall bounce > dash > c.C > 2C > jc > j.B > j.C | 6 hits, 263 |
| Blight 01: f.C > burst > dash > c.C > 2C > jc > j.B > j.C | 6 hits, 249 |
| Blight 02: 3B > burst > 5B > c.C > 4C > 236A | 5 hits, 231 |
| Blight 03: 5A > burst > c.C > 2C > jc > j.B > j.C > air throw | 7 hits, 282 |
| Blight 04: CH 4C > burst > 6C > wall bounce > 623A | 5 hits, 244 |
| Blight 05: Crown Sigil > burst > dash > 5B > c.C > 2C | 5 hits, 228 |
| Blight 06: Root Sigil > burst > 236C | 3 hits, 140 |
| Blight 07: 236A > burst > dash > f.C > 236A+C | 6 hits, 228 |
| Blight 08: c.C > burst > 4C > 236C | 4 hits, 222 |
| Blight 08 (corner): c.C > burst > 4C > 236C > wall bounce > 5B > 2C > jc > j.C > j.E | 12 hits, 364 |
| Blight 09: f.C > burst > 6C > RRC > dash > c.C > 2C | 5 hits, 240 |
| Blight 10: c.C > burst > 4C > Briar Cathedral | 9 hits, 476 |
| EX lantern: 5B > c.C > 4C > 236A+C > dash > 2C > jc > j.A > j.C | 9 hits, 354 |
| EX Blight: f.C > burst > 41236A+C > wall bounce > 623B | 7 hits, 254 |
| EX anti-air: CH 6A > 623A+C > RRC > jump > air dash > j.B > j.C > air throw | 6 hits, 215 |
| Moth Waltz: c.C > 3B > 4C > 236236A > the moths carry them > 236A > burst | 13 hits, 410 |
| Briar Cathedral: j.2C > c.C > 2C > 632146C | 9 hits, 476 |
| Ultimate: CH 4C > burst > 6C > wall bounce > 214214C | 6 hits, 244 and the scene |

Setups (section 34), each checked to do what the spec says:

| Setup | Result |
|---|---|
| 01: 2B > 2E > 236A (a moth beyond them) > 214A | the owl flies to the moth through them: Blighted |
| 02: 236C (a high moth) > 214B > j.2C > c.C > 2C | Elegy appears in the air under it; 3 hits, 170 |
| 03: charged 236[A] > 214A > False Passage > f.C | Lantern II, Blighted, the feint keeps Elegy in place, f.C sets the burst off |
| 04: a throw > 236A (a moth behind them) > 214B > 2B or a throw | Elegy appears behind them: the low or the throw from the other side |
| 05: 236B (a moth at head height) > 214A > dash > 5B | Blighted, 5B sets it off |
| 06: 236A > 22A (a garden under them) > 6E as the thorns lift them > the burst > 236A | the garden, the pulse, the burst and the lantern in one combo |
| 07: 236236A (blocked) > walk in > c.C > 3B > the burst > 4C | Blighted on block; c.C as they recover, the burst, 4C |

Setplays (section 36): 01 the classic loop (the burst on block, a gap to get out); 02 high and low (Crown Sigil hits a
low guard; Root Sigil blocked low, the burst on block); 03 a throw, a moth behind them, c.C from behind; 04 False
Passage keeps the moth; 05 a high moth, an empty landing, 2B; 06 a throw, Lantern II, the owl, run in behind it, 5B; 07 a
delayed 4C catches them dashing in; 08 a reset on hit into a throw or c.C; 09 a throw keeps the Blight; 10 a corner throw,
a garden, the lantern once the thorns are up, the owl, 2B; 11 the moth at them, 22E, dash, 2C; 12 Eternal Twilight, two
moths, 214B + back to the nearer, the owl to the other. All 14 pass.

What made them connect (each [P] and commented in the data): c.C lifts them (0.4, 4); 3B's hitstun 22; 4C launches a
rival in the air (onAir); Crown Sigil's burst and Root Sigil's (`blPop`) throw them high enough for the next hit; 236C
launches a rival in the air and, in a combo near a wall, bounces them off it; the Overdrive lanterns and Moth Waltz hold
a rival in the air at about their height (`onAir.float` 1.2) and the waltz's last hit pops them up close (1.5, 7.5); Moth
Passage drifts down through its air recovery (`rcFloat` 0.2) so j.2C reaches; the waltz's moths stick to them (0.3).

## Validation (combat-spec section 12 and specification section 48)

`tests/browser/night/` (141 checks, all pass; `MORE="smoke sys sys2 sys3 combo combo2 setup setplay ui mirror"`, mirror
last) and `tests/unit/validate-elegy.mjs` (69 moves, no errors, no warnings). Section 48, item by item:

- Every standing, crouching, command and aerial normal, every throw: smoke and frame-data checks; the contact audit.
- Every Night Lantern trajectory, charged and airborne: sys (angles, levels at 20 and 40, Lantern III goes at 40).
- Moth placement matches where the lantern ends (travel, hit, block, floor, wall; none on a clash or a reflect);
  replacement (oldest first), expiry (420 frames, the flicker), recall (4E; not one an owl flies to), Moth's Pulse (the
  newest, 90 frames of its life, a 90-frame wait), Midnight Bloom uses the right moth up.
- Silent Wing flies to the newest moth; held, straight; the Blight on hit and on block; the Overdrive's two owls.
- Moth Passage to the right moth; False Passage keeps Elegy's place; from the air, once a jump, air actions kept.
- Root Sigil is blocked crouching, Crown Sigil standing.
- The Blight: applied on eligible hits and blocks, expires, refreshes, is consumed exactly once, the burst at the right
  frame (8 / 10 / 12), never sets itself off, one burst for a multi-hit move, combo scaling on it.
- Every Overdrive spends 25 Tension (and does its plain version without it).
- Moth Waltz, Briar Cathedral, Eternal Twilight (two moths, the near / far choice, it ends), Garden of Eternal Rest (it
  ends), the ultimate and its Blighted version.
- Roman Cancel doesn't make two moths; Reverse Beat's limits (4C and 6C only from the named normals).
- Shield against the owl and the burst; Burst against a scheduled Blight Burst; both facings; a new round clears all
  of it; a reflected lantern leaves no moth; mirror matches keep each Elegy's moths, owls and Blight their own.
- No infinite: the Blight is one burst a use; each owl once; the sigils and impacts are projectiles under the rule;
  hitstun decay and combo scaling as for everyone.
- The command list: the move list is generated from the data and matches spec section 43.
- Against every other fighter: CPU matches (`sim.js`) with no page errors.

## Proposed values (untuned [P])

Every value not marked [S] above is a starting value: the frames beyond the spec's start-ups, damage inside the spec's
ranges, the lanterns' angles and travel, the owl's speed and range, the sigils' range (1.2-6.5 m) and timing, the high
moth's height (1.6 m) and the air passage's body offset (1.1 m), the Overdrive moth's 600 frames, Twilight's factors
(1.5 and 1.25), the burst's 32 damage, `blPop`, `rcFloat` 0.2, the waltz's float and stick, c.C's lift, 3B's hitstun, 4C's
and 236C's air launches.

## Owner notes

- A blocked Moth Waltz can crush a full guard: each blocked hit of a super costs 40 guard (engine-wide, the spec's
  universal rule), and its eight hits reach zero on the third. Left as it is (a balance question for the group).
- Setplay 07 ("delayed Crimson Harvest") is read as 4C held back after a blocked f.C, catching a rival who dashes in.
- The projectile rule makes setplays 06 and 10 sequential (above).

## Not done, or done differently

- The spec's projectiles that overlap (a garden, a lantern and an owl at once) are sequential under the owner's rule.
- Voice lines are text pop-ups, as for every fighter (no recorded audio).
