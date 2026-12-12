# Caprice: the Heretic Who Laughed

The owner's fourth fighter, from the AZURE_HERETIC specification (`spec-azure_heretic.txt`). In code the key is
`caprice`, data in `js/caprice.js` (its new data keys are documented at the top of that file), his body and gear in
`js/gear.js`, poses in `js/anim.js`, and the targeting system, impacts, understudy, mark, curse, shows, scenes,
effects, HUD, intro and victories in `js/game.js`.

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Guilty Gear Strive's Happy Chaos: the cyan skin, white hair, horns, halo, orange
sunglasses, leather jacket and twin casting devices, and his move names (At the Ready, Steady Aim, Scapegoat, Roll,
Curse, Deus Ex Machina, Super Focus). The gameplay is kept: a second state machine with a reticle, negative-edge
E, two resources, a decoy, a tracking curse. The identity is changed:

- **Name: Caprice**, "The Heretic Who Laughed". He was thrown out of the conservatory, then the theatre, then the
  church, each time for laughing at the wrong moment. He kept the baton, the tailcoat and the joke. Now the whole
  world is the stage, and he decides when the lights come up.
- **Look**: a stage magician and conductor. He wears an ivory tailcoat lined in crimson, with long split tails to
  the knee, over a black waistcoat with gold buttons, a white shirt and a crimson cravat. Below that: grey trousers
  and black pointed shoes. He has white gloves with gold cuffs, a gold monocle over the right eye, and a gold pocket
  watch on a chain. He carries a conductor's baton (black, ivory grip, gold tip). He has pale lilac-tinted skin, a
  dark violet ponytail tied with a gold ribbon, and amber eyes. Behind his head floats a **broken nimbus**: two gold
  arcs that never close, set side-on rather than as a ring over the head.
  - There are no horns, sunglasses, jacket or casting devices.
  - The Spotlight replaces the reticle: a stage light that follows the rival.
- **Resources**: Cues (the spec's Arcane Charges, six gold pips) and Composure (the spec's Concentration).
- **Renamed moves**:

| Spec | Ours |
|---|---|
| At the Ready (236C) | Places, Please |
| Steady Aim (214C) | Limelight |
| Independent Impact / TA (E) | Cue |
| Precision Impact / PA (E in 214C) | Showstopper |
| Dismiss Targeting (2E, 4E) | Lights Up |
| Recharge (22A) | Wind the Watch |
| Focus (214A) | Between Acts |
| Curse (236A) | Typecast |
| Roll (236B) | Pratfall |
| Scapegoat (214B) | Understudy |
| Perfect Impact (623A+C) | Perfect Timing |
| Deus Ex Machina (236236C) | Thunderous Applause |
| Super Focus (214214A) | Method Acting |
| Arcane Charges | Cues |
| Concentration | Composure |
| the reticle | the Spotlight |

Kept, being generic: The World Is a Stage, The Perfect Punchline, False Exit, Marked for Trouble, Falling Star, and
the spec's descriptive names for the normals (Casual Jab, Nonchalant Kick, Curtain Call, The Main Event and the like).

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above. Average height (the spec's 179 cm), lean (0.9 × width). [S] the build;
   [A] the look is original.
2. **Personality.** Theatrical, playful, sarcastic, bored when winning, fighting as entertainment. Quote: "Places,
   everyone. You're on." [S]
3. **Archetype.** Technical resource zoner, then rushdown, then set-play / precision. [S]
4. **Gameplay identity.** Two systems at once: his body fights up close while a Spotlight follows the rival on its
   own, and a released E strikes wherever it rests, during his normals, rolls and jumps. [S]
5. **Strengths and weaknesses.** On the select screen and move list. [S]
6. **Movement.** Spec section 5, against the game's standard [S]; the standard itself is [P]:
   - health 950 (95 %) [S];
   - walk 3.3 m/s (100 %), back 2.47 m/s (95 %), run 7 m/s [S];
   - dash and backdash, air dash both ways, double jump, super jump [S].
   - While precision targeting he walks at 45 % speed, can't dash and can't use it in the air [S] the restriction,
     [P] the 45 %.
7. **Standing normals.** 5A Casual Jab (5 f, rapid), 5B Nonchalant Kick, c.C Curtain Call (jump-cancelable on hit),
   f.C Distant Punchline (the baton thrust), 4C Unexpected Finale (his Dust: an overhead; hold C to charge it into a
   homing launcher). [S] the moves and 5A's start-up; the other frame values are [P].
8. **Crouching normals.** 2A, 2B Low Trick (low), 1B Sly Approach (long low), 2C Rising Improvisation (anti-air
   launcher, jump-cancelable on hit), 3C Falling Curtain (his sweep: hard knockdown). [S]
9. **Jumping normals.** j.A, j.B (jump-cancelable on hit), j.C Dramatic Descent, j.2C Falling Punchline (a dive:
   overhead; ground bounce on a counter hit), j.6C Air Grand Finale (wall bounce). [S]
10. **Command normals.** 6A Interrupted Monologue (anti-air, upper body invulnerable), 6B Dancing Step (advancing;
    chains to c.C, f.C, 6C), 6C The Main Event (advancing heavy; crumple on counter hit; wall damage), 4B Awkward
    Retreat (kicks as it steps back). [S]
11. **Proximity normals.** c.C and f.C. [S]
12. **Ground throws.** 6B+C (and B+C) Bad Luck, 4B+C Plot Reversal. [S]
13. **Air throws.** j.6B+C / j.4B+C Intermission. It ends air combos (`comboGrab`), as the launcher routes ask. [S]
14. **Specials.**
    - Places, Please (236C, or just E): standard targeting.
    - Limelight (214C): precision targeting. It settles faster, its cues are Showstoppers, it drains faster and
      restricts movement. Its recovery can be cancelled into Wind the Watch or Between Acts.
    - Wind the Watch (22A, 22[A]): cues back.
    - Between Acts (214A, 214[A]): Composure back.
    - Typecast (236A): a slow lob. No damage: it curses.
    - Pratfall (236B): a roll under highs and through the rival.
    - Understudy (214B): a see-through decoy.
    - Falling Star (j.236B): a burst under him that changes his fall.
    - False Exit (421B): leans away and steps back, upper body invulnerable.
    - Marked for Trouble (22B): a sign in the air that snaps the Spotlight onto whoever crosses it.
    - [S]
15. **EX specials** (25 Tension):
    - Typecast (EX) 236A+C: faster, 8 s, curses on block too.
    - Between Acts (EX) 214A+C: full Composure and half drain for 3 s.
    - Wind the Watch (EX) 22A+C: all six cues.
    - Pratfall (EX) **236B+E**: further; shots and impacts pass through.
    - Understudy (EX) **214B+E**: two hits, 5 s, 4 % health.
    - Perfect Timing 623A+C: the Spotlight snaps on and three impacts land at once. It costs 2 cues and 20
      Composure, and crushes a guard.
    - Without the Tension each does its plain version. [S] the inputs (B+E for two of them), the costs and
      properties.
16. **Supers** (50 Tension):
    - Thunderous Applause 236236C: an impact on the rival anywhere; a cinematic if it lands; all six cues back.
    - Method Acting 214214A: 8 s; Composure full and draining far slower, the Spotlight steadier.
    - The World Is a Stage 214214C: 6 s; three spotlights on the floor that steady his aim nearby, longer marks,
      afterimages on his strikes.
    - The two shows don't stack. [S]
17. **Ultimate.** The Perfect Punchline (236236E, full Tension). The world goes grey and a single impact finds
    them. If it lands, a scene plays (465 in all); his cues and Composure come back and his understudy and marks go.
    It has its own victory. [S]; [A] the scene's look.
18. **Unique mechanics.** The targeting system (spec sections 10-12): see "The Spotlight" below. [S]
19. **Character resources.** Cues (6, start full, never regenerate by themselves) and Composure (100; drains 3/s
    standard and 8/s precision; recovers 8/s while targeting is down; cue 6, showstopper 14; depleted: targeting
    ends and it rests 45 frames before recovering). [S] the rules and the suggested values; [P] the 45-frame rest
    and the 10 Composure needed to re-enter.
20. **Armour and invulnerability.** No armour. Invulnerability:
    - 6A upper body (frames 4-13), False Exit upper body (3-12);
    - Pratfall throw-invulnerable and low-profile through its roll;
    - Pratfall (EX) projectile-invulnerable too.
    - [S] which moves, [P] the frames.
21. **Cancel routes.** Spec section 24: Reverse Beat chains among the normals, special and super cancels.
    - 6C has "limited Reverse Beat access": it can't chain into a lighter normal, but 2C and 6B chain into it.
    - A cue never refreshes a string: 5B > cue > 5B is not a chain.
    - Each physical move says when a cue may fire during it (`ta`): all of most normals; the 4C Dust before its
      active frames; 3C and Limelight in their recovery; 6C, j.2C and j.6C once they have made contact.
    - [S]
22. **Combos.** All 13 routes of spec section 26 tested in the engine; see "Combo routes". [S]
23. **Pressure.** A cue during a blocked normal (negative edge), Showstoppers that wear the guard down, the 4C
    overhead against the 2B/1B/3C lows, Pratfall through them, the Understudy soaking a reversal, Typecast for an
    easier Spotlight. [S]
24. **Defence.** Below average, by design: no block while targeting (2E/4E puts it down first), 6A as anti-air,
    False Exit, the Understudy, the universal Shield (it ends targeting with a short delay), Faultless Defense (not
    while targeting) and Burst. [S]
25. **Advanced techniques** (move list → Techniques): Targeting, Lights Up, the Spotlight's colours, Composure,
    Cues. Spec section 23's mechanics are all present:
    - negative-edge pressure;
    - targeting-assisted recovery;
    - the precision recovery loop (Limelight > Wind / Between);
    - partial recharge (each cue of a held 22[A] opens a 3-frame cancel window);
    - reticle stabilisation;
    - decoy management;
    - resource priorities.
    - [S]
26. **Animation.** His own poses: the showman stance, every normal, conducting for targeting, winding the watch,
    the rest between acts, the roll, the lean-back, the lob, the intro and victories. [S] described; [A] drawn.
27. **Visual effects.**
    - The Spotlight: a ring the size of where the impact can land, a dot where it lands now, four ticks that turn
      with its instability, and a faint beam from above. It is red and wide when unsettled, gold when settling and
      white when steady; precision adds a six-sided ring, and a cursed rival's ring has a violet edge.
    - Impact bursts drawn at their true size (the burst is the hitbox).
    - The Typecast orb and the curse's ring.
    - The understudy in lilac.
    - Afterimages for False Exit and the Stage.
    - Falling Star's burst.
    - The three floor spotlights.
    - The applause scene: the house dims, then flashes.
    - The Punchline's grey world.
    - [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [P] where the spec gives none.
30. **Balance.** Physical damage 95 % is built into the numbers (an average fighter's value × 0.95). The supers
    take the middle of the spec's suggested shares of 1000 health: Thunderous Applause 315 (28-35 %), The Perfect
    Punchline 465 (43-50 %). Nothing has been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 34 (see "Validation"). [S]
32. **Input compatibility.** Spec section 35: see "Input". [S]
33. **Implementation.** Data in `js/caprice.js`, presentation and systems in `js/game.js`, `js/anim.js`,
    `js/gear.js`; checks in `tests/browser/heretic/`. [S]

## The Spotlight (specification sections 9-12, 36)

A second state machine beside the body's, updated every frame whatever the body is doing (`F.aim`, `AIM_DEF` and
`aimStep` in game.js):

- **States**:
  - off → entering (6 frames) → standard or precision → exiting (8 frames) → off.
  - "Resource depleted" when Composure runs out.
  - The training line names them as the spec does: Inactive, Entering, Standard tracking, Precision tracking,
    Exiting, Resource depleted.
- **Tracking**: the centre eases toward the rival's chest, faster in precision.
- **Instability** (0 to 1) falls over the stabilisation time:
  - standard 21 frames, precision 10;
  - against a cursed rival 12 and 6.
  - It rises when he dashes, jumps, air-dashes or turns, after each of his cues, when the rival moves fast, and
    when they teleport.
- **Deterministic**: an impact lands on the drawn dot, the centre plus the instability in metres round a fixed
  orbit. Nothing is random; what is drawn is what hits.
- **E**:
  - a press arms an attack once the chord window has passed; its release fires it (a tap is a short hold);
  - one press, one attack at most;
  - a press is buffered 18 frames;
  - 2E or 4E on the ground dismisses (j.4E is a cue);
  - an E that completes a command (236236E, 236B+E, 214B+E) belongs to that command and fires nothing.
- **Impacts** are their own little moves, each with start-up, active frames, a hitbox (the burst's radius), damage,
  hitstop, hitstun, blockstun, combo scaling, wall damage and guard wear.
  - The cue's recovery (16 frames, the Showstopper's 22) is the Spotlight's own, so his body is free at once.
  - A cue can't fire while he is hit, thrown or knocked down (the press is voided).
- **Defensive restrictions**:
  - No ordinary block (standing, crouching, air) and no Faultless Defense while targeting, entering or leaving it.
  - Shield from targeting ends it, with a 6-frame delay, and fires nothing.
  - Targeting ends on hitstun, a throw, a knockdown, empty Composure, the supers that say so, Wind the Watch and
    Between Acts.

[S] all of the above as behaviour; [P] every number not in spec section 9 (the stabilisation and tracking speeds, the
kicks to instability, the 6/8-frame entry and exit, the 18-frame buffer, the 6-frame Shield delay).

## Input (specification section 35)

- **Priority** [S]: universal defensive overrides, then the ultimate, supers, EX, dismissal (2E/4E), specials,
  universal button chords, targeting attacks, command normals, proximity normals, plain normals. An E press waits
  for its chord window before it arms. If it completes 236236E, 236B+E or 214B+E it is taken by that move; otherwise
  it is the Spotlight's.
- **Holding E** doesn't change anything else [S]:
  - 5B, 2B and 6C come out the same;
  - A+B is still the dash, B+C the throw, A+B+C the Roman Cancel, A+D the Burst.
- **Negative edge** [S]: a release during a physical attack fires the cue and the attack carries on. The spec's
  three examples (hold E > 5B > release; hold E > 2B > release > dash; hold E > jump > j.C > release) work.
- **Both facings** [S]: the cue lands facing left; 2E and 4E (mirrored) dismiss.
- **Tension, cues and Composure** are spent only when a move commits [S]. A refused press costs nothing and says why:
  - "No cues" or "No composure";
  - "Cues full" for Wind the Watch at six;
  - "Not enough health" for the Understudy;
  - "Still out" under the projectile rule.

## Projectile rule (owner, every fighter)

His projectiles are every impact (the cue, the Showstopper, Perfect Timing's three, which are one volley, and the
first impact of Thunderous Applause and The Perfect Punchline) and Typecast. While one is unresolved, another
projectile move is refused with "Still out": the press is used up and nothing is spent. An impact resolves within a
few frames, and his cue recovery is longer than an impact's life, so cue after cue is never held up. What the rule
changes is **Typecast**: while the orb is in the air no cue fires, and no Typecast goes while a cue is live. The
spec's "curse, then strike at once while it flies" pressure therefore waits until the orb has landed or been blocked.
His strikes, the roll, the understudy and the shows are unaffected.

## Intro and victories (specification section 31)

- **Intro**:
  1. The stage is empty.
  2. His broken nimbus drifts down out of nowhere and the air under it bends.
  3. He steps out of the bend facing the wrong way, a hand over his eyes, peering one way and then the other.
  4. He notices his rival ("Ah! There you are."), turns round and smiles.
  5. He sets his monocle, bows them in ("Places, everyone.").
  6. His stance.
  - [S] the empty stage, the halo, stepping out of a distortion, looking the wrong way, noticing the rival, the
    welcoming theatre gesture; [A] the monocle in place of the sunglasses.
- **Victories** (one at random):
  - A deep bow under falling confetti and applause nobody else can hear ("Thank you, thank you.").
  - He conjures a crimson-and-gilt armchair, sits, crosses his legs and talks the fight over ("Now. About that second
    act…" / "The timing! The drama!").
  - "Was that the whole act?", a shrug, then he strolls off.
  - His understudy steps out beside him and they argue over who did it ("I had them first." / "…Fine. We both
    did."), then he laughs.
- **The Perfect Punchline's own victory**: the bow.

## Frame data

Generated from the data (`tests/unit/fdtable-caprice.mjs`), 60 FPS. "Cue during" is when a physical move lets a cue
fire. The cue and Showstopper rows give the impact's own frames (its recovery is the Spotlight's: his body is free
at once). Moves that strike nothing, and the shots and impacts whose advantage depends on where they meet the
rival, show "—".

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Cue | `E / j.E` | 6 | 3 | 16 | — | — | 30 | mid | released E while targeting; he is free at once, the next cue after 16f; impact r 0.38 m; 1 cue; 6 Composure |
| Showstopper | `E` | 6 | 3 | 22 | — | — | 45 | mid | released E in the Limelight; he is free at once, the next cue after 22f; impact r 0.45 m; 1 cue; 14 Composure |
| Casual Jab | `5A` | 5 | 2 | 9 | -1 | +2 | 21 | mid | cue during: all of it |
| Nonchalant Kick | `5B` | 7 | 3 | 13 | -4 | -1 | 34 | mid | cue during: all of it |
| Curtain Call | `c.5C` | 8 | 4 | 14 | +3 | +7 | 52 | mid | cue during: all of it |
| Distant Punchline | `f.5C` | 11 | 4 | 18 | -5 | -2 | 50 | mid | cue during: all of it |
| Unexpected Finale | `4C` | 20 | 4 | 22 | -9 | -6 | 57 | high | hold C: charged at 26f (most 26f); cue during: f1-19 |
| Crouching Jab | `2A` | 5 | 2 | 9 | -1 | +2 | 19 | mid | cue during: all of it |
| Low Trick | `2B` | 7 | 3 | 12 | -3 | 0 | 30 | low | cue during: all of it |
| Sly Approach | `1B` | 10 | 4 | 17 | -9 | -6 | 34 | low | cue during: all of it |
| Rising Improvisation | `2C` | 8 | 4 | 22 | -9 | — | 50 | mid | cue during: all of it |
| Falling Curtain | `3C` | 10 | 4 | 24 | -11 | — | 52 | low | cue during: recovery |
| Interrupted Monologue | `6A` | 9 | 4 | 17 | -7 | — | 40 | mid | upper inv f4-13; cue during: f9-99 |
| Dancing Step | `6B` | 13 | 4 | 14 | -6 | -3 | 38 | mid | cue during: all of it |
| The Main Event | `6C` | 16 | 5 | 26 | -12 | -9 | 72 | mid | cue during: after contact |
| Awkward Retreat | `4B` | 8 | 3 | 14 | -5 | -2 | 32 | mid | cue during: all of it |
| Flying Jab | `j.A` | 5 | 3 | 8 | -1 | +2 | 19 | mid | cue during: all of it |
| Airborne Kick | `j.B` | 7 | 4 | 10 | -2 | +1 | 30 | mid | cue during: all of it |
| Dramatic Descent | `j.C` | 9 | 4 | 14 | +1 | +2 | 48 | mid | cue during: all of it |
| Falling Punchline | `j.2C` | 10 | 6 | 6 | — | — | 50 | high | cue during: after contact |
| Air Grand Finale | `j.6C` | 10 | 4 | 14 | -1 | — | 52 | mid | cue during: after contact |
| Bad Luck | `B+C / 6B+C` | 2 | 2 | 25 | — | — | 80 | throw |  |
| Plot Reversal | `4B+C` | 2 | 2 | 25 | — | — | 80 | throw |  |
| Intermission | `j.B+C / j.6B+C / j.4B+C` | 2 | 2 | 20 | — | — | 76 | throw |  |
| Places, Please | `236C` | 8 | 2 | 8 | — | — | — | — | standard targeting |
| Limelight | `214C` | 8 | 2 | 10 | — | — | — | — | cue during: recovery; precision targeting |
| Wind the Watch | `22A` | 8 | 60 | 5 | — | — | — | — |  |
| Between Acts | `214A` | 16 | 62 | 16 | — | — | — | — |  |
| Typecast | `236A` | 14 | 2 | 20 | — | — | — | — | shot; curse 5 s |
| Pratfall | `236B` | 4 | 18 | 12 | — | — | — | — | throw inv f4-20; glides 2.8 m; low profile f4-20; cue during: f6-20 |
| Understudy | `214B` | 10 | 2 | 16 | — | — | — | — | 8% health |
| False Exit | `421B` | 3 | 12 | 12 | — | — | — | — | upper inv f3-12; glides -1.6 m back; 10 Composure |
| Marked for Trouble | `22B` | 10 | 2 | 14 | — | — | — | — | 15 Composure |
| Falling Star | `j.236B` | 6 | 6 | 8 | 0 | +3 | 35 | mid | once a jump; area: hits both sides; 1 cue; 8 Composure |
| Typecast (EX) | `236A+C` | 12 | 2 | 18 | — | — | — | — | 25 Tension; shot; no Tension: Typecast; curse 8 s (on block too) |
| Between Acts (EX) | `214A+C` | 10 | 2 | 14 | — | — | — | — | 25 Tension; no Tension: Between Acts |
| Wind the Watch (EX) | `22A+C` | 10 | 24 | 12 | — | — | — | — | 25 Tension; no Tension: Wind the Watch |
| Pratfall (EX) | `236B+E` | 3 | 20 | 10 | — | — | — | — | throw inv f3-22; proj inv f1-23; 25 Tension; glides 3.6 m; no Tension: Pratfall; low profile f3-22; cue during: f4-23 |
| Understudy (EX) | `214B+E` | 8 | 2 | 14 | — | — | — | — | 25 Tension; no Tension: Understudy; 4% health |
| Perfect Timing | `623A+C` | 8 | 2 | 24 | -9 | — | 3×30 | mid | 3 hits; 25 Tension; impact r 0.55 m on the Spotlight, gathers 4f, live 14f; 2 cues; 20 Composure |
| Thunderous Applause | `236236C` | 10 | 4 | 40 | -25 | scene | 25 | mid | 50 Tension; no RC; cinematic on hit (290); impact r 0.6 m, gathers 8f, live 6f |
| Method Acting | `214214A` | 10 | 2 | 20 | — | — | — | — | 50 Tension; 8 s show |
| The World Is a Stage | `214214C` | 10 | 2 | 20 | — | — | — | — | 50 Tension; 6 s show |
| The Perfect Punchline | `236236E` | 12 | 4 | 60 | -45 | scene | 30 | mid | 100 Tension; no RC; cinematic on hit (435); impact r 0.7 m, gathers 10f, live 6f |

Wind the Watch's 60 active frames are the most a held 22[A] runs: 22A alone gives one cue and leaves after 8 + 5
frames; held, one more cue every 10 frames [S].

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of
`js/caprice.js`.

- **A second state machine** (`aim` in a character's data, `AIM_DEF` in game.js): the targeting system above, with
  its own input rules for E, its own recovery, and the guard, walk, dash and air restrictions.
- **Impacts** (`type: 'impact'`): a hit that happens at a point by itself, on the Spotlight or on the rival (`at:
  'aim'`). It has its own start-up, active frames and a drawn burst that is its hitbox. A remote scene (Thunderous
  Applause, The Perfect Punchline) plays from wherever an impact lands.
- **When a cue may fire during a move** (`ta`: true, frames, 'rc', 'con').
- **Costs**: `cues` and `comp` per impact, `aimCost` per move, `hpCost` (a share of health, never the last point).
- **Moves that start or end targeting** (`toAim`, `aimEnd`), **recharge** and **focus** types (held for more),
  **installs** that change the targeting system (`aimInst`, one at a time).
- **A decoy entity** (`type: 'decoy'`): a see-through copy that takes a strike, shot, creature or impact meant for
  its owner and is gone (`decoyHp` hits, `life` frames, one at a time).
- **A mark** (`type: 'mark'`): a placed sign that snaps the Spotlight onto whoever crosses it.
- **A status on the rival** (`status: 'curse'`, `statusBlock` for on block too): no damage, no hitstun, a timer,
  a ring and the HUD tag.
- **`noUniversal`**: a character can drop a universal move (his j.E is a cue, so the air Dust is off).
- **HUD**: a second gauge under the resource (Composure: gold while targeting, grey while resting); a warning on the
  last cue pip; a state tag (Spotlight / Limelight / the show and its seconds / Typecast and its seconds).
- **Training**: a line with the targeting state, Composure, instability, the wait to the next cue, cues, the curse,
  the understudy, the show, why the last press was refused, and E's press/release history (spec section 33).
- **The guard dummy** blocks impacts as well as strikes and shots (`threat()`).
- **Projectile rule**: impacts are projectiles (`projMove`, `projsOut`). A cue refused with "Still out" is noted and
  used up, like any other refused press, instead of waiting in the buffer.

## Contact (owner rule: every hit, grab and throw visibly touches)

All visual: no frame, damage, hitbox, hurtbox or movement value changed for it.

- **hipsIn** on every strike (0.4 m for 5A up to 0.85 m for the sweep).
- **f.C (Distant Punchline)**: the baton thrust pose was refitted (`batonThrust` in anim.js) so the baton reaches the
  chest at its full 1.6 m reach; it had shown a 0.11 m gap.
- **Impacts, Falling Star**: area hits. The drawn burst is the hitbox, so no limb is put on them.
- **Checked** (`tests/browser/contact.js caprice testbed2`, every strike swept over distance): nothing flagged; worst
  shown gap 0.020 m.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| j.A | 0.29 | -0.128 (overlap) |
| 3C | 0.26 | 0.015 |
| j.B | 0.24 | 0.013 |
| 6A | 0.22 | -0.094 (overlap) |
| 2C | 0.19 | — (launches before the sweep reaches far range) |
| f.C | 0.15 | 0.015 |
| the rest | 0.13 or less | about 0 |

- **Grabs** (`tests/browser/grabshot.js`): Bad Luck and Plot Reversal hold the rival by the collar. The palms are
  0.19-0.28 m from the grip through the hold, as Ordeal's 0.22-0.30. Intermission uses the shared air-throw hold.

## Gait (owner rule: movement looks like the speed)

`gait: 'saunter', step: 0.8`: an unhurried, slightly showy walk with a light bob, a sway and loose arms; his run
leans in. Measured (`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.25 m/s | 4.06 a second (about 0.8 m a step) | a relaxed saunter |
| Run (66) | 6.88 m/s | 5.61 a second (about 1.23 m a step) | leaning in |

## Combo routes (specification section 26)

Tested in `tests/browser/heretic/combo.js`: a driver presses each part as a player would. E is held and released as
the route's "(+ TA)" says, motions are typed during the hitstop of the hit before, and links come after recovery. All
13 connect. The damage is counted up to the last hit before any scene; the scene's own damage comes on top.

| Route | Result |
|---|---|
| Light: 5A > 5A > 5B > TA | Connects, 4 hits, 100 |
| Low: 2A > 2B > 3C | Connects, 3 hits, 101 |
| Low into targeting: 2B > 3C (+ TA) > 22A | Connects, 3 hits, 112, then the watch. The cue is let go as 3C starts, so it lands in the sweep's start-up (a cue let go after the sweep lands finds a rival already down) |
| Medium: 5B (+ TA) > dash > c.C > 2C | Connects, 4 hits, 163. The cue is let go 8 frames after 5B touches, so it lands as the run starts |
| Launcher: c.C > 2C > jc > j.A > j.B > j.C > air throw | Connects, 6 hits, 250 |
| Aerial targeting: 5B (+ TA) > c.C > 2C > jc > j.B (+ TA) > j.C > air throw | Connects, 8 hits, 292 |
| Ground: c.C > 5B (+ TA) > 6B (+ TA) > 6C > PA | Connects, 7 hits, 244 (214C cancelled from 6C, then E) |
| Corner: c.C > 2C (+ TA) > 6C (+ TA) > 214C > PA > wall splat | Connects, 7 hits, 261, "Wall splat!". The Showstopper splats a rival it sends into a wall within 2 m, in a combo (not as the first hit) |
| Metered: 5B (+ TA) > dash > c.C > 2C > TA > 236236C | Connects, 9 hits, 264 before the applause scene |
| Full-screen: Typecast > Limelight > PA > PA > Thunderous Applause | Connects across the stage, 181 before the scene |
| Roman Cancel: 6C (+ TA) > Red RC > dash > c.C > 2C > aerial | Connects, 7 hits, 276, "Red Roman Cancel" |
| Resource-positive: c.C > 5B (+ TA) > 3C > partial recharge | Connects, 4 hits, 157, then 22A |
| Ultimate conversion: heavy counter hit > PA > Perfect Timing > The Perfect Punchline | Connects with training's refill, 5 hits, 159 before the scene. In a match it needs more than the 100 Tension the gauge holds: Perfect Timing spends 25 and the hits give back 20, so he reaches the Punchline with 95 and the spec's "ensure resource availability" refuses it. The functional route in a match (the spec: "identify a functional alternate route"): heavy counter hit > PA > PA > The Perfect Punchline, 100 Tension, checked without the refill |

### Spec route fits (before he shipped)

Each fix below puts in a property the spec gives that the data had missed. No number the spec states was changed,
and nothing shipped has been retuned.

| Fix | Spec source | Label |
|---|---|---|
| 6C could not be chained into at all (`chainIn: false`); it now only refuses to chain *out* into lighter normals | 6C: "limited Reverse Beat access"; routes 2C > 6C and 6B > 6C | [S] |
| Limelight's recovery lets a Showstopper fire and cancels into Wind the Watch / Between Acts | "E during 214C" is the Precision Impact; Steady Aim "can be canceled into Recharge / Focus" | [S] |
| Typecast's arc (gravity 6 → 9, start height 1.5 → 1.3 m, EX launch 2.5 → 3.0) so it comes down on a standing rival from 1.5 to 6.6 m. It had flown over them at mid range, and it still passes over a crouching rival up close | "A slow arcing orb"; the full-screen route starts with it | [P] |

## Validation (combat-spec section 12 and specification section 39)

All automated, in the repository's `tests/`: `tests/browser/heretic/`, 161 scenarios, and `tests/browser/mech.js`,
55 universal ones. Bulwark's 133, Myriad's 137 and Ordeal's 132 are rerun after every engine change.

| Check | Result |
|---|---|
| Every normal, command normal, jumping attack and throw comes out from its command and hits; proximity c.C / f.C; overhead and lows; 4[C] charged; 2C jump cancel; 6A beats a jump; 6C crumple on counter hit; j.6C wall bounce | Pass |
| Holding E doesn't change the normals | Pass |
| E: press and release fire one cue; a tap is a short hold; one press, one cue; holding fires nothing | Pass |
| 236C and 214C; 2E and 4E dismiss; j.4E is a cue | Pass |
| The Spotlight follows the rival; it settles over time; a dash and a cue shake it; precision settles faster; a curse makes it settle faster; the curse wears off | Pass |
| Composure drains and recovers within 0-100; empty Composure ends targeting and rests | Pass |
| Cues: none at 0 ("No cues"), never above six ("Cues full") | Pass |
| Wind the Watch: single, held, EX | Pass |
| Between Acts: plain and EX | Pass |
| No guard while targeting; guard back after dismissal | Pass |
| Cues during 5B, during a roll and in the air; none during a move that doesn't allow it; none while hit | Pass |
| Each Spotlight is drawn for its own player | Pass |
| Typecast: lob, no damage, the curse; on block, none unless EX (8 s); the arc; the Spotlight settles twice as fast | Pass |
| Pratfall: rolls through, under a shot, throw-invulnerable; the EX passes through shots, costs 25 Tension, no cue from its E | Pass |
| Understudy: costs 8 % (76), one at a time, takes a strike, takes a shot, fades, never takes his last point; EX two hits, 5 s, 4 % (38) | Pass |
| False Exit, Marked for Trouble (and it fading), Falling Star (and needing a cue) | Pass |
| Perfect Timing: three impacts, 2 cues, 20 Composure, 25 Tension; crushes a guard; needs two cues | Pass |
| Method Acting and The World Is a Stage: durations, effects, they don't stack | Pass |
| Thunderous Applause: the scene, about 30 %, cues back; blocked, no scene; Composure not restored; no Roman Cancel | Pass |
| The Perfect Punchline: the grey world, about 45 %, cues and Composure back, the understudy gone; needs full Tension; blocked, only the first impact | Pass |
| Input (section 35): 236236E with and without targeting; 236B+E / 214B+E while targeting; a release inside an attack; E held with the dash, throw, Roman Cancel and Burst | Pass |
| Shield from targeting (a delay, no cue); Shield and Shield Counter | Pass |
| Reverse Beat: a cue doesn't refresh a string | Pass |
| Roman Cancel: no cues or Composure back, no second understudy, no second impact; it doesn't cut a cue's recovery | Pass |
| Both facings: the cue lands, 2E and 4E dismiss; one double jump and one air dash a jump | Pass |
| Projectile rule: no cue while Typecast is out (the press is used up); no Typecast while a cue is live; Perfect Timing and Thunderous Applause refused while Typecast is out (nothing spent); a cue goes once it has resolved | Pass |
| The spec's 13 combo routes | Pass (as noted above) |
| Validator (`tests/unit/validate-caprice.mjs`): errors and warnings | None |
| CPU matches (`sim.js`): Caprice vs Caprice, vs Bulwark, vs Ordeal | Clean, no page errors; the CPU targets, winds the watch and curses |
| Two at once (`projsim.js`): Caprice vs Myriad, Ordeal vs Caprice | Never more than one out |
| CPU against projectiles (`aiproj.js`, Caprice vs Bulwark) | No errors |
| Contact audit, gait | Above |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for:

- the frame data above, except 5A's start-up (5) and Wind the Watch's 8 / 10 / 5, which are the spec's;
- the Spotlight's stabilisation, tracking and instability kicks, its entry and exit frames, the E buffer and the
  Shield delay;
- Composure's 45-frame rest and the 10 needed to re-enter;
- the shows' strengths (Method Acting's drain × 0.35; both shows' stabilisation × 0.6);
- the impacts' radii and damage (cue 30, Showstopper 45, Perfect Timing 3 × 30);
- Typecast's speed and arc;
- the roll's and False Exit's distances and frames;
- the mark's 2.2 m and 10 s;
- the understudy's 3 s (EX 5 s);
- the CPU's habits;
- the assist (a lobbed orb).

The spec's own values [S]: six cues; Composure 100 with drains 3 and 8 a second, costs 6 and 14, recovery 8 a second,
Between Acts +50; the Understudy's 8 % (EX 4 %); 25 / 50 / 100 Tension; the supers' damage, the middle of the spec's
shares (Thunderous Applause 315 of 28-35 %, The Perfect Punchline 465 of 43-50 %).

## Fixed after he shipped (owner request: fix what doesn't work; not balance)

- **The corner route's wall splat.** The spec's corner route ends "> PA > Wall Splat", and its route rules say to
  adjust eligible hit reactions where a route can't connect. The Showstopper now splats a rival it sends into a wall
  within 2 m, in a combo (data `onWall`, the same rule Halcyon's j.6C uses for its corner bounce). Mid-screen, and
  as the first hit, it is as before. 7 hits, 261.
- **The low confirm into targeting.** The cue in "3C (+ TA)" is let go as the sweep starts, so it lands in the
  sweep's start-up; the test let go after the knockdown. 3 hits, 112. No data changed.
- **The ultimate conversion** in a match: the spec's route can't reach 100 Tension for the Punchline (above); the
  alternate route that does is now checked without the refill. No data changed.
- **The intro** now has the "looking the wrong way" beat; **victory 2** is the conjured armchair.

## Not done, or done differently

- **Typecast and a cue together**: the spec lets a cue strike while the curse orb is still flying. The owner's
  projectile rule, which is newer, makes the cue wait until the orb has resolved.
- **The spec's ultimate conversion as written** needs 105 Tension or more at once in a match (above).
- **Sound**: synthesised effects only; no voice.
