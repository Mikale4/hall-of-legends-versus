# Hall of Legends: Versus

A 1v1 anime fighting game: three.js voxel fighters, plain ES modules, no build step.

## Play it

Online: https://mikale4.github.io/hall-of-legends-versus/ (GitHub Pages, from the `main` branch).

Eleven fighters: Bulwark, Myriad, Ordeal, Caprice, Halcyon, Crucible, Exodus, Ruckus, Elegy, Cinnabar and Palimpsest.
Play against the CPU, watch two CPUs, train, or play a friend on one keyboard or with gamepads (Versus 2P). The title
screen has How to Play, the Controls (keys and pad buttons, rebindable) and every fighter's Move List (also in the pause
menu).

## Run it locally

Serve the folder with any static server and open it in a browser:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000/.

## Where things are

- `index.html`: the page and its styles.
- `js/game.js`: the arena, effects, duel engine (states, hits, physics, assists, AI) and screens.
- `js/input.js`: the fighting-game input parser (history, motions, charge, chords, priority).
- `js/engine.js`: frame-based move data compiled into engine moves; attack levels; universal moves; the validator.
- `js/roster.js`: the roster. Fighters: `js/bulwark.js`, `js/myriad.js`, `js/ordeal.js`, `js/caprice.js`, `js/halcyon.js`,
  `js/crucible.js`, `js/exodus.js`, `js/ruckus.js`, `js/elegy.js`, `js/cinnabar.js`, `js/palimpsest.js`.
- `js/binds.js`: key and pad bindings.
- `js/anim.js`, `js/vox.js`, `js/gear.js`, `js/people.js`, `js/beasts.js`: poses, voxel bodies, looks, creatures.
- `js/testbed.js`: a dev-only fighter that exercises every engine feature (not in the roster).
- `js/bench.js`: retired tester fighters (not loaded).
- `docs/combat-spec.md`: the combat design spec every fighter follows.
- `docs/engine-plan.md`: how the spec maps onto this engine, and the status of each part.
- `docs/characters/`: one design doc per built fighter, and the owner's character specs (`spec-*.txt`).
- `CLAUDE.md`: the standing rules and the character queue.

three.js is bundled under its MIT license (`js/THREE-LICENSE.txt`).
