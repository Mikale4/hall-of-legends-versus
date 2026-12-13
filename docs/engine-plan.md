# Engine plan: the universal GG Strive × MBAACC system

How `docs/combat-spec.md` maps onto this engine. Labels:

- **[S] supplied**: the spec says so.
- **[A] control adaptation**: needed to make the spec work with our controls/engine.
- **[P] proposed balance**: a default value or rule chosen here. The owner can override any of these.

## 1. What the engine had (before this work)

| Area | Before | Verdict |
|---|---|---|
| Sim | Variable sub-steps ≤ 1/60 s; moves timed in seconds (startup/active/recovery) | Keep. Move data is written in frames at 60 FPS and converted. |
| Hitstop | Global slow-motion (6 % speed) | Becomes a true freeze of the fight; inputs keep being read. |
| Buttons | Light, Heavy, Special (+ direction), Block (hold), Jump, Assist, Art, Burst | Replaced by A B C D E + Assist. |
| Move selection | Hard-coded directional normals (`normalSpec`), five specials picked by the direction held with S | Replaced by per-character command lists and a motion parser. |
| Hit engine | Hitboxes, guard high/low, armour, counters (parry type), projectiles, drops, traps, grabs, states (launch, lift, down, reel), OTG (max 3), ground bounce (once), wall bounce → splat, crumple, guard crush, burst, damage scaling | Keep and extend. |
| Assists | MvC/DBFZ-style, one each, no health bar, chases | Keep unchanged. |
| AI | Plays the legacy buttons | Rewritten to read move data. |

## 2. Controls

| Input | Meaning | Label |
|---|---|---|
| A / B / C | Light / Medium / Heavy | [S] |
| D | Shield / defensive | [S] |
| E | Dust / unique | [S] |
| A+B | Dash (forward; with 4: backdash) | [S] |
| B+C | Throw (4B+C throws backwards; j.B+C air throw) | [S] |
| A+B+C | Roman Cancel | [S] |
| A+D | Psych Burst | [S] |
| A+C | EX version of a special | [S] |
| 7 / 8 / 9 | Jump back / up / forward. Super jump: 2 then 8. Up again in the air: double jump | [A] The spec has no jump button; both source games jump with up. This replaces the old "jump is its own button" rule. |
| Hold back | Block (stand = high + mid, crouch = low + mid, air = everything except ground normals) | [A] The spec has no block button. |
| Back + hold D while blocking | Faultless Defense | [A] |
| D without back | Shield (5D standing, 2D crouching, j.D air) | [A] Back+D is FD, so Shield is D with any other direction. |
| Assist button | Calls the assist | [A] The spec's layout has no assist; the owner asked for assists earlier. |
| Shortcut keys | One key each for Roman Cancel and Burst | [A] "Input shortcuts" in spec §7. |

Keyboard P1: WASD, J K L = A B C, I = D, O = E, U = Assist, Space = RC, H = Burst.
Keyboard P2: arrows, `,` `.` `/` = A B C, `;` = D, `'` = E, M = Assist, `[` = RC, `]` = Burst
(or number pad 1-6, 0 = RC, + = Burst).
Pad: X Y B = A B C, A = D, RB = E, LB = Assist, RT = RC, LT = Burst.
Touch: stick + A B C D E, Assist, RC, Burst. [A]

## 3. Input parser (`js/input.js`)

- History per fighter: direction changes (absolute left/right, so facing can be applied at read time),
  button presses and releases, all stamped with the game clock. Hitstop freezes the fight but not input. [A]
- Motions: 236 214 623 421 41236 63214 632146 412364 22 66 44 [4]6 [2]8 360 720 236236 214214, plus any
  sequence written in numpad. [S]
- Leniency [P]: steps need not be adjacent (other directions may come between), the button may come up to
  6 frames after the last direction, whole-motion windows from 12 frames (66) to 54 frames (720).
  360 needs all four cardinals (diagonals count for both neighbours) within 30 frames.
- Charge [P]: 30 frames held, then the release direction within 10 frames.
- Holds, releases and negative edge: a move can fire on release (`]C[`) or allow negative edge (`neg`). [S]
- Chords: buttons pressed within 3 frames are simultaneous. A single-button move that started in the last
  3 frames is upgraded if a chord command arrives (the same rule gives kara cancels). [A]
- Cross-up protection [P]: for 8 frames after the sides switch, a motion also matches under the old facing;
  blocking accepts either direction for 4 frames. A reading in the current facing wins a tie with one in the
  old facing (otherwise 214 right after a switch could come out as 236).
- Charge [P]: a move can set its own charge time (`charge: 25`); charge keeps building through any state while
  back is held. Charge commands score above plain motions.
- Kara [A]: when a character has a kara normal (`kara`, `karaInto`) and a press could be either that normal or
  the end of a kara target's motion, the parser waits up to the kara window for the second button before
  deciding, and spends no Tension until it has. A plain special read this way comes out that many frames late.
- EX fallback [S]: an EX pressed without the Tension does its `fallback` move; the chord is never read as a
  throw instead.
- Priority (most specific first) [S]: universal system mechanics (Burst, RC) → follow-ups of the current
  move → ultimates → EX → supers → specials (longer motions first: 720 > 360 > 632146 > 236236 > 41236 > 623 > 236 >
  charge > 22) → throws → Shield → dash → command normals → proximity normals → normals.
- Button sequences [S] (WRATHFUL_ASCETIC's ultimate): `A>4A>6>B>C` is a run of separate steps, each a press (with
  the direction held then, if written) or a direction alone, all within 60 frames by default (`/50` sets it); the
  last step is the press that ends it. They score above every motion. 222 (three taps down) outranks 22. A full
  circle and a half from back (`6321463214`) is written as a numpad sequence.
- Forward-walk correction [S] (WRATHFUL_ASCETIC section 34; every fighter, `MOTIONS[623].walk`): walking forward
  (6 held `WALK` = 8 frames or more) into 236 with the stick back on 6 at the press also reads as 6-2-3: it is the
  fireball, not the uppercut. The same from down-forward: a 236 rolled from a 3 (after a 3B) reads as 3-2-3; with
  the stick on 6 at the press and no forward just before that 3, it is the fireball. A quick 6236, a walk into
  623 ending on 3, the 3-2-3 shortcut pressed on 3 and 6-3-2-3-6 all stay 623.
- Target combos below motions [S] (WRATHFUL_ASCETIC section 34: target combos rank 13th, after every motion): a
  target combo continuation carries `prio: -650`, so a motion special typed during the hitstop of a target combo's
  first hit (5C, then 41236C) is the special; the plain button after it is still the target combo.
- Motions over plain follow-ups [S] (VIOLET_SOVEREIGN section 50): during a move with button follow-ups, a motion
  typed whole while the move runs (22E, 236236E during the Smite chain) beats the plain-button follow-up; a lone E is
  still the next Smite. A 22-motion press during a move that can't be cancelled waits for the fighter to be free,
  and the 22 that made it is spent (the 5B straight after a 22E is not a 22B).

## 4. Universal mechanics

| Mechanic | Implementation | Label |
|---|---|---|
| Tension meter | Replaces Spirit. 0-100. Gained by hitting, being blocked, moving forward; spent on RC (50), Overdrive (50), EX (25), FD (drain) | [S] mechanic, [P] numbers |
| Roman Cancel | A+B+C, 50 Tension. Red: the move connected, the rival is slowed. Purple: the move didn't connect, a short slow. Blue: in neutral, a slow field and momentum stop. Yellow: in blockstun, an invincible push-away. Holding a direction drifts (RC dash). Combos after an RC are prorated ×0.8 | [S] types, [P] numbers |
| Psych Burst | A+D with a full Burst gauge. Blue when hit or blocking, gold otherwise (a gold Burst that hits refills Tension). Invincible start-up, then a shockwave that can be blocked and punished | [S] |
| Faultless Defense | No chip, +2 blockstun, pushback ×1.6, half guard damage, lets you air-block ground normals. Drains Tension | [S], [P] numbers |
| Shield | 1 f start-up, 10 f active, 16 f recovery on whiff. A shielded hit does nothing; the shielder acts at once, and D again within 15 f is a Shield Counter. The attacker can't cancel a shielded move. In blockstun a shield costs 25 Tension | [S] mechanic, [P] numbers |
| Counter hit | Hitting a move in start-up or active frames: extra hitstop and hitstun by attack level, ×1.1 damage. Level 3+ (or `bigCH`) gets the dramatic slowdown | [S], [P] numbers |
| Attack levels | 0-4: hitstop 9/10/11/13/15, blockstun 9/11/13/16/18, hitstun 12/14/16/19/21, air untech 12/14/16/18/20, CH hitstop +0/+2/+4/+8/+12, CH hitstun +2/+4/+8/+12/+16 | [P] (GG-like, not GG data) |
| Throws | B+C, 2 f start-up, range 0.95. Can't grab anyone airborne, in hit/blockstun, or in the 6 f after it. 9 f tech window (B+C to tech); throws on the same frame tech. Command grabs can't be teched | [S], [P] numbers |
| Dust | 5E: overhead, launches; press up within 24 f of the hit for a homing jump. Hold E to charge: on block it guard-crushes. 2E: sweep (low, hard knockdown). Defaults used if a character defines none | [S], [P] |
| Air block | MBAACC-style, except ground normals need FD (GG rule) | [S] + [A] |
| Wall break | Hits near a wall fill that wall's gauge; at full, the next wall bounce/splat/super breaks it: big hit, both reset to centre, the breaker gets Positive Bonus (double Tension gain for 10 s) | [S], [A] single stage, [P] numbers |
| Wall splat / bounce | Per-move data (`wall: 'bounce' | 'splat'`), plus the existing knockback rule | [S] |
| Overdrives | `kind: 'super'`, 50 Tension, superflash (fight freezes ~0.4 s), invincibility from data | [S] |
| Reverse Beat | Normals chain by strength A < B < C < E; going down a strength is allowed (each normal once per string) but each one prorates ×0.9 and shortens hitstun | [S], [P] numbers |
| Gatlings | Default policy above; characters can list `chain` explicitly or forbid chains into a move | [S] |
| Jump / special / super / dash cancels | Per-move `cancel` data with defaults by kind | [S] |
| Infinite safeguards | Combo-length damage scaling (floor 20 %), initial and forced proration, same-move repeat ×0.8, hitstun and gravity scaling by combo time, ground bounce once, wall bounce once, OTG ×3, auto-tech after 8 s of combo | [S], [P] numbers |
| Guard crush | Existing guard gauge; FD halves the drain | [S] |
| Armour | Per-move armour: hits, frame range, whether lows break it, damage taken (full by default). Throws, command grabs, Overdrives, Bursts, armour-breaking moves and the hit after the last armoured one go through; "Armour" / "Armour break" pop-ups | [S] |
| Body size | `size: { h, w }` scales the hurtbox, the pushbox, throw reach and the close/far distance | [S] |
| Jump start-up | Throw-invulnerable (every fighter). Pre-jump and landing frames per character | [S] |
| Air attacks | Every air attack is an overhead | [S] |
| Momentum | Walking stops when an attack starts; a dash's momentum carries | [P] |
| Air hits | An air attack that hits an airborne rival holds the attacker up; one that hits a grounded rival doesn't (jump-ins keep falling into the ground combo) | [P] |
| Grab scenes | Command grabs can play an in-engine cinematic (`scene`): keyframed positions, poses, effects, camera; damage lands on its beats; the clock stops; the camera follows the grabber's height without lag | [S] |
| Move features | Leap (a jump during start-up, active until landing), brake, stop on hit, hit-grab (`capture`), airborne-only hits, `grabAir` / `comboGrab` / `grabY`, ground shockwave (`quake`), reflector, barrier projectile, extending hurtbox, upper-body invulnerability, `noRC`, per-move special/super cancel lists, frame-data overrides (`fd`) | [S] |
| Effects setting | Options → Screen shake and flashes: Full / Reduced / Off | [S] |
| Retired | Focus (Block+Heavy) and push-block (Light while blocking): replaced by Shield and FD | [A] |
| Visible contact | The owner's rule: every hit, grab and throw visibly touches (see "Contact" below) | [S] |
| Movement looks like the speed | The owner's rule: walks, runs and dashes look as fast as the fighter really moves, in the character's own manner (see "Gait" below) | [S] |
| Creatures (summons) | `type: 'summon'` moves let loose a creature from the character's `beasts` table: an entity in `D.ents` with its own state (emerge, wait, move, aim, attack, recover, return, destroyed, expired), path (line, dive, crawl, charge, hound, burrow, pit, grouped flocks and stampedes), durability, lifetime and hit (resolved like any hit: scaling, proration, counter hits). Creatures are projectiles, so one at a time (the projectile rule below); 6E commands waiting creatures, 4E recalls the ones that haven't struck (refund); held summons wait while their button is held; a hit on the summoner scatters the waiting ones; the rival's strikes and projectiles, and the other side's creatures, destroy them; guard protection (a high/low or two-sided mix from the same side within 4 frames is guarded either way); far from the summoner, hitstop freezes only the victim and the creature. First used by Myriad (`docs/characters/myriad.md`) | [S] (BLACK_MENAGERIE section 20), [P] numbers |
| Character resource | `resource: { name, max, start, regen, pause, instRegen, pips }`: stocks that come back over time (paused in hit/blockstun and after a spend), spent by `res.cost`, refunded by `res.gain`; a move that can't pay is swallowed or falls through with a pop-up; shown as pips under the health bar | [S], [P] numbers |
| Projectile rule | Owner, every fighter: a projectile move (anything a move sends that hits on its own: `type` shot, summon or drop, or a `quake` shockwave; specials, EX and supers alike) is refused while one of the fighter's own projectiles hasn't resolved (landed all its hits, been blocked, clashed, destroyed, recalled or reflected away, left the screen or run out). `projMove` / `projsOut` in game.js, checked in `gateWhy` (so the CPU obeys it too); a refused press is used up with "Still out", never read as another move (a refused 236236 super would otherwise come out as a 623 special). One move's volley is one move; an assist's shots are the assist's; a reflected shot is the reflector's | [S] (owner) |
| Multi-hit supers (`scaleOnce`) | A move marked `scaleOnce` keeps the combo scaling its first hit landed with for all its own hits, so a many-hit super deals its full damage raw (Myriad's Throne of the Beasts and Every Living Thing; owner fix) | [S] (owner) |
| Install | `type: 'buff'` with `inst: frames`: a timed state with its own effects (Myriad: `INST` in game.js), a HUD bar, paused during cinematics, doesn't stack | [S], [P] numbers |
| Scene props | Cinematics and shows can place, move and remove models (creatures, flocks, the great mouth, limb heads, `void`: a dark opening full of eyes) on their beats (`propAdd` / `propStep` / `propFree`, tagged) | [S] |
| Transformation limbs | `stretch.head` puts a creature's head (wolf, serpent, maw, stag, crocodile, raven, claw: `js/beasts.js`) at the end of the stretched arm; `stretchLook` gives the arm its hide | [S] |
| Combo-ender throws | A throw with `comboGrab` can be cancelled into from a normal that hit (same ground/air) and takes a rival out of hitstun. Only moves that ask for it (Myriad's air throws) | [S] |
| Intros and victories | `intro: name` and `wins: [names]` in a character's data name shows in `SHOW` (game.js): keyframed scenes with props, poses and effects, the fighters frozen. The intro plays before round 1 of a match (not in Training); a random win plays when the match is won (otherwise the standard victory pose). `settings.intros = false` skips intros (Options → Intros) | [S] |
| Creature contact and the Roman Cancel | A creature that connects (hit or block) while its summoner is still in the move that sent it makes that move count as having made contact (`viaHit`), so a Roman Cancel there is Red, as after any move that connected. Only the RC colour reads it: no cancel opens | [S] Red RC rule, owner-requested for Myriad's RC route |
| Combo air-throw reach | A `comboGrab` air throw can carry `comboY: [below, above]`: its vertical reach on a rival caught in a combo (a neutral air throw keeps the ordinary reach). With `draw: frames` the rival is drawn onto the hands over that time; `catchLimb` stretches the arms to the rival meanwhile (contact rule), `catchPose` is the pose they reach from | [P], owner-requested for Myriad's anti-air route |
| Landing | A fall that ends a hair above the floor (y > 0, falling) lands like any other; before, an air move could keep playing on the ground | Bug fix |
| Fresh 22 | A 22 motion needs a fresh first down: a down held for a normal that was then released (2A, 2B) is not the start of a 22. Other motions unchanged | [A] owner-requested (2A > 2B read as 22B) |
| CPU against projectiles | The CPU reads everything of the rival's that hits on its own and is coming at it: shots, creatures (by path: flying, crawling, charging, diving, burrowing, erupting under it), ground shockwaves, drops, and a projectile or summon move still winding up. It estimates when each arrives and how it must be met (guarded low or high, not guardable, jumpable, a spot to step out of), decides once per projectile (Easy 50 %, Normal 80 %, Hard 95 %), and keeps the decision: it guards at the right height and away from where the thing comes from, jumps what runs along the floor (always, for what can't be guarded), steps out of an eruption, and doesn't dash or attack into something about a second away. A held creature is read once it's let go (`aiThreat`, `aiAnswer` in game.js) | [P] owner report: CPUs let projectiles hit at every difficulty |
| Move data for WRATHFUL_ASCETIC | Documented at the top of `js/engine.js`: `glide` (slides through the rival while `ghostW` lasts, stops at the wall), `fall` / `fallTo: 'behind'`, `onLand`, `float`, `minY`, `lowHp`, `awake`, `prio`, `seqCancel`, `hitY` (each hit's own height band), `grabStates`, `sceneLow` / `lowAt` / `lowMul`, `noRC: 'fail'`, `type: 'move'` and `'vigil'`, aimed shots (`ang`, `angs`), shot durability (`dur`), `boom`, `size`, `oyAt`, `multi.stick`, charge levels (`hold.lv`, `awakeK`), `fcon` (a target combo only on contact), `fxHit`, `area`. First used by Ordeal (`docs/characters/ordeal.md`) | [S], [P] numbers |
| Hidden ritual (`type: 'vigil'`) | A held command (2+D+E for 60 frames) starts a long sitting (vulnerable); a hit or D ends it ("Ritual broken"), letting go early abandons it; untouched to the end, the fighter is awakened for the round (`awake` moves open, an aura, the HUD tag). Once a round; off with Options → Hidden techniques | [S] |
| Health aura (`wrath`) | A character can carry an aura that grows as health falls (Ordeal's ash markings and smoke); visual only | [S] |
| Scenes play out | A cinematic's blows before its last can't knock out (`keep1`): only its last blow ends the round, so the whole scene is seen. A finishing scene with `finWin` plays its own victory (`finShow`) | [A] |
| Training health | Options in training: Your health Full / 25 % (refills to that; 25 % opens low-health moves) | [S] |
| Projectile loop | A hit that clears every shot as it lands (a wall break, a scene starting) emptied the list the shot loop was walking; the loop then read an empty slot and stopped the match with an error (seen in a CPU match). The shot, drop, trap and creature loops skip emptied slots and remove by identity | Bug fix |
| Targeting (a second state machine) | A character with `aim` data runs a targeting state machine beside the body's, every frame, whatever the body is doing (`AIM_DEF`, `aimStep` in game.js): off, entering, standard or precision, exiting, depleted. A Spotlight eases toward the rival and settles over time; his own movement, his impacts, the rival's speed, a teleport or a turn unsettle it. E is read by its own rules: a press arms an attack after the chord window, its release fires it (a tap is a short hold), one press makes one attack at most, 2E / 4E dismiss on the ground, an E that completes a command belongs to that command. No ordinary block or Faultless Defense while it is up; Shield ends it with a delay. Deterministic: what is drawn is what hits. First used by Caprice (`docs/characters/caprice.md`) | [S], [P] numbers |
| Impacts (`type: 'impact'`) | A hit that happens at a point by itself (on the Spotlight, or on the rival): its own start-up, active frames, damage, hitstun, wall damage and guard wear, its drawn burst the hitbox. Impacts are projectiles under the projectile rule. A super whose first strike is an impact plays its scene where the rival stands (`remoteCatch`) | [S] |
| Decoy, mark, status | `type: 'decoy'`: a see-through copy of the owner that takes a strike, shot, creature or impact meant for him (`decoyHp`, `life`, one at a time, `hpCost` never takes the last point). `type: 'mark'`: a placed sign that acts on whoever crosses it. `status: 'curse'`: a timed state on the rival from a shot that does no damage (`statusBlock`: on block too), a HUD tag and a ring | [S] |
| Move data for AZURE_HERETIC | Documented at the top of `js/caprice.js`: `aim`, `ta` (when a cue may fire during a physical move), `cues` / `comp` / `aimCost` (costs), `toAim` / `aimEnd`, `aimInst` (installs that change the targeting, one at a time), `type: 'recharge'` / `'focus'` (held for more), `hpCost`, `noUniversal` (drop a universal move: his j.E is a cue) | [S], [P] numbers |
| Second gauge, training line | A character with `aim` shows Composure under its resource on the HUD, and a state tag (targeting, a show and its seconds, a curse on the rival). Training shows the targeting state, Composure, instability, the next cue's wait, the curse, the understudy, the show, why a press was refused, and E's press and release history | [S] |
| Guard dummy and impacts | The training dummy set to guard now blocks impacts too (`threat()` sees an impact of the rival's near it) | Bug fix |
| A refused cue | A cue refused under the projectile rule says "Still out" and is used up, like every other refused press; it had waited in the buffer and then vanished | [S] projectile rule |
| Wall climb, cling and jump; fast fall | `move.wall: { climb, cling }`: in the air, toward the wall, a fighter takes hold and climbs, then clings while it is held; up jumps off it, away; letting go drops; once a jump; any air move comes off it. `wallOnly` moves only from the wall (read for 12 frames after the stick leaves it, so a 236 off the wall counts). `move.ffall`: j.22, no button, once a jump. First used by Halcyon (`docs/characters/halcyon.md`) | [S] (EMERALD_CIRCUIT sections 8, 19), [P] the grace |
| Cooldowns | `cool` frames from a move's end (set when it starts, so a cancel can't shorten it), shared by `coolKey`, `coolFree` moves usable while it runs; refused with "Not ready"; meditation and installs speed them up | [S], [P] numbers |
| Streaks and dash resets | `streak` moves spend a one-charge cooldown resource (`resource.always`: it counts through hitstun) and count against the combo's limit (`streak: { ss, dr, scale, grav, airN, prrCd }`): each after the first scales the rest ×0.88 and adds fall weight; resets (a counter-hit Streak, three air normals after one, a perfect reflect that lands, a wall break, an install) give the charge back, two a combo. A Streak goes through the rival, faces them when its recovery starts (`turnRc`) and keeps its line (`gdir`); it cancels only on a hit. HUD: a diamond that fills and flashes, a cooldown circle beside it (`resource.diamond`, `cdShow`) | [S], [P] numbers |
| Reflect stance | `type: 'reflect'`: shots from the front go back as the reflector's; held for longer (`holdAc`, more recovery); a perfect window (`perfect`, harder and faster, less recovery); highs and mids from the front turned aside (`parry: 'negate'`) or close strikes answered (`parry: 'counter'`); follow-ups only after it worked (`fneed: 'refl'`). Not throws, lows (except the counter) or supers | [S], [P] numbers |
| Installs with their own move table | `type: 'form'` (`formStart`): a duration, speed, cooldown and resource rates, moves replaced (`off`) and added (`form`), projectiles put away (`noProj`), its own Streak limits, body parts shown (`parts`, `hideParts`), a finisher that spends what is left (`formEnd`, `formScale`), its own victory (`winForm`, `finShow`). An attack started before the end finishes as it began; installs don't stack. Also `type: 'meditate'` (cooldowns and the resource faster while held) and `type: 'refill'` | [S], [P] numbers |
| `airMax`, `freshAir` | n uses a jump (`airKey` shares the count); an air Streak starts the air string afresh (EMERALD_CIRCUIT Mechanic 02) | [S] |
| Glide cancel | A glide that is cancelled into another move, or Roman Cancelled, stops (`endGlide`); it had carried on at its speed. A glide's own follow-up keeps it (Ordeal's Hollow Grasp out of Hollow Drift, as before) | Bug fix |
| Volley at once | `gap: 0`: a volley's shots leave on the same frame (Halcyon's fan) | [S] |
| Dust priority | A Dust with `prio` ranks above command normals (Halcyon's 6E would otherwise read as his 5E dart) | [A] |
| Overhealth | `oh: { max, delay, decay, combo }` on the character, `ohGain` on a move: temporary health (`u.shield`) won by a qualifying hit, once an activation, never on a block or whiff, spent before health, capped, worn away after a delay; each further award in a combo is worth `combo` of the last; installs raise the cap and slow the wear (`ohMax`, `ohDecayK`; the end takes back what's over). HUD: a cyan extension of the health bar. First used by Crucible (`docs/characters/crucible.md`) | [S] (IRON_DOMINION section 11), [P] the combo falloff |
| A gauge with an empowered state | `gauge: { name, on, max, restore }`: absorbs fill it; full, the fighter is empowered (`F.emp`), the cooldowns `restore` names come back, a move with `empower` becomes its empowered version, which spends it (`empUse`); nothing else does. Body parts swap (`empParts`). HUD: a gauge that fills orange to blue, named when on | [S] |
| Cooldowns from the commit, lamps | `coolAt: 'commit'`: the cooldown starts at the move's first active frame (or its leap), so a charge called off costs only `hold.cancel.cool` of it. HUD lamps per cooldown (`lamps`): ready, in use, cooling (a ring and the frames left), a flash when back | [S] |
| Charge levels, charge cancel | `hold.lv: [{ at, name, set }]`: named charge levels that change the move's data; `hold.cancel: { btn, rc, cool }`: a button that calls off the charge (no hitbox, part of the cooldown) | [S], [P] numbers |
| Rocket jump, leap cancel | `travelJc: { win, keep }`: a jump out of a travelling move keeps part of its speed (capped by `move.vxMax`), once a use. `airCancel: { btn, keep, keepY }`: a button that calls off a leap's descent; momentum kept; then any air action | [S] (IRON_DOMINION section 26) |
| A leap's landing hit, air hits | `wave`: a sub-move that hits on landing when the descent missed (both sides). `onAir`: what a hit does to someone in the air, in place of `onHit` | [S] |
| Absorb stance | `type: 'absorb'` (`absorb: { cut, perfect, perfK, gain, more, rcOk, rcPerfect }`, `holdAc`): strikes and shots from the front do a share of their damage and no hitstun and fill the gauge by class (light, medium, heavy, special, EX, super); a perfect window; follow-ups only after it took a hit (`fneed: 'absorb'`); not throws, grabs, unblockables or the back. The CPU raises it against a strike or a shot on its way | [S], [P] numbers |
| Wall stagger | `onHit.wst`: a wall hit leaves them staggering for that many frames, once a combo (a second is an ordinary wall hit) | [S] |
| Aimed landing ultimate | `type: 'meteor'` (`meteor: { up, aim, speed, lock, fall, zones, restore }`): up out of reach; a ring moved by the stick; A/B/C lock with their own delays, E brings it back, it drops by itself; the strongest zone the rival stands in hits once; the landing restores cooldowns, stocks and the gauge; a knockout with it is a finisher | [S], [P] numbers |
| Distance falloff | `falloff: [near, far, min]`: a shot does less the further it has gone | [S] |
| `rear` | Where a move's hitbox starts behind the body (default 0.2 m; negative starts it ahead): Anvil Fall lands only in front of him | Contact |
| Install names | The HUD names an install by its own name. Halcyon's two installs had been shown as Caprice's ("The World Is a Stage") | Bug fix |
| Moves without a command | A sub-move (a landing wave, an empowered version) no longer crashes the CPU's move check | Bug fix |
| Air acceleration | `move.airDrift` (default 3): how fast a fighter steers in the air. Halcyon 4 ("above average"); Crucible keeps the default ("moderate") | [S] |
| Air moves after a cancel | `airAfter` on an air move: it exists only after the named cancel or a rocket jump (`F.airFrom` tags how he got into the air): Crucible's air Forge Drive and Bellows Rise after a Slam cancel, the air Fist of Dominion after a rocket jump | [S] |
| Low invulnerability | `inv.low: [from, to]`: lows miss in those frames (Crucible's 6B) | [S] |
| Rising follow, dives | A rising follow-up faces the rival and aims just under their peak; a dive that hits someone in the air keeps diving (it was held up like a jump-in) | Bug fix |
| A combo hit toward the wall (`onWall`) | What a combo hit (not the first) does when it sends the rival toward a wall within `onWall.within` m (default 2): over `onHit` and `onAir`, under `onCH`. Halcyon's j.6C bounces them off it, Caprice's Showstopper splats them (the spec routes) | [S] routes, [P] the 2 m |
| The wall's last hit | The hit that fills a wall's gauge bounces or splats them as usual; the next wall bounce, splat or super breaks it (as the wall break row says; the filling hit had broken it at once) | Bug fix |
| A dash cancel that can't happen | A dash cancel with no air dash left leaves the move as it was; it had left the fighter in an attack with no move, and the game stopped with an error | Bug fix |
| A super out of a rising uppercut | A super cancelled out of a ground uppercut (`rise`) below `UNI.riseSuperY` (1 m) is the ground super, from the floor (Ordeal's Pyre Comet route had given the air super) | [S] route |
| Charge levels set compiled values | A charge level's `set` (`hold.lv`) compiles what it sets: blockstun, hitstun, hit-stop, recovery and attack level (`lvSet`). Ordeal's charged Cinder Orbs had kept the uncharged blockstun | Bug fix |
| The hips' lean into a long kick | `hipsIn` fitting halves the range when its estimate overshoots (a kick sliding under a raised hand, then into the body); visual only | Contact |
| Cinematic camera swing | A scene's shot can carry `yaw` (radians, mirrored by facing): the camera swings round the fighters and eases back. Bulwark's ultimate ("the camera rotates around the fighters") | [S] |
| Kara shortcut | An assignable Kara action (Controls; no default key or button): held, A, B or C plays as B and then that button a frame later, the kara input 6B~X. Only for a fighter with a kara move | [S] (ARMORED_TITAN: "an optional dedicated kara shortcut") |
| CPU and a grab ultimate | A CPU with a grab ultimate (Bulwark's) builds to it in about two rounds in three: no Tension on anything else, at a full bar it closes in or times it to land as a knocked-down rival stands; 8 s at full without it and it spends freely again (`aiSave`) | [P] |
| Intros option | Options → Intros: On / Off (saved). Off, round one starts straight away | [S] |
| Two bodies (`altForm`) | One fighter, two rigs: `altForm: { look, stance, size, move, stretchLook, guardPose, gauge, armor }`. Health, Tension, Burst, the combo, position, stocks, cooldowns and what is placed are shared; the move table (`altForm: true` / `anyForm: true` on a move), movement, size and look are the form's. The move list splits by form (VIOLET_SOVEREIGN) | [S] |
| Form gauge, armour, form change | `altForm.gauge`: fills by class in one form (a hit once a use, a Shield, passive), drains in the other; a threshold and a cost; a lockout after a manual return; a forced return that waits until the fighter is free. `altForm.armor`: temporary health on entering, drawn violet, a recovery cycle so it can't be farmed. `type: 'xform'` changes form; `tc` / `tcF` on a move: a transform cancel on hit, once a combo; `type: 'dom'`: a super that fills the gauge, changes form and slows the drain (`domK` moves stronger) | [S], [P] numbers |
| Held volleys, barriers, fields | `stream: { gap, max }`: a held volley, a shot a stock while the button is down, one projectile move. `type: 'bar'`: a wall that stops the rival's shots and wears down by their damage, one at a time; `pierce` strikes go through it and through a decoy. `type: 'field'`: slower walking, stronger gravity, less air control, no double jump or air dash, periodic hits, a pull and eruptions; a projectile under the rule; it holds a rival in the air at its sphere | [S], [P] numbers |
| Proximity aura ultimate | `formStart.kind: 'req'`: ticks on a rival inside a ring (less blocking, less with FD, no hitstun, no Tension), a tether, an extension while they stay, a hard maximum; a finisher only in it (`form`, `formEnd`, `formScale`: more damage with more of it left) | [S], [P] numbers |
| A shot through an invulnerable body | A shot that passed through an invulnerable body never hits it later in its flight; before, it could turn round and hit once the invulnerability ended | Bug fix |
| Guarding fields and auras | The training dummy and the CPU guard against a gravity field or an aura that will hit them (`threat()`) | Bug fix |
| Pushbox height | Two bodies only push each other apart while their heights overlap, the limit scaled by the lower body's height: a lunge no longer passes under a big rival in the air (Bulwark, Crucible and the Colossus are tall) | Bug fix |
| Air float on every hit | `onAir.float` (how high a hit on a rival in the air sends them) applies on every hit of a multi-hit move, not only its last | Bug fix |
| Energy modes | `modes: { start, list, names, cols, parts }` on the character: two versions of the move table on one fighter. A move with `mode` exists only in that mode; `modeSet: { rapid: {...}, heavy: {...} }` is laid over a move in that mode. `type: 'emode'` switches (its own frames; no invulnerability; it erases no recovery and frees no projectile); the device's parts change colour. First used by Ruckus (`docs/characters/ruckus.md`) | [S] (NEON_HAVOC section 10) |
| A variety-scored gauge | `excite`: a hit scores by its class once a use (light, medium, heavy, special, trap, throw, super; a counter hit, an overhead, a wall bounce or break add more); repeats of her last few moves score less; a cap a combo; a third kind of attack in one combo adds a bonus; it decays after a pause, never in a cinematic; it carries into the next round, as Tension does. `xcNeed` on a move needs and spends it | [S], [P] the repeats and the cap |
| A momentum install | `formStart.kind: 'rush'`: the gauge becomes its timer; gains stretch it (`ext`, to `absMax` in all); a move's `rush: {...}` version while it runs; `mvCancel`: one more movement cancel a combo (a dash, an air dash, a jump or a mode switch out of a move that made contact); `armK`, `retK`: faster traps and stocks; `refresh` (a super over a running one gives back time, never past the maximum; the speed doesn't stack) | [S], [P] numbers |
| Traps | `beasts` with `path: 'trap'`: thrown or dropped to a spot, armed after `arm` frames, then waiting `wait` frames for a grounded rival within `trig` m (or one falling onto it in a juggle), or a command (22D, only to an armed trap). The bite holds them standing (`onHit.snare`); each later bite in one combo is weaker and shorter. `stock`: the stock comes back `ret` frames after the trap is gone. `places` on a summon: a formation, one a place while stocks last (`grp`: a new one replaces the old). Under the projectile rule a trap is out while thrown and arming, not once it waits (an open question for the owner) | [S], [A] the rule, [P] numbers |
| Bursting, bouncing and beam shots | `blast: { r, hits, gap, hold }`: a shot that bursts on them, a creature, the floor or a wall, at `range` m, or when it runs out; the burst is its only hit. `bounce: { n, k, hit, up, back }`: bounces off the floor and walls, then bursts; touching the rival can be a hit of its own and a bounce off them. `beam: { ang, len, w, t, tele }`: a line from the hand, there at once for t frames after a telegraph line. `last`: a volley's different last shot; `recoil`: an air shot pushes the shooter back; `stream.free`: a held volley that spends no stock | [S], [P] numbers |
| The movement slow | `onHit.slow: { t, k }`: walking, running, dashes, jumps and air control at 1-k for t frames; never stacks; 60 frames of resistance after it | [S], [P] numbers |
| Leaps with one follow-up | `hopOut: { v, landRc }`: a leap at the end of the active frames into an airtime tagged `hop`; its follow-ups (`airAfter: 'hop'`, `airOnce: 'hopFU'`), one a leap; landing without one costs `landRc` | [S] |
| A raining super | `type: 'party'` (`party: [{ at, off, kind, tele }]`): drops at the rival's place one at a time, all mid; a projectile under the rule while it rains | [S] |
| Scenes that change the round | `sceneClear: 'traps'` (her traps go as the scene starts); `sceneAfter: { stocks, rush, xc }` (after it: stocks full, the install, the gauge) | [S] |
| Wall kick, fast fall with an air trap | `move.wall.kick`: away from a wall and up, near it, once a jump. `move.ffDelay`: frames a fast fall (j.22) waits for a button, so j.22A / B / C is an air trap | [S], [A] the wait |
| A hit's own wall bounce | `wbV: [back, up]` on `onHit` / `onWall`: how a wall bounce sends them off the wall (default [3.4, 6.8]). `onWall` also on bursts | [S] route |
| Every multi-hit's last hit | `lastHit` applies to the last hit of every multi-hit move (it had applied only to some kinds) | Bug fix |
| Spent beams and bursts | A beam or burst whose hits are done no longer counts as out under the projectile rule | Bug fix |
| A run's skid, momentum through a string | A run's leftover speed slides to a stop in idle (it had carried the fighter on at full speed); dash momentum fades through a ground move instead of carrying on through a whole string; a move started from a run or its skid keeps the run's momentum (`fromRun`) | Bug fix |
| Compiled sub-hits | A bouncing shot's touch and a raining super's drops are compiled as hits of their own (they had used raw data: no hitstun scaling, no level) | Bug fix |

### Contact

Every strike, grab and throw must show the limb (or the creature, weapon or projectile carrying it) on the
victim's body. All of it is drawing only: hitboxes, hurtboxes and every position the fight uses are the move's
own, so no fighter's gameplay changes.

- **On contact** (`contact()` → `touch()` in game.js): the attacker snaps to the active pose, the gap between
  the two bodies' capsules is measured, the move's visual fits below are applied, and what gap remains is
  closed by leaning the pair together (`u.vis`, at most `CONTACT.max` = 0.5 m, 60 % victim / 40 % attacker),
  which eases back over a few frames once hitstop ends. Projectiles, drops, shockwaves, command grabs and
  hit-grabs skip it (they have their own placement).
- **Move fields** (all visual):
  - `stretch: { len, max, limb: 'R' | 'L' | 'LR' }`: the hand slides out along the forearm (a piston, or the
    character's `stretchLook`). A whiff shows `len`; on contact it is cut, or let out up to `max`, to the
    length that just reaches the body.
  - `hipsIn: metres`: on contact the hips slide forward up to that much (a lunge), or back toward 0 when close.
  - `by: 'legR' | 'legL' | 'armR' | 'armL' | 'head' | 'body'`: the striking limb the gap is measured from
    (otherwise the nearest body part counts, which lets a knee "touch" for a kick).
- **Holds** (`holdTo` / `holdPass`): a held or caught body is drawn on the holder's hands every frame (both
  hands, or the nearer one; at the waist or chest per scene key), kept inside the walls. The fight positions
  are still the scene keyframes' (or `captureAt`'s), so the drawing never moves anyone in the fight.
- **Back throws**: the thrower is turned to face the thrown body at once, so the blow lands on them rather than
  behind.
- **Creature heads** (`stretch.head`): the head at the end of a stretched limb is registered as a body part
  (`stretchHead`, `stretchJaw` + L/R), so the fit measures from the jaws, not the wrist.
- **Aim** (`stretch.aim`, degrees): when the stretched limb can't reach the body straight ahead, the upper arm turns
  up or down in steps (up to that many degrees, smallest turn first) until it does; anti-airs aimed at a standing
  rival no longer bite the air above them.
- **Swarms** (`swarm: { kind, n, r, max, scale }`): a ring of creatures drawn round the fighter during the move
  (in from the last start-up frames, out after the active ones); on contact the ring turns so one is on the
  victim, and its radius stretches up to `max`.
- **Creatures** lean in: when a creature's hit lands, the creature leans toward the victim's body by what's left of
  the gap (at most `CONTACT.max`) and eases back (`beastLean`; reported to `__onContact` as `who: 'beast'`).
- **Nothing drawn**: when no part of the victim's body is drawn (a fighter hidden inside a scene), there is no
  gap to close and nothing leans; the frame goes on (it used to throw there).

### Gait

The owner's rule: what the legs do matches how fast the body really moves, and who the character is (a slow
giant stomps; he never looks like he's running). `gait()` in game.js, purely visual:

- Each foot follows a path: planted while the body passes over it, then lifted in an arc to the next footfall
  half a stride ahead. The cycle advances with the ground the body covers (one step per `move.step` metres),
  so a planted foot stays put and the cadence always matches the speed; walking backward runs it backward.
- The hips sit as low as the two feet need (lowest as a foot lands), and each leg's thigh and knee are solved
  (two-bone IK) to reach its foot; feet stay flat on the floor.
- Styles (`move.gait`): `walk` (default), `stomp` (high knee, hard flat landing, the body drops and rocks over
  the planted foot, upright), `stride` (long, unhurried and upright, the upper body still: Myriad), `prowl`
  (short, low, quick). A cape swings back with speed, scaled by the character's `capeSwing`. Dashes and anything far faster than the walk blend
  into `run`. Heavy walkers (`move.heavy`) thud and raise dust on each footfall.
- A move, jump or hit that starts mid-stride folds the stride into the pose it blends from (no pop).
- Check for every new character: film the walk both ways (session script `walkfilm.js`).

## 5. Move data

Written in frames per move (see the header of `js/engine.js`): name, command, kind, startup, active,
recovery, damage, chip, level, guard (mid/high/low/unblockable/throw), hitbox, hurtbox changes,
invulnerability ranges, armour, on-hit/on-block/on-CH reactions (launch, knockdown, bounces, wall),
proration, cancels, cost, gain, animation, effects, sound, shake, AI hints. Totals, frame advantage and
the command list are computed from the same data, so the move list always matches the implementation.

## 6. Status

| Phase | Status |
|---|---|
| Spec saved, docs | Done |
| Input parser (`js/input.js`) | Done: 83/83 unit tests |
| Move data compiler, levels, universal moves, validator (`js/engine.js`) | Done |
| game.js integration (controls, mechanics) | Done: 55/55 scripted mechanic tests |
| Frame accounting | Done: measured frame advantage equals the data's on block and on hit (12/12 checks) |
| Data-driven AI | Done: reads each character's moves (`ai` tags or inferred); guards, punishes, anti-airs, combos, Red/Yellow RC, Bursts, techs |
| HUD, controls screen, generated move list, touch/pad maps | Done |
| Training: input display, frame advantage | Done |
| Dev fighter (`js/testbed.js`) | Done: exercises every feature; not in the roster |
| First owner character: Bulwark (spec ID ARMORED_TITAN), `docs/characters/bulwark.md` | Done: 137/137 character checks, 55/55 universal checks, CPU matches clean (the CPU now builds to and lands his ultimate) |
| Dedicated kara macro (optional in the Bulwark spec) | Done: the Kara action on the Controls screen (unbound by default) |
| Visible contact (owner rule, every fighter) | Done for Bulwark, Myriad, Ordeal, Caprice, Halcyon, Crucible, Exodus, Ruckus, Elegy, Cinnabar, Palimpsest and the universal moves: contact audits clean (worst shown gap 0.04 m; Palimpsest 0.013 m as the Humanoid and 0.016 m as the Primordial, raw far gaps up to 0.31 m, most of their strikes drawn area hits, their creatures 0.013 m, the copies that strike land on the body; Cinnabar 0.035 m, raw far gaps up to 0.28 m once four strikes lean in, most of hers drawn area hits; Elegy 0.015 m, raw far gaps up to 0.23 m, most of their strikes drawn area hits; Ruckus 0.025 m, raw far gaps up to 0.30 m; Exodus 0.024 m as the Cantor and 0.034 m as the Colossus, raw far gaps up to 0.34 m; Myriad's creatures 0.011 m; Caprice 0.020 m, raw far gaps up to 0.29 m; Halcyon 0.044 m, raw far gaps up to 0.34 m; Crucible 0.027 m, raw far gaps up to 0.35 m; Ordeal's raw far gaps up to 0.39 m, shown ~0, his spinning kicks at most 0.017 m), every grab, throw and catch checked on screenshots |
| Key binder (Controls screen, `js/binds.js`) | Done and published: 84/84 unit checks, 33/33 in-browser checks (`bind2.js`) |
| Gait (owner rule, every fighter) | Done: distance-driven feet with leg IK; Bulwark stomps (1.4 m steps, about 1.5 steps a second forward, 1 back); Myriad strides (1.15 m steps, 2.3 a second forward, 1.8 back, a 4.8-a-second run); Ordeal prowls (0.95 m steps at 3.72 m/s, about 3.9 a second; a leaning run at 7.88 m/s); Caprice saunters (0.8 m steps at 3.25 m/s, about 4 a second; a run at 6.88 m/s); Halcyon prowls low (0.95 m steps at 3.88 m/s, about 4.1 a second; a sprint at 8.91 m/s, 7.2 steps a second); Crucible marches (1.2 m steps at 2.91 m/s, about 2.4 a second; a run at 7.2 m/s, 4.8 steps a second, kicking up dust); filmed forward, backward and facing left or running; Exodus walks as the Cantor (0.95 m steps at 3.08 m/s, about 3.25 a second; a run at 6.54 m/s) and stomps as the Colossus (1.35 m steps at 3.41 m/s, about 2.5 a second; a heavy charge at 6.2 m/s); Ruckus bounces (0.62 m steps at 3.57 m/s, about 5.8 a second; a leaning sprint at 7.92 m/s, 7.6 steps a second); Elegy glides (0.78 m steps at 3.11 m/s, about 4 a second; a gliding run at 6.65 m/s, the parasol up); Cinnabar stalks (0.74 m steps at 3.57 m/s, about 4.8 a second, low and predatory; a long leaning run at 8.95 m/s, 8.2 steps a second); Palimpsest glides as the Humanoid (0.82 m steps at 3.39 m/s, about 4.1 a second; a run at 8.26 m/s) and flows as the Primordial (no legs: the mass leans and ripples, gait `flow`) |
| CPU against projectiles (owner report) | Done: CPU-vs-CPU (`tests/browser/aiproj.js`): projectiles that reached a CPU landed 88-97 % of the time at every difficulty before; after, Hard 26 %, Normal 30 %, Easy 72 % (most of what still lands is mid-combo or a guard crush); Bulwark's shockwave lands 2-5 times a match (was 5-14). Myriad's suite: a Hard CPU takes at most 1 of 10 stags, serpents or crows |
| Projectile rule (owner, every fighter) | Done: 7 engine checks (`mech.js`: a second shot waits, hit/blocked/expired shots resolve, supers wait with Tension unspent, a volley is one move, assists don't count), Bulwark's Earthshaker waits on his Rampart Wave (`titan.js`), Myriad's creature checks (`myr.js`), CPU matches never have two out (`projsim.js`) |
| Creature system, character resource, install, scene props | Done (Myriad): 126/126 character checks cover every creature, one at a time, command, recall, held summons, guard protection, expiry, no infinites, shields and RC against summons |
| Second owner character: Myriad (spec ID BLACK_MENAGERIE), `docs/characters/myriad.md` | Done: 137/137 character checks; all 13 of the spec's combo routes connect (5 fixed at the owner's request); contact and creature audits clean; CPU matches, including a mirror, clean |
| Third owner character: Ordeal (spec ID WRATHFUL_ASCETIC), `docs/characters/ordeal.md` | Done: 132/132 character checks (every move, the Vigil, the Last Ordeal, input conflicts, both facings, the projectile rule, all 18 of the spec's combo routes, the CPU); 80/80 input unit checks; validator clean; CPU matches clean |
| Fourth owner character: Caprice (spec ID AZURE_HERETIC), `docs/characters/caprice.md` | Done: 161/161 character checks (every move, the targeting system and its input rules, both resources, the curse, the understudy, the shows, the supers' scenes, input conflicts, both facings, the projectile rule, all 13 of the spec's combo routes); validator clean; CPU matches clean |
| Fifth owner character: Halcyon (spec ID EMERALD_CIRCUIT), `docs/characters/halcyon.md` | Done: 184/184 character checks (every move, the wall and fast fall, the Dash Charge and resets, Still Water, both installs and the finisher, the supers' scenes, input conflicts, both facings, the projectile rule, all 22 of the spec's combo routes, in full since the fixes, the CPU); validator clean; CPU matches clean |
| Sixth owner character: Crucible (spec ID IRON_DOMINION), `docs/characters/crucible.md` | Done: 184/184 character checks (every move, the stocks, every Forge Drive strength and charge, the cancels and the rocket jump, Anvil Fall and its wave, Quench Guard and the Temper, Overhealth, the wall stagger, cooldowns, every EX, super and Heaven's Anvil, the HUD and training readout, both facings, the projectile rule, the spec's 26 combo routes, all in full since the fixes, the CPU); validator clean; CPU matches clean |
| Seventh owner character: Exodus (spec ID VIOLET_SOVEREIGN), `docs/characters/exodus.md` | Done: 254/254 character checks (every normal of both forms, throws, the beads and held volleys, the Sanctum Wall, the Sinking Mandala, the Colossus gauge, the armour, manual and forced returns, transform cancels, the Smite chain, Brace, every EX and super, Requiem and its finisher, Reverse Beat, Roman Cancel, Shield, ownership, both facings, the mirror, the projectile rule, all 30 of the spec's combo routes); validator clean; CPU matches against every fighter clean |
| Eighth owner character: Ruckus (spec ID NEON_HAVOC), `docs/characters/ruckus.md` | Done: 152/152 character checks (every move, both energy modes and the Remix, Excitement and its rules, Sugar Rush and Sugar High, the Tin Toads and their stocks, Live Wire's slow, the bursting and bouncing shots, the leaps, the wall jump and fast fall, every EX and super, the ultimate, the HUD and training readout, Shield, reflection, Reverse Beat, Roman Cancel, both facings, the mirror, the projectile rule, all 24 of the spec's combo routes and its 2 setups, the CPU); validator clean; CPU matches against every fighter clean |
| Energy modes, a variety-scored gauge, a momentum install, traps, bursting, bouncing and beam shots, the movement slow, leaps with follow-ups, a raining super | Done (Ruckus): two move tables on one button with a switch; a gauge that rewards varied offence; an install that stretches with gains; traps that wait and bite with stocks that come back; shots that burst, bounce and beam; a slow that never stacks |
| Ninth owner character: Elegy (spec ID CRIMSON_REVENANT, they/them), `docs/characters/elegy.md` | Done: 141/141 character checks (every move, the Blight and each of its events, the lantern moths, the owl, Moth Passage and its feint, the sigils high and low, the gardens, every EX and super, Eternal Twilight, the ultimate and its Blighted version, the HUD and training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, reflection, both facings, a new round, the mirror, all 28 of the spec's combo routes, its 8 setups and 14 setplays); validator clean |
| A status with a scheduled hit, anchor entities, an owl that flies to an anchor, teleports to an anchor and a feint, tap or hold, impacts at a place, fields that count while they grow, an install's move versions | Done (Elegy): the Blight's events (applied, refreshed, triggered, consumed, expired, resolved) and its burst resolved like any hit; moths left where a shot ends; the owl reserving and using a moth; Moth Passage into the air under a high moth; `tapHold`; impacts at a moth or where the rival stood; one garden at a time; `twi` versions in Eternal Twilight |
| `rcFloat`, `chainIn`, `blPop`, a shot's `onWall` / `onAir` | Done (Elegy; any fighter): gravity through a move's air recovery; the normals a command normal may chain from; a move's own launch for the burst it sets off; a shot that bounces off a wall in a combo or launches a rival in the air |
| Tenth owner character: Cinnabar (spec ID VIOLET_APOCRYPHA), `docs/characters/cinnabar.md` | Done: 125/125 character checks (every move and its held version, the command dash, the four homunculi near, far and behind with their persistence and Nigredo's body, Catalyst and Dissolve, the Overclock calls, Magnum Opus, OTG and relaunch limits, the dives, healing and its cap, Boiling Point, the Perfect Shield and Q.E.D., the Theorem, the HUD and training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, reflection, both facings, a new round, the mirror, all 36 of the spec's combo routes and the back air throw; three connect in part, documented); validator clean |
| Humanoid summons, impacts at a summon and in sequence, a command dash, OTG pops and relaunch limits, capped healing, a Perfect Shield counter, a remote ultimate, clash windows, a chosen landing side | Done (Cinnabar): creatures on path `phantom` (placement near, far and behind, per-kind persistence, a pushbox that gives way in the corner, groups as one volley, pooled see-through rigs); `at: 'phantom'`, `seq`; `fromDash`; `otgPop`, `relaunch` (once a combo, `'ex'` one more; three OTG hits at most); `heal` and `healCap` with a smooth health bar; the Perfect Shield (first 4 frames) and `only: 'pshield'`; `remote`; `clash`, `airUnblock`, `gndOnly`, `noStun`, `mid`, `noSelf`, `halt`, `drift`, `landSide`, an install's `rcK` and `phK`, `onCH.hitstun` |
| `tapHold` compiled like any variant | Fixed (Cinnabar; every fighter): a held version's frames had been read as raw frames instead of seconds; Elegy's 214[A] and 214[B] use it too (her suite rerun) |
| Eleventh owner character: Palimpsest (the SHAPESHIFTER), `docs/characters/palimpsest.md` | Done: 96/96 character checks (every command of both forms and the air, the throws, the scenes, Essence (gains by class, the 30 cap a combo, refusals), the assimilation stances (shots, strikes, the vortex, the EX; throws beat them), Analysis and replication (every roster fighter's profile, the mirror's static one), Form Shift and transform cancels (cost, twice a combo, no air actions back, a mid still reaches the Primordial), the Ward, recoverable health and Reconstruction, the familiar and the copies (one liquid object), teleports both ways, the lightning's zones, the projectile rule, Spring Tide and its specials, Genesis Rewritten, the HUD, the margin notes, the move list's Replication table, the training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, both facings, versus, a new round, reflection, the mirror, all 23 of the spec's combo routes); validator clean. Not built: the spec's training trials and settings (no fighter has a trials mode yet) |
| Two forms with no gauge, a resource scored by hit class with a per-combo cap, Analysis and replication, absorption stances, a projectile ward, recoverable health and its regeneration, zone-targeted impacts | Done (Palimpsest): `altForm.free` and `altForm.tc: { cost, max }`, per-form `poses`; `resource.gain`, `comboCap`; `analysis`, every fighter's `replica` (built by `addReplicas` into `rep_<key>` / `repx_<key>`), `repOf`; `type: 'assim'` (`proj`, `strike`, `greater`), `type: 'ward'`, `recov` and `type: 'recon'`; `at: 'zone'`, `hold6`, `linger`, `spds`, `breakShots`, `instCost`, `spaceCost`, `airAct`; creatures on paths `familiar` and `copy` sharing a budget; `visY` |
| Air commands read in the air; a close normal then the same button; counter-super scenes; `onAir.open` / `juggle`; the pull guard; the training refill and recoverable health; the stretch fit at point blank | Fixed (Palimpsest; every fighter): when a command has an air and a ground version, the one that matches where the fighter is wins (this fixed j.22E, the air Shield read in neutral, Caprice's air cue and the air ultimates); c.5B > 5B gives the far 5B; counter supers can play a cinematic; a strike's own launch on a rival already in the air; a pull only draws a rival more than 1 m away; install parts follow a form shift; Training's refill keeps recoverable health; a stretched limb whose hand has passed the rival is drawn shorter (visual only). Every character suite rerun |
| The projectile rule for a raining super; `projsim.js` counting as the engine does | Fixed (found while checking Palimpsest): Ruckus's Everybody Get Down! (`type: 'party'`) wasn't a projectile move, so it could start with her shots out; it is now (`projMove`, "Still out"), checked by `ruck/sys3.js`. `projsim.js` counted a waiting familiar, a toad that waits and a grown garden as projectiles; it now asks the engine (`beastPending`, exposed on `window.__game`) and counts fields and impacts too |
| A new round clears the last one's stage | Done (owner report, every fighter): props, creatures, shots and traps left by the last round go when the next starts (a beaten Ruckus's toad had stayed on the stage for good); `ruck/rounds.js` |
| Dual-form fighter, form gauge, temporary armour, transform cancel, barrier entity, gravity fields, proximity aura ultimate | Done (Exodus): a second body with its own move table, movement, size and look; a gauge that fills in one form and drains in the other, with manual and forced returns; armour health that can't be farmed; form changes out of moves on hit (once a combo); a wall that stops the rival's shots; fields that slow, pull and change gravity; an aura that ticks on a rival inside, extends while they stay and has a hard maximum, with a finisher only in it |
| Overhealth, the Temper gauge, commit cooldowns, rocket jump and leap cancel, absorb stance, wall stagger, aimed landing ultimate | Done (Crucible): temporary health from his offence, an absorb that fills a gauge for an empowered punch, cooldowns from the commit with HUD lamps, charge levels and a charge cancel, momentum kept out of a punch or a leap, a once-a-combo wall stagger, a steered landing with damage zones |
| Wall, cooldowns, Streaks and resets, reflect stance, form installs | Done (Halcyon): wall climb, cling and jump, fast fall, per-move cooldowns, a one-charge Streak with earned resets and per-combo limits, a held reflect with a perfect window and follow-ups, installs with their own move table and a finisher |
| Targeting system, impacts, decoy, mark, curse status | Done (Caprice): a second state machine beside the body's, negative-edge E, two resources (cues, Composure), impacts as projectiles, a decoy entity, a placed mark, a tracking curse, two installs that change the targeting |
| Online play (rooms of six, the room list, room codes, Quick Match, chat, watchers), `docs/online.md` | Done on the local test network: delay-based lockstep (the round flow's live scenes can't be rewound, so no rollback), fingerprints every 30 frames with a resync, watchers from the button log, late joiners catching up; `det.js` (every fighter, whole matches on two pages: the same fight), `room.js` 47/47 and `fight.js` 30/30, also with lag, jitter and loss. Not tried over the real internet from the test machine (its network blocks PeerJS and the MQTT brokers) |
| Fight randomness seeded (`srnd`), fixed online steps, the fight by value (`netValue` / `netRestore`) | Done (every fighter): the CPU's choices and which victory scene plays draw from a per-match seed; sparks and dust still use `Math.random` |
| Intros and victories | Done for Myriad, Ordeal, Caprice, Halcyon, Crucible, Exodus, Ruckus, Elegy, Cinnabar and Palimpsest (an intro and three victories each, four for Caprice and Elegy; Ordeal's Last Ordeal, Caprice's Perfect Punchline, Halcyon's Jade Wings, Crucible's Heaven's Anvil, Exodus's Requiem, Ruckus's Sugar Rush and her ultimate, Elegy's Requiem of the Crimson Moon, Cinnabar's Transfusion, Q.E.D. and Theorem have their own; Palimpsest has six victories, and The Endless Abyss and Genesis Rewritten their own); other characters keep the standard victory pose until they get their own |

## 7. Testing

The suites live in the repository's `tests/` (`tests/README.md` says how to run each): Node unit tests in
`tests/unit/`, Playwright scripts in `tests/browser/` that run against a test copy of the game (made by
`tests/mkvtest.sh`: the real files with the testbed and a recoloured second testbed in the roster). Their output
goes to `tests/out/`. The list below gives the scripts by their names there:

- `mech.js`: scripted inputs through `window.T` (press, hold, motions, wait frames, reset), one check per
  mechanic, including frame advantage measured against `frameData()`.
- `sim.js`: CPU against CPU, whole matches; counts which moves and events come up; fails on page errors.
- `ui.js`: screenshots of every screen, including the touch layout; checks the Options screen's Intros switch.
- `titan.js`: Bulwark's checks (A = Bulwark, B = the testbed): every move, both facings, kara, charge, armour,
  grab immunity, throw protection, Reverse Beat and RC limits, every combo route of his spec (a `route()`
  driver presses each part when the last one lands). Built from `titan.scen.js` plus the `mech.js` harness.
- `sim2.js`: like `sim.js` with chosen fighters (`FA`, `FB` env vars; Bulwark vs testbed by default).
- `bwui.js`: Bulwark on screen against the real build (select, stance, move list completeness, cinematics).
- `contact.js <fighter> <dummy>`: the contact audit. Every strike at close, mid and far range (including its
  own maximum reach); reports the raw gap at impact (before any lean) and the shown gap (after). A new fighter
  passes at raw far-range gap <= ~0.3 m and shown gap ~0.
- `ctshot.js`: impact-frame screenshots cropped around the pair (the sim is frozen with `window.__hold`).
- `posefit.js`: grid-searches pose angles, drop and fwd at a move's impact frame and ranks them by gap; used to
  fit poses to the reach a move already has.
- `grabshot.js`: screenshots of a grab, throw or catch over time, with the palms' distance from the grip,
  fight versus drawn positions and facing.
- `sheet.py`: joins shots into one contact sheet.
- `myr/`: Myriad's checks (137; A = Myriad, B = the second testbed), assembled by `myr/build.sh` from `head`,
  `extra`, `scen`, `extra2`, `extra3`, `combo`, `ai` and `tail` (add `rt` for the route-debugging helpers).
  `croute()` presses each part of a combo when the last one lands; `R` marks a route that must connect.
- `ordeal/`: Ordeal's checks (132; A = Ordeal, B = the second testbed), assembled by `ordeal/build.sh` from `head`,
  `scen`, `moves`, `spec`, `rules`, `combo` and `tail`. `route(parts)` presses each part when the last one lands:
  `wN` waits, `hN` holds a direction, `r` waits until he can act, `fN` until he falls below that height, `wl` until
  he has landed and can act, `fa` until he can act in the air, `runN` dashes and runs, `B:id` makes the dummy act,
  `P:SEQ` types a command during the previous hit's hitstop; a trailing `!` doesn't wait for the hit.
- `ordshot.js`: Ordeal's look and poses at chosen moments (impacts, the pillar, Hand of the Pyre, the Penances).
- `ut/validate-ordeal.mjs`, `ut/fdtable-ordeal.mjs` (Node): his validator run and his frame table (markdown).
- `heretic/`: Caprice's checks (161; A = Caprice, B = the second testbed), assembled by `heretic/build.sh` from `head`,
  `scen`, `moves`, `aim`, `spec`, `rules`, `combo` and `tail`. `E.hold` / `E.let` / `E.tap` / `E.settle` / `E.land`
  work the Spotlight; `route(parts)` adds to Ordeal's parts `E+` (press E), `E-` (let go and wait for the impact),
  `E-!` (let go, don't wait), `wE` (wait until the Spotlight has settled) and `wI` (wait until no impact is out).
  Every hit of his is recorded with the combo count (`__hl`), so a route shows which hits were cues.
- `circuit/`: Halcyon's checks (184; A = Halcyon, B = the second testbed), assembled by `circuit/build.sh` from
  `head`, `scen`, `moves`, `charge`, `still`, `air`, `form`, `combo`, `valid`, `ai` and `tail`. A route's parts:
  moves and motions, `j9` and `dj` (jump, double jump), `RC` (Roman Cancel), `P:<seq>` (typed in the hitstop),
  `B:<id>` (the rival does a move), `W` (Jade Wings first), `thr` (wait until a Streak is through them and has
  turned), `ge` (until its glide has finished), `bf<N>` (until the rival comes down below N m), `run<N>`, `wl` and
  `fa` (until he is free on the floor or in the air). `cpuRun(n, xa, xb, each)` runs the CPU playing him for n
  frames. `route(parts, x, { open: true })` stops without the closing wait (to look at the state the route left).
- `halshot.js`: Halcyon's look and poses at chosen moments.
- `ut/validate-halcyon.mjs`, `ut/fdtable-halcyon.mjs` (Node): his validator run and his frame table (markdown).
- `forge/`: Crucible's checks (184; A = Crucible, B = the second testbed), assembled by `forge/build.sh` from `head`,
  `scen`, `moves` and `tail`, plus the parts named in `MORE` (`sys`, `sys2`, `sys3`, `sys4`, `combo`, `norm`, `ui`, `ai`).
  A route's parts add to Halcyon's `H236C:60` (a Forge Drive held that many frames), `ad` (an air dash) and `sj` (a
  super jump); reset options give him a Temper (`gauge`, `emp`), Overhealth (`oh`) and wall damage (`wall`).
  `metUp` / `metEnd` work Heaven's Anvil; `cpuRun(n, xa, xb, each, done)` runs the CPU playing him.
- `ut/validate-crucible.mjs`, `ut/fdtable-crucible.mjs` (Node): his validator run and his frame table (markdown).
- `exo/`: Exodus's checks (254; A = Exodus, B = the second testbed), assembled by `exo/build.sh` from `head`,
  `scen`, `moves` and `tail`, plus `DBG=smoke` and the parts named in `MORE` (`sys`, `sys2`, `sys3`, `sys4`, `combo`,
  `mirror`; `mirror` last: it starts an Exodus mirror match). Reset options put him in the Colossus (`alt`), set the
  gauge (`cg`), the beads (`res`) and the armour's eligibility (`armorOk`). A route's parts add `rb` (wait until the
  last frames of his recovery, so the next press is buffered into his first free frame) and `252E!` / `252B` (a 22
  motion with the neutral between).
- `ut/validate-exodus.mjs`, `ut/fdtable-exodus.mjs` (Node): his validator run and his frame tables (markdown), one per form.
- `ruck/`: Ruckus's checks (152; A = Ruckus, B = the second testbed), assembled by `ruck/build.sh` from `head`, `scen`
  and `tail`, plus the parts named in `MORE` (`smoke`, `sys`, `sys2`, `sys3`, `combo`, `ui`, `mirror`; `mirror` last: it
  starts new matches, against Halcyon, in Versus and against herself; `rounds` after it: a two-round match she loses,
  then a match without her, and nothing of hers is left on the stage). Reset options set her mode (`mode`), Excitement
  (`xc`), stocks (`res`) and Sugar Rush (`rush`). A route's parts add `tb` (wait until a toad has bitten and the bite's
  hitstop is over) and `po` (wait until her shots have resolved); `oneCombo()` checks every hit of a route was in one
  combo. `cpuRun(n, xa, xb, each, done, tac)` runs the CPU playing her with a tactic.
- `ut/validate-ruckus.mjs`, `ut/fdtable-ruckus.mjs` (Node): her validator run and her frame table (markdown).
- `night/`: Elegy's checks (141; A = Elegy, B = the second testbed), assembled by `night/build.sh` from `head`, `scen`
  and `tail`, plus the parts named in `MORE` (`smoke`, `sys`, `sys2`, `sys3`, `combo`, `combo2`, `setup`, `setplay`,
  `ui`, `mirror`; `mirror` last: it starts new matches) and `DBG=dbg` (`trace(parts, x, o)`: a frame trace of a route).
  Reset options set Eternal Twilight (`twi`), moths (`moth: [dx, y, { ex }]`, `moths`) and the Blight on the rival
  (`blight`: true or frames); `o.pre` names a window setup run after the reset (`aaJump`: the rival jumps in). The
  training log's Blight events (`D.train.blLog`), the last teleport (`D.train.tele`) and owl (`D.train.owl`) are read
  directly.
- `ut/validate-elegy.mjs`, `ut/fdtable-elegy.mjs` (Node): their validator run and their frame table (markdown).
- `alch/`: Cinnabar's checks (125; A = Cinnabar, B = the second testbed), assembled by `alch/build.sh` from `head`, `scen`
  and `tail`, plus the parts named in `MORE` (`smoke`, `sys`, `sys2`, `combo`, `ui`, `mirror`; `mirror` last: it starts new
  matches). Reset options set Boiling Point (`boil`) and Tension; a route's parts add held buttons (`2[C]`), jumps by
  direction (`j7`/`j8`/`j9`), `tb` (a homunculus has hit), `po` (her projectiles resolved), `pe` (the striking homunculi
  done), `bd` (the rival down), `uN` (her height), `LL` (all hits landed) and `S` (a state note).
- `ut/validate-cinnabar.mjs`, `ut/fdtable-cinnabar.mjs` (Node): her validator run and her frame table (markdown).
- `arch/`: Palimpsest's checks (96; A = Palimpsest, B = the second testbed), assembled by `arch/build.sh` from `head`, `scen`
  and `tail`, plus the parts named in `MORE` (`smoke`, `sys`, `sys2`, `combo`, `ui`, `mirror`; `mirror` last: it starts new
  matches). Reset options set the form (`prim`), Spring Tide (`tide`), Essence (`ess`) and the Analysis (`ana`); a route's
  parts add `22E` (Form Shift, a transform cancel out of a hit), `rn` (dash in to c.5B range), `tb` (a creature of theirs
  has hit), `po` (their projectiles resolved), `fa` (free in the air), `bfN` (the rival coming down below N m). The test
  API `window.__game.ps` gives `shift`, `tide`, `ana`, `ess`, `fam`, `repId` and `reset`.
- `ut/validate-palimpsest.mjs`, `ut/fdtable-palimpsest.mjs` (Node): their validator run and their frame tables (one per
  form, and the moves of both).
- `capshot.js`: Caprice's look and poses at chosen moments (front and back, targeting, his normals and specials, the
  understudy, the shows).
- `ut/validate-caprice.mjs`, `ut/fdtable-caprice.mjs` (Node): his validator run and his frame table (markdown).
- `aiproj.js`: CPU against CPU (`PA`, `PB` pick the fighters, `LV` the difficulties): every projectile that
  reaches a CPU, its outcome and what the CPU was doing; ordinary strikes alongside for comparison.
- `beastct.js`: the creature contact audit: every creature at several distances; raw gap at impact and shown gap
  after the lean (flags anything over 0.05 m).
- `showfilm.js`: films a character's intro (frame by frame, with `__hold`) and each victory (`__game.show(name, side)`);
  `EXTRA=name,name` films more shows (an install's own victory). It says how long the round takes to go live after the intro's last shot, and waits
  for each victory to end before the next.
- `contact.js` options: `ONLY=<regex>` audits only matching moves; `BAIR=<height>` puts the dummy in the air (for
  anti-airs and catches); `AWAKE=1` awakens the fighter (moves only an awakened fighter has); `ALT=1` audits Exodus's
  Colossus (also in `grabshot.js` and `walkfilm.js`). `ROWS=1` prints every
  distance. Air moves start
  above their `minY`; each run waits for the last one's knockdown to end; `area` hits are listed, not measured.
- `walkfilm.js <fighter> [f|b|fl|dash]`: films a fighter walking (forward, backward, facing left) or dashing,
  frame by frame, with the distance, speed and steps taken; the gait check for every new character.
- `ut/binds.test.mjs` (Node): the binding rules (defaults, moves, refusals, reset, sanitising saved data).
- `bind2.js`: the Controls screen end to end against the real build: rebinding, a key moving between slots and
  players, cancel, clear, refused keys, pad buttons through a fake pad, reset, a reload, and the new keys in a
  fight (including a rebind from the pause menu mid-match).

Hooks: `window.__onResolve(side, move, result, defenderMode)` (every hit attempt's outcome), `window.__game` (internals, `simulate(sec)` runs the clock without drawing, `inPress`/`inBtn` for
inputs, `bodyGap`, `camera`), `window.__onFloat(text, unit)` (every pop-up text, synchronously),
`window.__onContact({ id, who, gap, partA, partB, t })` (every strike's raw contact gap; creatures report
`who: 'beast'`), `__game.show(name, side)` (plays a show), `window.__hold`
(freezes the sim but keeps drawing), `window.__noRender`.
