/* ============================================================================
   roster.js -- the legends in the game: stats, and the things each one does.
   The ten tester legends are benched in bench.js; this roster is filled with
   the game's own fighters as they are built.

   Each legend:
   - name, title, role, hue (their colour), stance (which weapon set they
     swing: katana, sword, axe, spear, rapier, tanto, fists, staff, bow, ...),
     reach (melee or ranged), hp, atk, def.
   - ai: how the CPU plays them: 'all' (all-round), 'tank' (guards and
     punishes) or 'ranged' (keeps away). shield: true if they guard behind a
     shield. quote: their line on the result screen.
   - norm: their normals. How the Light string ends (lf) and the Heavy one
     (hf): reel, blast, launch, crumple, gbounce, pound, pillar. Whether the
     up-Heavy launcher carries them up with the rival (up: 'rise') or only
     pops the rival (up: 'pop'). What down-Heavy does (sweep: hard, slide,
     pin). ov: signature versions of single normals (fL, bH, adL, ...).
   - kit: how the legend fights. `move` is their movement (walk speed, jump,
     gravity, extra jumps, dash, backdash, air dashes, guard), `sp` their five
     specials: Special alone (n), or with forward (f), back (b), up (u) or
     down (d) held. Many leave the opponent in a STATE.
     Types: hit (melee; may lunge, rise, carry armour or invincibility),
     shot (projectile), drop (lands where the opponent stands), blink
     (teleport), grab (command grab), counter (parry stance), trap, buff.
   - art: the Legend Art, paid for out of Spirit. One a combo. A ranged Art
     can name its fx and pose.
   - assist: what this legend does when picked as the assist and called in
     (Assist button). The assist has no health bar of its own. Types: rush
     (charges in behind you), shot, rise (an anti-air in front of you),
     behind (appears behind the rival), drop (lands on the rival), heal.
   - chase: what the assist does instead when called while the rival is in
     its trigger state, leaving them in a new state. Once a combo (chases: 2
     for twice).

   The four states (where the opponent is left): launch (high in the air),
   lift (just off the ground), down (on the floor) and reel (knocked back,
   off the wall if it is close behind them).
   ========================================================================== */
import { BULWARK } from './bulwark.js';
import { MYRIAD } from './myriad.js';
import { ORDEAL } from './ordeal.js';
import { CAPRICE } from './caprice.js';
import { HALCYON } from './halcyon.js';
import { CRUCIBLE } from './crucible.js';
import { EXODUS } from './exodus.js';
import { RUCKUS } from './ruckus.js';
import { ELEGY } from './elegy.js';
import { CINNABAR } from './cinnabar.js';
import { PALIMPSEST, addReplicas } from './palimpsest.js';

export const STATES = {
  launch: { name: 'Launch', short: 'Launch', col: '#ffcf4a', icon: '⇈' },
  lift: { name: 'Lift', short: 'Lift', col: '#62d9f0', icon: '↑' },
  down: { name: 'Knockdown', short: 'Down', col: '#c18cff', icon: '↓' },
  reel: { name: 'Knockback', short: 'Knockback', col: '#ff8f4a', icon: '⇢' },
};

export const ROSTER = {
  bulwark: BULWARK,
  myriad: MYRIAD,
  ordeal: ORDEAL,
  caprice: CAPRICE,
  halcyon: HALCYON,
  crucible: CRUCIBLE,
  exodus: EXODUS,
  ruckus: RUCKUS,
  elegy: ELEGY,
  cinnabar: CINNABAR,
  palimpsest: PALIMPSEST,
};
// Palimpsest's copies of each fighter's technique (their `replica` profiles)
addReplicas(PALIMPSEST, ROSTER);

export const KEYS = Object.keys(ROSTER);
