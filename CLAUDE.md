# Hall of Legends: Versus

A 1v1 anime fighting game (three.js voxels, plain ES modules, no build step), published as a claude.ai
artifact. Open `index.html` through any static server (`python3 -m http.server`).

## Standing rules

- **The combat design spec is `docs/combat-spec.md`** (the owner's own words: a Guilty Gear Strive +
  Melty Blood AACC hybrid). It applies to every character, move, mechanic and input unless the owner
  overrides it. Read it before touching combat, input, characters or move data.
- `docs/engine-plan.md` records how the spec maps onto this engine: what was supplied, what was adapted to
  fit the controls, and what is a balancing proposal. Keep its status table current.
- When the owner describes a character: walk the spec's 33-item checklist (section 11) and validation list
  (section 12), and label every decision as **supplied**, **control adaptation** or **proposed balance**.
- Inspect the engine before changing its architecture; preserve working systems.
- Never modify `/home/user/hall-of-legends` (the squad-battler v3: a separate, finished, published game).
- **Contact rule (owner, every fighter):** every hit, grab and throw must visibly touch. A strike's limb (or
  the creature/weapon/projectile that carries it) reaches the victim's body on screen; a grab's hands are on
  the victim for the whole hold. No hitbox may reach past what is drawn. The engine snaps the attacker to the
  active pose on contact and leans the pair together by at most `CONTACT.max` (game.js), but that only closes
  small gaps: poses and reach must already fit. Every new character must pass the contact audit
  (`v4/contact.js <char> testbed2`: raw far-range gap <= ~0.3 m, shown gap ~0) before it ships.
- **Movement looks like the speed (owner, every fighter):** the walk, run and dash animations must match how
  fast the character actually moves and who they are (a slow giant stomps and never looks like he's running).
  The legs cycle with the ground covered (`gait` in game.js), in the character's own style (`move.gait`,
  `move.step`); choose and check both for every new character.
- **Projectile rule (owner, every fighter):** a fighter's projectile must resolve before that fighter can use another
  projectile move. A projectile is anything a move sends that hits on its own: a shot, a creature, a ground
  shockwave, a drop, from a special, an EX or a super. It has resolved once it has landed all its hits, been blocked,
  clashed, been destroyed, recalled or reflected away, left the screen or run out. Zoning stays: only the number on
  screen is limited, never damage, speed or reach. It is engine-wide (game.js `projMove`, `projsOut`, `gateWhy`): a
  refused press is used up with "Still out" and is never read as another move; a volley from one move is one move;
  an assist's projectiles are the assist's; a reflected one belongs to the reflector. A new character's projectiles
  must go through it (types shot, summon, drop, or a `quake`); a new kind of projectile gets added to `projMove` and
  `projsOut`. Where a spec allows more than one at once, this rule wins (it is newer): tell the owner what changed.
  Placed traps that wait for the rival are an open question for the owner: Ruckus's Tin Toads count while thrown and
  arming, not once they wait (`docs/characters/ruckus.md`); Elegy's gardens count while they grow, not once the thorns
  stand (`docs/characters/elegy.md`).
- **Originality:** characters must be original. If an owner spec recreates an existing game's character
  (name, signature moves, look), keep the gameplay but give an original name, look and move names, and tell
  the owner what changed and why (Bulwark was renamed from a Potemkin-like spec).
- **Online determinism (every fighter):** online fights are lockstep: every screen runs the same fight from the same
  buttons (`docs/online.md`). Anything that decides a fight must come from the fight's own state: chances from `srnd`
  (seeded per match), never `Math.random` (`rnd` is for looks only), `performance.now`, real-time timers or a drawn pose.
  A new fighter or engine change reruns `tests/browser/online/det.js` (every fighter, two pages, whole fights compared).
- **Replication profile (every fighter):** each fighter carries a `replica`: the one technique Palimpsest can copy from them
  (80-90 % of its reward, an EX; `js/palimpsest.js` `addReplicas`, `docs/characters/palimpsest.md`). A new character needs
  one (else Palimpsest gets the generic copy against them).

## Layout

- `js/game.js`: the whole game: arena, effects, duel engine (states, hits, physics, assists, AI), screens.
- `js/input.js`: the fighting-game input parser (history, motions, charge, chords, priority). Pure logic.
- `js/engine.js`: frame-based move data → engine moves; attack levels; universal moves; the validator.
- `js/roster.js`: the roster. Characters use the v2 move format documented at the top of `js/engine.js`.
- `js/bulwark.js`: Bulwark, the owner's first fighter (spec ID ARMORED_TITAN). Its decisions and validation
  are in `docs/characters/bulwark.md`; keep one such doc per character.
- `js/myriad.js` (+ `js/beasts.js`, his creatures), `js/ordeal.js`, `js/caprice.js`, `js/halcyon.js`, `js/crucible.js`, `js/exodus.js`, `js/ruckus.js`, `js/elegy.js`, `js/cinnabar.js`, `js/palimpsest.js`:
  Myriad (BLACK_MENAGERIE), Ordeal (WRATHFUL_ASCETIC), Caprice (AZURE_HERETIC; his targeting system is in game.js),
  Halcyon (EMERALD_CIRCUIT; the wall, Streaks and resets, the reflect stance and form installs are in game.js),
  Crucible (IRON_DOMINION; Overhealth, the Temper gauge, the absorb stance, commit cooldowns, the rocket jump and the
  aimed landing ultimate are in game.js, "the cyber bruiser"), Exodus (VIOLET_SOVEREIGN; the two bodies, the Colossus
  gauge and armour, the transform cancel, the Sanctum Wall, the gravity fields and Requiem are in game.js, "the dual-form
  stance fighter"), Ruckus (NEON_HAVOC; the energy modes, Excitement, Sugar Rush, the Tin Toads, the bursting, bouncing and
  beam shots, the movement slow and the leaps are in game.js, "the trap zoner"), Elegy (CRIMSON_REVENANT, they/them; the
  Blight and its scheduled burst, the lantern moths, the owl, Moth Passage, the sigils, the gardens and Eternal Twilight are
  in game.js, "the night gardener"), Cinnabar (VIOLET_APOCRYPHA, she/her; the homunculi, the command dash, the OTG
  relaunches, the capped healing, Boiling Point, the Perfect Shield and Q.E.D. are in game.js, "the hungry theorem") and
  Palimpsest (the SHAPESHIFTER, they/them; the two forms, Essence, the Analysis and the copies, the assimilation stances, the
  Meniscus Ward, recoverable health, the familiar and the liquid copies, Spring Tide and the Marginalia are in game.js, "the
  living archive"), with `docs/characters/myriad.md`, `ordeal.md`, `caprice.md`, `halcyon.md`, `crucible.md`, `exodus.md`,
  `ruckus.md`, `elegy.md`, `cinnabar.md` and `palimpsest.md`.
- `docs/characters/spec-*.txt`: the owner's character specs, verbatim.
- `js/binds.js`: key and pad bindings (pure logic; the Controls screen in game.js uses it).
- `js/online.js` (rooms, the lobby, chat, the lockstep fight and watchers) and `js/net.js` (PeerJS links, the MQTT room
  list, the local test network); `vendor/peerjs`, `vendor/mqtt` (MIT). The engine side is the `NET` block in game.js
  (`netBegin`, `netStep`, `netCapture`, `netHash`, `netValue`, `netRestore`). How it all works: `docs/online.md`.
- `js/testbed.js`: a dev-only fighter that exercises every engine feature. Not in the roster; the test
  copy loads it.
- `js/bench.js`: the ten benched tester legends (legacy L/H/S format, retired). Not loaded.
- `js/gear.js`, `js/people.js`, `js/vox.js`, `js/anim.js`: voxel bodies, looks, poses.

## Publishing

Artifact "Hall of Legends: Versus": slug `5380f43a-499c-4a50-b9e0-0c77f1cc2b93`, read mode `owner`.
Republish with `publish_files` from this folder (get the live version first). Do not publish `testbed.js` or `bench.js`.
`vendor/` (minified third-party PeerJS and MQTT) is not in the artifact: `js/net.js` then loads the same versions from
unpkg or jsDelivr. Online play in the artifact depends on the viewer allowing WebRTC, those scripts and the outside
services (PeerJS, the MQTT brokers); GitHub Pages (which serves `vendor/` from the repo) is the dependable home for it.

GitHub: the repository is public (the owner's friends play it), and GitHub Pages serves `main` from the root at
https://mikale4.github.io/hall-of-legends-versus/ (`.nojekyll`: the files as they are). Every push to `main` redeploys the
public game: push only tested work there; keep work in progress on a branch.

## Testing

See `docs/engine-plan.md` section 7 and `tests/README.md`. In short: Node unit tests in `tests/unit/`, and
Playwright scripts in `tests/browser/` against a test copy (rebuilt by `tests/mkvtest.sh`) whose roster loads the
testbed. `window.__game` exposes the internals, `simulate(sec)` runs the clock without drawing,
`window.__onFloat` reports every pop-up text and `window.__onResolve` every hit's outcome. After any engine change: input unit tests, `mech.js` (all must pass, frame advantage
must equal the data), a few `sim.js` matches with no page errors. Each owner character also gets its
own scenario file (Bulwark: `titan.js`, 137 checks; Myriad: `myr/`, 137; Ordeal: `ordeal/`, 132; Caprice: `heretic/`, 161;
Halcyon: `circuit/`, 184; Crucible: `forge/`, 184, built with `MORE="sys sys2 sys3 sys4 combo norm ui ai"`; Exodus: `exo/`, 254,
built with `DBG=smoke MORE="sys sys2 sys3 sys4 combo mirror"`, mirror last; Ruckus: `ruck/`, 152, built with
`MORE="smoke sys sys2 sys3 combo ui mirror rounds"`, mirror and rounds last; Elegy: `night/`, 141, built with
`MORE="smoke sys sys2 sys3 combo combo2 setup setplay ui mirror"`, mirror last; Cinnabar: `alch/`, 125, built with
`MORE="smoke sys sys2 combo ui mirror"`, mirror last; Palimpsest: `arch/`, 96, built with `MORE="smoke sys sys2 combo ui
mirror"`, mirror last); rerun those too. After an AI
change: `aiproj.js` (CPU against CPU, how projectiles are answered). After any engine change or a new fighter: the online
checks (`tests/browser/online/`: `det.js` for determinism, then `room.js` and `fight.js` over the local test network, also
with lag and loss; they need nothing from the internet). After adding a character, or any change to the select screen:
`select.js` against the real roster (port 8810: every mode, every legend's info panel, picks by mouse).

## Character queue

Build in order, one at a time, each through the full checklist, contact audit and a scenario test file:
(done: 1 as Myriad, 2 as Ordeal, 3 as Caprice, 4 as Halcyon, 5 as Crucible, 6 as Exodus, 7 as Ruckus, 8 as Elegy,
9 as Cinnabar, 10 as Palimpsest)

**Paused (owner):** the owner stopped the queue after Palimpsest. Don't start item 11 or any later one until the owner
asks.

1. BLACK_MENAGERIE (summoner; spec-black_menagerie.txt). Recreates Melty Blood's Nrvnqsr Chaos: rename.
   Needs a reusable summon/entity system (spec section 20).
2. WRATHFUL_ASCETIC (glass-cannon shoto; spec-wrathful_ascetic.txt). Recreates Street Fighter's Akuma:
   rename, new look, new emblem, new awakening ritual, new sequential-input ultimate.
3. AZURE_HERETIC (targeting marksman; spec-azure_heretic.txt). Recreates Guilty Gear Strive's Happy Chaos
   (look and move names): rename and redesign. Needs a second, independent state machine (the reticle),
   negative-edge E, two resources, a decoy entity.
4. EMERALD_CIRCUIT (cyber-ninja rushdown; spec-emerald_circuit.txt). Recreates Overwatch's Genji (Swift
   Strike, Deflect, Dragonblade, shuriken): rename and redesign. Needs wall climb/jump, reflection with
   ownership transfer, a dash-reset resource, an install with an alternate normal table.
5. IRON_DOMINION (cyber bruiser; spec-iron_dominion.txt). Recreates Overwatch's Doomfist (Rocket Punch,
   Seismic Slam, Power Block, Meteor Strike, giant gauntlet): rename and redesign. Needs ability cooldowns,
   overhealth, an absorb stance, a player-aimed landing ultimate.
6. VIOLET_SOVEREIGN (dual-form stance fighter; spec-violet_sovereign.txt). Recreates Overwatch's Ramattra
   (Omnic/Nemesis forms, Void Accelerator, Void Barrier, Ravenous Vortex, Pummel, Block, Annihilation, the
   head cables and staff): rename and redesign. Needs two full move tables on one fighter with a shared state,
   a draining form gauge, temporary armor health, stock-limited projectiles, barrier and gravity-field
   entities, a proximity aura ultimate with a finisher.
7. NEON_HAVOC (projectile/trap zoner; spec-neon_havoc.txt). Recreates League of Legends' Jinx (huge
   blue braids, cloud tattoos, Pow-Pow, Fishbones, Zap!, Flame Chompers!, Switcheroo!, Get Excited!, the
   shark-faced mega rocket): rename and redesign. Needs two projectile modes, trap stocks with manual
   detonation, bouncing projectiles, a slow status, wall jump and fast fall, a variety-scored install gauge.
8. CRIMSON_REVENANT (mid-range status setplay; spec-crimson_revenant.txt). Recreates Guilty Gear's
   Testament (top hat, crow, the two succubus familiars, Stain State, Grave Reaper, Unholy Diver, Possession,
   Arbiter Sign, Nostrovia, Calamity One): rename and redesign. Needs an opponent status effect with a
   scheduled delayed hit (applied / refreshed / triggered / consumed / expired / resolved as separate
   events), familiar anchor entities (one, two during the install), teleport to an anchor and a feint,
   held-button charge levels and tap/hold variants, position-targeted low and overhead attacks, an
   independent raven entity, delayed fields, a familiar install.
9. VIOLET_APOCRYPHA (summon-assisted vampiric rushdown; spec-violet_apocrypha.txt). Recreates Melty
   Blood's Vampire Sion (violet braid and beret, Etherlite, Terror News, Busy Bug, Replicant Conductor
   Osiris/Isis/Horus, Chain Letter, Slide Air, Cruel Blood, Blood Heat, the "No Ark" Last Arc): rename and
   redesign, including the four phantom replicas. Needs humanoid phantom entities on the summoner's entity
   system (near/distant placement, per-phantom persistence, a phantom pushbox), a command dash, fast fall,
   OTG relaunch limits, charged normals and specials, per-round capped healing, a meter install with
   install-only supers, a Perfect Shield counter ultimate, direction-chosen landing.

10. SHAPESHIFTER (no spec ID or name given; spec-shapeshifter.txt; the owner moved it ahead of the rest of the queue,
    after Cinnabar): the liquid-bodied shapeshifter, they/them (androgynous). Two full forms (Humanoid, Primordial: an
    amorphous liquid mass round a diamond core), elements (water, fire, lightning, wind, gravity, space), absorption and
    copying of a designated technique per opponent. The kit and its framing follow "That Time I Got Reincarnated as a
    Slime"'s Rimuru (a slime's true form that absorbs and analyses what it takes in, a calm analytical inner voice that
    announces each result, copied skills, "Multilayer Barrier" (that character's skill name), an evolution with wings):
    give them an original name, rename Multilayer Barrier, keep the Oracle's voice and wording its own (no "Notice:" /
    "Answer:" style), and keep the Primordial Form clear of a round blue slime with dot eyes (the spec's violet starry mass,
    crescent eyes and diamond core already are). Needs a form system with two move tables and two movement sets (Exodus's
    altForm), a transform cancel costing Essence with a per-combo limit, an Essence resource (0-100, starts 25, per-combo gain
    limits), a three-segment Analysis gauge, absorb stances by category (projectile, physical counter, a greater vortex, an
    EX both), a replication profile on every roster fighter (data on each character: one copied technique, 80-90% of its
    reward, a generic fallback, never recursive), a barrier that absorbs projectile hits, gravity fields with pulls, a
    position-targeted lightning (hold 4/6), teleports (back, forward, behind, air, an EX strike), a familiar with tap/hold
    commands, liquid copies sharing its budget, recoverable health (a band on the health bar) and a regeneration that
    restores only it (twice a round), a 15 s install at 100 Essence (4+A+E) with two exclusive specials that spend install
    time, a counter super, a command-grab super that completes Analysis, an ultimate with a low-health install version.
    Health 10,000 on the 10,000 scale (1,000 here). Projectile rule: Tidal Formula, Violet Inferno (the EX pair is one
    volley), Celestial Lightning (the EX three in sequence are one volley), the domains, the familiar's attacks, the liquid
    copies and Elemental Convergence are projectiles. Section 23 names roster fighters that aren't built yet (Iron
    Avalanche, Golden Huntsman, Concrete Outlaw, Solar Ascendant, The Absolute, Celestial Disciple, Heartbreak Headliner):
    ask the owner whether those are their names for the queued heavyweight, wrestlers, energy fighter, counter
    powerhouse, martial artist and vocalist.
11. PURE_HEAVYWEIGHT (no spec ID given; spec-pure_heavyweight.txt): the pure heavyweight grappler. Its stats
   and kit follow Street Fighter's Zangief closely (7 ft / 400 lb, scars, a 360 spinning grab whose A/B/C trade
   range for damage, a spinning double lariat, a running grab named "Iron Express", a counter named "Glacial
   Reversal", a drawing-in spin super, a 720 ultimate with a low-health version): give him an original name and
   look, and rename the moves that echo Zangief's. Needs 360/720 motions with a pre-jump window, a three-segment
   Resolve gauge with an install (22E), counters by height, armored steps that cancel on absorb, distance-
   dependent grab presentation, an anti-air grab super, a tap/hold super, a low-health ultimate variant.
12. TECHNICAL_WRESTLER (no spec ID given; spec-technical_wrestler.txt): recreates Tekken's King (chain throws
   broken by guessing the button, Giant Swing-style spinning throw on 632146, Jaguar Step-style stance, an
   orphanage-hero backstory) mixed with Garou's Griffon Mask (eagle mask, blue and gold): rename and redesign
   (mask, colours, backstory specifics). Needs a branching chain-throw system with break inputs (15-frame
   windows, first press only), stances with follow-ups (Hunter Step, Predator Run, Wrestler's Approach),
   counterthrows by height, grounded wrestling on eligible knockdowns (2B+C / 3B+C), a Crowd Favor resource
   with diminishing returns and Showtime (4+A+E), wall-impact damage the victim can reduce, target combos,
   chain-throw training (both sides) and a route diagram.
13. STREET_WRESTLER (no spec ID given; spec-street_wrestler.txt): recreates Street Fighter III's Alex (chops on
    236, a lifting command grab on 63214, a [4]6 charge elbow, a 623 anti-air knee capture, a [2]8 stomp, a
    hanging-straps look with hand wraps and an arm band): rename and redesign the look. Needs charge motions
    (40 f, stored through normals), an opponent Off-Balance capture state with authorised follow-ups, a Pressure
    (stun) gauge on the opponent with one crumple per round, direction-chosen leap distance, [2]8+A+E as an EX
    exception, target combos, a hold-to-end-early super.
14. ENERGY_MARTIAL_ARTIST (no spec ID given; spec-energy_martial_artist.txt): the all-rounder. His kit follows Dragon
    Ball's hero as played in its fighting games (a chargeable beam on 236 with an upward version, a homing super dash,
    a 22 teleport behind the opponent, a charge-up for meter, a power state that lights up the hair, a giant
    artificial sun). The spec's look and move names are mostly original already: give him an original name, keep the
    hair and the power state from reading as that series' transformation, and rename "Dragon Rush Fist" (it echoes
    "Dragon Rush" / "Dragon Fist"). Needs rapid follow-up shots inside one move (a volley: one projectile move under
    the projectile rule), directional beams, charged specials, a homing pursuit with a combo version, teleports
    (back, forward, behind, air, an EX that attacks), a held charge move, a Solar Energy resource with a 12-second
    install (an install-only special, two pursuits a combo, two air dashes), two air actions per jump, target combos,
    a reflect, a rush cinematic super, a directional teleport super, an ultimate with a low-health version, and
    projectile priority levels. Projectile rule: his beam can follow his bolts only once they have resolved.
15. COUNTER_POWERHOUSE (no spec ID given; spec-counter_powerhouse.txt): the counter-based powerhouse. His look is
    original already (bronze skin, silver hair, amber eyes), but his kit and manner follow Dragon Ball Super's Jiren
    (arms folded, stoic "strength through mastery", a shockwave fired by a glare, near-invisible rapid punches, a
    giant crimson energy sphere super, composure breaking at low health): give him an original name, and keep the
    crimson-on-charcoal suit and chest emblem from reading as that character's uniform. The three counters by height
    are a genre staple (no rename needed). Needs attack-category metadata on every move of every fighter (high, mid,
    low, overhead, air, projectile, beam, throw, command throw, super, ultimate, uncounterable; derived from existing
    data where possible), counter stances by category (ground, air, enhanced, a counter super), projectile dispersal,
    reflection and retaliation with priority levels, an absorb stance, held charges with late armor, a dash stance
    with follow-ups (Imperial Step), a homing pursuit with a once-per-combo limit, a Resolve resource with a
    12-second install that time-costs its exclusive specials, one extra air action (double jump or air dash), target
    combos, cinematic supers, a low-health empowered ultimate. Projectile rule: Silent Verdict, the retaliation
    shockwaves and the Crimson Cataclysm sphere are projectiles (the enhanced Verdict's three waves are one volley).
16. TECHNICAL_MARTIAL_ARTIST (no spec ID given; spec-technical_martial_artist.txt): the self-sacrificing martial artist
    with the companion MOTE. His kit follows Dragon Ball's Tien with Chiaotzu as played in its fighting games: a third
    eye (here an eye-shaped forehead crystal), a triangle hand sign for a health-costing beam super and a repeated
    ultimate that spends more health with each press and ends with him on one knee, four spectral arms, multi-form
    duplicates, a blinding flash named "Solar Glare", a finger beam, "Crane" move names (his school), and a small
    pale psychic companion that restrains the rival and sacrifices itself. His look (brown skin, hair knot, blue
    tunic, ivory trousers) is already his own: give him an original name, make the forehead gem a shape that isn't
    an eye, give the sacrifice beams a different hand sign (keep the geometric light), rename the Crane moves and
    Solar Glare, give Heaven's Final Decree a look of its own rather than a repeated triangle beam, and keep MOTE's
    look (faceplate, halo, floating hands) clear of that companion's. Needs health as a resource (recoverable and permanent bands
    on the health bar, costs that leave 1 HP, regeneration after 3 s), a companion with READY / ACTIVE /
    RECOVERING / EXPENDED and per-action cooldowns (restraint once per combo, a barrier that absorbs two shots, a
    once-per-round sacrifice super), a three-stage follow-up special with A/B/C branches, multi-hit spectral-arm
    barrages, duplicate entities on the creature system, a held meditation (meter, faster recovery, shorter
    cooldowns), a 10 s install with an exclusive special that spends install time, a repeated ultimate (up to seven
    presses, each with its own damage and health cost, an 18-frame window, none against a blocking rival),
    directional and charged beams, a homing pursuit once per combo, target combos, enhanced chords on B+E and C+E.
    Projectile rule: Piercing Star (the enhanced three beams are one volley), Spirit Bolt, Psychic Bind's field,
    the duplicates, Celestial Array and the sacrifice beams are projectiles.
17. ROCK_VOCALIST (no spec ID or name given; spec-rock_vocalist.txt): the female rushdown rock vocalist with the
    guitar-amplifier HEARTBREAKER. Her look and kit don't recreate one existing character, but the spec gives her no
    name: give her an original one. The guitar-as-weapon musician has a genre precedent (Guilty Gear's I-No): keep her
    look clear of that (no witch hat, no red leather). High Note and Encore are generic music words (also two of League
    of Legends' Seraphine's ability names): keep them unless the owner objects. Needs proximity normals (close 5B), a
    branching rekka (Chorus State: A/B/C/E/6/4 follow-ups, a two-branch high-low limit, resets that restore branches,
    at most two resets, a third for Hype, a delay window, an interruptible gap on every reset), projectiles that
    redirect once toward a position sampled once, a delayed capsule left behind a movement special (hold 4/6/8),
    placed speakers with a delay and manual activation (22E), a Heartbeat status (the next hit erupts), an offensive
    run stance with follow-ups (41236E), a Hype resource scored for variety (diminishing repeats, 30% on block), a 12 s
    install (4+A+E) with an exclusive special that spends install time, a command-grab super that plants a 3 s seal on
    the rival (removed if they strike her first), a directional super (hold 8 / hold 6), a both-sides reversal super,
    an ultimate with a low-health install variant, training frame gaps between Chorus attacks, defensive trials.
    Health 9,500 on the 10,000 scale (950 here). Projectile rule: Lovesick Melody, Beautiful Disaster (two shots, one
    volley), Blow a Kiss, the Stage Dive capsule, the speakers (the enhanced pair is one volley) and Heart Attack are
    projectiles; the spec lets a capsule, a speaker and a melody be out together: the rule wins (tell the owner).

The shapeshifter's, the three wrestler specs and the energy martial artist's, counter powerhouse's, technical martial artist's and rock
vocalist's give health and damage on a 10,000 scale; the game's is 1,000 (divide by 10: a control adaptation).

**No balance changes (owner, standing):** don't retune any fighter's numbers for fairness (is a fighter or a move too
strong or too weak: damage, frames, reach, speed, health, movement) until the owner's group has tested the full roster.
Contact fixes must be visual only. New characters take the spec's numbers; where a spec gives none, pick a starting
value, list it as untuned, and leave it.
**Fixes are not balance (owner, clarified):** a genuine bug, or anything a spec says should work and doesn't (a move
property, a route, a mechanic, a value the engine ignores), is to be fixed, on any fighter. Each character doc's "Not
done" list is a to-do list, not a place to park things.
Exception (owner, after Myriad shipped): the owner asked for Myriad's open issues to be fixed (the spec
combo routes that didn't connect, the multi-hit supers landing below the spec's damage ranges, 2A > 2B reading as
22B), and set the projectile rule above for every fighter. Those changes are owner-requested; they are recorded in
`docs/characters/myriad.md` (and `bulwark.md` for what the projectile rule means for him).
