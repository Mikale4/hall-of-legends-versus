# Crucible: the Forge Marshal

The owner's sixth fighter, from the IRON_DOMINION specification (`spec-iron_dominion.txt`). In code the key is
`crucible`, data in `js/crucible.js` (its new data keys are documented at the top of that file), his body and gauntlet
in `js/gear.js`, poses in `js/anim.js`, and Overhealth, the Temper, cooldowns from the commit, the charge and leap
cancels, the rocket jump, the absorb stance, the wall stagger, the aimed landing, effects, HUD, training readout, CPU,
intro and victories in `js/game.js` ("the cyber bruiser").

Labels, as `docs/combat-spec.md` section 12 asks: **[S] supplied**, **[A] control adaptation**,
**[P] proposed balance** (an untuned starting value: the owner's group tests the full roster before any tuning,
so none of these has been tuned).

## Names and look (originality)

The specification recreates Overwatch's Doomfist: the bald, scarred cyborg with one enormous mechanical gauntlet,
Rocket Punch (a charged dash-punch that slams them into walls), Seismic Slam (a leap that lands on them), the
Rising Uppercut, Power Block (an absorb that empowers the next punch), shields from his abilities, and Meteor
Strike (up out of reach, then an aimed landing). The gameplay is kept. The identity is changed:

- **Name: Crucible**, "The Forge Marshal". A foundry marshal who lost his right arm in the furnace collapse he walked
  back into three times. The arm they built him was meant to lift girders; he found other uses for it, and a
  following that calls him the Forge. (The spec's calm, philosophical, utterly confident manner is kept: "The hammer
  doesn't ask the iron.")
- **Look**: a very big man (scale 1.18) with deep brown skin (the spec's) and a forge worker's build.
  - An **iron-grey flat-top and a short grey beard**, not a bald head; a slate plate set into the left temple with an
    amber sensor line.
  - A **sleeveless slate-blue armoured vest** (bare arms), a bronze epaulette on the left shoulder, bronze plates down
    the spine, a **deep teal sash** knotted at the left hip, slate trousers with copper piping, armoured knees, black
    boots with bronze ankle plates.
  - **The forge gauntlet** on his right arm: a slate pauldron rimmed in bronze, a plated upper arm, a huge forearm in
    slate and bronze bands with a **furnace grate** along it that glows amber (blue-white when he is Tempered), and a
    fist of articulated slate fingers with bronze knuckles. It reads as foundry iron, not a black-and-gold war
    machine.
  - His energy is **forge orange** and, Tempered, **quench blue** (the spec's orange and electric blue, given a forge's
    meaning: iron heated, then quenched hard). The kinetic bursts are gold.
- **Renamed moves** (the names that echo Doomfist's kit; the rest are kept, being generic or the spec's own):

| Spec | Ours |
|---|---|
| Rocket Punch (Short / Medium / Heavy) | Forge Drive (short / — / long) |
| Empowered Gauntlet, Gauntlet Charge, Empowered Rocket Punch | Tempered, the Temper gauge, Tempered Forge Drive |
| Seismic Slam (and Airborne) | Anvil Fall (and Air Anvil Fall); its landing hit is the Anvil Wave |
| Rising Uppercut | Bellows Rise |
| Power Block, Perfect Power Block | Quench Guard, Perfect Quench |
| Overdrive Rocket Punch / Seismic Slam / Rising Uppercut | Overdrive Forge Drive / Anvil Fall / Bellows Rise |
| Absolute Power Block (EX) | Absolute Quench |
| Meteor Strike | Heaven's Anvil |
| Rocket Jump Cancel, Seismic Slam Cancel | Rocket jump, Anvil cancel |

Kept: the normals' names (Commanding Jab, Dominating Kick, Iron Authority, Extended Dominion, Crushing Descent, Rising
Titan, Sky Breaker, Conquering Knee, Overwhelming Force, Breaker's Fist and the rest), Kinetic Burst, Kinetic Volley,
Kinetic Barrage, Ground Zero, Earth Shatter, Dominion Step, Gravitational Crush, Overclocked Systems, Retaliation, Fist
of Dominion, Unbreakable Will, Rising Catastrophe.

## The 33-item checklist (combat-spec section 11)

1. **Physical appearance.** As above: about 218 cm (the tallest after Bulwark), extremely broad. [S] the build and
   skin; [A] the look is original.
2. **Personality.** Calm, authoritative, philosophical about strength and adversity, never rattled. [S]
3. **Archetype.** High-mobility bruiser, then offensive tank, then counterattack and momentum specialist. [S]
4. **Gameplay identity.** Into their space with overwhelming force: a punch across the stage, a leap onto them, the
   rise under them, hits taken on the gauntlet and paid back, health won by attacking. Strong only while his abilities
   are up and his offence lands. [S]
5. **Strengths and weaknesses.** On the select screen and move list. [S]
6. **Movement.** Spec section 7, against the game's standard (walk 3.3, back 2.6, run 7) [S]; the standard itself
   is [P]:
   - health 1150 (115 %) [S];
   - walk 2.97 m/s (90 %), back 2.08 m/s (80 %), run 7.35 m/s (105 %), backdash ×0.9 (90 %), air dash 8.9 m/s
     (105 %) [S];
   - gravity 25.5 against the standard 24 ("slightly above average") [S] the direction, [P] the value; 5 pre-jump
     frames ("slightly slower") [P];
   - dash and backdash, a double jump, one air dash a jump (forward or back), super jump, no wall jump [S];
   - a jump out of a dash keeps 70 % of its speed, carried speed capped at 10 m/s (spec section 26) [S] the 70 %,
     [P] the cap.
7. **Standing normals.** 5A Commanding Jab (rapid), 5B Dominating Kick, c.C Iron Authority (jump-cancelable on hit,
   +7), f.C Extended Dominion (long), 5E Kinetic Burst (one stock), 6E Crushing Descent (his Dust: the gauntlet
   brought down, an overhead; hold E to launch). [S]
8. **Crouching normals.** 2A, 2B Low Command (low), 2C Rising Titan (the launcher, jump-cancelable on hit), 2E Earth
   Sweep (a hard knockdown; cancels into Anvil Fall), 3B Advancing Low Strike (a long low step). [S]
9. **Jumping normals.** j.A (rapid), j.B Aerial Knee, j.C Falling Gauntlet, j.2C Weight of the World (straight down,
   an overhead, a ground bounce, once a jump), j.6C Sky Dominion (sideways, a wall bounce), j.E Aerial Kinetic Burst
   (down at an angle, twice a jump). [S]
10. **Command normals.** 6A Sky Breaker (anti-air, upper body invulnerable 4-14), 6B Conquering Knee (advancing;
    over lows from frame 5 through its active frames, so it beats a low that isn't a super's: "can challenge
    selected low attacks" [S], the window [P]; chains into c.C and f.C), 6C Overwhelming Force (advancing heavy; a counter hit lifts them off a wall in reach),
    4B Retaliating Elbow (steps back as it hits), 4C Breaker's Fist (slow, crushes the guard; a counter hit
    crumples), 3C Ground Fracture (into the floor at their feet: a ground bounce). [S]
11. **Proximity normals.** c.C and f.C (close inside 1.25 m). [S]
12. **Ground throws.** B+C (6B+C) Assertion, 4B+C Overthrow. Range 1.1 m against the standard 0.95 ("above
    average"). [S] the direction, [P] the value.
13. **Air throws.** j.B+C (j.6B+C, j.4B+C) Earthbound: down into the floor. It ends air combos. [S]
14. **Specials.**
    - Forge Drive 236A / 236B / 236C: across the floor behind the gauntlet, each further and harder. Held, it charges
      (Charge 2, then Full charge; thresholds by strength); a charged one bounces them off the wall; D while charging
      calls it off (no hitbox, half the cooldown, the Temper kept). Jump during the travel: the rocket jump (75 % of
      its speed kept, once a punch). 2 s cooldown from the commit. Tempered, it becomes the Tempered Forge Drive.
      Air Forge Drive j.236A / B / C, only after a Slam cancel ("Rocket Punch where eligible"): no charge and no
      rocket jump, nearly level across the air, the same cooldown; it leaves him falling. [S] the follow-up, [A] when
      it is eligible.
    - Anvil Fall 214A / 214B / 214C (j.214A / B / C in the air): a leap that comes down gauntlet first, an overhead;
      it lands only in front of him. If the descent misses, the landing wave hits (mid, both sides). D in the air
      calls it off (half the momentum kept; then a double jump, air dash or air attack). 3 s cooldown from the leap.
    - Bellows Rise 623A / 623B / 623C: up with the gauntlet; a hit takes him up after them, free to act in the air.
      623B's upper body is protected at first; 623C hits twice. 2.5 s cooldown. The hit takes him up alongside them,
      facing them (his rise tops out just under theirs, also off a juggle). Air Bellows Rise j.623A / B / C, only
      after a Slam cancel ("Rising Uppercut where eligible"), the same cooldown. [S] the follow-up, [A] when.
    - Quench Guard 214D (held up to 1.5 s): see "Quench Guard and the Temper". Retaliation (C) after it took a hit.
    - Kinetic Volley 236E (two stocks), Ground Zero 22C (a ring round him, both sides), Dominion Step 22B (a step in;
      any ground normal, a throw or the grab out of it), Gravitational Crush 632146B (a command grab with a scene).
    - [S]
15. **EX specials** (25 Tension): Overdrive Forge Drive 236A+C (full charge at once, off the wall), Overdrive Anvil
    Fall 214A+C (j.214A+C), Overdrive Bellows Rise 623A+C (invulnerable start, three hits: his reversal), Absolute
    Quench 214B+D, Kinetic Barrage 236B+E (no stocks), Earth Shatter 22A+C, Overclocked Systems 421A+C (every
    cooldown halved, two stocks back; refused when there is nothing to give back). The four ability EX moves work
    through their cooldowns and start them again. Without the Tension each does its plain version. [S]
16. **Supers** (50 Tension):
    - Fist of Dominion 236236C: if the punch lands, the whole gauntlet goes into them and across the stage into a
      barrier of light (300 in the scene). In the air, j.236236C: after a rocket jump (its "designated aerial
      super") or off a Bellows Rise that hit ("can confirm from Rising Uppercut"); the same scene, ending on the
      floor. [S] when, [A] the air version's scene.
    - Unbreakable Will 214214D (or 214214A, the spec's alternate): 8 s (480 frames). Tempered at once and Forge Drive
      back, cooldowns ×1.5 faster, Overhealth up to 25 % and slower to wear away, ×1.5 Temper from Quench Guard, the
      heavy gauntlet normals ×1.1. Its end takes back Overhealth over 20 %. [S] the duration and effects; [P] the ×1.5,
      ×1.5 and ×1.1.
    - Rising Catastrophe 236236B: invulnerable as he leaves the floor, up through them, then blow after blow above the
      stage and down into the ground (270 in the scene).
    - No Roman Cancel once a scene connects. [S]; [A] the scenes' look.
17. **Ultimate.** Heaven's Anvil 214214C (full Tension). See "Heaven's Anvil". [S]
18. **Unique mechanics.** Overhealth, the Temper and Quench Guard, cooldowns, the rocket jump and the Anvil cancel,
    the wall (collision, bounce, the once-a-combo wall stagger, splat, break). [S]
19. **Character resources.** Overhealth (a cyan extension of his health bar), the Temper gauge (orange to blue), four
    ability lamps, four gold kinetic pips. See "Resources". [S]
20. **Armour and invulnerability.** No armour. Invulnerability: 6A upper body (4-14), 623B upper body (3-12),
    Overdrive Bellows Rise (1-8), Rising Catastrophe (1-9). Quench Guard isn't invulnerable: it takes 30 % of a hit.
    [S] which moves, [P] the frames.
21. **Cancel routes.** Spec section 27: Reverse Beat chains among the normals, special and super cancels.
    - Forge Drive, Anvil Fall and Bellows Rise cancel only into supers (and the rocket jump and the Anvil cancel).
    - 6C and 4C have limited access: they don't chain into other normals, and normals don't chain into them.
    - 3B and 3C cancel into specials only on hit. Retaliation cancels into Forge Drive.
    - Dominion Step cancels into any ground normal, a throw or the grab.
    - [S]
22. **Combos.** All 26 routes of spec sections 29-32 that are combos tested in the engine; see "Combo routes". [S]
23. **Pressure.** Kinetic Bursts to make them act, Forge Drive across the stage, Anvil Fall's overhead and its wave,
    Dominion Step into a throw or the grab, 6B and 3B in, 4C against a guard, the Anvil cancel's empty landing into a
    throw (spec movement 05). [S]
24. **Defence.** Above average: high health, Overhealth, Quench Guard against strikes and shots (not throws), 6A and
    623B as anti-airs, Overdrive Bellows Rise and Rising Catastrophe as reversals, Ground Zero against cross-ups, the
    universal Shield (distinct from Quench Guard), Faultless Defense and Burst. [S]
25. **Advanced techniques** (move list → Techniques): Overhealth, Temper, the Forge Drive cancel, the rocket jump, the
    Anvil cancel, the cooldowns, the kinetic stocks. [S]
26. **Animation.** His own poses: the stance with the gauntlet low, every normal, the gauntlet drawn back and the
    drive, the leap with the gauntlet raised and the fall, the rise, the quench (the gauntlet across him), the burst
    palm, the grab and lift, the clench, the arms folded, the anvil drop, the intro and victories. A heavy march and a
    run that kicks up dust. [S] described; [A] drawn.
27. **Visual effects.** An orange trail behind Forge Drive (blue Tempered), the furnace grate's glow (blue Tempered),
    the anvil impact and its ground wave, the quench's barrier and a blue flash on an absorb (brighter when perfect),
    cyan rings when Overhealth is won, the gold kinetic bursts, Ground Zero's and Earth Shatter's rings, the will aura,
    the target ring and the crater of Heaven's Anvil. [S] described; [A] drawn.
28. **Sound.** The game's synthesised effects. [A] no recorded audio or voice.
29. **Frame data.** Generated from the data, below. [P] where the spec gives none.
30. **Balance.** Individual damage 115 % is built into the numbers (an average fighter's value × 1.15); nothing
    multiplies them again (spec section 7). Nothing has been tuned. [S] the targets, [P] the values.
31. **Command list.** The move list is generated from the data; it matches spec section 40 (see "Validation"). [S]
32. **Input compatibility.** Spec section 41: see "Input". [S]
33. **Implementation.** Data in `js/crucible.js`, presentation and systems in `js/game.js`, `js/anim.js`,
    `js/gear.js`; checks in `tests/browser/forge/`. [S]

## Resources (specification section 11)

- **Overhealth** (`oh`): Forge Drive 3 % of his health (Full charge 5 %, Tempered 7 %), Anvil Fall 4 %, Bellows Rise
  3 %, the EX moves 5 %, Heaven's Anvil 8 % (its inner zone; middle 5 %, outer 2 %) [S]; Ground Zero 2 %, the grab
  3 %, the supers 5-6 % [P]. Only on a hit (not a block or a whiff), once an activation; normals and the kinetic
  bursts give none. Capped at 20 % (230), spent before health, can't restore health, and after 180 frames without
  a qualifying hit it wears away at 2 % a second [S]. Each further award in one combo is worth 75 % of the one
  before [P] (the spec asks that Overhealth not make him indefinitely durable). Shown as a cyan extension from the
  end of his health bar; it shrinks smoothly as it wears; it pulses when it grows.
- **The Temper** (`gauge`): 0-100, filled only by Quench Guard (below). Full: "Tempered!", the gauntlet's grate turns
  blue, Forge Drive's cooldown comes back at once, and the next Forge Drive is the Tempered one, which spends it.
  Nothing else spends it (lights can't), it can't overfill, and it lasts until that punch comes out or the round
  ends. A Forge Drive called off while charging keeps it; a Tempered one that whiffs spends it. [S]
- **Cooldowns** (`cool`, `coolAt: 'commit'`): Forge Drive 120 frames, Anvil Fall 180, Quench Guard 180, Bellows
  Rise 150, each from when the ability commits (its active frame, or the leap) [S]. They run through movement,
  attacks and hitstun; a Roman Cancel gives none back. The HUD lamps: ready, in use, cooling down (a ring and the
  frames left), and a flash when back.
- **Kinetic stocks** (`resource`): four, start full, one back every 45 frames [S], a 20-frame pause after a spend [P]
  ("pauses briefly"). Kinetic Burst and the air burst spend one, Kinetic Volley two [S]; none left: "No kinetic" and
  nothing comes out. Four gold pips under his health.

## Quench Guard and the Temper (specification section 21)

Quench Guard (214D, held up to 90 frames) holds the gauntlet across him. A strike or shot from the front does 30 % of
its damage and no hitstun, and fills the Temper by its class: light 12, medium 25, heavy 45, special 40, EX 60, a
super up to 100 [S]. Its first 5 frames are the Perfect Quench: ×1.5 Temper [P] and a shorter recovery (6 frames
against 12 [P]). It loses to throws, grabs and unblockables, and doesn't cover his back [S]. After it took a hit, C is
Retaliation (a short heavy punch, faster after a perfect one), which cancels into Forge Drive [S]. Absolute Quench
(214B+D) comes up in 3 frames, lets 15 % through, gives more Temper and recovers sooner after an absorb [S] that it is
faster, stronger, fills more and recovers sooner; [P] the 3 frames, the 15 % and the +25 % Temper. The
universal Shield (D) stays separate: it works while Quench Guard cools down and doesn't start that cooldown.

## The wall (specification section 26, mechanic 04)

Forge Drive's hit carries them; the charged and Tempered ones bounce them off the wall (a tap at the wall is an
ordinary collision). The Tempered Forge Drive's wall hit is a **wall stagger** (36 frames, once a combo: a second
wall hit in the same combo is an ordinary one, so it can't loop). 6C's counter hit and j.6C bounce them off the wall;
the heavy moves carry wall damage toward a **wall break** (Positive Bonus). [S]; [P] the frames.

## Heaven's Anvil (specification section 25)

214214C with full Tension. He goes up off the top of the stage (out of reach); a ring marks where he'll land and moves
with left and right (both facings) [S]. A drops at once, C after the standard delay, B a moment later; E brings the
ring back under him; after 2 s it drops by itself, so it can't stall [S]. While aiming, A, B, C and E only steer and
never come out as attacks. He lands on the ring: the strongest zone they stand in hits, once (inner 0.9 m: 450,
middle 1.9 m: 285, outer 3 m: 130, before scaling) [S] three zones, [P] the values. It can be blocked, and it misses
someone high in the air. Landing gives back every cooldown, all four stocks and the Temper (Tempered), and a hit adds
Overhealth [S]. A knockout with it is his finisher: he rises from the crater (its own victory). The HUD shows the aim
left under his name, then "Locked: incoming".

## Input (specification section 41)

The spec's priority list holds: the active Heaven's Anvil aim first (A/B/C/E steer), then the universal defensive
overrides, then completed ultimate, super and EX motions, Quench Guard's follow-up, the Forge Drive charge cancel (D),
the Anvil cancel (D), the command grab, chargeable specials. 214214C always reads as Heaven's Anvil; 214214D and
214214A as Unbreakable Will; 214D as Quench Guard (not a Shield); 6E as the Dust (its priority set above the 5E
burst). Each is a check in `forge/moves.js`. [S]

## Projectile rule (owner, every fighter)

Kinetic Burst, the air burst, Kinetic Volley and Kinetic Barrage are projectiles (`type: 'shot'`): a second waits until
the first has resolved ("Still out"; the press is used up). The air burst can still be used twice a jump, one after
the other has resolved. The bursts are short-lived (about 0.4 s), so the stocks still come out quickly; only the
number on screen is limited. The spec doesn't say whether two bursts may be out together; the rule decides it.
Anvil Fall's wave is part of the move's own landing, not a projectile.

## Intro and victories (specification section 37)

- **Intro**: footsteps on an empty stage; he walks in, raises the gauntlet and looks at it, closes the fist (an orange
  pulse runs along it), looks at the rival: "Strength is forged. Show me yours." [S]
- **Victory 1**: walks up to them, raises the gauntlet: "Every fire leaves the iron harder." Turns away. [S]
- **Victory 2**: arms folded, looking down at them: "Stay down. Get stronger." [S]
- **Victory 3**: the gauntlet raised, blue energy round it, the fist clenched, the energy fades: "The hammer doesn't
  ask the iron." [S]
- **Heaven's Anvil victory**: he rises from the crater through the smoke: "Everything falls to the anvil." [S]
- The lines are ours [A].

## Frame data

From the data (`node tests/unit/fdtable-crucible.mjs`). Leaps, dives and rises show "—" on block and hit: it depends
on where he lands. Forge Drive's advantage depends on how far it carried them.

| Move | Command | Start-up | Active | Recovery | On block | On hit | Damage | Guard | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Commanding Jab | `5A` | 5 | 2 | 9 | -1 | +2 | 25 | mid |  |
| Dominating Kick | `5B` | 8 | 3 | 14 | -5 | -2 | 41 | mid |  |
| Iron Authority | `c.5C` | 9 | 4 | 14 | +7 | +7 | 64 | mid |  |
| Extended Dominion | `f.5C` | 12 | 4 | 24 | -11 | -8 | 62 | mid |  |
| Kinetic Burst | `5E` | 8 | 2 | 16 | -6 | -3 | 11 | mid | 1 kinetic stock; shot, 3 hits, weaker with distance |
| Crushing Descent | `6E` | 22 | 4 | 24 | -11 | -8 | 69 | high | hold E: charged at 26f |
| Crouching Jab | `2A` | 5 | 2 | 9 | -1 | +2 | 23 | mid |  |
| Low Command | `2B` | 6 | 3 | 12 | -3 | 0 | 37 | low |  |
| Rising Titan | `2C` | 9 | 4 | 26 | -13 | — | 62 | mid |  |
| Earth Sweep | `2E` | 12 | 4 | 24 | -11 | — | 64 | low |  |
| Advancing Low Strike | `3B` | 10 | 5 | 18 | -11 | -8 | 41 | low |  |
| Sky Breaker | `6A` | 10 | 4 | 18 | -8 | — | 48 | mid | upper inv f4-14 |
| Conquering Knee | `6B` | 13 | 3 | 15 | -6 | -3 | 46 | mid | low inv f5-16 |
| Overwhelming Force | `6C` | 18 | 5 | 28 | -14 | -11 | 87 | mid |  |
| Retaliating Elbow | `4B` | 9 | 3 | 14 | -5 | -2 | 37 | mid |  |
| Breaker’s Fist | `4C` | 22 | 4 | 32 | -17 | -14 | 115 | mid |  |
| Ground Fracture | `3C` | 13 | 4 | 24 | -11 | — | 64 | mid |  |
| Air Jab | `j.A` | 5 | 3 | 9 | -2 | +1 | 25 | mid |  |
| Aerial Knee | `j.B` | 7 | 4 | 11 | -3 | 0 | 37 | mid |  |
| Falling Gauntlet | `j.C` | 10 | 4 | 15 | +2 | +1 | 60 | mid |  |
| Weight of the World | `j.2C` | 10 | 6 | 8 | — | — | 61 | high | dives; +22f landing; once a jump |
| Sky Dominion | `j.6C` | 11 | 4 | 15 | -2 | — | 61 | mid |  |
| Aerial Kinetic Burst | `j.E` | 8 | 3 | 12 | -3 | 0 | 12 | mid | 1 kinetic stock; shot, 2 hits, weaker with distance; 2 a jump |
| Assertion | `B+C` / `6B+C` | 2 | 2 | 25 | — | — | 95 | throw |  |
| Overthrow | `4B+C` | 2 | 2 | 25 | — | — | 95 | throw |  |
| Earthbound | `j.B+C` / `j.6B+C` / `j.4B+C` | 2 | 2 | 20 | — | — | 88 | throw |  |
| Forge Drive (short) | `236A` | 12 | 10 | 18 | — | — | 60 | mid | hold A: Charge 2 at 12f, Full charge at 28f (most 40f); D calls it off; travels 2.2 m; rocket jump; cooldown 120f; Overhealth 3% |
| Forge Drive | `236B` | 14 | 13 | 22 | — | — | 70 | mid | hold B: Charge 2 at 15f, Full charge at 35f (most 50f); D calls it off; travels 3 m; rocket jump; cooldown 120f; Overhealth 3% |
| Forge Drive (long) | `236C` | 17 | 16 | 28 | — | — | 80 | mid | hold C: Charge 2 at 15f, Full charge at 35f (most 60f); D calls it off; travels 3.6 m; rocket jump; cooldown 120f; Overhealth 3% |
| Tempered Forge Drive (short) | — | 12 | 10 | 18 | — | — | 78 | mid | Tempered (spends the Temper); as 236A, travels 2.75 m; Overhealth 7%; wall stagger 36f |
| Tempered Forge Drive | — | 14 | 13 | 22 | — | — | 91 | mid | Tempered (spends the Temper); as 236B, travels 3.75 m; Overhealth 7%; wall stagger 36f |
| Tempered Forge Drive (long) | — | 17 | 16 | 28 | — | — | 104 | mid | Tempered (spends the Temper); as 236C, travels 4.5 m; Overhealth 7%; wall stagger 36f |
| Air Forge Drive (short) | `j.236A` | 12 | 10 | 18 | — | — | 60 | mid | travels 2.2 m; cooldown 120f; Overhealth 3% |
| Air Forge Drive | `j.236B` | 14 | 13 | 22 | — | — | 70 | mid | travels 3 m; cooldown 120f; Overhealth 3% |
| Air Forge Drive (long) | `j.236C` | 17 | 16 | 28 | — | — | 80 | mid | travels 3.6 m; cooldown 120f; Overhealth 3% |
| Anvil Fall (short) | `214A` | 20 | 2 | 2 | — | — | 55 | high | leap at f6; +10f landing; cooldown 180f; Overhealth 4% |
| Anvil Fall | `214B` | 25 | 2 | 2 | — | — | 65 | high | leap at f7; +14f landing; cooldown 180f; Overhealth 4% |
| Anvil Fall (long) | `214C` | 29 | 2 | 2 | — | — | 75 | high | leap at f8; +20f landing; cooldown 180f; Overhealth 4% |
| Air Anvil Fall (short) | `j.214A` | 5 | 2 | 2 | — | — | 55 | high | dives; +12f landing; cooldown 180f; Overhealth 4% |
| Air Anvil Fall | `j.214B` | 6 | 2 | 2 | — | — | 65 | high | dives; +14f landing; cooldown 180f; Overhealth 4% |
| Air Anvil Fall (long) | `j.214C` | 11 | 2 | 2 | — | — | 75 | high | leap at f4; +18f landing; cooldown 180f; Overhealth 4% |
| Anvil Wave (A / B / C) | — | 1 | 3 | 10 / 14 / 20 | — | — | 40 / 46 / 52 | mid | the landing hit of an Anvil Fall that missed; area: hits both sides |
| Bellows Rise (light) | `623A` | 6 | 8 | 16 | — | — | 70 | mid | rises; +10f landing; cooldown 150f; Overhealth 3% |
| Bellows Rise | `623B` | 7 | 10 | 20 | — | — | 80 | mid | upper inv f3-12; rises; +14f landing; cooldown 150f; Overhealth 3% |
| Bellows Rise (heavy) | `623C` | 9 | 12 | 24 | — | — | 2×48 | mid | 2 hits; rises; +20f landing; cooldown 150f; Overhealth 3% |
| Air Bellows Rise (light) | `j.623A` | 6 | 8 | 16 | — | — | 70 | mid | rises; +10f landing; cooldown 150f; Overhealth 3% |
| Air Bellows Rise | `j.623B` | 7 | 10 | 20 | — | — | 80 | mid | upper inv f3-12; rises; +14f landing; cooldown 150f; Overhealth 3% |
| Air Bellows Rise (heavy) | `j.623C` | 9 | 12 | 24 | — | — | 2×48 | mid | 2 hits; rises; +20f landing; cooldown 150f; Overhealth 3% |
| Quench Guard | `214D` | 6 | 20 | 20 | — | — | — | — | hold D: up to 90f; takes 30% from the front; Perfect f6-10; cooldown 180f |
| Retaliation | `C` | 8 | 4 | 18 | -5 | +9 | 60 | mid | follow-up |
| Kinetic Volley | `236E` | 11 | 2 | 20 | -8 | -1 | 13 | mid | 2 kinetic stocks; shot, 4 hits, weaker with distance |
| Ground Zero | `22C` | 16 | 6 | 28 | — | — | 70 | mid | Overhealth 2%; area: hits both sides |
| Dominion Step | `22B` | 3 | 10 | 8 | — | — | — | — | travels 1.6 m; cooldown 30f |
| Gravitational Crush | `632146B` | 6 | 3 | 40 | — | scene | 165 | throw | Overhealth 3%; no RC unless it hit; cinematic |
| Overdrive Forge Drive | `236A+C` | 12 | 14 | 24 | — | — | 115 | mid | 25 Tension; travels 5 m; rocket jump; through the cooldown (restarts it); Overhealth 5% |
| Overdrive Anvil Fall | `214A+C` | 22 | 2 | 2 | — | — | 85 | high | 25 Tension; leap at f4; +14f landing; through the cooldown (restarts it); Overhealth 5% |
| Air Overdrive Anvil Fall | `j.214A+C` | 4 | 2 | 2 | — | — | 85 | high | 25 Tension; dives; +14f landing; through the cooldown (restarts it); Overhealth 5% |
| Anvil Wave (EX) | — | 1 | 3 | 14 | — | — | 60 | mid | the landing hit of an Overdrive Anvil Fall that missed; area: hits both sides |
| Overdrive Bellows Rise | `623A+C` | 5 | 14 | 28 | — | — | 3×40 | mid | 3 hits; invulnerable f1-8; 25 Tension; rises; +22f landing; through the cooldown (restarts it); Overhealth 5% |
| Absolute Quench | `214B+D` | 3 | 20 | 16 | — | — | — | — | 25 Tension; hold D: up to 90f; takes 15% from the front; Perfect f3-8; through the cooldown (restarts it) |
| Kinetic Barrage | `236B+E` | 10 | 2 | 22 | -7 | — | 14 | mid | 25 Tension; shot, 6 hits, weaker with distance |
| Earth Shatter | `22A+C` | 12 | 12 | 26 | — | — | 3×32 | mid | 3 hits; 25 Tension; Overhealth 5%; area: hits both sides |
| Overclocked Systems | `421A+C` | 14 | 2 | 20 | — | — | — | — | 25 Tension; cooldowns halved, 2 stocks back |
| Fist of Dominion | `236236C` | 12 | 14 | 34 | — | scene | 50 | mid | 50 Tension; travels 4.8 m; Overhealth 6%; no RC; cinematic on hit (300) |
| Air Fist of Dominion | `j.236236C` | 10 | 14 | 34 | — | scene | 50 | mid | 50 Tension; travels 4.8 m; Overhealth 6%; no RC; cinematic on hit (300) |
| Unbreakable Will | `214214D` / `214214A` | 10 | 2 | 16 | — | — | — | — | 50 Tension; 8 s install |
| Rising Catastrophe | `236236B` | 6 | 10 | 30 | — | scene | 40 | mid | invulnerable f1-9; 50 Tension; rises; +24f landing; Overhealth 5%; no RC; cinematic on hit (270) |
| Heaven’s Anvil | `214214C` | 20 | 2 | 40 | — | — | — | — | 100 Tension; aim 120f; zones 0.9 m 450, 1.9 m 285, 3 m 130 |

## Universal changes made for this character

Recorded in `docs/engine-plan.md`; any later fighter can use them. The keys are documented at the top of
`js/crucible.js`.

- **Overhealth** (`oh: { max, delay, decay, combo }` on the character, `ohGain` on a move): temporary health won by a
  qualifying hit, once an activation, spent first, capped, worn away after a delay; installs can raise the cap and
  slow the wear (`ohMax`, `ohDecayK`). Drawn as a cyan extension of the health bar.
- **A gauge with an empowered state** (`gauge`, `empower`, `empUse`): absorbs fill it; full, the empowered state
  restores the cooldowns it names, and a move becomes its empowered version until one spends it. The gauntlet's
  parts swap (`empParts`).
- **Cooldowns from the commit** (`coolAt: 'commit'`), and the HUD's ability lamps (`lamps`).
- **The charge cancel** (`hold.cancel`): a button that calls off a held charge for part of the cooldown. Charge
  levels with names (`hold.lv`) and their recovery.
- **The rocket jump** (`travelJc`): a jump out of a travelling move, part of its speed kept, capped (`move.vxMax`).
- **The leap cancel** (`airCancel`): a button that calls off a leap's descent, part of the momentum kept.
- **A leap's landing hit** (`wave`: a sub-move when the descent missed) and what a hit does to someone in the air
  (`onAir`).
- **The absorb stance** (`type: 'absorb'`, `absorb: { cut, perfect, perfK, gain, rcOk, rcPerfect }`, `holdAc`):
  takes a share of strikes and shots from the front, fills the gauge by class, a perfect window, follow-ups only
  after it took a hit (`fneed: 'absorb'`). The CPU raises it against a strike or shot on its way.
- **Wall stagger** (`onHit.wst`): once a combo.
- **The aimed landing ultimate** (`type: 'meteor'`): up out of reach, a ring steered by the stick, a lock by button,
  a drop that can't stall, damage zones (the strongest one hits), what the landing restores, a finisher victory.
- **Shots that weaken with distance** (`falloff`), and stock colours (`resource.col`).
- **Air specials gated by how the airtime began** (`airAfter: 'acancel' | 'rj' | 'rise' | 'follow'` or a list):
  the Slam cancel, the rocket jump, a rising special and a rising launcher's follow each mark the airtime; landing or
  a new jump clears it. The move list says "Only in the air after ...".
- **`inv.low`**: invulnerable to lows in those frames (not to a super's low, nor a grab). The move list says
  "Beats lows".
- **`move.airDrift`**: the air control's rate (the specs' "air acceleration"). The engine already had one for
  everybody (held, the drift eases toward a little over walking speed at 3 a second); that default is "moderate".
- **The rising follow** (`follow: true`, only Bellows Rise): he now turns to face them and rises to just under the
  top of their arc ("launched into the air alongside him"). Before, off a juggle he stayed well below them, and off a
  hit just behind him he went up facing the other way.
- **A dive keeps diving** (every fighter): the "air-to-air hits hold you up" lift no longer applies to a diving move,
  so an air Anvil Fall that meets them in the air drives on to the floor rather than floating.
- **`rear`** (on a move): where the hitbox starts behind the body (default 0.2 m; negative starts it ahead). Anvil
  Fall's descent lands only in front of him.
- **The HUD names an install by its own name** (`F.form.name`). Before, Halcyon's two installs were shown under his
  health as "The World Is a Stage" (Caprice's install), a bug in the published build.
- **Training readout**: health and Overhealth (and the frames before it wears), the Temper, the stocks, each
  cooldown, his speed, the charge level, the wall (stagger ready or used, bounces), the cancels open, and the last
  absorb, cancel, rocket jump, Overhealth award and refused press.
- **Move list**: tags for absorbs, holds and their levels, Overhealth, the Tempered version, cooldowns, the aimed
  landing.
- **A move with no command of its own** (the waves, the Tempered drives) no longer crashes the CPU's move check.

## Contact (owner rule: every hit, grab and throw visibly touches)

Fixed while building him; the hips slides and the shoulder turn are visual only. The reaches changed are his own
untuned starting values, set while he was built (nothing shipped was retuned).

- **hipsIn** on every strike (0.4 m for 5A up to 0.9 m for j.A).
- **Bellows Rise**: hipsIn 0.7; reach 1.05 → 0.95 on 623A, 623C and the Overdrive (623B keeps 1.05).
- **Rising Catastrophe**: hipsIn 0.7; reach 1.1 → 0.85, forward speed 1.0 → 0.5.
- **Anvil Fall** (every version): hipsIn 0.7, and the descent lands only in front of him (`rear: -0.35`). Before, at
  close range the long leap carried him past them and the descent hit them behind his back, 1.4 m from the gauntlet.
  Now a rival he has leapt past takes the landing wave (both sides).
- **4B**: hipsIn 0.4 → 0.75. **j.A**: hipsIn 0.55 → 0.9 and the shoulder turns the arm down toward them by up to 50°
  (as Ordeal's j.A).
- **Checked** (`tests/browser/contact.js crucible testbed2`): worst shown gap 0.027 m, nothing flagged. In one of three
  full sweeps 5B read 0.131 m shown at one distance; alone, after the moves before it, and in the next full sweep it
  reads 0.000 m at every distance: one sample, not the pose.

| Move | Raw far gap (m) | Shown (m) |
|---|---|---|
| j.2C, j.214C (Air Anvil Fall long) | 0.35 | -0.273 (overlap) |
| 623A+C (Overdrive Bellows Rise) | 0.31 | -0.049 (overlap) |
| 3C | 0.23 | -0.183 (overlap) |
| j.A | 0.21 | -0.195 (overlap) |
| j.214A | 0.18 | 0.012 |
| 623C | 0.12 | -0.051 (overlap) |
| j.6C | 0.10 | 0.011 |
| 236A | 0.09 | 0.016 |
| j.C, 214A+C | 0.07 | below 0 |
| the rest | 0.05 or less | 0.027 or less |

- **The air moves added after release** (same tool; it now marks the airtime an `airAfter` move needs): the Air Forge
  Drives 0.15 / 0.07 / 0.12 m raw at their far end, shown 0.012 m or less; the Air Fist of Dominion 0.02 m raw, an
  overlap shown; 6B 0.00 m. The Air Bellows Rises first reached a standing rival below him 0.8 m from the arm (the
  hitbox started at his feet): an uppercut from the air now hits only from 1.0 m up (1.3 m for j.623C, whose longer
  start-up lets him sink), so a standing rival below is not hit; against a rival in the air (`BAIR=1.6`) all three
  read 0.00 m raw.

Anvil Fall (long) reads up to 0.95 m raw at middle range (2.4 m) and 0 m at its far end; the snap to the impact pose
closes it (shown -0.12 m). Ground Zero and Earth Shatter are area hits: the drawn ring is the hitbox.

- **Throws** (`tests/browser/grabshot.js`): Assertion, Overthrow and Earthbound hold the rival by the collar, both
  palms 0.27-0.33 m from the grip through the hold (his hands are the biggest in the roster). Gravitational Crush:
  the gauntlet's palm 0.16-0.19 m from the head while he lifts them, then his left hand on them (0.12 m) through
  the slam.
- **Retaliation** (a follow-up, so not in the sweep; measured after Quench Guard took a 6B at 1.0-1.6 m): the
  gauntlet overlaps the body at every distance (-0.19 to -0.25 m).

## Gait (owner rule: movement looks like the speed)

`gait: 'march', step: 1.2`: a heavy, deliberate march, the gauntlet held low in front; the run leans in and kicks up
dust. Not a giant's stomp (he is fast for his size, as the spec says), not a sprinter's run. Measured
(`tests/browser/walkfilm.js`):

| | Speed | Steps | Look |
|---|---|---|---|
| Walk forward | 2.91 m/s | 2.4 a second (about 1.2 m a step) | a heavy march |
| Walk back | 2.04 m/s | 1.7 a second (about 1.2 m a step) | the same, unhurried |
| Run (66) | 7.2 m/s | 4.8 a second (about 1.5 m a step) | a powerful run, dust at each step |

## Combo routes (specification sections 29-32)

Tested in `tests/browser/forge/combo.js`: a driver presses each part as a player would (motions typed during the
hitstop of the hit before, links after recovery, a held Forge Drive held for its frames). All 26 combos connect
in full (three connected only up to a point when he shipped; fixed, as below). The command grab setup (section 29) is pressure, not a combo: Dominion
Step into Gravitational Crush is checked. Movement 05 is a mix-up (an Anvil cancel, a late j.C or an empty
landing into a throw), not a combo: the Anvil cancel into an air normal is checked, and the throw after it is an
ordinary throw. Damage is counted up to the last hit before any scene;
"Overhealth" is what he had at the end.

| Route | Result |
|---|---|
| Basic light: 5A > 5A > 5B > 5E | Connects, 6 hits, 113 |
| Basic low: 2A > 2B > 2E | Connects, 3 hits, 124 |
| Basic heavy: 5B > c.C > 236A | Connects from point blank, 3 hits, 165, Overhealth 35 |
| Basic launcher: 5A > 5B > 2C | Connects, 3 hits, 128 |
| Basic aerial: 2C > jc > j.A > j.B > j.C > air throw | Connects, 4 hits, 256, then the throw |
| Jump-in: j.C > c.C > 623B > j.E > j.C | Connects, 6 hits, 263 |
| Rising uppercut: 5B > c.C > 623B > j.A > j.B > j.C > j.214A | Connects, 7 hits, 327, Overhealth 70 |
| Anvil Fall confirm: 214B > 5A > 5B > c.C > 236B | Connects, 5 hits, 251 |
| Burst confirm: 2B > 5B > 5E > 236A | Connects, 6 hits, 155 |
| Counter hit: CH 6C > 623C > j.B > j.C > j.214A | Connects, 6 hits, 321 |
| Wall 01: 5B > c.C > 236B > wall bounce > 5A > 2C > aerial | Connects, 8 hits, 331. The 236B is held to Charge 2: a tap doesn't wall-bounce (spec section 17: only a charged one does) |
| Wall 02: CH 6C > 236C > wall bounce > 623B > j.E > j.C > Seismic Slam | Connects, 8 hits, 353. (Fixed: the bounce takes them over him, the 623B catches them just behind, and he used to rise facing the wall, so the j.E went into it.) The j.E waits a few frames, till he is level with them |
| Wall 03: full charge 236C > wall > dash > c.C > 623B > j.6C | Connects, 4 hits, 326 |
| Tempered wall: Tempered 236B > stagger > dash > c.C > 3C > 623B > j.B > j.C > j.214A | Connects, 7 hits, 361, "Wall stagger!", Overhealth 133 |
| Tempered metered: Tempered 236B > stagger > c.C > 623A+C > j.C > j.214A > Red RC > 236236C | Connects, 8 hits, 395 before the scene, with Training's Tension refill. It costs 125 (25 + 50 + 50): from a full bar without the refill, the hits before the EX gain nothing over the cap and the Red RC leaves 48, so the super is refused 2 short, which is what the spec asks for after this route ("validate total meter availability before permitting a route containing multiple meter-dependent actions"). Not a bug |
| Corner: j.C > c.C > 3C > ground bounce > 623B > j.B > j.6C > wall bounce > j.214A+C | Connects, 7 hits, 403 |
| Wall break: Tempered 236C > stagger > 5B > c.C > 236236C > wall break | Connects, 4 hits, 302 before the scene, then the wall break (Positive Bonus) |
| Movement 01: 236A > jump cancel > j.B > j.C > land > c.C > 623B | Connects, 4 hits, 235. The spec doesn't have the punch hit: it is the approach, jump-cancelled in its travel from about 6 m, forward held to rein in the carry, and j.B is the jump-in. (Played off a punch that hit, the 75 % carry takes him past them) |
| Movement 02: 214B > Anvil cancel > air dash > j.C > 5B > c.C > 236A | Connects, 4 hits, 221 |
| Movement 03: super jump > air dash > j.E > j.214A > 2B > c.C > 623B | Connects, 6 hits, 231 |
| Movement 04: 623B > j.A > j.B > double jump > j.C > j.214A | Connects, 5 hits, 245 |
| Movement 06: 236A > jump cancel > j.214A > ground bounce > 623B > air throw | Connects, 4 hits and the throw, 277. (Fixed: the Air Anvil Fall that met them in the air floated afterwards, the air-to-air lift, and landed too late for the 623B) |
| Quench counter: Quench Guard > absorb > Retaliation > 236A | Connects |
| Perfect Quench > Tempered > Tempered Forge Drive > wall stagger > heavy follow-up (c.C) | Connects, 2 hits, 160 |
| Defensive reversal: 623A+C > Red RC > j.B > j.C > j.214A | Connects, 4 hits, 159 |
| Install: Unbreakable Will > Tempered 236B > stagger > c.C > 623B > j.E > j.214A | Connects, 6 hits, 280 |

Spec section 32's projectile approach (Quench Guard takes a shot, Tempered, then a charged drive) and bait and punish
(a charge called off, then 623B against the jump) are each checked as their parts (`forge/sys*.js`). Every route now connects.

## Validation (combat-spec section 12 and specification section 45)

All automated, in the repository's `tests/`: `tests/browser/forge/`, 184 scenarios, and `tests/browser/mech.js`,
55 universal ones. Bulwark's 133, Myriad's 137, Ordeal's 131, Caprice's 159 and Halcyon's 178 are rerun after every
engine change.

| Check | Result |
|---|---|
| Every standing, crouching, command and jumping normal and throw comes out from its command and hits (both proximity C's; 6E the Dust, held to launch; throws front, back and air) | Pass |
| Kinetic Burst spends exactly one stock, Volley two, Barrage none; none left refuses it; one back each 45 frames, never past four | Pass |
| Every Forge Drive strength and charge level (further and harder; the full one off the wall); the charge cancel (no hitbox, half the cooldown, the Temper kept); the rocket jump (speed carried, capped, once a punch, the cooldown runs) | Pass |
| Every Anvil Fall (A, B, C, the air ones) leaps its distance and hits on the way down; an overhead; the wave when it misses, both sides; the Anvil cancel (then an air normal, once a leap) | Pass |
| Bellows Rise A, B, C launch and take him up; 623B beats a jump-in; 623C hits twice | Pass |
| Quench Guard takes a strike (30 %, no hitstun, Temper by class) and a shot; Perfect Quench; loses to throws; not from behind; held at most 1.5 s; Retaliation only after it took a hit | Pass |
| Tempered: on at 100, Forge Drive's cooldown back, the next Forge Drive is the Tempered one and spends it; a cancel keeps it, a whiff spends it; can't overfill | Pass |
| Overhealth: on a hit only, the amounts, 75 % per further award in a combo, capped at 20 %, spent before health, wears away after 3 s | Pass |
| The wall: bounce, stagger once a combo (a second is ordinary: no loop), the wall break | Pass |
| Every cooldown (2, 3, 3 and 2.5 s from the commit; a press before then is refused, "Not ready", and nothing else comes out) | Pass |
| Every EX spends 25 Tension; without it each does its plain version; the ability EX moves work through the cooldowns and start them again; Overclocked Systems (refused with nothing to give back); Absolute Quench; the Overdrive Rise's invulnerability; Barrage; Earth Shatter both sides | Pass |
| Every super: Fist of Dominion and its scene; Rising Catastrophe's invulnerable start and its scene; Unbreakable Will's effects, its 8 s, its end (and the Overhealth over 20 % taken back) | Pass |
| Heaven's Anvil: out of reach, the ring steered both ways, the locks (A, C, B), can't stall (2 s), E brings it back, A/B/C/E never attacks while aiming, the zones (the strongest one, one hit), blockable, misses high in the air, the landing restores every cooldown, the stocks and the Temper; its knockout is his finisher | Pass |
| Roman Cancel gives no cooldown or stock back | Pass |
| Shield is distinct from Quench Guard | Pass |
| Input priority (section 41): every command, the Tempered drives, 6E against 5E, 214214D/A against 214D | Pass |
| Both facings: Forge Drive, Anvil Fall, the ultimate's ring | Pass |
| Projectile rule: a second burst waits for the first | Pass |
| The spec's 26 combo routes | Pass (all 26 in full) |
| No infinites: cooldowns, one rocket jump a punch, one Anvil cancel a leap, one wall stagger a combo, the 75 % Overhealth falloff, the aim's 2 s, the engine's bounce limits | Pass (each a check above) |
| HUD: Overhealth (cyan), the Temper gauge, the four lamps, the gold pips, the ultimate's aim, the install's name; the training readout | Pass |
| Validator (`tests/unit/validate-crucible.mjs`): errors | None |
| CPU (`forge/ai.js`, `sim.js`): his abilities and stocks; Quench Guard into Retaliation against a slow strike; Quench Guard against shots; Overclocked Systems when his abilities are cooling down; Unbreakable Will or Heaven's Anvil with full Tension. Matches against Bulwark (0-2, 1-2), Myriad (2-1, 1-2), Ordeal (1-2, 0-2), Caprice (2-0, 2-0), Halcyon (2-1, 2-1), himself (2-1, 1-2) | Clean, no page errors |
| CPU against projectiles (`aiproj.js`: Myriad, Caprice and Ordeal against him): Quench Guard absorbs shots; most shots that land do so mid-combo | No errors |
| `projsim.js` (Crucible vs Myriad): never more than one projectile move out | Pass |
| Contact audit, throws, gait | Above |
| The move list matches section 40 (generated from the data) | Pass |

## Proposed values (untuned [P])

Everything the spec doesn't give a number for:

- the frame data above, and the damage of every move (115 % of an average fighter's);
- the gravity (25.5), the 5 pre-jump frames, the carried-speed cap (10 m/s), the 1.1 m throw range;
- the Forge Drive distances, the charge thresholds' frames within the spec's bands, the knockback;
- the Anvil Fall leaps and dives, the waves' damage and reach, the landing recoveries;
- the Bellows Rise heights and reach; the follow's top 0.4 m under theirs;
- 6B's low-invulnerable frames (5-16); the air Forge Drive's slight drop (0.3 m over the travel) and 14-frame
  landing; the air Bellows Rise's hitbox from 1.0 m (1.3 m for j.623C); the air Fist of Dominion's 10-frame start-up;
- Overhealth from Ground Zero (2 %), the grab (3 %), the supers (5-6 %), Heaven's Anvil's middle and outer zones
  (5 %, 2 %), and the 75 % per further award in a combo;
- the stocks' 20-frame pause; the bursts' falloff;
- the Perfect Quench's ×1.5 Temper and 6-frame recovery; Absolute Quench's 3 frames, 15 % and +25 % Temper;
- the wall stagger's 36 frames;
- Unbreakable Will's ×1.5 cooldowns, ×1.5 Temper and ×1.1 heavies;
- Heaven's Anvil's zone damage, radii, lock delays and drop;
- the CPU's habits; the assist (a Forge Drive across the stage).

The spec's own values [S]: health 115 %, damage 115 %, the movement percentages, Overhealth's 20 %, 180 frames and 2 %
a second and its awards, the Temper's 100 and its gains, the cooldowns (120, 180, 180, 150) from the commit, four
stocks and 45 frames, Quench Guard's 90 frames, 70 % and 5-frame perfect window, the rocket
jump's 75 % and the dash jump's 70 %, the charge bands (15-34, 35-60 frames), Unbreakable Will's 480 frames,
25 / 50 / 100 Tension.

## Fixed after it shipped (owner request: "fix the things that don't work yet")

- 6B now beats lows (it was listed as not done).
- The air Forge Drive and air Bellows Rise after a Slam cancel, and the air Fist of Dominion after a rocket jump or a
  Bellows Rise hit, now exist (the spec's "where eligible" follow-ups and "designated aerial super").
- Wall 02, movement 01 and movement 06 now connect (above): the rising follow faces them and rises alongside them;
  a dive keeps diving after an air-to-air hit; movement 01 is played as the spec writes it (the punch is the
  approach).
- The Tempered metered route's shortfall is the spec's own meter rule, not a bug (above).
- The spec's "air acceleration: moderate" is the engine's default air drift; it is now a per-fighter setting.

## Not done, or done differently

- **The look and the names** are new (above).
- **Projectile rule**: the kinetic bursts go one at a time on screen (each is short-lived).
- **Sound**: synthesised effects only; no voice.
