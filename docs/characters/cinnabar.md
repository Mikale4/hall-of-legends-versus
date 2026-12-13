# Cinnabar: the Hungry Theorem

The owner's tenth fighter, from the VIOLET_APOCRYPHA specification (`spec-violet_apocrypha.txt`). In code the key is
`cinnabar`, data in `js/cinnabar.js` (its data keys are listed at the top of that file), her body, coat and claws in
`js/gear.js` (`cinnabar`, `cinnabarGear`, `clawHand`), the homunculi's figures in `js/gear.js` (`phAlbedo`, `phRubedo`,
`phNigredo`, `phPavo`), poses in `js/anim.js`, and the homunculi, the command dash, the OTG relaunches, the healing, Boiling
Point, the Perfect Shield and Q.E.D., the scenes, HUD, training readout, CPU, intro and victories in `js/game.js` ("the
hungry theorem").

Cinnabar is a woman and goes by she/her (the spec's "Gender: Female").

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Melty Blood's Vampire Sion (Sion Eltnam Atlasia's vampire self): the violet braid and beret,
the Etherlite threads, Terror News, Busy Bug, Replicant Conductor Osiris / Isis / Horus and its phantom replicas, Chain
Letter, Slide Air, Cruel Blood, Blood Heat and the "No Ark" Last Arc. The gameplay is kept. The identity is changed:

- **Name: Cinnabar**, "The Hungry Theorem". An alchemist who reached the last page of a forbidden formula and was changed
  by it. Cinnabar is the red ore of mercury: her two colours, vermilion and quicksilver. Cold, exact, a little amused; the
  hunger embarrasses her (the spec's detached scientist with a vampire's appetite is kept).
- **Look** (about 161 cm, short and slender [S]; 0.95 of the standard height, 0.88 of its width): pale, large
  crimson eyes with shadows under them. **Quicksilver hair** (silver with a steel sheen) cut at the jaw, and a long high
  tail tied with a vermilion ribbon, a brass pin through the knot (it swings). No beret: a **brass monocle** on a fine
  chain over her left eye. A **white alchemist's coat** worn open, its turned-up collar lined vermilion, its cuffs and hem
  stained vermilion; under it a black high-necked dress with vermilion piping and a vermilion cravat pinned with brass;
  black gloves; a black belt with a brass buckle and three vials on her right hip (vermilion, quicksilver, violet); black
  tights; black ankle boots with brass buckles.
- **The claws** [S] (the spec's "supernatural transformations"): hidden until she strikes. A great claw of black and
  vermilion swells over a hand for each claw attack (`claw: 'R' | 'L' | 'LR'` on the move) and goes again after it.
- **No Etherlite.** Her threads are **quicksilver**: silver threads that spin into a drill, wind into a lance, run under
  the floor and burst up as spikes, close round a rival, web the stage.
- **No phantom replicas of herself.** The four phantoms are **homunculi**, each named after a stage of the alchemists'
  Great Work and drawn as a see-through figure in its colour, standing up out of a pool of quicksilver: **Albedo** (white,
  the pale one, crouched, a flurry of claws), **Rubedo** (red, the crimson one, a rush), **Nigredo** (black-violet, tall,
  the midnight one, walks and strikes), **Pavo** (peacock blue, the azure one, a conductor that sends crystal shards).
- **Boiling Point** (the install): vermilion cracks of light on her cheeks and a ring of quicksilver drops turning behind
  her head.
- **Renamed** (the names that echo Sion's kit; the normals' names are the spec's own and kept, except the drill):

| Spec | Ours |
|---|---|
| Etherlite (threads) | quicksilver |
| Etherlite Drill (6B) | Quicksilver Drill |
| Phantom Direction (6E) | Catalyst |
| Command Dash (6+A+B) | Vermilion Surge |
| Terror News: Lie (236) | Solve |
| Terror News: Malice (623) | Coagula |
| Replicant Conductor: Osiris / Isis (214 / 421) | the homunculus calls (near / from afar) |
| Pale / Crimson / Midnight / Azure Phantom | Albedo / Rubedo / Nigredo / Pavo |
| Replicant Conductor: Horus (63214C) | Peacock's Tail |
| Busy Bug (236E) | Calcination |
| Aerial Busy Bug (j.236) | Sublimation |
| Etherlite Thrust (41236) | Quicksilver Lance |
| Chain Letter (22A/B/C) | Precipitate |
| Slide Air (j.214) | Distillation |
| Etherlite Restraint (214E) | Quicksilver Bind |
| Crimson Escape (421E) | Evaporate |
| Phantom Sacrifice (22E) | Dissolve |
| Enhanced Phantom / Distant Formation (214A+C / 421A+C) | Overclock Call / Overclock Cast |
| EX moves ("EX ...") | Overclock ... |
| Cruel Blood / Cruel Blood: Awakened | Transfusion / Total Transfusion |
| Nightmare Theater | Magnum Opus |
| Etherlite Catastrophe | Chain Reaction |
| Blood Heat | Boiling Point |
| No Ark (the Last Arc) | Q.E.D. |
| the Shield counter (no name given) | Vivisection |

Solve and Coagula are the alchemists' "solve et coagula" (dissolve and bind together); Calcination, Sublimation,
Precipitate, Distillation, Evaporate and Dissolve are their operations; Magnum Opus is the Great Work. Kept: Analytical
Jab, Predatory Knee, Double Claw, Devouring Claw, Crimson Descent, Crimson Eclipse, Low Predatory Kick, Hungry Advance,
Crimson Sweep, Fallen Calculation, Forward Claw, Ascending Rejection, Vampire Launcher, Blood Somersault, Corrupted Impulse,
the air normals (Descending Kick, Twin Claw, Crimson Somersault, Rising Fist, Predatory Dive, Nightmare Descent, Crimson
Orbit), the throws (Forced Experiment, Reversed Equation, Falling Nightmare) and Theorem of the Final Night.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above. [S] the height, build, colours (crimson, violet, black, white, pale skin), the claws;
   [A] the look is original.
2. **Personality.** Cold scientific concentration, detachment, irritation, a hunger she dislikes in herself, disturbing
   amusement. [S]
3. **Archetype.** Summon-assisted rushdown, vampiric setplay. [S]
4. **Gameplay identity.** The fastest dash on the roster and short, quick normals; a knockdown, a homunculus called while
   they are down, and its delayed blow covering her next mix-up; long air combos, OTG relaunches, healing supers. [S]
5. **Strengths and weaknesses.** On the select screen and move list, from spec section 8. [S]
6. **Movement** (spec sections 10 and 13) [S] against the game's standard (walk 3.3, back 2.6, run 7, dash 12, air dash
   8.5; the standard is [P]):
   - health 950 (95 %) [S];
   - walk 3.63 m/s (110 %), back 2.73 (105 %), run 9.1 and dash 15.6 (130 %), backdash 115 %, air dash 10.2 (120 %) [S];
   - gravity 22.5 against 24 ("a little below average": [S] the direction, [P] the value), air control 4.5 ("high");
   - a double jump, an air dash both ways, a super jump, a **fast fall** (j.22, once a jump, no hitbox) [S]; no wall jump [S].
   - **Vermilion Surge** (the command dash, 6+A+B): only in frames 10-19 of her forward dash [S]; 3.2 m on, through them
     (no collision on its frames) [S]; no attack until it ends [S]; not invulnerable [S].
7. **Standing normals.** 5A Analytical Jab (4 frames [S]), 5B Predatory Knee (6 [S]; +2 on block, jump-cancels on hit, a
   counter hit links into itself), 5C Double Claw (9 [S]; two swipes, the second the cancel point), 5E Crimson Descent (her
   Dust: an overhead claw). Held: 5[B] Charged Predatory Knee (lifts them), 5[C] Devouring Claw (one huge swipe, a counter
   hit wall-bounces), 5[E] Crimson Eclipse (launches, she follows). [S]
8. **Crouching normals.** 2A Low Predatory Kick (4 [S]), 2B Hungry Advance (6 [S], a lunging low), 2C Crimson Sweep (a
   low knockdown that also hits on the floor; jump-cancels on hit), 2[C] Charged Crimson Sweep (relaunches off the floor,
   once a combo), 2E Fallen Calculation (a long low sweep, a hard knockdown, cancels into a call). [S]
9. **Jumping normals.** j.A, j.B Twin Claw (a cross-up; double-jumps out on contact, air-dashes on hit), j.C Crimson
   Somersault (air-to-air; double jump or air dash on contact, a counter hit slams them into the floor), j.6A Rising Fist,
   j.2B Predatory Dive (a mid dive kick, not below 1.1 m [S], once a jump, hits them on the floor), j.2C Nightmare Descent
   (an overhead claw, a long landing), j.E Crimson Orbit (claws all round her, heavy wall damage). [S]
10. **Command normals.** 4B Forward Claw (anti-air ahead), 6A Ascending Rejection (anti-air, upper body out of reach 3-12),
    6B Quicksilver Drill (three hits; 6[B] four, a counter hit launches), 3C Vampire Launcher, 6C Blood Somersault (19
    frames, the spec's 18-22: an overhead flip over lows from frame 5; 6[C] slower and plus, a counter hit ground-bounces),
    4C Corrupted Impulse (a heavy lunge, wall damage, a counter hit ground-bounces; only from 5B, 5C and 2B [S]), 6E
    Catalyst. [S] the moves; [P] the frames.
11. **Proximity normals.** None given [S].
12. **Ground throws.** B+C / 6B+C Forced Experiment (pops them up a little: a homunculus can catch them, the spec's throw
    conversion), 4B+C Reversed Equation (sides switched, a hard knockdown). [S]
13. **Air throws.** j.B+C / j.6B+C Falling Nightmare and j.4B+C Falling Nightmare (back): 4 or 6 picks the way she
    throws them [S]; they recover as from any air knockdown [S] ("recover normally"); it grabs a rival in hitstun, so it ends
    air combos [S].
14. **Specials.**
    - Solve 236A / B / C: a claw swipe forward (quick, a combo ender), two hits that clash with a hit into their start-up
      (236[B]: bigger, a longer clash), a huge smash that knocks them away (a counter hit wall-bounces). [S]
    - Coagula 623A / B / C: rising claws, the upper body out of reach: quick; two hits that launch (jump-cancel on hit); a
      three-hit tower with nothing out of it at first. [S]
    - The homunculi: 214A / B / C calls Albedo, Rubedo or Nigredo close; 421A / B / C from afar (beyond them if they're
      near). 63214C Peacock's Tail calls Pavo (25 % Tension [S]). See "Homunculi". [S]
    - Catalyst 6E: a homunculus that's waiting strikes now. Dissolve 22E: one that hasn't struck bursts where it stands
      (a hit there, now). A press with none is used up ("Nothing to command", "No homunculus"). [S]
    - Calcination 236E: an enormous claw up and forward, a hard knockdown (her setup ender); 236[E] an overhead that lifts
      them. [S]
    - Sublimation j.236A / B / C: a great claw across the air (she stops in the air; B drifts back; C bigger, a counter
      hit wall-bounces), once a jump. [S]
    - Quicksilver Lance 41236A / B / C: she shoots forward 3, 3.2 or 4.4 m: A cancels into Coagula or Solve; B launches
      and jump-cancels on hit (41236[B] further, and on block too); C four hits that carry them. [S]
    - Precipitate 22A / B / C: quicksilver spikes burst up 1.3, 2.4 or 3.6 m ahead: a low that hits them on the floor
      and relaunches them, once a combo; jump-cancels on hit. [S] the move; [P] the distances.
    - Distillation j.214A / B / C: a dive that grabs on a hit (overhead); a slower unblockable dive grab on someone on the
      ground and not in hit- or blockstun, with a ring of quicksilver and a sound first (the spec's cue); further, an
      overhead knockdown. Once a jump. [S]
    - Quicksilver Bind 214E: a command grab (14 %, the spec's 13-16), not in the air or hit- or blockstun. Evaporate 421E:
      she slips back 2.3 m, the upper body out of reach 1-12. [S]
15. **Overclock (EX) specials** (25 Tension [S]): Overclock Solve 236A+C (three advancing swipes, strike-invulnerable
    1-6, launches, corner carry), Overclock Coagula 623A+C (invulnerable 1-12, unblockable in the air, it catches them:
    a hard knockdown), Overclock Call 214A+C (Albedo, then Rubedo 18 frames on), Overclock Cast 421A+C (Rubedo behind them,
    at their back), Overclock Calcination 236B+E (four hits, a launch), Overclock Sublimation j.236A+C (three claws, the last
    drives them into the floor), Overclock Lance 41236A+C (five hits that carry them across the stage), Overclock
    Precipitate 22A+C (three eruptions in a line; one more relaunch than a combo's one), Overclock Distillation j.214A+C
    (a big ender that leaves them down; held 6 she lands across them, 4 on her own side). Without the Tension each does its
    plain version. [S]
16. **Supers** (50 Tension [S]).
    - Transfusion 632146C: she crosses the gap and seizes them (unblockable; not in the air, not in hit- or blockstun);
      a circle of quicksilver, crimson light flows out of them into it: 26 % (the spec's 23-28), heals 5 % of her health
      [S].
    - Magnum Opus 236236A: the four homunculi stand up one after another, each with its blow (Albedo's flurry, Rubedo's
      launch, Nigredo's heavy blow, Pavo's shards); she is free soon after [S]. 27 % over the four (the spec's 23-30).
    - Chain Reaction 214214C: a web of quicksilver across the stage, a blockable first hit, then claw after claw and one
      blast: 33 % (the spec's 30-36) [S].
17. **Install and ultimates.**
    - **Boiling Point** 22D (100 Tension [S], 600 frames [S]): walk and dash +10 %, specials recover 15 % sooner,
      homunculi establish 25 % sooner and last 30 % longer [P]. 632146C becomes **Total Transfusion** (39 %, the spec's
      34-40; heals 11 %, the spec's 10-12; it spends what is left of Boiling Point [S]). "Cooled" when it ends.
    - **Q.E.D.** (the Last Arc): a **Perfect Shield** (a grounded Shield in its first 4 frames [P]; "Perfect Shield!") in
      Boiling Point, then E within the Shield counter's 15 frames: the stage goes dark and a giant claw of shadow comes down
      on them wherever they are; 32 % at the least, 53 % with all of Boiling Point left (the spec's 32 and 50-55); it spends
      the rest [S].
    - **Theorem of the Final Night** 236236E (the direct ultimate, 100 Tension [S]): a grid of quicksilver, a red moon, the
      four homunculi at once; 45 % (the spec's 42-48). Not in Boiling Point; it clears her homunculi [S].
18. **Unique mechanics.** Humanoid homunculi on the creature system (near / far / behind placement, per-homunculus
    persistence, Nigredo's pushbox), a command dash, a fast fall, OTG hits and relaunch limits, charged normals and
    specials, capped healing, a meter install with install-only supers, a Perfect Shield counter ultimate, a chosen landing
    side. [S]
19. **Character resources.** The Homunculus row (see "HUD"); Boiling Point's crimson bar; Tension. [S]
20. **Armour and invulnerability.** No armour [S]. Invulnerability: 6A (upper body 3-12), Coagula (upper body: A 1-9,
    B 1-8, C 6-14), Evaporate (upper body 1-12), Overclock Solve (strikes 1-6), Overclock Coagula (1-12), Overclock
    Calcination (strikes 1-4), Overclock Sublimation (1-6), Overclock Lance (strikes 1-9), Overclock Distillation (1-6),
    Transfusion and Total Transfusion (1-8), Chain Reaction (1-9), Q.E.D. (1-30), the Theorem (1-14), Vivisection (1-8);
    6C sails over lows 5-20. [S] which moves; [P] the frames.
21. **Cancel routes.** Spec section 45: Reverse Beat chains among the normals (the same normal twice doesn't chain;
    prorated); special and super cancels. Limited access: 4C only from 5B, 5C and 2B (`chainIn`) [S]; 2E into a call;
    5B, 2C, 3C, 4B jump-cancel on hit; j.B and j.C double-jump on contact and air-dash out [S]; Quicksilver Lance A into
    Coagula or Solve, not into itself [S]; 3C on block pushes her away and cancels into nothing [S].
22. **Combos.** The 36 routes of spec sections 47-51 (and the back air throw) tested; see "Combo routes". [S]
23. **Pressure.** A knockdown, a call, then a mix-up covered by its delayed blow (5E and 6C high, 2B and 2C low, the
    throw, Distillation's dive grab); Nigredo walling them in; Rubedo from behind (Overclock Cast); Pavo's high, middle and
    low waves; the command dash through them. [S]
24. **Defence.** 6A, 4B, Coagula and j.C against jumps; Evaporate; Overclock Coagula as a reversal; the Shield and
    Vivisection; Q.E.D. in Boiling Point; Faultless Defense, Burst. Needs meter to defend [S].
25. **Advanced techniques** (move list → Techniques): Homunculi, Catalyst and Dissolve, the command dash, charged
    normals, OTG, Boiling Point, healing, the fast fall. [S]
26. **Animation.** Her own poses: the slightly hunched stance, the claw wind-ups and swipes (forward, up, down, low, both
    hands), the drill, the lance, the rising claw, the flip, the dive, the orbit, the calls (an open hand, a cast, a
    conductor's raise), the snap and the clench, the vanish and the surge, the hand to her head, the hunger. The homunculi
    have their own (crouch, claws, rush, stand, steps, wind-up, smash, conduct, cast). [S] described; [A] drawn.
27. **Visual effects.** Black-and-vermilion claws and their arcs, quicksilver threads, drills, lances and spikes, the web,
    pools of quicksilver for the calls, vermilion afterimages, Boiling Point's cracks and ring, the crimson light of the
    transfusions, the dark stage and the claw of shadow, the grid and the red moon. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects; Distillation's dive grab has its own cue [S]. [A] no recorded audio or
    voice.
29. **Frame data.** Generated from the data, below. [S] the start-ups the spec gives; [P] the rest.
30. **Balance.** Health 95 % [S]; damage 90 % [S] and the supers inside the spec's ranges; nothing has been tuned. [S] the
    targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 59 (see "Validation"). [S]
32. **Input compatibility.** Spec section 60: see "Input". [S]
33. **Implementation.** Data in `js/cinnabar.js`, presentation and systems in `js/game.js`, `js/anim.js`, `js/gear.js`;
    checks in `tests/browser/alch/`, `tests/unit/validate-cinnabar.mjs`, `tests/unit/fdtable-cinnabar.mjs`. [S]

## Homunculi (specification sections 14-15 and 42-43)

Creatures on path `'phantom'` (game.js "the hungry theorem"): humanoid figures, see-through in their colour, that stand up
out of quicksilver where she calls them and act on their own while she moves freely once the call is over [S]. Each one's
states (spec 15) [S]: forming (pending in a group, then emerging), waiting, advancing (Nigredo walks, Rubedo rushes),
winding up, attacking, recovering, gone (done, interrupted, expired, dissolved, cleared). They are never hit by strikes
(the answer to one is the summoner) [A].

| | Placed | Acts | Its blow | Persistence (spec 42) |
|---|---|---|---|---|
| **Albedo** (214A / 421A) | 1.05 m ahead; from afar 3.4 m, beyond them if they're nearer | strikes where it stands after 7 frames | four hits of 13, long blockstun | gone if she is hit before it is done [S] |
| **Rubedo** (214B / 421B) | crouched beside her; from afar 3.6 m, beyond them (then it rushes at their back) | waits 44 frames, then rushes 4.6 m | a mid of 44 that launches | stays once 20 frames old [S] |
| **Nigredo** (214C / 421C) | 0.7 m ahead; from afar 3.6 m, beyond them | walks at 1.4 m/s; strikes within 1.25 m or at 64 frames | 56, sends them into a wall (a wall bounce) | stays once 10 frames old [S] |
| **Pavo** (63214C) | 0.95 m behind her | waves at frames 18, 34, 50 | crystal shards: high (22), middle (22), low (24, lifts) | stays through her being hit [S]; gone when its last wave is done [S] |

- **Nigredo's body** (spec 43) [S]: a pushbox from frame 25 (39 when called from afar): they can't walk through it. It
  gives way to a rival in the corner rather than push them out of the stage or trap them, and goes the moment Nigredo
  does.
- **Overclock Call** (Albedo then Rubedo, 18 frames on) and **Overclock Cast** (Rubedo behind them on a set beat; they
  guard the way it comes from) [S].
- **Magnum Opus**: Albedo at once, Rubedo at 22 frames, Nigredo at 44, Pavo at 60; super hits, scaled once [P]. Albedo
  stands up in 5 frames so the super carries a combo (the spec's "phantom super combo") [P].
- **Boiling Point**: they emerge and wait × 0.75, last × 1.3 [P].
- **Ownership**: each is its caller's; Catalyst and Dissolve ignore the rival's (a mirror match keeps them apart) [S].
- **A new round** clears them [S]; the Theorem clears them as it starts [S].

## Resources (specification sections 37 and 44)

- **Tension**: the universal gauge. Overclock 25, Peacock's Tail 25, supers 50, Boiling Point and the Theorem 100. [S]
- **Boiling Point**: 600 frames [S]; its own crimson bar (see "HUD").
- **Healing** (spec 44) [S]: Transfusion 5 %, Total Transfusion 11 % of her health, given once on the last blow of the
  scene; never more than 20 % in a round (190 here); past the cap, the rest of it, then "Sated" and nothing. None from a
  Transfusion that misses or is blocked. A new round resets it.

## Input (specification section 60)

The game's universal parser (`js/input.js`). Priorities follow the spec: the ultimate and supers (236236, 632146, 214214)
before specials; 41236 before 236 and 214; 623 before 236; 63214 before 214 and 236; 421 before 214; the double-downs
(22A/B/C, 22E, 22D) before the crouching normals; 6E (`prio: 60`) before the Dust; the universal chords. Points:

- **The held versions** (5[B], 5[C], 5[E], 2[C], 6[B], 6[C], 236[B], 236[E], 41236[B]): the button still held at a
  start-up frame (`tapHold`) [S] "hold", [P] the frame; 5[E] is the universal Dust charge.
- **6+A+B** is the command dash only in frames 10-19 of a forward dash; elsewhere A+B is the dash shortcut [S].
- **6E and 22E with no homunculus** are used up ("Nothing to command", "No homunculus"), never read as another move [A].
- **E after a Perfect Shield** is Q.E.D. only in Boiling Point; otherwise E is her Dust [S].
- **j.214A+C held 6 / 4** picks the landing side [S].

## Projectile rule (owner, every fighter)

Her homunculi and shots go through the engine-wide rule (one out at a time, "Still out" when refused): every call (214,
421, Peacock's Tail; a group call, the Overclock pair or Magnum Opus's four, is one volley), Pavo's shards (they count
until its last wave has resolved), Dissolve and Precipitate (impacts), and the assist's shards. Not projectiles: her own
claws and threads (her body: area hits drawn where they reach), the scenes.

What changed against the spec (tell the owner): the spec's "multiple phantom summons" (spec section 9) would let her
have, say, Pavo's shards and a Rubedo out together; here the second call waits for the first homunculus to be done. Route
07 ("Pavo, in behind the shards, Rubedo from afar") is played in that order: Rubedo is called once the last shard has
resolved. The Theorem's four homunculi are part of its scene, not projectiles.

## HUD (specification section 58)

- **Homunculus row** under her bar: a symbol in the homunculus's colour (white Albedo, red Rubedo, violet Nigredo, blue
  Pavo) with a ring that empties as its life runs out, and its state: Forming, Waiting, Advancing, Attacking, Fading (its
  last half second), or None; "+n" while a group has more out. [S]
- **Boiling Point**: a crimson bar under the row (draining, pulsing in its last two seconds), the **TT** lamp (Total
  Transfusion ready) and the **QED** lamp (lit, bright while a Perfect Shield has it open); her portrait burns crimson.
  [S]
- **Healing**: her health bar fills back smoothly, with a crimson glow while it does. [S]
- **Training readout** [S]: each homunculus with its state, place, timers (up in, acts in), body (none, in n frames,
  solid), life and persistence (goes if she is hit, stays in n, stays); OTG hits (of three) and the relaunch; air actions
  left; the command dash's window (NOW, or the dash frame); healing left this round; Boiling Point's time and Q.E.D.'s
  state; the cancels open now; the last events (a homunculus strikes, stays, blocks the way; relaunch; OTG bounce; healed;
  landing side; clash; Perfect Shield; dissolved). The universal readout gives the combo's scaling and the input history.

## Intro and victories (specification section 56)

Adapted: quicksilver for violet energy, the monocle for the beret, a homunculus for a phantom replica. **Intro**: a small
circle of quicksilver; symbols over it; she is there, reading a turning formula, and solves it ("Solved."); it's gone; she looks at
them, her eyes light; one hand becomes a claw and is a hand again; she settles her monocle; stance. **Victories** (one at
random): *notes* (the diagram that came out as calculated: "As calculated."); *specimen* (a homunculus stands up beside
her, she looks it over, raises a hand and it comes apart into quicksilver: "Hm. Adequate."); *hunger* (a hand to her head,
her eyes light, she laughs, "Ha... ha ha ha ha!", stops, disturbed, and turns away). **By Transfusion**: the crimson light round her hand fades and
she closes her eyes. **By Q.E.D.**: the claw stays in the dark behind her, a snap of her gloved fingers, the symbols go out and
she walks away. **By the Theorem**: the moon over the grid and the four homunculi, gone one by one ("The theorem holds."). [S] described; [A]
drawn.

## Frame data

From the data (`node tests/unit/fdtable-cinnabar.mjs`). Frames at 60 per second; "On block" / "On hit" are for the
first active frame touching. A homunculus call's advantage depends on when it strikes, so it shows "—"; its damage is the
homunculus's.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Analytical Jab | `5A` | 4 | 2 | 8 | 0 | +3 | 19 | mid |  |
| Predatory Knee | `5B` | 6 | 3 | 10 | +3 | +5 | 30 | mid | held at f5: Charged Predatory Knee (start-up 13, 40) |
| Double Claw | `5C` | 9 | 7 | 15 | -5 | 0 | 2×24 | mid | 2 hits; held at f8: Devouring Claw (start-up 19, active 4, 64); claw or thread (area) |
| Crimson Descent | `5E` | 20 | 4 | 22 | -9 | -6 | 50 | overhead | hold E: Crimson Eclipse at 22f; claw or thread (area) |
| Low Predatory Kick | `2A` | 4 | 2 | 8 | +3 | +3 | 17 | low |  |
| Hungry Advance | `2B` | 6 | 3 | 10 | +3 | +2 | 27 | low | claw or thread (area) |
| Crimson Sweep | `2C` | 9 | 4 | 17 | -4 | — | 40 | low | hits on the floor; a small bounce off the floor; held at f8: Charged Crimson Sweep (start-up 16, 50); claw or thread (area) |
| Fallen Calculation | `2E` | 11 | 4 | 22 | -9 | — | 46 | low | claw or thread (area) |
| Forward Claw | `4B` | 8 | 4 | 14 | -6 | -3 | 32 | mid | claw or thread (area) |
| Ascending Rejection | `6A` | 9 | 4 | 17 | -7 | — | 34 | mid | upper inv f3-12; claw or thread (area) |
| Quicksilver Drill | `6B` | 11 | 9 | 16 | -11 | -8 | 3×13 | mid | 3 hits; held at f10: Charged Quicksilver Drill (start-up 20, active 12, 4×15); claw or thread (area) |
| Vampire Launcher | `3C` | 9 | 4 | 20 | -7 | — | 42 | mid | claw or thread (area) |
| Blood Somersault | `6C` | 19 | 4 | 16 | -3 | +3 | 40 | overhead | low inv f5-20; held at f12: Charged Blood Somersault (start-up 28, 54) |
| Corrupted Impulse | `4C` | 16 | 5 | 26 | -12 | -4 | 60 | mid | claw or thread (area) |
| Catalyst | `6E` | 6 | 2 | 10 | — | — | — | — | a waiting homunculus strikes now |
| Descending Kick | `j.A` | 5 | 3 | 9 | -2 | +1 | 18 | mid |  |
| Twin Claw | `j.B` | 7 | 4 | 12 | -4 | -1 | 29 | mid | claw or thread (area) |
| Crimson Somersault | `j.C` | 8 | 5 | 14 | -2 | +1 | 40 | mid |  |
| Rising Fist | `j.6A` | 5 | 3 | 10 | -3 | 0 | 22 | mid |  |
| Predatory Dive | `j.2B` | 6 | 30 | 10 | -26 | -23 | 30 | mid | hits on the floor; a small bounce off the floor; an air attack that hits mid; a dive; once a jump |
| Nightmare Descent | `j.2C` | 12 | 5 | 14 | -2 | +1 | 46 | overhead | once a jump; claw or thread (area) |
| Crimson Orbit | `j.E` | 12 | 8 | 16 | -7 | — | 2×22 | mid | 2 hits; once a jump; claw or thread (area) |
| Forced Experiment | `B+C` / `6B+C` | 2 | 2 | 22 | — | — | 70 | throw |  |
| Reversed Equation | `4B+C` | 2 | 2 | 22 | — | — | 70 | throw |  |
| Falling Nightmare | `j.B+C` / `j.6B+C` | 2 | 2 | 20 | — | — | 78 | throw |  |
| Falling Nightmare (back) | `j.4B+C` | 2 | 2 | 20 | — | — | 78 | throw |  |
| Solve | `236A` | 10 | 4 | 18 | -5 | -2 | 44 | mid | claw or thread (area) |
| Solve (medium) | `236B` | 14 | 8 | 14 | -1 | -2 | 2×26 | mid | 2 hits; held at f10: Charged Solve (start-up 24, 30); claw or thread (area) |
| Solve (heavy) | `236C` | 18 | 5 | 26 | -12 | — | 70 | mid | claw or thread (area) |
| Coagula | `623A` | 6 | 4 | 20 | -7 | — | 44 | mid | upper inv f1-9; claw or thread (area) |
| Coagula (medium) | `623B` | 8 | 8 | 22 | -13 | — | 2×28 | mid | 2 hits; upper inv f1-8; claw or thread (area) |
| Coagula (heavy) | `623C` | 11 | 10 | 30 | -23 | — | 3×30 | mid | 3 hits; upper inv f6-14; claw or thread (area) |
| Albedo | `214A` | 11 | 2 | 16 | — | — | 4×13 | mid | Albedo (4×13) |
| Rubedo | `214B` | 13 | 2 | 17 | — | — | 44 | mid | Rubedo (44) |
| Nigredo | `214C` | 14 | 2 | 18 | — | — | 56 | mid | Nigredo (56) |
| Albedo (afar) | `421A` | 16 | 2 | 20 | — | — | 4×13 | mid | Albedo from afar (4×13) |
| Rubedo (afar) | `421B` | 17 | 2 | 21 | — | — | 44 | mid | Rubedo from afar (44) |
| Nigredo (afar) | `421C` | 18 | 2 | 22 | — | — | 56 | mid | Nigredo from afar (56) |
| Peacock’s Tail | `63214C` | 14 | 2 | 18 | — | — | 22/22/24 | mid | 25 Tension; Pavo (shards 22, 22, 24) |
| Dissolve | `22E` | 8 | 2 | 14 | — | — | 40 | mid | where the homunculus stands (it bursts) |
| Calcination | `236E` | 14 | 5 | 24 | -10 | — | 56 | mid | held at f12: Calcination (overhead) (start-up 26); claw or thread (area) |
| Sublimation | `j.236A` | 9 | 5 | 16 | — | — | 40 | mid | once a jump; claw or thread (area) |
| Sublimation (back) | `j.236B` | 10 | 5 | 16 | — | — | 40 | mid | once a jump; claw or thread (area) |
| Sublimation (heavy) | `j.236C` | 13 | 6 | 20 | — | — | 54 | mid | once a jump; claw or thread (area) |
| Quicksilver Lance | `41236A` | 10 | 8 | 16 | -7 | -4 | 40 | mid | 3 m forward; claw or thread (area) |
| Quicksilver Lance (medium) | `41236B` | 12 | 8 | 20 | -11 | — | 46 | mid | 3.2 m forward; held at f10: Charged Lance (start-up 20); claw or thread (area) |
| Quicksilver Lance (heavy) | `41236C` | 14 | 14 | 26 | -23 | — | 4×22 | mid | 4 hits; 4.4 m forward; claw or thread (area) |
| Precipitate (near) | `22A` | 12 | 2 | 18 | — | — | 38 | low | hits on the floor; relaunches (once a combo); an eruption 1.3 m ahead |
| Precipitate | `22B` | 13 | 2 | 20 | — | — | 38 | low | hits on the floor; relaunches (once a combo); an eruption 2.4 m ahead |
| Precipitate (far) | `22C` | 15 | 2 | 24 | — | — | 40 | low | hits on the floor; relaunches (once a combo); an eruption 3.6 m ahead |
| Distillation | `j.214A` | 7 | 30 | 14 | — | scene | 54 | overhead | a dive; once a jump; cinematic (54) |
| Distillation (grab) | `j.214B` | 14 | 30 | 20 | — | scene | 10 | unblockable | a dive; once a jump; cinematic (110) |
| Distillation (heavy) | `j.214C` | 10 | 30 | 16 | — | — | 58 | overhead | a dive; once a jump |
| Quicksilver Bind | `214E` | 7 | 3 | 30 | — | scene | 140 | throw | cinematic |
| Evaporate | `421E` | 3 | 12 | 16 | — | — | — | — | upper inv f1-12; 2.3 m back |
| Vermilion Surge | `6A+B` | 2 | 12 | 10 | — | — | — | — | frames 10-19 of her forward dash; 3.2 m forward |
| Overclock Solve | `236A+C` | 7 | 14 | 22 | -19 | — | 3×30 | mid | 3 hits; strike inv f1-6; 25 Tension; no Tension: Solve; claw or thread (area) |
| Overclock Coagula | `623A+C` | 6 | 6 | 36 | -23 | scene | 40 | mid | invulnerable f1-12; 25 Tension; cinematic (130); no Tension: Coagula; claw or thread (area) |
| Overclock Call | `214A+C` | 13 | 2 | 20 | — | — | 5×12 + 48 | mid | 25 Tension; Albedo (5×12), then Rubedo (48); no Tension: Albedo |
| Overclock Cast | `421A+C` | 14 | 2 | 20 | — | — | 48 | mid | 25 Tension; Rubedo (48); no Tension: Rubedo (afar) |
| Overclock Calcination | `236B+E` | 11 | 12 | 24 | -17 | — | 4×26 | mid | 4 hits; strike inv f1-4; 25 Tension; no Tension: Calcination; claw or thread (area) |
| Overclock Sublimation | `j.236A+C` | 7 | 8 | 18 | — | — | 3×30 | mid | 3 hits; invulnerable f1-6; 25 Tension; once a jump; no Tension: Sublimation; claw or thread (area) |
| Overclock Lance | `41236A+C` | 8 | 16 | 30 | -27 | — | 5×24 | mid | 5 hits; strike inv f1-9; 25 Tension; 5.2 m forward; no Tension: Quicksilver Lance; claw or thread (area) |
| Overclock Precipitate | `22A+C` | 11 | 2 | 22 | — | — | 2×26 | mid | 2 hits; 25 Tension; hits on the floor; relaunches (one more a combo); 3 eruptions in a line; no Tension: Precipitate |
| Overclock Distillation | `j.214A+C` | 4 | 30 | 12 | — | scene | 40 | overhead | invulnerable f1-6; 25 Tension; a dive; once a jump; cinematic (150); no Tension: Distillation |
| Transfusion | `632146C` | 8 | 4 | 40 | — | scene | 255 | throw | invulnerable f1-8; 50 Tension; heals 5% (20% a round at most); cinematic |
| Magnum Opus | `236236A` | 10 | 2 | 26 | — | — | 5×14 + 54 + 60 + 26 | mid | 50 Tension; Albedo (5×14), then Rubedo (54), then Nigredo (60), then Pavo (shards 26) |
| Chain Reaction | `214214C` | 9 | 5 | 38 | — | scene | 40 | mid | invulnerable f1-9; 50 Tension; cinematic (290); claw or thread (area) |
| Boiling Point | `22D` | 12 | 2 | 14 | — | — | — | — | 100 Tension; 600f install |
| Total Transfusion | `632146C` | 7 | 5 | 40 | — | scene | 370 | throw | Boiling Point only (spends what is left); invulnerable f1-8; heals 11% (20% a round at most); cinematic |
| Q.E.D. | `E` | 4 | 2 | 30 | — | scene | 320 | mid | after a Perfect Shield in Boiling Point; Boiling Point only (spends what is left); invulnerable f1-30; cinematic (320) |
| Theorem of the Final Night | `236236E` | 14 | 6 | 42 | — | scene | 30 | mid | invulnerable f1-14; 100 Tension; cinematic (420); ultimate; claw or thread (area) |
| Vivisection | `D` | 6 | 4 | 20 | -7 | — | 46 | mid | out of a Shield; invulnerable f1-8; claw or thread (area) |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of
`js/cinnabar.js` and of game.js's "the hungry theorem" section.

- **Humanoid homunculi** (beasts `path: 'phantom'`, `ph: 'pale' | 'rush' | 'walk' | 'volley'`): placement near, far
  (`farPlace`, beyond the rival) and behind (`behindAt`); per-kind persistence (`keepAt`); a pushbox from a frame
  (`push`, `pushAt`, `farPushAt`) that gives way in the corner; groups (`group`: one move's volley, each at its frame);
  their own pooled see-through rigs and poses.
- **Impacts at a homunculus** (`at: 'phantom'`, Dissolve) and impacts in sequence (`seq`, Overclock Precipitate).
- **A command dash** (`fromDash`: only in those frames of a forward dash).
- **OTG pops and relaunches** (`otgPop`, `relaunch`: once a combo, `'ex'` one more), three OTG hits a combo at most.
- **Capped healing** (`heal`, the fighter's `healCap`) and a health bar that fills back smoothly.
- **A Perfect Shield** (a grounded Shield in its first 4 frames, for a fighter with a `pshield` move) and moves only
  after it (`only: 'pshield'`); a remote strike that reaches them wherever they are (`remote`).
- **Clash windows** (`clash`), **air-unblockable** (`airUnblock`), dive grabs only on the ground and out of stun
  (`gndOnly`, `noStun`), an air attack that hits mid (`mid`), not cancelling into itself (`noSelf`), air halts and
  drifts (`halt`, `drift`), a chosen landing side (`landSide`), an install's special recovery factor (`rcK`) and creature
  factors (`phK`), a counter hit's own hitstun (`onCH.hitstun`).
- **Every fighter**:
  - `tapHold`: the held version's frames are now compiled to seconds like any variant (they had been read as raw
    frames, so a held version's frames were wrong); Elegy's 214[A] and 214[B] use it too.
  - The CPU guards against a creature that is advancing or winding up near it, not only one that is attacking.
  - Bodies are kept apart after each step (`sepBodies`), with creature pushboxes.
  - The gait `stalk` (a low, predatory prowl).

## Contact (owner rule: every hit, grab and throw visibly touches)

Most of her strikes are claws, threads, drills, lances and spikes drawn where they hit: area hits, the drawn shape is the
hitbox. The limb strikes:

- **Checked** (`tests/browser/contact.js cinnabar testbed2`): nothing flagged. Four had too long a raw gap at their far
  range (5B 0.59 m, j.6A 0.94, j.2B 0.65, j.C 0.89); their bodies now lean into the strike (`hipsIn`: 5B 1.0, j.6A 1.4,
  j.2B 0.7, j.C 0.9, visual only).

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| j.6A | 0.20 (0.28 at its worst) | -0.158 (overlap) |
| j.C | 0.28 | -0.118 (overlap) |
| 6C | 0.25 | 0.031 |
| Distillation (C) | 0.22 | 0.035 |
| 5B | 0.21 | -0.177 (overlap) |
| j.2B | 0.05 (0.07 at its worst) | -0.021 (overlap) |
| 5A, 2A, j.A | 0.03, 0.00, 0.00 | -0.045, 0.002, 0.000 |
| Distillation (B) | -0.12 | -0.218 (overlap) |

- **Throws and grabs** (`tests/browser/grabshot.js`): Forced Experiment and Reversed Equation hold them with both palms
  0.15-0.20 m from the grip; Quicksilver Bind and Transfusion with one hand at 0.11-0.19 m (the other is the claw drawn
  back for the blow), the threads round them.
- **Homunculi** strike with their own bodies (Albedo's and Nigredo's claws, Rubedo's rush); Pavo's shards are shots.

## Gait (owner rule: movement looks like the speed)

`gait: 'stalk', step: 0.74`: a low, predatory prowl, knees bent, a little sway; the run is a long leaning stride with the
arms back. Measured (`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 3.57 m/s | 4.8 a second (about 0.74 m a step) | a low prowl |
| Walk back | 2.69 m/s | 3.6 a second (about 0.74 m a step) | the same, backing off |
| Run (66) | 8.95 m/s average | 8.2 a second (about 1.09 m a step) | a long leaning run |

## Combo routes (specification sections 47-51)

Tested in `tests/browser/alch/combo.js`: a driver presses each part as a player would. Every route connects in full as
one combo unless noted. "Hits" is the combo counter at the end; damage is what they had lost when the check ended (for a
super with a scene, the check ends as the scene starts: its damage comes on top).

| Route | Result |
|---|---|
| Light confirm: 2A > 2A > 5B > 5C > 236A | 5 hits, 121 |
| Low confirm: 2A > 2B > 2C | 3 hits, 84, a knockdown |
| Hard knockdown: 2A > 2B > 5C > 236E | 4 hits, 120, a hard knockdown |
| Launcher: 2A > 5B > 5C > 2C > 3C | 5 hits, 144 |
| Aerial: 3C > jc > j.B > j.C > dj > j.B > j.C > air throw | 6 hits, 223 |
| Aerial, thrown back: 3C > jc > j.B > j.C > j.4B+C | 4 hits, 184; they land behind her |
| Grounded to air: 2A > 2B > 5C > 2C > 3C > aerial | 10 hits, 267 |
| Jump-in: j.B > 5B > 5C > 2C > 3C > aerial | 10 hits, 274 |
| Overhead confirm: 6C > 5A > 5B > 5C > 2C > 3C > aerial | 11 hits, 236 (5A after 6C is a Reverse Beat) |
| Counter-hit knee: CH 5B > 5B > 5C > 2C > 3C > aerial | 10 hits, 280 |
| Anti-air: CH 4B > jc > j.B > j.C > dj > j.B > j.C | 5 hits, 154 (the air throw whiffs: they are below her) |
| Pressure confirm: 2A > 5B > 2B > 5C > 41236A | 5 hits, 130 |
| Homunculus 01: Nigredo > dash > 4B > jc > aerial > air dash | 6 hits, 199; the j.C after the air dash whiffs (below) |
| Homunculus 02: Nigredo > 6C > Nigredo hits > dash > 5A > 5B > aerial | 8 hits, 238 |
| Homunculus 03: Nigredo > delayed throw > Nigredo hits > j.B > j.C | 4 hits, 192 (the double jump's j.C is too late: below) |
| Homunculus 04: Rubedo > 2A > 2B > 5C > Rubedo launches > 3C > aerial | 11 hits, 271 |
| Homunculus 05: Rubedo from afar > 2C > 5C > Rubedo > 6[C] > 2[C] > j.2B > 2C > a call | 8 hits, 234 |
| Homunculus 06: Albedo > 5B > Albedo's flurry > 5C > 2C > 3C > aerial | 13 hits, 235 |
| Homunculus 07: Pavo > in behind the shards > Rubedo from afar > 2B (blocked) > Rubedo from behind > 3C > aerial | 7 hits, 253 (a crouching guard; Rubedo crosses them up) |
| OTG 01: 5B > 5C > 2C > jc > j.2B OTG > 2C > 214C | 5 hits, 141 |
| OTG 02: Nigredo > 2[C] > j.2B > 2C > 214B | 4 hits, 154, a relaunch |
| OTG 03: 2A > 2B > 5C > 2C > 22A relaunch > 3C > aerial | 11 hits, 276 |
| OTG 04: CH 4C > ground bounce > 2[C] > 5B > 5C > 236E | 5 hits, 202 |
| Corner OTG: Nigredo > 2[C] > j.2B > 2C > a call | 4 hits, 154 (below) |
| Lance 01: 5B > 5C > 41236A > 623B > jc > aerial | 10 hits, 270 |
| Lance 02: 5B > 2B > 41236B > jc > aerial | 7 hits, 205 |
| Lance 03: 5C > 41236[B] > jc > j.B > j.C > j.236A | 6 hits, 187 |
| Lance 04: 2A > 5B > 5C > 41236A+C | 8 hits, 181, corner carry |
| Lance 05: 623B > jc > j.B > j.C > j.214A+C | 7 hits, 274, a landing she picks |
| Air counter hit: CH j.C > land > 5B > 5C > 2C > 3C > aerial | 10 hits, 250 |
| EX claw: 5A > 5B > 5C > 236A+C > 2C > 3C > aerial | 12 hits, 267 |
| EX reversal: 623A+C > hard knockdown > 214C > wake-up | 171 in all: the capture, then Nigredo meets them as they get up (a setup, a new combo) |
| Roman Cancel: 5B > 5C > 236C > RRC > dash > 2B > 2C > 3C > aerial | 11 hits, 288 |
| Metered corner carry: 2A > 5B > 5C > 41236A+C > RRC > 5B > 2C > 236E | 7 hits, 167 |
| Magnum Opus: 5B > 5C > 236A > 236236A | 10 hits, 225 (Albedo's five, Rubedo and Nigredo in the combo; Pavo's shard after it) |
| Chain Reaction: j.B > 5B > 5C > 2C > 214214C | 9 hits, 242 + the scene |
| Ultimate: CH 4C > ground bounce > 5C > 236236E | 4 hits, 170 + the scene |

Where a route connects only in part (said in `combo.js`):

- **Homunculus 01**: the air dash out of the second j.C is taken, but its own 13 frames (every fighter's air dash) leave
  them below her; the j.C after it whiffs.
- **Homunculus 03**: after the throw and Nigredo's blow, j.B > j.C connect; by the double jump they are too low for its j.C.
- **Corner OTG**: the spec's "whiffed 2A > 2[C]" would be a fourth hit off the floor, past the limit of three (spec 63's
  anti-loop rule, and its own allowance for a substitute); the route ends in the call instead.

## Validation (combat-spec section 12 and specification section 64)

`tests/browser/alch/` (125 checks, all pass; `MORE="smoke sys sys2 combo ui mirror"`, mirror last) and
`tests/unit/validate-cinnabar.mjs` (78 moves, no errors, no warnings). Section 64, item by item:

- Every standing, crouching, command and aerial normal, every throw, the charged normals: smoke, sys2 (each held version)
  and frame-data checks; the contact audit.
- The forward dash reaches its speed (9.1 m/s); the command dash only in frames 10-19, through them, no attack until it
  ends: sys2.
- 6C (rapid and charged) sails over lows; j.2B's minimum height, mid, once a jump: sys2.
- Solve, Coagula, Calcination, Sublimation, the Lance, Precipitate (1.3 / 2.4 / 3.6 m, a low), Distillation (the overhead
  grab, the dive grab unblockable on the ground and never in the air), Overclock Coagula unblockable in the air: smoke,
  sys2, combo.
- Every homunculus near and from afar, Pavo (its three waves, high / middle / low guard), persistence (Albedo goes, Rubedo
  at 20, Nigredo at 10, Pavo stays), Nigredo's body (25, 39 from afar; gives way in the corner), Catalyst and Dissolve
  (and used up with none), one at a time: sys.
- Throws with a homunculus after them keep legal states (homunculus 03); combos with them are scaled (every route).
- OTG: 2C bounces, 2[C] relaunches once a combo, Overclock Precipitate once more, three OTG hits at most: sys2.
- Every Overclock costs 25 %, the supers 50 %, the Theorem and Boiling Point 100 % (and the plain version without it):
  sys2.
- Transfusion unblockable, never in the air; healing 5 % / 11 %, the 20 % cap, none on a miss or a block: sys2.
- Boiling Point: all of a full bar, 600 frames, faster, specials quicker, Total Transfusion spends the rest, the Theorem
  not in it, "Cooled": sys2. The Perfect Shield (first 4 frames), Q.E.D. after it in Boiling Point only, its damage with
  what is left: sys2.
- The Theorem: damage in range, it clears her homunculi: sys, sys2.
- Roman Cancel doesn't duplicate a homunculus (a call, Pavo, Magnum Opus, an Overclock Call): sys, mirror.
- Reverse Beat: chains back down, prorated; the same normal twice doesn't: mirror.
- No infinite: three OTG hits and one relaunch a combo; one homunculus at a time; hitstun decay and combo scaling as for
  everyone. No wake-up loop: Nigredo gives way in the corner, and a knockdown's wake-up is the universal one.
- No input conflicts: the validator (no errors), the smoke test of every command.
- Both facings, a new round clean, Shield and Burst against her and her homunculi, a reflected Pavo shard, mirror
  ownership, the CPU against itself: mirror.
- Against every other fighter: CPU matches (`sim.js`) with no page errors.
- The command list: the move list is generated from the data and matches spec section 59.

## Proposed values (untuned [P])

Every value not marked [S] above is a starting value: the frames beyond the spec's start-ups, damage inside the spec's
ranges, the homunculi's placement, waits, speeds, reach, life and damage (Rubedo's 44-frame wait so she can attack beside
it), Magnum Opus's beats and Albedo's 5 frames there, Precipitate's distances, the Lance's and Evaporate's distances, the
clash windows, Boiling Point's factors (walk and dash 1.1, specials' recovery 0.85, homunculi 0.75 and 1.3), the Perfect
Shield's 4 frames, `otgPop`, the charged versions' frames, j.C's counter-hit ground bounce, the `hipsIn` leans.

## Owner notes

- The projectile rule keeps her to one homunculus at a time (above): the spec's "multiple phantom summons" are sequential.
- The air throw now goes either way (j.6B+C forward, j.4B+C back) and leaves them able to recover (a soft knockdown), as
  spec section 20 says.

## Not done, or done differently

- The spec's overlapping homunculi are sequential under the owner's rule.
- Three spec routes connect only in part (homunculus 01 and 03, the corner OTG): above.
- Voice lines are text pop-ups, as for every fighter (no recorded audio).
