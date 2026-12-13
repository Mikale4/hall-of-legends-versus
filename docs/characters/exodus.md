# Exodus: the Patient Revolution

The owner's seventh fighter, from the VIOLET_SOVEREIGN specification (`spec-violet_sovereign.txt`). In code the key is
`exodus`, data in `js/exodus.js` (its new data keys are documented at the top of that file), his two bodies in
`js/gear.js` (`exodus`, `exodusC`), poses in `js/anim.js`, and the two forms, the Colossus gauge, the armour, the
transformation and its cancel, Perpetual Dominion, the held volleys, the Sanctum Wall, the gravity fields, Requiem and
its finisher, the scenes, HUD, training readout, CPU, intro and victories in `js/game.js` ("the dual-form stance
fighter").

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Overwatch's Ramattra: the mechanical monk turned revolutionary with two forms (Omnic and
Nemesis), Void Accelerator (a stream of projectiles), Void Barrier, Ravenous Vortex (a sphere that falls and pulls
people down), Pummel (giant punches that go through barriers), Block, Annihilation (an aura that extends while
someone is in it), the head cables and the staff. The gameplay is kept. The identity is changed:

- **Name: Exodus**, "The Patient Revolution". Built to sing in a cathedral that no longer exists, he spent a century
  listening to his people being told to wait. He stopped waiting. He still prefers to talk first. (The spec's calm,
  philosophical, authoritative manner is kept.)
- **Look, the Cantor** (his own body, about 193 cm): graphite plating, a pale face plate with narrow violet eye slits,
  a long segmented jaw and three lit dots on the brow. Behind the head is a fan of segmented **prayer fins** and a
  floating **ring of violet light**, in place of the spec's cable dreadlocks. A royal-purple **kasaya** hangs over the
  left shoulder with a gold edge, with a sash and front and back robe panels. Pale forearm and shin plates, black
  joints, gold rings. He carries a **khakkhara** (a monk's ringed staff), not an ornate focus: a graphite shaft banded
  in gold, and a gold loop with floating rings round a violet core.
- **Look, the Colossus** (about 250 cm, scale 1.24 against 1.03): the same monk risen. Two enormous arms of black and
  pale temple plating unfold from a **reliquary** shrine on his back, with gold knuckle rings and violet seams. A
  massive chest plate holds a violet heart. His own small arms stay folded in prayer at the chest, and the khakkhara
  floats across his back. The spec's palette is kept: graphite, pale silver, royal purple, black, gold, violet.
- **Renamed** (the names that echo Ramattra's kit; the rest are the spec's own and kept):

| Spec | Ours |
|---|---|
| Omnic Form / Nemesis Form | Cantor / Colossus |
| Nemesis Gauge | the Colossus gauge |
| Void Energy Stocks | Rosary beads |
| Void Accelerator (Short / Medium / Heavy / Sustained) | Rosary Volley (3 / 5 / 7 beads; held) |
| Void Barrier (Near / Medium / Far) | Sanctum Wall (near / — / far) |
| Ravenous Vortex (Near / Medium / Far) | Sinking Mandala (near / — / far) |
| Pummel, the Pummel chain, Alternate / Advancing / Devastating Pummel, Aerial Pummel, Unrelenting Pummel | Smite, the Smite chain, Smite / Advancing Smite / Devastating Smite, Aerial Smite, Unrelenting Smite |
| Block, Defensive Advance | Brace, Advance |
| Nemesis Uppercut, Nemesis Ascension | Colossus Uppercut, Colossus Ascension |
| Nemesis Unbound | Colossus Unbound |
| Annihilation | Requiem |
| head cables, ceremonial focus | prayer fins and halo, khakkhara |

Kept: every normal's name (Mechanical Jab, Disciplined Kick, Ascending Wisdom, Iron Rebuke, Unrelenting Fury, Break
Their Will, Crushing Authority and the rest), Void Pulse, Judgment, Void Ascension, Gravitational Displacement and
Advance, Void Compression, Void Tempest, Absolute Barrier, Gravitational Collapse, Void Eruption, Phase Transition,
Event Horizon, The Infinite Void, Perpetual Dominion, Advancing Tyrant, Shattering Descent, Suffering Grasp, Absolute
Defense, Retaliation, Tyrant's March, Absolute Grasp, End of All Suffering.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above: 193 cm, then 250 cm (the Colossus body is 1.32 times as tall and 1.45 times as
   wide in the engine). [S] the heights and build; [A] the look is original.
2. **Personality.** Calm, measured, philosophical about suffering and patience; never shouts; the Colossus is anger
   held in check. [S]
3. **Archetype.** Dual-form stance fighter, then defensive zoner, then transforming juggernaut. [S]
4. **Gameplay identity.** As the Cantor: control the stage with beads, a wall that stops shots and gravity fields,
   and build the gauge. Then become the Colossus: walk through their offence behind giant fists, Smite through walls,
   brace, grab, and convert into heavy damage before the gauge runs out. Then go back and set up again (spec section
   56's loop). [S]
5. **Strengths and weaknesses.** On the select screen and move list. [S]
6. **Movement.** Spec section 7, against the game's standard (walk 3.3, back 2.6, run 7) [S]; the standard itself
   is [P]:
   - health 1100 (110 %), shared by both forms [S];
   - **Cantor**: walk 3.135 m/s (95 %), back 2.34 m/s (90 %), run 6.65 m/s (95 %), backdash ×0.9 (90 %) [S]; a double
     jump, an air dash both ways, a super jump [S]; gravity 24 (the standard) [P];
   - **Colossus**: walk 3.465 m/s (105 %), back 1.95 m/s (75 %), no double jump, no air dash, a super jump [S]; run
     6.3 m/s, backdash ×0.8, jump 9.0 against 9.6, gravity 26, 5 pre-jump frames [P] (the spec gives no number,
     only "heavy");
   - changing form in the air keeps the right number of air actions (no double jump left in the Colossus).
7. **Standing normals.** Cantor: 5A Mechanical Jab (rapid), 5B Disciplined Kick, c.C Ascending Wisdom (lifts them,
   plus on block, jump-cancels on hit), f.C Distant Authority (long), 5E Void Pulse (one bead), 6E Judgment (his Dust,
   an overhead; held: Charged Judgment launches). Colossus: 5A Iron Rebuke, 5B Oppressive Step, c.C Unrelenting Fury
   (launches, plus on block), f.C Extended Wrath (2.2 m), 5E Smite, 6E Heavy Judgment (a counter hit bounces; held:
   Absolute Judgment). [S]
8. **Crouching normals.** Cantor: 2A, 2B Low Decree (low), 2C Ascending Void (the launcher, an anti-air), 2E Fallen
   Kingdom (a hard knockdown; cancels into the wall and the Mandala), 3B Advancing Discipline (a sliding low under
   highs). Colossus: 2A, 2B Crushing Low, 2C Uprising, 2E Eradication, 3B Advancing Crush. [S]
9. **Jumping normals.** Cantor: j.A, j.B, j.C Descending Authority, j.2C Falling Decree (an overhead, a ground
   bounce, once a jump), j.6C Aerial Rejection (a wall bounce), j.E Airborne Void Pulse (down at an angle, twice a
   jump). Colossus: j.A, j.B Flying Mass, j.C Descending Tyrant, j.2C Violet Cataclysm, j.6C Aerial Domination,
   j.E Aerial Smite (once a jump). [S]
10. **Command normals.** Cantor: 6A Skyward Rejection (anti-air, upper body invulnerable 4-14), 6B Pilgrim's Step,
    6C Sovereign's Reach, 4B Measured Retreat (steps back), 4C Final Decree (slow; a counter hit wall-bounces), 3C
    Gravitational Rise (launches). Colossus: 6A Skyward Wrath (upper body 4-15), 6B Dominating Advance (one hit of
    armour), 6C Break Their Will (a wall bounce), 4B Retaliating Force (cancels into Brace), 4C Crushing Authority
    (crushes the guard, one hit of armour in its start-up; a counter hit crumples), 3C Ground of Suffering (a ground
    bounce). [S] the moves; [P] the frames.
11. **Proximity normals.** c.C and f.C in both forms (close inside 1.25 m plus the bodies' width difference). [S]
12. **Ground throws.** Cantor: B+C (6B+C) Expulsion, 4B+C Reversal of Order (0.95 m, "average" [S]). Colossus:
    Subjugation and Rejection, 1.15 m ("above average": [S] the direction, [P] the value), harder. [S]
13. **Air throws.** j.B+C (j.6B+C, j.4B+C): Gravitational Fall (Cantor), Forced Descent (Colossus), down into the
    floor. They grab a rival in hitstun, so they end air combos (spec sections 36-37). [S]
14. **Specials.**
    - Cantor: Rosary Volley 236A / B / C (3, 5, 7 beads; held, a bead every 6 frames until let go or the beads run
      out, up to eight more); Sanctum Wall 214A / B / C (near, mid, far); Sinking Mandala 22A / B / C; Void Ascension
      623A / B / C (623C hits three times); Gravitational Displacement 421A (shots pass through him, then a slide
      back); Gravitational Advance 421B (a glide through a close rival); Void Compression 41236C (six beads, a big slow
      sphere, a wall bounce). [S]
    - Colossus: the Smite chain E, E, E, E (right, left, advancing, finisher; the first two cancel into specials);
      Smite 236A; Advancing Smite 236B (two hits, carries; into 236C); Devastating Smite 236C (held: Charged, more
      damage, reach and wall damage; crushes the guard on block); Brace 214D (held up to 2 s; Retaliation A after it
      took a hit; Advance 6B, a step in behind it, twice at most); Sinking Mandala 22A / B / C (closer, more hitstun, no gauge); Colossus
      Uppercut 623A / B / C; Advancing Tyrant 214B (one hit of armour, carries); Shattering Descent 214C (an
      overhead, a ground bounce); Suffering Grasp 632146B (a command grab with a scene). Every Smite goes through a
      Sanctum Wall or a decoy. [S]
    - Both: 22E, the Transformation (see "The two forms"). [S]
15. **EX specials** (25 Tension). Cantor: Void Tempest 236A+C (nine sturdy beads, no beads spent, high hitstun),
    Absolute Barrier 214A+C (250, 5 s, through the cooldown), Void Eruption 623A+C (invulnerable 1-9, four hits: his
    reversal), Phase Transition 421A+C (invulnerable through it, out the other side). Colossus: Unrelenting Smite
    236A+C (six hits that carry them, the last off the wall), Absolute Defense 214A+C (hits do 10 %), Colossus
    Ascension 623A+C (invulnerable 1-9, four hits), Tyrant's March 421A+C (two hits of armour), Absolute Grasp
    632146A+C (1.3 m, 270). Both: Gravitational Collapse 22A+C (a bigger, stronger, longer field). Without the
    Tension each does its plain version. [S]
16. **Supers** (50 Tension).
    - Event Horizon 236236A (Cantor): the world loses its colour; a giant sphere over where they stood draws them in
      (and holds them if they are in the air) and erupts six times; the last launches. A projectile under the rule.
    - The Infinite Void 214214A (Cantor): 8 s; beads back twice as fast, his shots twice as sturdy, the gauge fills
      half as fast again, the wall and the Mandala cool down faster; it ends when he becomes the Colossus. [S] the
      duration and the effects; [P] the rates.
    - Perpetual Dominion 214214B (both): from the Cantor, the gauge fills and he becomes the Colossus (with the armour
      he is owed); in the Colossus, 45 more gauge, half the drain for 5 s, Smite 20 % stronger; not again while it
      lasts. [S] the effects; [P] the 45, the 5 s and the 20 %.
    - Colossus Unbound 236236C (Colossus): if the fist lands, the scene (375); the gauge doesn't drain through it.
    - No Roman Cancel once a scene connects. [S]; [A] the scenes' look.
17. **Ultimate.** Requiem 214214C (full Tension, from either form). See "Requiem". Its finisher, End of All Suffering
    236236E, only in Requiem. [S]
18. **Unique mechanics.** Two complete forms with a shared state, the Colossus gauge, the transformation armour, the
    transform cancel, the Rosary beads, the Sanctum Wall, the gravity fields, Brace, the Smite chain through walls,
    Requiem's proximity aura. [S]
19. **Character resources.** The Colossus gauge (a segmented violet gauge under his health, a mark where 22E opens,
    pulsing red under a fifth), the violet armour on the health bar, twelve violet bead pips, two lamps (Sanctum Wall,
    Sinking Mandala). [S]
20. **Armour and invulnerability.** The transformation armour is temporary health, not hit armour (a hit still puts
    him in hitstun) [S]. Hit armour: Colossus 6B (1 hit), 4C (1), Advancing Tyrant (1), Tyrant's March (2) [S] which
    moves, [P] the frames. Invulnerability: Cantor 6A and Void Ascension (upper body), Void Eruption (1-9), Phase
    Transition (strikes, throws and shots 1-12), Gravitational Displacement (shots 1-12), the Shield counters;
    Colossus 6A and Colossus Uppercut (upper body), Colossus Ascension (1-9). [S] which moves, [P] the frames.
21. **Cancel routes.** Spec section 34: Reverse Beat chains among the normals, special and super cancels. The
    Colossus's gatlings are listed per move (5A > 5B / 2B, 5B > c.C / f.C / 2C / 5A, c.C > 5B / 2C / 3C, 2A > 2B / 5B,
    2B > 2E / 2A / c.C). 4C and 6C in both forms have limited access. The transform cancel: Cantor c.C, f.C, 2C, 3C,
    6C (on hit), Void Ascension, Void Compression and Rosary Volley (on hit) into the Colossus; Colossus Smite 1 and
    2, 5B, c.C and 2E into the Cantor; once a combo; it still needs 40 gauge. [S]
22. **Combos.** All 30 routes of spec sections 36-39 tested in the engine; see "Combo routes". [S]
23. **Pressure.** Cantor: the wall in front, the Mandala under them, beads to make them act, 6E and j.2C overheads,
    3B under highs. Colossus: the Smite chain and its delays, Shattering Descent against crouching, Suffering Grasp
    against a guard or a Brace-wary rival, 4C against a guard, Requiem's frame traps. [S]
24. **Defence.** Cantor: 6A, 2C and Void Ascension against jumps, Void Eruption as a reversal, Displacement through
    shots, the wall. Colossus: Brace (hits from the front do 25 %, not throws, not from behind), Colossus Ascension,
    armour on transforming. Both: the universal Shield (separate from the wall and Brace), Faultless Defense, Burst.
    [S]
25. **Advanced techniques** (move list → Techniques): two forms, the Colossus gauge, the armour, the transform
    cancel, the Rosary beads, the Smite chain. [S]
26. **Animation.** His own poses in both bodies: the Cantor's staff stance and strikes, the palms-together volley,
    the wall and the cast, the drift; the Colossus's stance, every punch, the hammer down, the brace, the grip; the
    transformation both ways (the arms unfold from the reliquary, then fold away); the scenes; the intro and
    victories. The Cantor walks; the Colossus stomps. [S] described; [A] drawn.
27. **Visual effects.** Violet beads, the Sanctum Wall's panels (they crack as they wear), the Mandala sinking into
    the floor and turning, Event Horizon's grey world and sphere, the Smite's fist and its wave beyond it, the
    transformation burst and ring, the violet armour, Requiem's ring of particles and the tether to a rival inside,
    End of All Suffering's wave and geometric field. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [P] where the spec gives none.
30. **Balance.** Individual damage is built into the numbers (Cantor 95 %, Colossus 120 % of an average fighter's
    value); nothing multiplies them again (spec section 7). Nothing has been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data, each form's moves under its own heading and what both
    share; it matches spec sections 47-49 (see "Validation"). [S]
32. **Input compatibility.** Spec section 50: see "Input". [S]
33. **Implementation.** Data in `js/exodus.js`, presentation and systems in `js/game.js`, `js/anim.js`,
    `js/gear.js`; checks in `tests/browser/exo/`. [S]

## The two forms (specification sections 9-13, 27)

- **What they share**: health, Tension, Burst, the combo, his position and speed, the beads, the cooldowns and what he
  has placed (a wall or a field stays when he changes). **What each has**: its move table, its movement, its body's
  size and its look. [S]
- **The Colossus gauge** (0-100, starts at 50) [S]. In Cantor it fills: light hit 2, medium 4, heavy 6, special 5
  (once a use), a shot stopped by the wall 3, a Shield 8, the Mandala's first catch 8, and 3 a second on its own [S].
  22E needs 40 and costs 5 [S]; in the Colossus it drains 10 a second [S] and nothing fills it.
- **Manual return** (22E in the Colossus): back to the Cantor, the gauge kept, 60 frames before another change [S].
- **Forced return**: at zero the Colossus ends as soon as he is free ("Form spent"): never in the middle of a move, a
  hit reaction or a scene, and no new Colossus special starts meanwhile; 20 frames of recovery [S] the rules, [P] the
  20 frames.
- **The armour**: entering the Colossus gives 12 % of his health (132) as temporary health, spent before health,
  violet on the health bar, gone when the form ends [S]. It can't be farmed: changing straight back in gets only what
  was left; a full grant again only after 300 frames in the Cantor [S] or 30 new gauge ([S] "a designated amount", [P]
  the 30).
- **The transform cancel** (22E out of a move that allows it): the rival stays in hitstun while he changes; once a
  combo [S] (the once is [P]); it needs the gauge; a move marked "on hit" won't cancel on block.
- **Collision**: changing against a rival in the corner doesn't push them through the wall or overlap them [S].

## Resources and placed things (specification sections 19-20, 26)

- **Rosary beads** (`resource`): twelve, start full [S]; Void Pulse one, Rosary Volley 3 / 5 / 7, Void Compression six
  [S]; one back every 20 frames [S] after 30 without spending [P]; half as fast in the Colossus ("reduced": [S] the
  direction, [P] the half), where nothing spends them. Too few: "No beads", and the press is used up.
- **Sanctum Wall** (`type: 'bar'`): A 1.3 m, B 2.4 m, C 3.6 m in front of him [P]; the rival's shots stop at it and
  wear it down by their damage (150, 15 % of a fighter's health [S]); his own shots pass, and so do bodies, strikes and
  throws [S]. 3 s [S]; one at a time (a new one replaces it; changing form doesn't duplicate it) [S]; a 4 s cooldown
  from the commit [S]. Absolute Barrier: 250 and 5 s [P].
- **Sinking Mandala** (`type: 'field'`): Cantor 1.4 / 2.4 / 3.4 m, Colossus 1.0 / 1.8 / 2.6 m [P]. Inside it a walk
  covers 80 % of the ground and gravity is 1.35 times as strong [S]; caught in the air, no double jump and no air
  dash [S], and air control is 40 % [P]; a small hit every 30 frames [P]; blockable; 2.5 s [S]; one 3.5 s cooldown
  for both forms [S]. Gravity is normal again once out of it, and once it ends [S].

## Requiem (specification sections 31-32)

214214C with full Tension, from either form [S]. He becomes the Colossus (if he wasn't), a ring of violet round him
(1.8 m) [P]. A rival inside is tethered to him and loses 8 every 20 frames (0.8 % of a fighter's health: [S] the
interval and the range, [P] the value), half blocking, a quarter with Faultless Defense [S] the reductions, [P] the
values; no hitstun, no combo, no Tension for either side from the ticks [S]. 3 s, draining a third as fast while a
rival is inside, never past 10 s [S]. The gauge doesn't drain in it; at its end it costs 30 gauge and its own armour
(6 %, 66) goes with it [P]. The Mandala's cooldown comes back at the start; no 22E and no Dominion while it lasts [P].

**End of All Suffering** 236236E, only in Requiem (refused outside it with the reason, never read as 22E) [S]: the
field folds into a wave round him; if it catches them, the scene, from 200 to 350 with more Requiem left [P]; it spends
what is left of Requiem and ends the Colossus [S]. A knockout with it is his finisher: its own victory [S].

## Input (specification section 50)

The spec's priority list holds: the universal defensive overrides, then the active finisher, the ultimate, supers, EX
moves, the explicit 22E, Brace's follow-ups, the Smite chain, specials, universal button pairs, command and proximity
normals. Specifics:

- 22E is the transformation, never 2E; a 22E pressed during a move that can't be cancelled waits for him to be free,
  and the 22-motions right after it are skipped (the 5B straight after a change isn't 22B).
- A motion typed whole during a move with follow-ups beats the plain-button follow-up: 22E and 236236E during the
  Smite chain change form and start the super; a lone E is the next Smite.
- The Colossus's 6E is the Dust, never the Smite; his j.E is Aerial Smite, the Cantor's the air Void Pulse.
- Each is a check in `exo/moves.js` and `exo/sys*.js`. [S]

## Projectile rule (owner, every fighter)

Void Pulse, the air pulse, Rosary Volley (a volley, held or not, is one move), Void Compression, Void Tempest, the
Sinking Mandala, Gravitational Collapse and Event Horizon are projectiles: a second waits until the first has resolved
("Still out"; the press is used up). The Sanctum Wall is a barrier, not a projectile (it never hits). **What changed
from the spec**: the spec lets a Mandala sit under a rival while the beads fly, and its reverse transformation route
fires a volley straight into Event Horizon. Under the rule a volley waits for the Mandala, and Event Horizon waits for
the volley's beads to land (the route still connects: "Combo routes").

## Intro and victories (specification section 44)

- **Intro**: violet motes drift over the stage; he walks in, the staff upright; he stops, raises a hand, a small
  sphere forms over the palm, he closes his fingers on it: "Let us begin with a conversation." [S]
- **Victory 1**: upright, the staff lowered, looking at them: "You were told to wait as well." [S]
- **Victory 2**: a hand raised, small figures of light (his people) over the palm, held, then the hand closes: "This
  is who I stand for." [S]
- **Victory 3**: he becomes the Colossus, the fists rise in a dark violet cloud: "The patience is over." Then he goes
  back. [S]
- **Requiem victory**: the Colossus kept, the particles circling, the tether fading, the arms lowered: "It is
  finished. Go in peace." [S]
- The lines are ours [A].

## Frame data

From the data (`node tests/unit/fdtable-exodus.mjs`). Shots, fields and moves that only move or change form show "—"
where it depends on where the shot meets them.

### Cantor

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Mechanical Jab | `5A` | 5 | 2 | 9 | -1 | +2 | 21 | mid |  |
| Disciplined Kick | `5B` | 7 | 3 | 13 | -4 | -1 | 34 | mid |  |
| Ascending Wisdom | `c.5C` | 9 | 4 | 16 | +3 | — | 53 | mid | area |
| Distant Authority | `f.5C` | 12 | 4 | 22 | -9 | -6 | 51 | mid | area |
| Void Pulse | `5E` | 10 | 2 | 16 | -6 | -3 | 24 | mid | 1 bead; shot |
| Judgment | `6E` | 22 | 4 | 24 | -11 | -8 | 57 | high | hold E: charged at 26f |
| Lowered Palm | `2A` | 5 | 2 | 9 | -1 | +2 | 19 | mid |  |
| Low Decree | `2B` | 6 | 3 | 12 | -3 | 0 | 30 | low |  |
| Ascending Void | `2C` | 9 | 5 | 24 | -12 | — | 51 | mid | area |
| Fallen Kingdom | `2E` | 12 | 4 | 22 | -9 | — | 53 | low |  |
| Advancing Discipline | `3B` | 10 | 5 | 18 | -11 | -8 | 34 | low | low profile f4-15 |
| Skyward Rejection | `6A` | 10 | 4 | 18 | -8 | — | 40 | mid | upper inv f4-14 |
| Pilgrim’s Step | `6B` | 12 | 3 | 15 | -6 | -3 | 38 | mid |  |
| Sovereign’s Reach | `6C` | 18 | 5 | 28 | -14 | — | 72 | mid | area |
| Measured Retreat | `4B` | 9 | 3 | 14 | -5 | -2 | 30 | mid |  |
| Final Decree | `4C` | 22 | 4 | 30 | -15 | -12 | 95 | mid |  |
| Gravitational Rise | `3C` | 12 | 5 | 22 | -10 | — | 53 | mid | area |
| Airborne Palm | `j.A` | 5 | 3 | 9 | -2 | +1 | 21 | mid |  |
| Floating Kick | `j.B` | 7 | 4 | 11 | -3 | 0 | 30 | mid |  |
| Descending Authority | `j.C` | 10 | 4 | 15 | +2 | +1 | 49 | mid | area |
| Falling Decree | `j.2C` | 10 | 6 | 8 | — | — | 50 | high | once a jump; area |
| Aerial Rejection | `j.6C` | 11 | 4 | 15 | -2 | — | 50 | mid | area |
| Airborne Void Pulse | `j.E` | 9 | 2 | 12 | -2 | +1 | 24 | mid | 1 bead; shot; 2 a jump |
| Expulsion | `B+C` / `6B+C` | 2 | 2 | 25 | — | — | 78 | throw |  |
| Reversal of Order | `4B+C` | 2 | 2 | 25 | — | — | 78 | throw |  |
| Gravitational Fall | `j.B+C` / `j.6B+C` / `j.4B+C` | 2 | 2 | 20 | — | — | 74 | throw |  |
| Palm of Release | `D` | 6 | 4 | 20 | -7 | — | 48 | mid | invulnerable f1-8 |
| Rosary Volley (3) | `236A` | 12 | 9 | 14 | -11 | -6 | 3×11 | mid | 3 beads; held: a bead every 6f, up to 8 more; shot, 3 beads |
| Rosary Volley (5) | `236B` | 15 | 15 | 18 | -21 | -16 | 5×10 | mid | 5 beads; held: a bead every 6f, up to 8 more; shot, 5 beads |
| Rosary Volley (7) | `236C` | 18 | 21 | 24 | -28 | -26 | 7×9 | mid | 7 beads; held: a bead every 6f, up to 8 more; shot, 7 beads |
| Sanctum Wall (near) | `214A` | 12 | 2 | 16 | — | — | — | — | a wall: 150 hp, 3 s; cooldown 240f |
| Sanctum Wall | `214B` | 12 | 2 | 16 | — | — | — | — | a wall: 150 hp, 3 s; cooldown 240f |
| Sanctum Wall (far) | `214C` | 12 | 2 | 16 | — | — | — | — | a wall: 150 hp, 3 s; cooldown 240f |
| Sinking Mandala (near) | `22A` | 14 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Sinking Mandala | `22B` | 14 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Sinking Mandala (far) | `22C` | 14 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Void Ascension (light) | `623A` | 5 | 6 | 16 | -5 | — | 57 | mid | upper inv f3-9; area |
| Void Ascension | `623B` | 7 | 8 | 20 | -11 | — | 66 | mid | upper inv f3-12; area |
| Void Ascension (heavy) | `623C` | 10 | 14 | 30 | -27 | — | 3×33 | mid | 3 hits; upper inv f4-14; area |
| Gravitational Displacement | `421A` | 3 | 12 | 14 | — | — | — | — | proj inv f1-12; travels -2 m |
| Gravitational Advance | `421B` | 4 | 14 | 12 | — | — | — | — | travels 2.6 m |
| Void Compression | `41236C` | 22 | 2 | 30 | -13 | — | 95 | mid | 6 beads; shot |
| Void Tempest | `236A+C` | 12 | 18 | 22 | -26 | +1 | 9×13 | mid | 25 Tension; shot, 9 beads; no Tension: Rosary Volley (3) |
| Absolute Barrier | `214A+C` | 6 | 2 | 16 | — | — | — | — | 25 Tension; a wall: 250 hp, 5 s; through the cooldown (restarts it); no Tension: Sanctum Wall |
| Void Eruption | `623A+C` | 5 | 16 | 32 | -31 | — | 4×30 | mid | 4 hits; invulnerable f1-9; 25 Tension; no Tension: Void Ascension (light); area |
| Phase Transition | `421A+C` | 2 | 12 | 14 | — | — | — | — | strike inv f1-12; throw inv f1-12; proj inv f1-12; 25 Tension; travels 3.2 m; no Tension: Gravitational Advance |
| Event Horizon | `236236A` | 14 | 2 | 36 | — | — | 50 | mid | 50 Tension; a field (Event Horizon) |
| The Infinite Void | `214214A` | 10 | 2 | 16 | — | — | — | — | 50 Tension; The Infinite Void: 8 s |

### Colossus

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Iron Rebuke | `5A` | 6 | 3 | 11 | -4 | -1 | 26 | mid |  |
| Oppressive Step | `5B` | 9 | 4 | 15 | -7 | -4 | 43 | mid |  |
| Unrelenting Fury | `c.5C` | 10 | 4 | 18 | +5 | — | 79 | mid |  |
| Extended Wrath | `f.5C` | 14 | 4 | 28 | -15 | -12 | 74 | mid |  |
| Heavy Judgment | `6E` | 24 | 4 | 26 | -11 | -8 | 82 | high | hold E: charged at 28f |
| Lowered Rebuke | `2A` | 6 | 2 | 10 | -2 | +1 | 24 | mid |  |
| Crushing Low | `2B` | 8 | 3 | 14 | -5 | -2 | 38 | low |  |
| Uprising | `2C` | 10 | 5 | 26 | -14 | — | 70 | mid |  |
| Eradication | `2E` | 14 | 4 | 26 | -13 | — | 67 | low |  |
| Advancing Crush | `3B` | 12 | 5 | 20 | -13 | -10 | 43 | low |  |
| Skyward Wrath | `6A` | 11 | 4 | 20 | -7 | — | 50 | mid | upper inv f4-15 |
| Dominating Advance | `6B` | 14 | 4 | 18 | -10 | -7 | 48 | mid |  |
| Break Their Will | `6C` | 20 | 5 | 30 | -16 | — | 96 | mid |  |
| Retaliating Force | `4B` | 9 | 3 | 15 | -6 | -3 | 38 | mid |  |
| Crushing Authority | `4C` | 26 | 4 | 34 | -19 | -16 | 132 | mid | crushes the guard |
| Ground of Suffering | `3C` | 14 | 4 | 24 | -11 | — | 72 | mid |  |
| Airborne Rebuke | `j.A` | 6 | 3 | 10 | -3 | 0 | 26 | mid |  |
| Flying Mass | `j.B` | 8 | 5 | 12 | +4 | -2 | 38 | mid |  |
| Descending Tyrant | `j.C` | 11 | 4 | 16 | +1 | 0 | 70 | mid |  |
| Violet Cataclysm | `j.2C` | 11 | 6 | 8 | — | — | 64 | high | once a jump |
| Aerial Domination | `j.6C` | 12 | 4 | 16 | -3 | — | 64 | mid |  |
| Aerial Smite | `j.E` | 9 | 4 | 14 | -1 | +2 | 46 | mid | once a jump; through a wall or decoy |
| Subjugation | `B+C` / `6B+C` | 2 | 2 | 26 | — | — | 108 | throw |  |
| Rejection | `4B+C` | 2 | 2 | 26 | — | — | 100 | throw |  |
| Forced Descent | `j.B+C` / `j.6B+C` / `j.4B+C` | 2 | 2 | 22 | — | — | 108 | throw |  |
| Colossal Retaliation | `D` | 7 | 4 | 22 | -9 | — | 60 | mid | invulnerable f1-9 |
| Smite | `5E` / `236A` | 9 | 4 | 16 | -3 | 0 | 46 | mid | through a wall or decoy |
| Smite (left) | `E` | 9 | 4 | 16 | -3 | 0 | 46 | mid | follow-up; through a wall or decoy |
| Smite (advancing) | `E` | 11 | 4 | 18 | -5 | -2 | 52 | mid | follow-up; through a wall or decoy |
| Smite (finisher) | `E` | 16 | 5 | 28 | -14 | — | 78 | mid | follow-up; through a wall or decoy |
| Advancing Smite | `236B` | 13 | 10 | 22 | -15 | -12 | 2×40 | mid | 2 hits; through a wall or decoy |
| Devastating Smite | `236C` | 20 | 5 | 27 | -13 | — | 130 | mid | hold C: charged at 30f; through a wall or decoy; crushes the guard |
| Unrelenting Smite | `236A+C` | 10 | 24 | 26 | -33 | — | 6×30 | mid | 6 hits; 25 Tension; through a wall or decoy; no Tension: Smite |
| Brace | `214D` | 4 | 12 | 14 | — | — | — | — | hold D: up to 120f; takes 25% from the front |
| Absolute Defense | `214A+C` | 2 | 12 | 10 | — | — | — | — | 25 Tension; hold C: up to 120f; takes 10% from the front; no Tension: Brace |
| Retaliation | `A` | 7 | 4 | 18 | -5 | +5 | 50 | mid | follow-up |
| Advance | `6B` | 3 | 12 | 10 | — | — | — | — | follow-up; hold D: up to 12f; takes 50% from the front; travels 0.8 m; 5 gauge |
| Sinking Mandala (near) | `22A` | 12 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Sinking Mandala | `22B` | 12 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Sinking Mandala (far) | `22C` | 12 | 2 | 18 | — | — | 8 | mid | a field (the Mandala); cooldown 210f |
| Colossus Uppercut (light) | `623A` | 5 | 6 | 18 | -7 | — | 70 | mid | upper inv f3-9 |
| Colossus Uppercut | `623B` | 8 | 8 | 22 | -13 | — | 86 | mid | upper inv f3-13 |
| Colossus Uppercut (heavy) | `623C` | 11 | 15 | 32 | -28 | — | 3×46 | mid | 3 hits; upper inv f4-16 |
| Advancing Tyrant | `214B` | 14 | 16 | 26 | — | — | 70 | mid | travels 3.2 m |
| Shattering Descent | `214C` | 24 | 5 | 30 | -16 | — | 98 | high |  |
| Suffering Grasp | `632146B` | 6 | 3 | 44 | — | scene | 220 | throw | no RC unless it hit; cinematic |
| Absolute Grasp | `632146A+C` | 6 | 3 | 44 | — | scene | 270 | throw | 25 Tension; no RC unless it hit; cinematic; no Tension: Suffering Grasp |
| Colossus Ascension | `623A+C` | 5 | 16 | 30 | -27 | — | 4×34 | mid | 4 hits; invulnerable f1-9; 25 Tension; no Tension: Colossus Uppercut (light) |
| Tyrant’s March | `421A+C` | 10 | 16 | 24 | — | — | 85 | mid | 25 Tension; travels 3.8 m; no Tension: Advancing Tyrant |
| Colossus Unbound | `236236C` | 12 | 6 | 34 | — | scene | 50 | mid | 50 Tension; travels 1.2 m; no RC; cinematic |
| End of All Suffering | `236236E` | 10 | 6 | 40 | — | scene | 40 | mid | no RC; cinematic; area |

### Both forms

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Gravitational Collapse | `22A+C` | 14 | 2 | 18 | — | — | 12 | mid | 25 Tension; a field (the Mandala); through the cooldown (restarts it); no Tension: Sinking Mandala |
| Perpetual Dominion | `214214B` | 8 | 2 | 6 | — | — | — | — | 50 Tension; +45 gauge, 5 s stronger |
| Requiem | `214214C` | 14 | 2 | 18 | — | — | — | — | 100 Tension; Requiem: 3 s |
| Transformation | `22E` | 11 | 1 | 8 | — | — | — | — | changes form |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of
`js/exodus.js`.

- **A second body** (`altForm` on the character; `altForm: true` / `anyForm: true` on a move): its own rig, look,
  stance, guard pose, size, movement and reach look, built beside the first; a move table per form; the move list
  splits by form.
- **A form gauge** (`altForm.gauge`): fills by class in one form, drains in the other, a threshold and a cost, a
  lockout after a manual return, a forced return that waits for the fighter to be free.
- **Temporary armour health** (`altForm.armor`): spent first, drawn violet on the health bar, a recovery cycle so it
  can't be farmed.
- **The form change** (`type: 'xform'`) and **the transform cancel** (`tc`, `tcF`: out of a move on hit, once a combo).
- **A gauge super** (`type: 'dom'`): fills the gauge, changes form, slows the drain, makes some moves stronger (`domK`).
- **Held volleys** (`stream`): a shot a stock while the button is down, one projectile move.
- **A barrier entity** (`type: 'bar'`): stops the rival's shots and wears down, one at a time, a cooldown; strikes
  marked `pierce` go through it (and through a decoy).
- **Gravity fields** (`type: 'field'`): slower walking, stronger gravity, less air control, no double jump or air
  dash, periodic hits, a pull and eruptions (Event Horizon), projectiles under the rule; a cooldown shared between
  forms (`coolKey`).
- **A proximity aura ultimate** (`formStart.kind: 'req'`): ticks to a rival inside, a tether, an extension while they
  stay, a hard maximum; a finisher only in it (`form`, `formEnd`, `formScale`).
- **Follow-ups into themselves** (`followMax`) and a follow-up's own need (`fneedSelf`); a gauge cost (`cgCost`).
- **Every fighter**:
  - A shot that passed through an invulnerable body never hits it later.
  - The dummy and the CPU guard against gravity fields and Requiem's ring.
  - A 22-motion press during a move that can't be cancelled waits for him, instead of reading as a 2-button.
  - A motion typed whole during a move with follow-ups beats the plain-button follow-up.
  - The pushbox's height limit scales with the lower body's height: a lunge no longer passes under a big rival in
    the air (it matters for the Colossus, Bulwark and Crucible).
  - `onAir.float` applies on every hit of a multi-hit move, not only the last.
  - A field holds a rival in the air at its sphere.
  - Form-only moves swallow their press with a reason ("Only in Requiem").
- **Tools**: `contact.js`, `grabshot.js` and `walkfilm.js` take `ALT=1` for the Colossus; the route driver has an
  `'rb'` part (buffer into the last frames of recovery).

## Contact (owner rule: every hit, grab and throw visibly touches)

Fixed while building him; the hips slides and the reach's look are visual only. Hips slides on 4B, the Colossus's
5B, 3C, j.B, Advancing Tyrant and Tyrant's March; the Smite's ghost arm reaches its fist on the Advancing and
Unrelenting Smites; Colossus Ascension's arm stretches up to them.

- **Checked** (`tests/browser/contact.js exodus testbed2`, and `ALT=1` for the Colossus): worst shown gap 0.024 m
  (Cantor) and 0.034 m (Colossus), nothing flagged. The Cantor's energy strikes (c.C, f.C, 2C, 3C, 6C, j.C, j.2C,
  j.6C, Void Ascension) are area hits: the drawn arc, line or column is the hitbox.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| Cantor j.A | 0.29 | -0.144 (overlap) |
| Cantor 6E (Judgment), 4C | 0.25, 0.23 | 0.024, 0.023 |
| Cantor 2E | 0.20 | 0.017 |
| Cantor 6A | 0.15 | -0.159 (overlap) |
| Colossus j.B | 0.34 | -0.159 (overlap) |
| Colossus 6B, Aerial Smite | 0.25 | -0.213, 0.034 |
| Colossus 2B, 2E | 0.23 | -0.045, 0.033 |
| Colossus j.A | 0.22 | -0.178 (overlap) |
| Colossus 6E, 6A | 0.20, 0.18 | below 0 |
| Advancing Smite | 0.17 | 0.014 |
| the rest | 0.10 or less | 0.020 or less |

- **Throws** (`tests/browser/grabshot.js`): Expulsion holds them with both palms 0.21-0.26 m from the grip; Subjugation
  (the giant hands) 0.26-0.38 m. Suffering Grasp: one giant palm 0.16-0.19 m from them while it lifts them, then they
  are driven into the floor.

## Gait (owner rule: movement looks like the speed)

Cantor `gait: 'walk', step: 0.95`: a composed, deliberate walk. Colossus `gait: 'stomp', step: 1.35, heavy`: big heavy
steps, never a run's look while walking. Measured (`tests/browser/walkfilm.js`, `ALT=1` for the Colossus):

| | Speed | Steps | Look |
|---|---|---|---|
| Cantor walk forward | 3.08 m/s | 3.25 a second (about 0.95 m a step) | a measured walk |
| Cantor walk back | 2.30 m/s | 2.4 a second (about 0.95 m a step) | the same, unhurried |
| Cantor run (66) | 6.54 m/s | 4.8 a second (about 1.4 m a step) | a long-legged run |
| Colossus walk forward | 3.41 m/s | 2.5 a second (about 1.35 m a step) | a stomp |
| Colossus walk back | 1.92 m/s | 1.4 a second (about 1.35 m a step) | slower still |
| Colossus run (66) | 6.20 m/s | 3.7 a second (about 1.7 m a step) | a heavy charge |

## Combo routes (specification sections 36-39)

Tested in `tests/browser/exo/combo.js`: a driver presses each part as a player would (motions typed during the
hitstop of the hit before, links after recovery, dashes buffered into the last frames). All 30 connect in full.
"Hits" is the combo counter at the end; damage is counted up to the last hit before any scene.

| Route | Result |
|---|---|
| Cantor light: 5A > 5A > 5B > 236A | Connects, 6 hits, 100 |
| Cantor low: 2A > 2B > 2E | Connects, 3 hits, 102 |
| Cantor projectile: 5B > f.C > 236B | Connects, 5 hits, 99 |
| Cantor launcher: 5A > 5B > c.C > 2C | Connects, 4 hits, 155 |
| Cantor aerial: 2C > jc > j.A > j.B > j.C > air throw | Connects, 5 hits with the throw, 212 |
| Cantor extended aerial: 5B > c.C > 3C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.2C | Connects, 9 hits, 296 |
| Vortex setup: 2A > 2B > 2E > 22B > 214B | Connects (3 hits, 102), then the Mandala and the wall over the knockdown: a setup |
| Anti-air: CH 6A > 623B > jc > j.B > j.C > air throw | Connects, 5 hits with the throw, 250. The counter hit is made by the dummy pressing 5C as the 6A comes out |
| Projectile extension: 5B > f.C > 236A+C > dash > c.C > 2C > j.A > j.B > j.C | Connects, 16 hits, 220. After Void Tempest carries them the C after the dash comes out as f.C (they are past close range) |
| Cantor super: 5A > 5B > c.C > 236B > 236236A | Connects, 12 hits, 263 |
| Colossus light: 5A > 5B > E > E | Connects, 4 hits, 158 |
| Colossus low: 2A > 2B > 2E | Connects, 3 hits, 129 |
| Colossus Smite: 5B > c.C > E > E > E > E | Connects, 6 hits, 318 |
| Heavy punch: c.C > 236B > 236C | Connects, 3 hits, 249 |
| Colossus launcher: 5A > 5B > 2C > jc > j.A > j.B > j.C > air throw | Connects, 7 hits with the throw, 329 |
| Ground bounce: CH 4C > 3C > 623B > j.C | Connects, 4 hits, 368 (the counter hit crumples them) |
| Corner: c.C > E > E > 236C > wall bounce > 5B > 623C | Connects, 9 hits, 423 |
| Colossus EX: 5B > c.C > 236A+C > wall bounce > 2C > j.B > j.C | Connects, 12 hits, 386 |
| Colossus super: 5A > 5B > c.C > E > E > 236236C | Connects, 10 hits, 415 before the scene |
| Transformation 01: Cantor 5A > 5B > c.C > 22E > Colossus 5B > E > E > E | Connects, 7 hits, 261 |
| Transformation 02: Cantor 2B > 2C > tc > Colossus 623B > j.A > j.C | Connects, 5 hits, 251 |
| Transformation 03: Cantor f.C > 236A+C > tc > 236B > 236C | Connects, 11 hits, 225 |
| Transformation 04: Mandala > caught > 6C > tc > Colossus c.C > 3C > Smite | Connects, 7 hits, 283 |
| Reverse transformation: Colossus c.C > E > E > 22E > Cantor 236A > 236236A | Connects, 10 hits, 343. Event Horizon waits for the beads to land (the projectile rule) |
| Metered transformation: Cantor c.C > Dominion > Colossus 5B > Smite > Colossus Unbound | Connects, 8 hits, 357 before the scene |
| Requiem setup: Cantor 2E > Mandala > Requiem | A setup: the knockdown, the field, then Requiem round them as they rise |
| Requiem pressure: Requiem > dash > 5B > Smite > delayed 236C | A frame trap, as the spec writes it: the delayed 236C lands on a rival who pressed a button |
| Requiem corner: Requiem > c.C > E > E > 236C > wall bounce > 623C | Connects, 8 hits, 430 |
| Requiem grab: Requiem > 5A > delay > Suffering Grasp | A mix-up: the grab lands once the throw protection after the 5A is over |
| Requiem finisher: Requiem > 5B > c.C > Smite > 236236E | Connects, 6 hits, 369 before the scene |

What made them connect (each [P] and commented in the data): a Smite on a rival in the air holds them at fist height
(the chain of four after a launcher); Advancing Smite cancels into Devastating Smite; the air throws grab in a combo;
3C launches close and high; a counter-hit 4C crumples; Dominion recovers in 6 frames; 623B sends a rival already in the
air up less; Colossus c.C chains into 3C; Cantor j.C jump-cancels on hit; Void Tempest's hitstun is 40 ("high
hitstun"); Devastating Smite recovers in 27 ("significant recovery"); Colossus j.B doesn't pop them up. And four
engine fixes (above): the typed motion over the follow-up, the pushbox height, the air float on every hit, the field
holding a rival in the air.

## Validation (combat-spec section 12 and specification section 54)

All automated, in the repository's `tests/`: `tests/browser/exo/`, 254 scenarios, and `tests/browser/mech.js`, 55
universal ones. Bulwark's 137, Myriad's 137, Ordeal's 132, Caprice's 161, Halcyon's 184 and Crucible's 184 are rerun
after every engine change.

| Check (spec section 54) | Result |
|---|---|
| Every Cantor and Colossus standing, crouching, command and aerial normal comes out from its command and hits (`exo/moves.js`) | Pass |
| All throws in both forms (front, back, air; the Colossus's range; teched) | Pass |
| The beads regenerate correctly; Rosary Volley spends 3 / 5 / 7, held more; too few refuses it | Pass |
| The Sanctum Wall at its distances, its durability, one at a time, not duplicated by a form change, its cooldown | Pass |
| The Mandala in both forms; it changes air movement; gravity is normal again after it | Pass |
| Gauge generation; the 40 threshold; manual and forced returns; the armour granted and not farmable | Pass |
| Each form's movement and restrictions; collision on changing; transform cancels | Pass |
| The Smite chain ends after four; it goes through a wall and a decoy; it respects blocking | Pass |
| Brace (25 %, multi-hits, shots, walk, held, not throws, not from behind, Retaliation, Advance) | Pass |
| Command grabs beat Brace and the guard | Pass |
| Every EX spends 25 Tension (the plain version without it); every super works | Pass |
| Requiem from either form; it tracks a rival inside; it extends and never passes 10 s; the ticks every 20 frames | Pass |
| The finisher (only in Requiem, its scene, its victory) | Pass |
| A forced return doesn't cut a move off | Pass |
| Roman Cancel gives nothing back (beads, the wall, the armour) | Pass |
| Reverse Beat (5B > 5A in both forms) and the limited-access moves (nothing chains into 4C or 6C) | Pass |
| Shield is separate from the wall and Brace | Pass |
| Persistent effects keep their owner (his fields and Requiem never touch him; his wall never stops his own shots) | Pass |
| No infinites: one transform cancel a combo, the gauge, the armour's cycle, cooldowns, the Requiem maximum | Pass (each a check above) |
| Both facings | Pass |
| Mirror match | Pass |
| Every other fighter (`sim.js`: CPU against Bulwark, Myriad, Ordeal, Caprice, Halcyon, Crucible and himself, two matches each) | Clean, no page errors |
| Both command lists match (generated from the data) | Pass |
| The spec's 30 combo routes | Pass (all 30) |
| Projectile rule (`projsim.js`, against Caprice: never more than one projectile move out) | Pass |
| CPU against projectiles (`aiproj.js`: his beads against Myriad, Caprice's shots against him) | No errors |
| Validator (`tests/unit/validate-exodus.mjs`): errors | None |
| The select screen with him on the roster (`select.js`, real build: every mode, every legend's panel, picks by mouse) | 245 checks pass |
| Contact audit, throws, gait | Above |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for:

- the frame data above, and every move's damage (95 % / 120 % of an average fighter's);
- the Colossus's run (6.3 m/s), backdash (×0.8), jump and gravity, 5 pre-jump frames, its body's width (1.45);
- the beads' 30-frame pause and half-speed regeneration in the Colossus; the held volley's 6-frame gap and 8 more;
- the wall's distances and Absolute Barrier's 250 and 5 s; the Mandala's distances, 40 % air control, 30-frame
  ticks and damage, the Colossus's 20 frames of hitstun; Gravitational Collapse's size and strength;
- the forced return's 20 frames; the armour's 30 new gauge; one transform cancel a combo;
- Dominion's 45 gauge, 5 s and 20 %; The Infinite Void's rates; Event Horizon's six eruptions and pull;
- Requiem's 1.8 m ring, 8 a tick, half and a quarter guarding, 30 gauge and 6 % armour; End of All Suffering's 200-350;
- the combo fixes listed under "Combo routes";
- the CPU's habits; the assist (a Mandala where they stand).

The spec's own values [S]: health 110 %, damage 95 % and 120 %, the movement percentages, the gauge's 100, 50, 40, 5,
10 a second, 3 a second and its gains, the 60-frame lockout, the 12 % armour and its 300 frames, twelve beads and 20
frames, the wall's 240-frame cooldown, 180 frames and 15 %, the Mandala's 210-frame cooldown, 150 frames, 20 % and
35 %, Requiem's 180, 600, 20 frames and 0.3 drain, 25 / 50 / 100 Tension.

## Not done, or done differently

- **The look and the names** are new (above).
- **Projectile rule**: the Mandala and Event Horizon count; a volley waits for a Mandala that is out (above).
- **Sound**: synthesised effects only; no voice.
