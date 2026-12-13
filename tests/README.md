# Tests

Two kinds: unit tests that run in Node against the game's pure modules, and browser suites that drive the
real game in headless Chromium (Playwright) through its real input path.

## Unit tests (Node 18+)

```bash
cd tests/unit
node input.test.mjs                         # the input parser: motions, charge, chords, priority
node binds.test.mjs                         # key and pad bindings
node engine.test.mjs | diff - engine.expected.txt   # the testbed through the validator (no output = same)
node validate-bulwark.mjs                   # a fighter's data through the validator: errors and warnings
node validate-myriad.mjs
node validate-ordeal.mjs
node validate-caprice.mjs
node validate-halcyon.mjs
node validate-crucible.mjs
node validate-exodus.mjs
node validate-ruckus.mjs
node validate-elegy.mjs
node validate-cinnabar.mjs
node validate-palimpsest.mjs
node fdtable-bulwark.mjs                    # frame-data tables (markdown), as in the character docs
node fdtable-myriad.mjs
node fdtable-ordeal.mjs
node fdtable-caprice.mjs
node fdtable-halcyon.mjs
node fdtable-crucible.mjs
node fdtable-exodus.mjs                     # one table per form
node fdtable-ruckus.mjs
node fdtable-elegy.mjs
node fdtable-cinnabar.mjs
node fdtable-palimpsest.mjs                 # Humanoid, Primordial, and the moves of both
```

## Browser suites

Setup, once (skip if Playwright and its Chromium are already installed):

```bash
cd tests && npm install && npx playwright install chromium
```

Build the test copy (the game with two test fighters added to the roster) and serve it on 8811; serve the
repo itself on 8810 for the checks that run on the real build:

```bash
tests/mkvtest.sh
python3 -m http.server 8811 --directory tests/.vtest
python3 -m http.server 8810
```

Each suite takes the page URL as its first argument (default: the test copy on 8811) and, where noted, a
regular expression that picks checks by name as its second.

| Suite | What it checks |
|---|---|
| `node tests/browser/mech.js [url] [filter]` | Engine mechanics on the testbed: frame advantage equals the data, cancels, throws, Roman Cancel, Burst, Shield, the projectile rule (55 checks). On a heavily loaded machine (several browser suites at once) "an assist shot does not hold back the point fighter" can miss its assist shot (seen on main too): rerun it alone |
| `node tests/browser/titan.js [url] [filter]` | Bulwark's scenarios: every move, the spec's validation list, combo routes, the kara shortcut (137 checks) |
| `node "$(tests/browser/myr/build.sh)" [url] [filter]` | Myriad's scenarios: creatures, stocks, supers, the spec's combo routes, the CPU answering his creatures (137 checks; the suite is assembled from its parts in `myr/`) |
| `node "$(tests/browser/ordeal/build.sh)" [url] [filter]` | Ordeal's scenarios: every move, the Vigil and the awakened moves, the Last Ordeal, input conflicts, both facings, the projectile rule, the spec's 18 combo routes, the CPU (132 checks; assembled from its parts in `ordeal/`) |
| `node "$(tests/browser/heretic/build.sh)" [url] [filter]` | Caprice's scenarios: every move, the Spotlight and its input rules (negative-edge E, dismissal, one press one cue), cues and Composure, the curse, the understudy, the shows, the supers' scenes, input conflicts, both facings, the projectile rule, the spec's 13 combo routes (161 checks; assembled from its parts in `heretic/`) |
| `node "$(tests/browser/circuit/build.sh)" [url] [filter]` | Halcyon's scenarios: every move, the wall and fast fall, the Dash Charge, Streaks and resets, Still Water and Mirror Lake, cooldowns, both installs and The Last Plunge, the supers' scenes, input conflicts, both facings, the projectile rule, the spec's 22 combo routes, the CPU playing him (184 checks; assembled from its parts in `circuit/`) |
| `F=$(MORE="sys sys2 sys3 sys4 combo norm ui ai" tests/browser/forge/build.sh) && node "$F" [url] [filter]` | Crucible's scenarios: every move and its input, the kinetic stocks, every Forge Drive strength and charge, the charge cancel and the rocket jump, Anvil Fall, its wave and its cancel, Bellows Rise, Quench Guard and the Temper, Overhealth, the wall stagger, cooldowns, every EX, super and Heaven's Anvil, both facings, the projectile rule, the spec's 26 combo routes, every normal at its distance, the HUD and training readout, the intro and victories, the CPU playing him (184 checks; assembled from its parts in `forge/`; without `MORE` only the input checks) |
| `F=$(DBG=smoke MORE="sys sys2 sys3 sys4 combo mirror" tests/browser/exo/build.sh) && node "$F" [url] [filter]` | Exodus's scenarios: every normal of both forms and its input, throws, the Rosary beads and held volleys, the Sanctum Wall, the Sinking Mandala, the Colossus gauge, the armour, manual and forced returns, transform cancels and their limits, the Smite chain through walls, Brace and its follow-ups, every EX, super, Requiem and End of All Suffering, Reverse Beat, Roman Cancel, Shield, ownership, both facings, the spec's 30 combo routes, the mirror match (254 checks; assembled from its parts in `exo/`; `mirror` must come last: it starts a mirror match) |
| `F=$(MORE="smoke sys sys2 sys3 combo ui mirror rounds" tests/browser/ruck/build.sh) && node "$F" [url] [filter]` | Ruckus's scenarios: every move and its input, both energy modes and the Remix, Excitement (each gain, repeats, the cap, the decay, carried between rounds), Sugar Rush and Sugar High, the Tin Toads (placing, arming, biting, stocks, 22D, Triple Trouble, Overdrive formations, air toads), the wall jump and fast fall, Live Wire and the slow, the Piñata and Bouncing Mayhem, the leaps, every EX, super and the ultimate, the HUD and training readout, the CPU, Shield, reflection, Reverse Beat, Roman Cancel, both facings, the spec's 24 combo routes and 2 setups, the mirror match, nothing of hers left on the stage after a round or a match (151 checks; assembled from its parts in `ruck/`; `mirror` and `rounds` must come last: they start new matches) |
| `F=$(MORE="smoke sys sys2 sys3 combo combo2 setup setplay ui mirror" tests/browser/night/build.sh) && node "$F" [url] [filter]` | Elegy's scenarios: every move and its input, the Blight (each event, the burst's timing by class, once a use, never by itself, kept by a throw), the lantern moths (placement, replacement, expiry, recall, the pulse, the bloom), the owl, Moth Passage and False Passage (on the floor and in the air), the sigils high and low, the gardens, every EX and super, Eternal Twilight (two moths, near and far), the ultimate and its Blighted version, the HUD and training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, reflection, both facings, a new round, the spec's 28 combo routes, 8 setups and 14 setplays, the mirror match (141 checks; assembled from its parts in `night/`; `mirror` must come last; `DBG=dbg` adds a route trace) |
| `F=$(MORE="smoke sys sys2 combo ui mirror" tests/browser/alch/build.sh) && node "$F" [url] [filter]` | Cinnabar's scenarios: every move and its input, the held versions, the command dash, the homunculi (placement near, far and behind, persistence, Nigredo's body, Catalyst, Dissolve, one at a time, the Overclock calls, Magnum Opus, Boiling Point's factors), OTG and relaunch limits, the dives, healing and its cap, Boiling Point, the Perfect Shield and Q.E.D., costs and damage, the HUD and training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, reflection, both facings, a new round, the spec's 36 combo routes and the back air throw, the mirror match (125 checks; assembled from its parts in `alch/`; `mirror` must come last) |
| `F=$(MORE="smoke sys sys2 combo ui mirror" tests/browser/arch/build.sh) && node "$F" [url] [filter]` | Palimpsest's scenarios: every command of both forms and the air, the throws and scenes, Essence (gains, the cap, refusals), the assimilation stances, Analysis and replication (every fighter's profile, the mirror's), Form Shift and transform cancels, the Ward, recoverable health and Reconstruction, the familiar and the liquid copies, teleports, the lightning's zones, the projectile rule, Spring Tide, Genesis Rewritten, the HUD and margin notes, the move list's Replication table, the training readout, the CPU, Shield, Burst, Reverse Beat, Roman Cancel, both facings, versus, a new round, reflection, the spec's 23 combo routes, the mirror match (96 checks; assembled from its parts in `arch/`; `mirror` must come last) |
| `PA=myriad PB=bulwark LV=easy,normal,hard node tests/browser/aiproj.js [url] [matches]` | CPU against CPU: how often projectiles that reach a CPU land, and what it was doing (after any AI change) |
| `PA=myriad PB=bulwark node tests/browser/sim.js [url] [matches]` | CPU against CPU: no page errors, every round ends, which moves come up |
| `PA=myriad PB=bulwark node tests/browser/projsim.js [url] [matches]` | CPU against CPU: never more than one projectile move out per fighter, counted as the engine counts them (`beastPending`: a trap till it waits, a garden while it grows, a familiar while it attacks; fields and impacts while they last). Shots a fighter reflected are theirs and can make two (a reflection isn't a projectile move) |
| `node tests/browser/contact.js <fighter> testbed2` | Contact audit: every melee move swept over distance; the raw gap must be about 0.3 m or less and the shown gap about 0 (`ONLY=<regex>`, `BAIR=<height>`, `AWAKE=1` for awakened moves, `ALT=1` for a dual-form fighter's other body (Exodus's Colossus, Palimpsest's Primordial Form), `ROWS=1` for every distance) |
| `node tests/browser/beastct.js [fighter]` | Contact audit for a fighter's creatures (Myriad's by default; Palimpsest's familiar and liquid copies) |
| `node tests/browser/ui.js` | The screens: title, select, fight HUD, training, move list, controls, pause; the Options screen's Intros switch (flipped, saved, flipped back) |
| `node tests/browser/binder.js http://127.0.0.1:8810/index.html` | The key binder end to end on the real build |
| `node tests/browser/select.js [url]` | The select screen by mouse, real roster (port 8810): every legend's info panel draws as a point and as an assist, in every mode (CPU, Watch, Training, Versus) each legend picked first: nobody is previewed as their own assist, the other side's panel draws, the match starts, no page errors |
| `node tests/browser/mlcheck.js` | The move list tags projectile moves "One out at a time" (real build) |
| `node tests/browser/online/det.js [url] [frames] [pairs] [seed]` | Online determinism (real build, port 8810): two separate browser pages (one with a different history) start the same online match and step it with the same seeded button-masher (`online/bot.js`); the whole fight (`net.state`) is compared every 30 frames. Pairs as `pt/as:pt/as,...` (default Bulwark/Caprice against Ruckus/Halcyon, 3600 frames); after any engine change or a new fighter, run every fighter as point and as assist (the pairs in `docs/online.md`, 14000 frames) |
| `node tests/browser/online/room.js [url] [lag] [jitter] [loss] [shots dir]` | Online rooms end to end over the local test network (`window.HLV_NET = { local: true }`, no internet): the room list, joining by the list and by code, chat (cleaning, quick lines, the filter, the rate limit, quick-only), READY and the countdown, a whole match played by button-mashers on both fighters' keys (same end frame and fingerprint on both screens and the watcher's), the result and rotation, a fight left by closing the tab, passwords, kick and block, closing the room (47 checks). Run it plain and with `40 30 0.1` (lag ms, jitter ms, fight-link loss) |
| `node tests/browser/online/fight.js [url] [lag] [jitter] [loss]` | Online fights, the harder cases: a fight pushed out of step on purpose and resynced (watchers too), a player who joins halfway and catches up, a rematch through the host (`noDirect`), leaving from the in-fight menu, Quick Match (30 checks). Plain, `40 30 0.1` and `80 40 0.15` |

Tools that take pictures (written to `tests/out/`): `ctshot.js` (moves at impact; `ALT=1` the other form, `ANA=1` Palimpsest's
Analysis full, for their copies), `grabshot.js` (grabs and
holds over time), `scenefilm.js` (a move as a sheet of frames), `walkfilm.js` (gait), `showfilm.js` (intros
and win poses, one after another; `EXTRA=name,name` for more), `bwui.js`, `myrshot.js`, `ordshot.js`, `capshot.js`, `halshot.js`, `ruckshot.js` and `psshot.js` (a fighter's look), `posefit.js` (searches pose variants that
touch). The usage line is at the top of each file. `myr/rt.js` adds route-debugging helpers to Myriad's suite
(`tests/browser/myr/build.sh rt`): a frame-by-frame trace of a combo route, with data patched at run time.

The test hooks (`window.__game`, `simulate`, `window.__onFloat`) are described in `docs/engine-plan.md`,
section 7.
