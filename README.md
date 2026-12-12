# Hall of Legends: Versus

A 1v1 anime fighting game: three.js voxel fighters, plain ES modules, no build step.

## Run it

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
- `js/roster.js`: the roster. Fighters: `js/bulwark.js` (Bulwark) and `js/myriad.js` (Myriad).
- `js/binds.js`: key and pad bindings.
- `js/anim.js`, `js/vox.js`, `js/gear.js`, `js/people.js`, `js/beasts.js`: poses, voxel bodies, looks, creatures.
- `js/testbed.js`: a dev-only fighter that exercises every engine feature (not in the roster).
- `js/bench.js`: retired tester fighters (not loaded).
- `docs/combat-spec.md`: the combat design spec every fighter follows.
- `docs/engine-plan.md`: how the spec maps onto this engine, and the status of each part.
- `docs/characters/`: one design doc per built fighter, and the owner's character specs (`spec-*.txt`).
- `CLAUDE.md`: the standing rules and the character queue.

three.js is bundled under its MIT license (`js/THREE-LICENSE.txt`).
