# Ruckus: the Uninvited Guest

The owner's eighth fighter, from the NEON_HAVOC specification (`spec-neon_havoc.txt`). In code the key is `ruckus`,
data in `js/ruckus.js` (its new data keys are documented at the top of that file), her body and the Mitt in `js/gear.js`
(`ruckus`), the Tin Toads in `js/beasts.js` (`toad`), poses in `js/anim.js`, and the energy modes, Excitement, Sugar Rush,
the traps, the bursting, bouncing and beam shots, the movement slow, the leaps and their follow-ups, Everybody Get Down,
the scenes, HUD, training readout, CPU, intro and victories in `js/game.js` ("the trap zoner").

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates League of Legends' Jinx: the manic young woman with huge blue braids and cloud tattoos who
switches between a minigun and a shark-faced rocket launcher (Pow-Pow, Fishbones, the Switcheroo), shoots an electric
pistol (Zap!), throws chomping grenades (Flame Chompers!), gets excited after a kill and fires a giant shark rocket
(Super Mega Death Rocket). The gameplay is kept. The identity is changed:

- **Name: Ruckus**, "The Uninvited Guest". Nobody invited her. She came anyway, with a gauntlet she built from a jukebox,
  a backpack that sings and a box of tin toads that bite. (The spec's playful, chaotic, attention-loving manner is kept;
  she is not cruel and never threatens anyone.)
- **Look** (about 160 cm, slender [S]): hot-pink hair in two big curly **pom-pom pigtails** (mint at the tips) with a
  blunt fringe and welding goggles pushed up on it, in place of the spec's long blue braids; mint eyes that glow pink in
  Sugar Rush (the spec's pink eyes when excited). A black crop tee with a doodled smiley, a purple mechanic's jumpsuit
  tied at the waist by its sleeves (the legs rolled to below the knee), a tool belt, mismatched striped knee socks and
  chunky boots. Marker **doodles** on her left arm (stars, a bolt, a smiley) in place of the cloud tattoos.
- **No guns.** Her right arm wears **the Mitt**, a chunky home-made gauntlet with hazard bands and an emitter ring at the
  knuckles; its lights are cyan in Rapid mode and magenta in Heavy. Every shot is energy off the Mitt: pellets, piñata
  constructs, lines of electricity. On her back a **boombox** with a cartoon face (its speakers are eyes).
- **No shark.** The rockets are grinning **piñata constructs**; the giant super rocket is a giant piñata. The chomping
  grenades are wind-up **tin toads** with no key.
- **Renamed** (the names that echo Jinx's kit; the rest are the spec's own and kept):

| Spec | Ours |
|---|---|
| Pow-Pow (Light / Medium / Heavy, Extended) | Popcorn (3 / 5 / 7, held) |
| Fishbones (Light / Medium / Heavy) | Piñata (short / mid / far) |
| Zap! (Horizontal / Anti-Air / Heavy / Charged) | Live Wire (straight / up / heavy / charged) |
| Flame Chompers! (Near / Medium / Far) | Tin Toads (near / mid / far) |
| Aerial Pow-Pow, Aerial Fishbones, Airborne Chompers | Aerial Popcorn, Aerial Piñata, Airborne Toad |
| Overdrive Pow-Pow / Fishbones / Zap / Chompers | Overdrive Popcorn / Piñata / Live Wire / Toads |
| Switcheroo (4E) | Remix |
| Get Excited (22E) | Sugar Rush |
| Get Even More Excited! (214214B) | Sugar High |
| Super Mega Everything! (236236C) | Piñata Supreme |
| Slip 'N' Slide (3B) | Slide Rule (the spec's name is a toy's trademark) |
| the minigun, the rocket launcher, the pistol | the Mitt |

Kept: Little Trouble, Street Smarts, Big Problem, Party Crasher, Quick Cast, Heavy Cast, Surprise!, Big Surprise!, Ankle
Trouble, Low Blow, Going Up!, Down You Go, Not So Fast, Running Riot, Full Send, Back Off!, Bad Idea, Pop-Up Party,
Flying Trouble, Spinning Kick, Crash Landing, Dropkick, Falling Disaster, Air Show, Say Cheese!, Wrong Way!, Free Fall,
Wake Up, Little Guys!, Triple Trouble, Bouncing Mayhem, Maximum Mayhem, Blast Off!, Here I Come!, Total Wipeout, Sky
High!, Emergency Exit, Double Trouble, Everybody Get Down!, Pink Lightning, The Biggest Party Ever.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above: about 160 cm, slender and athletic (0.93 of the standard height, 0.88 of its
   width). [S] the height and build; [A] the look is original.
2. **Personality.** Playful, loud, restless, attention-seeking, delighted by chaos; she talks to her toads and her
   constructs as if they were friends. [S]
3. **Archetype.** Projectile zoner, then trap and setplay specialist, then momentum rushdown (Sugar Rush). [S]
4. **Gameplay identity.** Control the stage with shots of every shape (pellets, bursting piñatas, bouncing balls, lines
   of electricity) and toads that wait; condition them with the modes; convert with long combos; when the Excitement
   fills, become a rushdown fighter for eight seconds. [S]
5. **Strengths and weaknesses.** On the select screen and move list, from spec section 1. [S]
6. **Movement.** Spec section 6, against the game's standard (walk 3.3, back 2.6, run 7, dash 12, air dash 8.5) [S];
   the standard itself is [P]:
   - health 900 (90 %) [S], damage 95 % [S];
   - walk 3.63 m/s (110 %), back 2.86 m/s (110 %), run 8.05 m/s and dash 13.8 m/s (115 %), backdash ×1.15 (115 %), air
     dash 9.35 m/s (110 %) [S];
   - jump start-up 3 frames ("fast": [S] the direction, [P] the 3), gravity 22.5 against 24 ("slightly below average":
     [S] the direction, [P] the value), air control 4 against 3 ("above average": [S] the direction, [P] the value);
   - a double jump, an air dash both ways, a super jump [S]; a **wall jump** (away + up near a wall, once a jump) [S];
     a **fast fall** (j.22, once a jump, no hitbox) [S]; j.22 with a button within 5 frames is an air toad, not a fast
     fall [A].
7. **Standing normals.** 5A Little Trouble (4 frames [S], rapid), 5B Street Smarts (6 frames [S]; in Sugar Rush it jump-
   and dash-cancels on contact), c.C Big Problem (lifts them, plus on block, jump-cancels on hit; launches higher in
   Sugar Rush), f.C Party Crasher (long; a counter hit wall-bounces), 5E Quick Cast (Rapid: three pellets) or Heavy Cast
   (Heavy: a construct that bursts), 6E Surprise! (her Dust: an overhead; held, Big Surprise! launches). [S]
8. **Crouching normals.** 2A Ankle Trouble, 2B Low Blow (low), 2C Going Up! (the launcher, an anti-air, jump-cancels on
   hit), 2E Down You Go (a long low sweep, a hard knockdown, cancels into a toad or a shot), 3B Slide Rule (a slide under
   highs, low). [S]
9. **Jumping normals.** j.A, j.B, j.C Crash Landing, j.2B Dropkick (a diving overhead, once a jump), j.2C Falling
   Disaster (straight down, an overhead, a ground bounce, once a jump), j.6C Air Show (a wall bounce), j.E Airborne
   Quick Cast (three pellets down, twice a jump) or Heavy Cast (a construct down, once a jump, a push back). [S]
10. **Command normals.** 6A Not So Fast (anti-air, upper body invulnerable 4-13), 6B Running Riot (an advancing knee,
    jump-cancels on hit), 6C Full Send (all in: a long lunge; a counter hit wall-bounces), 4B Back Off! (a kick as she
    steps back), 4C Bad Idea (slow, huge; a counter hit ground-bounces), 3C Pop-Up Party (an advancing launcher), 4E Remix
    (the mode switch). [S] the moves; [P] the frames.
11. **Proximity normals.** c.C and f.C (close inside 1.25 m). [S]
12. **Ground throws.** B+C / 6B+C Say Cheese!, 4B+C Wrong Way! (hard knockdowns). [S]
13. **Air throws.** j.B+C (j.6B+C, j.4B+C) Free Fall, down into the floor; it grabs a rival in hitstun, so it ends air
    combos (the spec's aerial route). [S]
14. **Specials.**
    - Popcorn 236A / B / C: 3, 5, 7 pellets; held, a pellet every 5 frames until let go (8 more at most; 4 in Heavy).
      [S] the move and the hold; [P] the numbers.
    - Piñata 214A / B / C: a construct that bursts close, at mid-screen, or across the stage (on them, a creature or a
      wall first); the burst is its only hit; a combo burst that sends them into a wall within 2 m bounces them off it.
      [S]
    - Live Wire 623A / B / C: a thin line first, then a line of electricity, there at once for a few frames: straight
      across, up at 40° (an anti-air that launches), or heavy (slows them); 623[C] charged up to 45 frames. [S]
    - Tin Toads 22A / B / C: near (0.9 m), mid (2.2 m), far (3.6 m); 22[B] Triple Trouble (all three); 22D Wake Up,
      Little Guys! (every armed toad bites now). [S]
    - Bouncing Mayhem 41236A / B / C: a grinning ball that bounces two, three or four times, off the walls too, then
      bursts. [S]
    - Leaps 421A Blast Off! (a hit where she stood, back and up), 421B Here I Come! (a big arc forward), 421C Total
      Wipeout (straight up on a burst that hits); one follow-up in the air: A (a punch), B (a diving kick, an overhead),
      C (straight down, a ground bounce), E (three pellets) or none (a real landing recovery). [S]
    - In the air: Aerial Popcorn j.236A / B / C (steep, balanced, shallow), Aerial Piñata j.214A / B / C, Airborne Toad
      j.22A / B / C (below her, a little forward, further), Sky High! j.623B (a line of electricity up at an angle). [S]
    - The mode chooses each special's version (`modeSet`): Rapid recovers faster and gains more Excitement, Heavy bursts
      bigger and harder (the Piñata, Heavy Cast) and starts slower. [S] the direction; [P] the values.
15. **EX specials** (25 Tension): Overdrive Popcorn 236A+C (nine bigger pellets that carry them), Overdrive Piñata
    214A+C (three bursts, a ground bounce), Overdrive Live Wire 623A+C (three shocks, slows them, the last staggers them
    on a wall), Overdrive Toads 22A+C (three big toads at once, no stocks, one formation at a time), Maximum Mayhem
    41236A+C (a big ball, a huge burst), Emergency Exit 421A+C (invulnerable 1-9, far back, not again for 1.5 s), Double
    Trouble 236B+E (six pellets, then a big piñata that wall-bounces). Air versions of Popcorn and Piñata. Without the
    Tension each does its plain version. [S]
16. **Supers** (50 Tension).
    - Piñata Supreme 236236C: a giant grinning piñata crosses the stage; if it hits, the scene (she laughs at the camera
      while it bursts on them again and again), 28-35 % in all [S]; Excitement after.
    - Everybody Get Down! 214214A: toads and constructs rain in one after another for 3 s, each where they stand when
      its turn comes; all mid, one at a time (never two guards at once); a projectile under the rule while it rains. [S]
    - Sugar High 214214B: Sugar Rush at once without the Excitement, and a toad stock back; over a running one, the
      time used comes back (up to 3 s, never past 10 s in all; the speed doesn't stack). [S]
    - Pink Lightning 236236A: a fast wave of pink electricity across the whole stage, eight hits, the last launches them
      off a wall, 25-31 % [S]; blockable.
    - No Roman Cancel once a scene connects. [S]; [A] the scenes' look.
17. **Ultimate.** The Biggest Party Ever 214214C (full Tension): calm for once, she tosses a tiny toad at them; if it
    touches them, the party (43-50 % [S]). Her traps go as it starts; after it her stocks are full and Sugar Rush begins
    (in Sugar Rush, it fills back up). A knockout with it has its own victory. [S]
18. **Unique mechanics.** Two energy modes, Excitement scored for variety, Sugar Rush, trap stocks with manual
    activation, bouncing and bursting shots, beams, a movement slow, leaps with follow-ups, a wall jump and fast fall.
    [S]
19. **Character resources.** The mode tag (Rapid / Heavy) and the Mitt's lights, the Excitement gauge (it becomes Sugar
    Rush's timer while it runs), three pink toad pips (hollow while a toad is out). [S]
20. **Armour and invulnerability.** No armour [S]. Invulnerability: 6A (upper body 4-13), Emergency Exit (1-9) [S] which
    moves, [P] the frames. 3B low profile 3-15. Remix has none [S].
21. **Cancel routes.** Spec section 30: Reverse Beat chains among the normals (each once a string), special and super
    cancels. Limited access: nothing chains into 6C or 4C [S]. A Remix out of a normal or a shot's active or recovery
    frames, hit or not ("designated projectile recovery") [S]; 2E cancels into a toad or a shot [S]; 4C into Live Wire
    [S]; Popcorn into a Piñata once its volley has resolved (the spec's corner route) [S]. Sugar Rush adds one more
    movement cancel a combo (a dash, an air dash, a jump or a Remix out of a move that made contact) and 5B's and 6B's
    rush cancels [S].
22. **Combos.** All 24 routes of spec sections 32-34 tested in the engine, and its two setups; see "Combo routes". [S]
23. **Pressure.** Toads where they'll walk, Popcorn streams, piñatas that burst at a chosen range, Bouncing Mayhem over
    a knockdown, Live Wire's slow, the 6E and j.2B / j.2C overheads, 3B under highs, Everybody Get Down over a knockdown,
    Sugar Rush's dash cancels. [S]
24. **Defence.** 6A, 2C, Live Wire (up) and Sky High! against jumps, the leaps to get away, Emergency Exit (her only
    reversal: "limited conventional defensive reversals"), the universal Shield, Faultless Defense, Burst. [S]
25. **Advanced techniques** (move list → Techniques): energy modes, Excitement, Sugar Rush, Tin Toads, leaps, wall jump
    and fast fall. [S]
26. **Animation.** Her own poses: the springy stance, the aim with the Mitt (level, down, up), the toss, the lob, the
    Remix twirl, the laugh, the peek, the beckon, the slam down, the up-swing, the hop, sitting; the pigtails bounce with
    her step. Every toad hops, arms (its mouth opens), waits, bites and winds down. [S] described; [A] drawn.
27. **Visual effects.** Cyan, pink and white pellets, grinning piñatas and their confetti bursts, the bouncing ball,
    pink and cyan lines of electricity after a thin line, the slow's sparks on them, Sugar Rush's pink eyes and
    afterimages, the scenes' confetti and fireworks. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [S] 5A and 5B; [P] the rest.
30. **Balance.** Health 90 % and damage 95 % are built into the numbers [S]; nothing multiplies them again. Nothing has
    been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 42 (see "Validation"). [S]
32. **Input compatibility.** Spec section 43: see "Input". [S]
33. **Implementation.** Data in `js/ruckus.js`, presentation and systems in `js/game.js`, `js/anim.js`, `js/gear.js`,
    `js/beasts.js`; checks in `tests/browser/ruck/`. [S]

## Resources (specification sections 10-11)

- **Energy modes** [S]: Rapid at the start of every round; 4E (Remix) switches, with its own frames (5 start-up, 9
  recovery [P]; 3 and 6 in Sugar Rush), from neutral, out of a normal, or out of a shot's active or recovery frames. It
  gives no invulnerability, erases no recovery (out of a whiffed 6C it is refused) and frees no projectile [S]. 5E and
  j.E are a different move in each mode; Popcorn, the Piñata and the leaps' shot take the mode's version.
- **Excitement** (0-100, starts at 0) [S]: a light hit 1, medium 2, heavy 4, special 5, a toad's bite 8, a counter hit
  +5, an overhead +5, a throw 6, a wall bounce 5, a wall break 15, a super 10, a third kind of attack in one combo +5
  ("Variety!") [S]. Once a use (a multi-hit move scores once) [S]; her last few scoring moves score less when repeated
  (1, 0.6, 0.35, 0.2) [S] the rule, [P] the values; 40 a combo at most [P]. 300 frames without a gain, then 3 a second
  away [S]; never in a cinematic [S]. It carries into the next round, as Tension does ("it does not decay during round
  transitions" [S]); a Sugar Rush running when the round ends ends with it, and the gauge is empty, as when it runs out [A].
- **Sugar Rush** (22E at 100) [S]: 480 frames; walk +15 %, back +10 %, run and dash +20 %, air dash +15 % [S]; her
  shots and some normals recover faster (`rush` versions) [S] the direction, [P] the values; toads arm in 0.6 of the
  time and stocks come back twice as fast [P]; one extra movement cancel a combo [S] the direction, [P] the one. The
  gauge counts it down; gains stretch it (by 1.5 times the gain in frames, 120 frames more at most, 600 in all) [S] the
  120 and 600, [P] the 1.5. It can't be stacked; at the end, "Calm again". Her eyes glow pink.
- **Toad stocks** [S]: three, all at the start; a toad spends one; it comes back 60 frames after its toad has gone
  (bitten, expired, destroyed) [S] "a short regeneration delay", [P] the 60. With none: "No toads", and the press is
  used up.
- **Tin Toads** [S]: lobbed to a spot (or dropped from the air), armed 25 frames after landing, then waiting 300 frames
  for her rival to step near (0.5 m) or for 22D; a toad doesn't bite a rival in the air (it waits), except one falling
  onto it in a juggle (in hitstun, coming down, under 0.6 m) [A] (the spec's Overdrive route needs the bite as they come
  down). The bite: 40 damage, held standing 44 frames [P]; each later bite in one combo does 0.7 times the damage and
  holds 0.75 times as long [S] "multi-trap combo limitations", [P] the values. One hit destroys a toad (two for an
  Overdrive one). Three toads out at most [S]; one Overdrive formation at a time (a new one replaces the old) [S].
- **The movement slow** (heavy Live Wire, Overdrive Live Wire) [S]: 15 % for 90 frames (charged: 25 % for 120) of
  walking, running, dashes, jumps and air control only; it never stacks; 60 frames of resistance after it [S] the rule,
  [P] the values.

## Input (specification section 43)

The spec's priority list holds: the universal defensive overrides, the ultimate, supers, EX moves, 22E, the leaps'
follow-ups, 22D, the half-circle, dragon-punch and quarter-circle specials, the 22 specials, universal button pairs, the
mode switch, command, proximity and plain normals. Specifics:

- 22E is Sugar Rush, never 2E; below 100 it is refused ("Not excited yet") and the press is used up.
- 236B+E is Double Trouble, never a Quick Cast; 4E is the Remix, never a 5E.
- j.22 waits 5 frames for a button: j.22A / B / C is an air toad, j.22 alone a fast fall.
- A leap's A, B, C or E is its follow-up, once.
- A 6C or 4C pressed during a string can't chain (limited access): the C comes out as her plain c.C or f.C.
- Each is a check in `ruck/smoke.js`, `ruck/sys*.js` and `ruck/mirror.js`. [S]

## Projectile rule (owner, every fighter)

Quick Cast, Heavy Cast, Popcorn (held or not: one volley), the Piñata, Live Wire, Bouncing Mayhem, the leaps' shot, every
aerial shot, Sky High!, every Overdrive shot, Double Trouble (its six pellets and the piñata are one volley), Piñata
Supreme, Everybody Get Down (while it rains), Pink Lightning, the ultimate's toad and the Tin Toads are projectiles: a
second waits until the first has resolved ("Still out"; the press is used up).

- **A toad** counts while it is thrown and arming; once it waits on the floor it no longer holds back her other shots
  [A]. Without this, a toad placed would stop her shooting for up to five seconds, and the spec's routes (a toad, then a
  shot) could not happen. **This is the open question in CLAUDE.md (placed traps that wait for the rival)**: the owner
  may want it the other way.
- **What changed from the spec**: the spec lets a toad, a Piñata and a stream of pellets fly together, and its corner
  route cancels Popcorn straight into a Piñata. Under the rule a shot waits for the last one (a toad only until it is
  armed), and Popcorn cancels into a Piñata only once its pellets have landed (the route still connects: "Combo
  routes").
- A reflected shot is the reflector's (Halcyon's Still Water): once reflected, hers have resolved and she can shoot
  again (`ruck/mirror.js`).

## Intro and victories (specification section 39)

- **Intro**: the stage empty; a tin toad hops on and looks round; a second hops on from behind; a burst of colour and
  confetti between them; she is there, laughing: "Ha! Did I miss the start?"; she catches a toad and holds it beside her
  face, looks at them: "You look fun." [S]
- **Victory 1**: she dances; three toads copy her (badly): "Everybody, again!" [S]
- **Victory 2**: she walks up to the beaten rival (at most 1.6 m, stopping 1.1 m short), holds up a toad and praises
  it: "Who did great? You did great." Then argues with it: "...What do you mean, you did all the work?" "Fine. We both
  did." [S]
- **Victory 3**: she sits on the floor; a big grinning piñata construct appears beside her and she chats to it while it
  pulls faces: "So then I said..." "Right? RIGHT?" [S]
- **Sugar Rush victory**: she zips round the stage leaving pink afterimages, stops, looks straight at the camera and
  laughs as fireworks of colour fill the screen: "AGAIN! AGAIN!" [S]
- **Ultimate victory**: she keeps the scene's last pose (sitting); a tiny toad hops up and lets out a puff of colour; she
  jumps ("Eep!") and bursts out laughing. [S]
- **Beaten**: a toad comes to sit with her. [A]
- The lines are ours [A].

## Frame data

From the data (`node tests/unit/fdtable-ruckus.mjs`). Shots, traps and moves that only move show "—" where it depends on
where the shot meets them. Rapid mode's version unless marked.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Little Trouble | `5A` | 4 | 2 | 8 | 0 | +3 | 21 | mid |  |
| Street Smarts | `5B` | 6 | 3 | 12 | -3 | +3 | 34 | mid |  |
| Big Problem | `c.5C` | 8 | 4 | 16 | +3 | — | 53 | mid | area: hits both sides |
| Party Crasher | `f.5C` | 11 | 4 | 22 | -9 | -6 | 51 | mid | area: hits both sides |
| Quick Cast | `5E` | 8 | 6 | 14 | — | — | 3×9 | mid | Rapid mode only; shot, 3 pellets; Sugar Rush: recovery 9 |
| Heavy Cast | `5E` | 14 | 2 | 20 | — | — | 44 | mid | Heavy mode only; bursts (44); Sugar Rush: recovery 14 |
| Surprise! | `6E` | 20 | 4 | 22 | -9 | -6 | 54 | high | hold E: charged at 24f |
| Ankle Trouble | `2A` | 5 | 2 | 8 | 0 | +3 | 19 | mid |  |
| Low Blow | `2B` | 6 | 3 | 11 | -2 | +1 | 29 | low |  |
| Going Up! | `2C` | 9 | 5 | 22 | -10 | — | 50 | mid | area: hits both sides |
| Down You Go | `2E` | 11 | 4 | 20 | -7 | — | 50 | low |  |
| Slide Rule | `3B` | 9 | 6 | 16 | -10 | -7 | 32 | low | low profile f3-15 |
| Not So Fast | `6A` | 9 | 4 | 17 | -7 | — | 38 | mid | upper inv f4-13 |
| Running Riot | `6B` | 12 | 3 | 15 | -6 | -3 | 36 | mid |  |
| Full Send | `6C` | 17 | 5 | 26 | -12 | — | 70 | mid | area: hits both sides |
| Back Off! | `4B` | 9 | 3 | 13 | -4 | -1 | 30 | mid |  |
| Bad Idea | `4C` | 21 | 4 | 28 | -13 | — | 90 | mid | area: hits both sides |
| Pop-Up Party | `3C` | 12 | 5 | 21 | -9 | — | 50 | mid | area: hits both sides |
| Remix | `4E` | 5 | 1 | 9 | — | — | — | — | Sugar Rush: start-up 3, recovery 6 |
| Flying Trouble | `j.A` | 5 | 3 | 8 | -1 | +2 | 20 | mid |  |
| Spinning Kick | `j.B` | 7 | 4 | 11 | -3 | 0 | 30 | mid |  |
| Crash Landing | `j.C` | 9 | 4 | 14 | +3 | +2 | 47 | mid |  |
| Dropkick | `j.2B` | 8 | 8 | 6 | — | — | 34 | high | once a jump |
| Falling Disaster | `j.2C` | 10 | 6 | 8 | — | — | 48 | high | once a jump; area: hits both sides |
| Air Show | `j.6C` | 10 | 4 | 14 | -1 | — | 48 | mid | area: hits both sides |
| Airborne Quick Cast | `j.E` | 8 | 6 | 10 | — | — | 3×9 | mid | Rapid mode only; shot, 3 pellets |
| Airborne Heavy Cast | `j.E` | 12 | 2 | 14 | — | — | 46 | mid | Heavy mode only; bursts (46); once a jump |
| Say Cheese! | `B+C` / `6B+C` | 2 | 2 | 24 | — | — | 72 | throw |  |
| Wrong Way! | `4B+C` | 2 | 2 | 24 | — | — | 72 | throw |  |
| Free Fall | `j.B+C` / `j.6B+C` / `j.4B+C` | 2 | 2 | 20 | — | — | 70 | throw |  |
| Popcorn (3) | `236A` | 11 | 8 | 14 | — | — | 3×11 | mid | shot, 3 pellets; held: a pellet every 5f, up to 8 more; Rapid: recovery 11; Heavy: start-up 14; Sugar Rush: recovery 8 |
| Popcorn (5) | `236B` | 13 | 14 | 17 | — | — | 5×10 | mid | shot, 5 pellets; held: a pellet every 5f, up to 8 more; Rapid: recovery 14; Heavy: start-up 16; Sugar Rush: recovery 10 |
| Popcorn (7) | `236C` | 15 | 20 | 22 | — | — | 7×9 | mid | shot, 7 pellets; held: a pellet every 5f, up to 8 more; Rapid: recovery 18; Heavy: start-up 18; Sugar Rush: recovery 14 |
| Piñata (short) | `214A` | 10 | 2 | 20 | — | — | 58 | mid | bursts (58); Rapid: recovery 24; Sugar Rush: start-up 8 |
| Piñata | `214B` | 11 | 2 | 22 | — | — | 64 | mid | bursts (64); Rapid: recovery 26; Sugar Rush: start-up 9 |
| Piñata (far) | `214C` | 20 | 2 | 28 | — | — | 76 | mid | bursts (76); Rapid: recovery 32; Sugar Rush: start-up 16 |
| Live Wire | `623A` | 14 | 6 | 28 | — | — | 52 | mid | a beam; 14 m at 0° |
| Live Wire (up) | `623B` | 11 | 6 | 26 | — | — | 54 | mid | a beam; 9 m at 40° |
| Live Wire (heavy) | `623C` | 20 | 8 | 30 | — | — | 68 | mid | a beam; 14 m at 0°; hold C: charged at 45f; slows them 90f |
| Tin Toad (near) | `22A` | 10 | 2 | 14 | — | — | — | — | 1 toad stock; a toad at 0.9 m |
| Tin Toad | `22B` | 12 | 2 | 16 | — | — | — | — | 1 toad stock; a toad at 2.2 m; hold B: charged at 12f |
| Tin Toad (far) | `22C` | 14 | 2 | 18 | — | — | — | — | 1 toad stock; a toad at 3.6 m |
| Wake Up, Little Guys! | `22D` | 8 | 2 | 14 | — | — | — | — | Sugar Rush: start-up 5 |
| Bouncing Mayhem (low) | `41236A` | 12 | 2 | 18 | — | — | 56 | mid | bounces 2, then bursts (56) |
| Bouncing Mayhem | `41236B` | 14 | 2 | 20 | — | — | 60 | mid | bounces 3, then bursts (60) |
| Bouncing Mayhem (high) | `41236C` | 17 | 2 | 24 | — | — | 64 | mid | bounces 4, then bursts (64) |
| Blast Off! | `421A` | 7 | 3 | 1 | — | — | 36 | mid | area: hits both sides |
| Here I Come! | `421B` | 6 | 1 | 1 | — | — | — | — |  |
| Total Wipeout | `421C` | 8 | 3 | 1 | — | — | 40 | mid | area: hits both sides |
| Leap: Punch | `j.A` | 5 | 3 | 9 | +5 | +8 | 24 | mid | once a jump |
| Leap: Dive | `j.B` | 7 | 10 | 6 | — | — | 40 | high | once a jump |
| Leap: Crash | `j.C` | 10 | 6 | 8 | — | — | 52 | high | once a jump; area: hits both sides |
| Leap: Shot | `j.E` | 8 | 6 | 10 | — | — | 3×11 | mid | shot, 3 pellets; once a jump |
| Aerial Popcorn (steep) | `j.236A` | 9 | 8 | 10 | — | — | 3×11 | mid | shot, 3 pellets; once a jump |
| Aerial Popcorn | `j.236B` | 10 | 10 | 10 | — | — | 4×10 | mid | shot, 4 pellets; once a jump |
| Aerial Popcorn (shallow) | `j.236C` | 11 | 12 | 10 | — | — | 5×9 | mid | shot, 5 pellets; once a jump |
| Aerial Piñata (down) | `j.214A` | 12 | 2 | 14 | — | — | 62 | mid | bursts (62); once a jump |
| Aerial Piñata | `j.214B` | 13 | 2 | 14 | — | — | 64 | mid | bursts (64); once a jump |
| Aerial Piñata (far) | `j.214C` | 14 | 2 | 14 | — | — | 66 | mid | bursts (66); once a jump |
| Airborne Toad (below) | `j.22A` | 8 | 2 | 12 | — | — | — | — | 1 toad stock; a toad at 0.05 m |
| Airborne Toad | `j.22B` | 8 | 2 | 12 | — | — | — | — | 1 toad stock; a toad at 0.9 m |
| Airborne Toad (far) | `j.22C` | 9 | 2 | 12 | — | — | — | — | 1 toad stock; a toad at 1.9 m |
| Sky High! | `j.623B` | 10 | 6 | 16 | — | — | 48 | mid | a beam; 8 m at 40°; once a jump |
| Overdrive Popcorn | `236A+C` | 11 | 16 | 18 | — | — | 9×12 | mid | 25 Tension; shot, 9 pellets; no Tension: Popcorn (3) |
| Overdrive Popcorn (air) | `j.236A+C` | 10 | 16 | 12 | — | — | 9×12 | mid | 25 Tension; shot, 9 pellets; once a jump; no Tension: Aerial Popcorn |
| Overdrive Piñata | `214A+C` | 14 | 2 | 22 | — | — | 34 | mid | 25 Tension; bursts (34); no Tension: Piñata |
| Overdrive Piñata (air) | `j.214A+C` | 12 | 2 | 14 | — | — | 34 | mid | 25 Tension; bursts (34); once a jump; no Tension: Aerial Piñata |
| Overdrive Live Wire | `623A+C` | 10 | 12 | 26 | — | — | 3×30 | mid | 3 hits; 25 Tension; a beam; 16 m at 0°; slows them 90f; no Tension: Live Wire |
| Overdrive Toads | `22A+C` | 8 | 2 | 10 | — | — | — | — | 25 Tension; toads at 1, 2.2, 3.4 m; no Tension: Tin Toad |
| Maximum Mayhem | `41236A+C` | 12 | 2 | 22 | — | — | 80 | mid | 25 Tension; bounces 5, then bursts (80); no Tension: Bouncing Mayhem |
| Emergency Exit | `421A+C` | 6 | 3 | 1 | — | — | 30 | mid | invulnerable f1-9; 25 Tension; no Tension: Blast Off!; area: hits both sides |
| Double Trouble | `236B+E` | 12 | 24 | 26 | — | — | 7×10 | mid | 25 Tension; shot, 7 pellets; no Tension: Popcorn (5) |
| Piñata Supreme | `236236C` | 12 | 2 | 34 | — | scene | 30 | mid | 50 Tension; shot; cinematic |
| Everybody Get Down! | `214214A` | 10 | 2 | 20 | — | — | 34 | mid | 50 Tension; 6 drops |
| Sugar High | `214214B` | 8 | 2 | 10 | — | — | — | — | 50 Tension; Sugar Rush now (over a running one: time back) |
| Pink Lightning | `236236A` | 8 | 32 | 24 | — | — | 8×33 | mid | 8 hits; 50 Tension; a beam; 16 m at 0° |
| The Biggest Party Ever | `214214C` | 16 | 2 | 40 | — | scene | 20 | mid | 100 Tension; shot; cinematic |
| Sugar Rush | `22E` | 8 | 2 | 10 | — | — | — | — | needs 100 Excitement |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of `js/ruckus.js`
and of game.js's "the trap zoner" section.

- **Energy modes** (`modes`, a move's `mode` and `modeSet`, `type: 'emode'`): two versions of the move table on one
  button, a switch with its own frames, the device's parts recoloured.
- **A variety-scored gauge** (`excite`): gains by the hit's class, once a use, less for repeats, a cap a combo, a bonus
  for a third kind of attack, decay after a pause, none in cinematics; `xcNeed` on a move.
- **A momentum install** (`formStart.kind: 'rush'`): the gauge becomes its timer, gains stretch it to a hard maximum, a
  move's `rush` version while it runs, one more movement cancel a combo, faster traps and stocks, `refresh` (Sugar High).
- **Traps** (`beasts` with `path: 'trap'`): thrown, armed, waiting, bite on proximity or command, hold the rival standing
  (`snare`), later bites in one combo weaker, stocks back after a delay (`stock`, `ret`); formations (`places`, `grp`).
- **New shots**: bursting (`blast`), bouncing (`bounce`, with a hit of its own on touching them), beams (`beam`, with a
  telegraph line), a volley's different last shot (`last`), an air shot's push back (`recoil`).
- **The movement slow** (`onHit.slow`), never stacking, with a resistance after it.
- **Leaps with one follow-up** (`hopOut`, `airAfter: 'hop'`) and an empty landing's recovery.
- **A raining super** (`type: 'party'`): drops at the rival's place one at a time.
- **Scenes that change the round** (`sceneClear`, `sceneAfter`: her traps go; stocks, Sugar Rush and Excitement after).
- **A wall kick** (`move.wall.kick`) and a fast fall that waits for an air-trap button (`move.ffDelay`).
- **A hit's own wall bounce** (`wbV: [back, up]`, default [3.4, 6.8]).
- **Every fighter**:
  - `lastHit` applies to the last hit of every multi-hit move (it had applied only to some kinds).
  - A spent beam or burst is no longer "out" under the projectile rule.
  - A run's leftover speed slides to a stop in idle (it had carried her on at full speed).
  - Dash momentum fades through a ground move instead of carrying on through a whole string; a move started from a run
    or its skid keeps the run's momentum.
  - An air dash in Sugar Rush refreshes the air normals (the spec's rush aerial route).
  - A trap's bite holds a rival in the air down to the floor (`snare`); a bouncing shot's touch and Everybody Get
    Down's drops are compiled as hits of their own (they had used raw data).
  - `onWall` works on bursts; Piñata bursts bounce a rival into a wall in a combo.
  - Excitement (any fighter with `excite`) carries into the next round, as Tension does.
- **Tools**: the route driver's `'tb'` (wait out a bite and its hitstop), `'po'` (wait for her shots to resolve);
  `oneCombo()` (every hit of a route in one combo); `showfilm.js` waits for each victory to end before the next, and
  says how long the round takes to go live after the intro.

## Contact (owner rule: every hit, grab and throw visibly touches)

Fixed while building her; the hips slides are visual only: 5A 0.6, 6E 0.8, 2E 1.2, j.C 0.45, j.2B 0.5, the leap's punch
0.6 and dive 0.5. Her construct strikes (c.C, f.C, 2C, 3C, 6C, 4C, j.2C, j.6C, the leaps' bursts and the leap's crash) are
area hits: the drawn construct is the hitbox.

- **Checked** (`tests/browser/contact.js ruckus testbed2`): worst shown gap 0.025 m, nothing flagged.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| Leap: Punch | 0.30 | -0.117 (overlap) |
| 2B | 0.17 | 0.025 |
| 5B | 0.16 | 0.013 |
| 6A, j.B | 0.14 | -0.121 (overlap), 0.010 |
| 6E (Surprise!) | 0.09 | -0.177 (overlap) |
| 4B, j.A | 0.08 | 0.012, -0.117 (overlap) |
| 6B, 2A, 2E | 0.07, 0.06, 0.05 | 0.000, -0.064, 0.011 |
| 3B, 5A, j.C, j.2B, Leap: Dive | 0.04 or less | 0.013 or less |

- **Throws** (`tests/browser/grabshot.js`): Say Cheese! holds them with both palms 0.14-0.15 m from the grip, Wrong Way!
  0.15-0.18 m, Free Fall 0.20-0.24 m all the way down.
- **Toads** lean into their bite (the engine's creature lean).

## Gait (owner rule: movement looks like the speed)

`gait: 'bounce', step: 0.62`: springy and quick, short steps up on the toes, a big bob, the knees kicking up, arms loose;
the pigtails bounce with her step. Her run leans into it. Measured (`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.57 m/s | 5.8 a second (about 0.62 m a step) | a springy bounce on her toes |
| Walk back | 2.81 m/s | 4.5 a second (about 0.62 m a step) | the same bounce, backing off |
| Run (66) | 7.92 m/s | 7.6 a second (about 1.04 m a step) | a leaning sprint |

## Combo routes (specification sections 32-34)

Tested in `tests/browser/ruck/combo.js`: a driver presses each part as a player would (motions typed during the hitstop
of the hit before, links after recovery, dashes buffered into the last frames). All 24 connect in full, each one unbroken
combo (`oneCombo()`: the combo counter never starts again). "Hits" is the combo counter at the end; damage is what they
had lost when the check ended.

| Route | Result |
|---|---|
| Light confirm: 5A > 5A > 5B > 236A | Connects, 6 hits, 100 |
| Low confirm: 2A > 2B > 2E | Connects, 3 hits, 98 |
| Medium confirm: 5B > c.C > 214A | Connects, 3 hits, 145 |
| Projectile confirm: 5A > 5B > 236B | Connects, 7 hits, 98 |
| Launcher: 5A > 5B > c.C > 2C | Connects, 4 hits, 155 |
| Aerial: 2C > jc > j.A > j.B > j.C > air throw | Connects, 5 hits with the throw, 204 |
| Extended aerial: 5B > c.C > 3C > jc > j.A > j.B > j.C > dj > j.B > j.C > j.214A | Connects, 9 hits, 296 |
| Jump-in: j.C > 5B > c.C > 2C > jc > j.A > j.B > j.C | Connects, 7 hits, 249 |
| Low slide: 3B > 5A > 5B > 214A | Connects, 4 hits, 133 (5A after 3B is a Reverse Beat) |
| Counter hit: CH 6C > wall bounce > dash > c.C > 2C > jc > j.A > j.B > j.C | Connects, 7 hits, 259. The counter hit is made by the dummy pressing 5C as 6C comes out |
| Anti-air: CH 6A > 623B > dash > 3C > jc > j.B > j.C | Connects, 5 hits, 214 |
| Toad 01: bite > dash > 5B > c.C > 2C > jc > j.A > j.B > j.C | Connects, 7 hits, 249 |
| Toad 02: bite > 623C > dash > 5B > 214B | Connects, 4 hits, 202 |
| Trap confirm 03: 2E > 22B > they rise > the bite > dash > c.C > 3C > jc > j.B > j.C | A setup, then a combo: the sweep's knockdown, then 5 hits from the bite, 261 in all. The mid-screen toad, as the sweep leaves them about 1.7 m away |
| Projectile conversion: Heavy Piñata > RRC > dash > c.C > 2C > air | Connects, 5 hits, 202 |
| Bouncing: Bouncing Mayhem > 5B > c.C > burst > 3C > air | Connects, 7 hits, 260 |
| Overdrive toads: 5B > c.C > 22A+C > 2C > jc > j.C > land, the bite > 214C | Connects, 7 hits, 300 (the toads bite as they come down) |
| Corner: j.C > 5B > c.C > 214A > wall bounce > 5A > 236B > 214C | Connects, 13 hits, 269. The Piñata waits for the pellets (the projectile rule) |
| Metered: 5A > 5B > c.C > 236A > 236236C | Connects, 10 hits, 224 |
| Ultimate: CH 4C > ground bounce > 623C > 214214C | Connects, 5 hits, 237 |
| Install activation: hard knockdown > 22E > dash > pressure | A setup: Sugar Rush over the knockdown, a dash to them before they're up, 5B as they rise and its Sugar Rush dash cancel |
| Rush ground: 5A > 5B > c.C > dash > 5B > 2C > jc > j.A > j.B > j.C | Connects, 8 hits, 245 (the dash is Sugar Rush's movement cancel) |
| Rush projectile: 236A > Remix > dash > 5B > c.C > 214B | Connects, 6 hits, 162 |
| Rush aerial: 2C > jc > j.A > j.B > j.C > air dash > j.A > j.B > j.214A | Connects, 7 hits, 222 |
| Rush toad: bite > dash > 5B > c.C > 236A > Remix > Heavy Cast > 236236C | Connects, 11 hits, 263 |
| Rush corner: j.C > 5B > c.C > 214A+C > ground bounce > dash > 3C > jc > j.B > j.C | Connects, 9 hits, 299 |

What made them connect (each [P] and commented in the data): 5B's hitstun 17 (5A > 5B > 236B); the pellets hold a
juggled rival at about their height (`onAir.float` 1.6); Popcorn cancels into a Piñata once its pellets have landed;
the Piñata bursts bounce them off a wall in a combo, 214A's low and fast so 5A reaches; the Overdrive Toads are quick to
throw (8 and 10 frames); Bouncing Mayhem's touch is a small hit with hitstun 32 that bounces it up off them; c.C lifts
them (0.3, 7); a toad bites a juggled rival coming down onto it. And engine fixes (above): a run's skid, momentum through
a string, the rush air dash, `lastHit` on every multi-hit, compiled bounce and party hits.

## Validation (combat-spec section 12 and specification section 47)

All automated, in the repository's `tests/`: `tests/browser/ruck/`, 152 scenarios, and `tests/browser/mech.js`, 55
universal ones. Bulwark's 137, Myriad's 137, Ordeal's 132, Caprice's 161, Halcyon's 184, Crucible's 184 and Exodus's 254
are rerun after every engine change.

| Check (spec section 47) | Result |
|---|---|
| Every standing, crouching, command and aerial normal and every throw comes out from its command (`ruck/smoke.js`) | Pass |
| Rapid and Heavy modes, the switch (its frames, no invulnerability, out of a normal or a shot, erases no recovery, frees no projectile) | Pass |
| Every Popcorn (held: Rapid 8 more, Heavy 4), every Piñata range, the bursts | Pass |
| Live Wire at every angle; the slow (movement only, no stacking, the resistance, it expires); charged | Pass |
| Toads at every distance; arming; stocks back; the limit; 22D (only armed toads); air toads; Triple Trouble; destroyed by a hit | Pass |
| Bouncing Mayhem bounces the same way every time, off the floor and the walls; shots go when they run out | Pass |
| Reflection (Halcyon's Still Water: hers become his, and she can shoot again) | Pass |
| Excitement: each gain, repeats score less, the 40 cap, the decay, none in a cinematic, carried into the next round | Pass |
| Sugar Rush: 100 needed, 480 frames, the speeds, the extension and its maximum, no stacking, its end; Sugar High | Pass |
| No infinite movement: one extra movement cancel a combo, the air actions once a jump | Pass |
| Every EX spends 25 Tension (the plain version without it); every super works; the ultimate's scene | Pass |
| Roman Cancel duplicates nothing (a toad tossed, a volley) | Pass |
| Reverse Beat (5B > 5A), each normal once a string, nothing chains into 6C or 4C | Pass |
| Shield against her pellets, a Piñata burst and a toad's bite | Pass |
| Delayed attacks keep their owner (a toad's bite counts in her combo, her Excitement; a rival's toad bites her, not its owner) | Pass |
| No permanent trap loops: three toads at most, weaker later bites, stocks only after a delay | Pass |
| No unintended input conflicts (22E, 236B+E, 4E, j.22, the leaps' follow-ups) | Pass |
| Both facings | Pass |
| Mirror match (each one's toads, stocks, Excitement and mode her own; the CPU against itself) | Pass |
| Across rounds and matches: what she leaves (waiting toads, the toad that sits with her when beaten) is gone by the next round and the next match (`ruck/rounds.js`) | Pass |
| Every other fighter (`sim.js`: CPU against Bulwark, Myriad, Caprice, Halcyon, Crucible and herself, one match each; Exodus and Ordeal, two each) | Clean, no page errors |
| CPU against projectiles (`aiproj.js`: her shots against Caprice, Halcyon's against her) | No errors |
| The HUD (mode tag, Excitement gauge, toad pips) and the training readout | Pass |
| The CPU uses her toads, shots, a Remix and Sugar Rush | Pass |
| The command list matches (generated from the data) | Pass |
| The spec's 24 combo routes and 2 setups | Pass (all) |
| Validator (`tests/unit/validate-ruckus.mjs`): errors | None |
| The select screen with her on the roster (`select.js`, real build: every mode, every legend's panel, picks by mouse) | 280 checks pass |
| Contact audit, throws, gait | Above |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for:

- the frame data above (but 5A's 4 and 5B's 6), and every move's damage (95 % of an average fighter's);
- the jump's 3 start-up frames, gravity 22.5, air control 4;
- Remix's 5 and 9 frames (3 and 6 in Sugar Rush); the Excitement repeats (1, 0.6, 0.35, 0.2) and the 40 a combo;
  Sugar Rush's 1.5 frames of extension a point, its faster recoveries, toads 0.6, stocks 0.5, one movement cancel a
  combo;
- the toads' 60-frame stock return, 40 damage, 44-frame hold, 0.7 and 0.75 for later bites, 0.5 m trigger; the
  Overdrive toads' 12-frame arming, two hits and 46 damage;
- the slow's 15 % for 90 frames (25 % for 120 charged) and 60 frames of resistance;
- the Popcorn hold (a pellet every 5 frames, 8 more, 4 in Heavy); the mode versions' values;
- 214A 10 and 214B 11 frames to start; 623C's hitstun 54; 623B's launch (1.2, 10); Bouncing Mayhem's touch (20 damage,
  hitstun 32, straight up, 3 for the low one) and 41236A's burst launch (0.5, 6); Overdrive Toads 8 and 10 frames; c.C's
  launch (0.3, 7); 5B's hitstun 17; the pellets' float 1.6; 214A's wall bounce (launch 5, 2; bounce 3.4, 4);
- Piñata Supreme 30 + 280, its hit height; Everybody Get Down's six drops and their timing; the ultimate 20 + 440, its
  toss's arc; Pink Lightning eight hits of 33; Sugar High's 180 frames back;
- the CPU's habits; the assist (a tin toad lobbed across the stage).

The spec's own values [S]: health 90 %, damage 95 %, the movement percentages, 5A 4 frames, 5B 6, Excitement's 100, 0
and every gain, the 300-frame pause and 3 a second, Sugar Rush's 480, 120 and 600 frames and its speeds, three toad
stocks, three toads out, one Overdrive formation, the toads' 25-frame arming and 300-frame wait, the damage ranges of
the supers (28-35 %, 25-31 %) and the ultimate (43-50 %), 25 / 50 / 100 Tension.

## Not done, or done differently

- **The look and the names** are new (above).
- **Projectile rule**: a toad counts only until it is armed; shots wait for each other; Popcorn waits for its pellets
  before a Piñata (above). The owner may want waiting toads to count too (the open question in CLAUDE.md).
- **Sound**: synthesised effects only; no voice.

## Fixed after release

- **A toad stayed on the stage after she had gone** (owner report). Beaten in a round that wasn't the last, she has a
  toad hop over and sit with her (her defeat scene). It lives 3.5 s, but the next round starts 2 s later; the new round
  built a fresh duel, the toad's own update stopped (it ran only while its duel was the current one) and nothing ever
  freed it, so it stayed on the stage for the rest of the session, through every later match. A new round now clears
  whatever the last round still has on the stage (props, creatures, shots and traps), for every fighter (game.js
  `newRound`). Checked by `ruck/rounds.js` (it fails without the fix).
- **Everybody Get Down! could start with her shots still out** (found by `projsim.js`, Ruckus against Palimpsest: the CPU
  cancelled Popcorn into it). Its rain counted once it fell, but the move itself (`type: 'party'`) wasn't one the
  projectile rule knew, so it was never refused. It is now (game.js `projMove`): with a shot, a toad or anything else of
  hers out, 214214A gives "Still out" and the press is used up, as this doc's projectile rule already said. Checked by
  `ruck/sys3.js` (it fails without the fix).
