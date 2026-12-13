/* ============================================================================
   beasts.js -- the creatures a summoner lets loose: voxel models with joints
   (wings, jaws, legs, a serpent's segments), built like the fighters
   (VX.Model, 2.4 cm voxels), and a few lines each to move them.

   Myriad's specimens (docs/characters/myriad.md): ink-black bodies, bone-white
   skull masks, amber eyes, dark crimson mouths. Every model faces +z with its
   root on the floor under it (fliers: at the body's centre); the fight turns
   it to face its way along x.

   buildHead(kind) -> a head for the end of a transformed limb; animHead(h, open).
   buildCreature(kind) -> { root, parts, kind, h } ; animCreature(c, s) poses
   it from a small state: { t (seconds), flap (0-1: wings beating), run (legs:
   cycles a second), open (jaw 0-1), rise (0-1: how far out of the floor) }.
   ========================================================================== */
import { VX } from './vox.js';

const S = 0.024, H = VX.hash3, glow = VX.glow, TAU = Math.PI * 2;
const INK = 0x141219, INK2 = 0x1e1a26, INK3 = 0x0b0a0f, SHEEN = 0x2c2838;
const BONE = 0xe6dcc6, BONE2 = 0xc4b89c, BONE3 = 0x9c9078;
const RED = 0x6e0c16, RED2 = 0x9a1424, EYE = glow(0xffb020);
const ink = (x, y, z) => { const h = H(x, y, z); return h < 0.16 ? INK3 : h > 0.86 ? SHEEN : h > 0.6 ? INK2 : INK; };
const bone = (x, y, z) => { const h = H(x, y, z); return h < 0.2 ? BONE2 : h < 0.26 ? BONE3 : BONE; };

// a skull mask over a snout pointing +z from (x0, y0, z0): brow, eye holes with amber eyes, teeth
function skull(g, x0, y0, z0, w, h, len, { eyes = true, beak = false } = {}) {
  for (let z = 0; z <= len; z++) {
    const k = 1 - z / (len + 2), ww = Math.max(1, Math.round(w * (beak ? k * k : 0.55 + 0.45 * k))), hh = Math.max(1, Math.round(h * (beak ? k : 0.6 + 0.4 * k)));
    for (let x = -ww; x <= ww; x++) for (let y = -hh; y <= hh; y++) {
      if (!beak && y < -hh + 1 && z > 1) continue;                     // the open underside: the mouth shows through
      g.set(x0 + x, y0 + y, z0 + z, bone(x, y, z));
    }
  }
  if (eyes) for (const s of [1, -1]) {
    const ex = x0 + s * Math.max(1, Math.round(w * 0.55)), ey = y0 + Math.round(h * 0.35), ez = z0 + 1;
    g.set(ex, ey, ez, INK3); g.set(ex, ey, ez + 1, EYE); g.set(ex, ey + 1, ez, BONE3);
  }
}
// a jaw: a crimson mouth lined with bone teeth, hinged at its back (the part's pivot), pointing +z
function jaw(g, x0, y0, z0, w, len, up) {
  for (let z = 0; z <= len; z++) {
    const ww = Math.max(1, Math.round(w * (1 - z / (len * 1.6))));
    for (let x = -ww; x <= ww; x++) {
      g.set(x0 + x, y0, z0 + z, Math.abs(x) < ww ? (H(x, z, y0) < 0.3 ? RED2 : RED) : ink(x, y0, z));
      if (Math.abs(x) === ww && z % 2 === 0) g.set(x0 + x, y0 + up, z0 + z, BONE);     // the teeth
    }
  }
  g.set(x0, y0 + up, z0 + len, BONE);
}

function bird(M, k = 1) {
  const r = v => Math.round(v * k);
  const body = M.part('body', null, [0, 0, 0]);
  body.ell(0, 0, 0, r(4), r(4), r(8), ink);
  body.ell(0, r(-1), r(2), r(3), r(3), r(5), (x, y, z) => (H(x, y, z) < 0.5 ? INK2 : INK));
  const head = M.part('head', 'body', [0, r(2), r(7)]);
  head.ell(0, r(3), r(10), r(3.5), r(3.5), r(3.5), ink);
  skull(head, 0, r(3), r(11), r(2.5), r(2.5), r(7), { beak: true });
  head.set(0, r(1), r(14), RED2); head.set(0, r(1), r(15), RED);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', wg = M.part('wing' + n, 'body', [s * r(3), r(2), r(2)]);
    const span = r(20), chord = r(11);
    for (let i = 0; i < span; i++) for (let j = 0; j < chord - i * 0.33; j++) {
      const tip = j > chord - i * 0.33 - 2;
      wg.set(s * (r(3) + i), r(2) + Math.round(Math.sin(i / span * Math.PI) * 2 * k), r(4) - j, tip ? (i % 2 ? INK3 : SHEEN) : ink(i, j, s));
    }
    // the bone of the wing's leading edge
    for (let i = 0; i < span * 0.6; i++) wg.set(s * (r(3) + i), r(3) + Math.round(Math.sin(i / span * Math.PI) * 2 * k), r(4), i % 4 === 0 ? BONE2 : INK2);
  }
  const tail = M.part('tail', 'body', [0, 0, r(-7)]);
  for (let i = 0; i < r(8); i++) for (let x = -Math.round(i / 2.2); x <= Math.round(i / 2.2); x++) tail.set(x, 0, r(-7) - i, (x + i) % 3 ? INK : INK3);
  for (const s of [1, -1]) { const t = M.part('talon' + (s > 0 ? 'L' : 'R'), 'body', [s * r(2), r(-3), r(1)]); t.box(s * r(2), r(-6), r(1), s * r(2), r(-3), r(1), BONE2); t.set(s * r(2), r(-6), r(2), BONE3); }
  return 22 * k * S;
}

function serpent(M, k = 1) {
  const r = v => Math.round(v * k), n = 8, seg = r(6);
  let parent = null;
  for (let i = 0; i < n; i++) {
    const name = i === 0 ? 'head' : 'seg' + i, z0 = -i * seg;
    const P = M.part(name, parent, [0, r(3), z0]);
    if (i === 0) {
      P.ell(0, r(3), r(2), r(3.5), r(2.6), r(4.5), ink);
      skull(P, 0, r(4), r(4), r(3), r(1.6), r(5));
      const J = M.part('jaw', 'head', [0, r(2), r(1)]); jaw(J, 0, r(1), r(1), r(3), r(8), 1);
      P.set(0, r(2), r(10), BONE);
    } else {
      const w = 3.2 - i * 0.22;
      P.ell(0, r(2.6), z0 - seg / 2, r(w), r(w * 0.8), r(seg * 0.62), (x, y, z) => (y < r(2) ? (H(x, y, z) < 0.5 ? BONE3 : INK2) : ink(x, y, z)));
      if (i % 2) P.set(0, r(2.6 + w * 0.8), z0 - seg / 2, BONE2);              // a vertebra ridge, bone through the ink
    }
    parent = name;
  }
  return 8 * k * S;
}

function quadruped(M, kind, k = 1) {
  const r = v => Math.round(v * k), stag = kind === 'stag';
  const by = stag ? r(32) : r(22), len = stag ? r(15) : r(14), ht = stag ? r(8) : r(6.5);
  const body = M.part('body', null, [0, by, 0]);
  body.ell(0, by, 0, r(stag ? 7 : 6), ht, len, ink);
  body.ell(0, by + r(2), r(len * 0.55), r(stag ? 7.5 : 7), ht + r(1), r(7), ink);
  // hackles: a ridge of spines along the back
  for (let z = -len + 3; z < len; z += 2) body.box(0, by + ht - 1, z, 0, by + ht + 1 + (H(z, 1, 2) * 2 | 0), z, z % 4 ? INK3 : SHEEN);
  // the ribs show as bone under the ink
  for (let z = -r(4); z <= r(6); z += r(3)) for (const s of [1, -1]) body.box(s * r(stag ? 7 : 6), by - r(2), z, s * r(stag ? 7 : 6), by + r(2), z, BONE3);
  const nz = len + r(stag ? 2 : 1), ny = by + r(stag ? 10 : 5);
  const neck = M.part('neck', 'body', [0, by + r(3), len - r(2)]);
  neck.line(0, by + r(3), len - r(2), 0, ny, nz + r(4), INK, r(stag ? 3.4 : 3.6));
  const head = M.part('head', 'neck', [0, ny, nz + r(4)]);
  head.ell(0, ny, nz + r(5), r(4), r(4), r(4.5), ink);
  skull(head, 0, ny + r(1), nz + r(7), r(3), r(2.6), r(stag ? 8 : 9));
  const J = M.part('jaw', 'head', [0, ny - r(2), nz + r(6)]); jaw(J, 0, ny - r(3), nz + r(6), r(2.6), r(stag ? 7 : 9), 1);
  if (stag) {
    // the antlers: ink with bone tips, swept back and up, far too big
    for (const s of [1, -1]) {
      const bx = s * r(3), b0 = [bx, ny + r(4), nz + r(5)], top = [s * r(10), ny + r(24), nz - r(6)];
      head.line(...b0, ...top, INK2, 1.3);
      for (const f of [0.3, 0.55, 0.8]) {
        const p = b0.map((v, i) => Math.round(v + (top[i] - v) * f)), q = [p[0] + s * r(5), p[1] + r(6), p[2] + r(4)];
        head.line(...p, ...q, INK2, 1); head.set(...q, BONE);
      }
      head.set(...top, BONE); head.set(top[0], top[1] + 1, top[2], BONE);
    }
  } else for (const s of [1, -1]) head.box(s * r(3), ny + r(4), nz + r(3), s * r(4), ny + r(8), nz + r(4), INK3);           // ears
  for (const s of [1, -1]) for (const f of [1, -1]) {
    const n = (f > 0 ? 'F' : 'B') + (s > 0 ? 'L' : 'R'), z = f > 0 ? len - r(4) : -len + r(4), x = s * r(stag ? 4.5 : 4);
    const L = M.part('leg' + n, 'body', [x, by - r(2), z]);
    L.ell(x, by - r(6), z, r(2.6), r(6), r(3.2), ink);
    L.box(x - (s > 0 ? 0 : 1), r(2), z - 1, x + (s > 0 ? 1 : 0), by - r(9), z, INK2);
    if (stag) L.box(x - 1, 0, z - 1, x + 1, r(2), z + 1, BONE2); else { L.box(x - 1, 0, z - 1, x + 1, r(2), z + 2, INK3); L.set(x, 0, z + 3, BONE); }
  }
  const tail = M.part('tail', 'body', [0, by + r(3), -len]);
  tail.line(0, by + r(3), -len, 0, by + (stag ? r(1) : r(6)), -len - r(stag ? 3 : 9), INK3, stag ? 1.4 : 1.8);
  return (stag ? 58 : 36) * k * S;
}

// a serpent's neck and head erupting from the floor (the vipers, the pit's mouths)
function riser(M, k = 1) {
  const r = v => Math.round(v * k);
  const neck = M.part('neck', null, [0, 0, 0]);
  for (let i = 0; i < r(46); i++) {
    const w = 3.6 - i / 46 * 1.2 * k, zc = Math.round(Math.sin(i / 14) * 2 * k);
    neck.ell(0, i, zc, w, 1.2, w, (x, y, z) => (z < -w * 0.4 ? INK3 : ink(x, y, z)));
    if (i % 5 === 0) neck.set(0, i, zc - Math.round(w), BONE3);
  }
  const head = M.part('head', 'neck', [0, r(46), 0]);
  head.ell(0, r(48), r(2), r(4), r(3), r(5), ink);
  skull(head, 0, r(49), r(4), r(3.4), r(1.8), r(6));
  const J = M.part('jaw', 'head', [0, r(46), r(1)]); jaw(J, 0, r(45), r(1), r(3.2), r(9), 1);
  for (const s of [1, -1]) head.box(s * r(2), r(44), r(9), s * r(2), r(47), r(9), BONE);               // fangs
  return 56 * k * S;
}

// Ruckus's Tin Toad (docs/characters/ruckus.md): a wind-up tin toy, pink tin with a mint belly and a yellow stripe down its
// back, rows of rivets, big glass headlamp eyes lit cyan, a hinged jaw of zigzag tin teeth, a coil spring on its back (it
// spins as the toad arms), little front legs and big folded back ones
const TIN = 0xff4fa8, TIN2 = 0xd6337f, TIN3 = 0xff86c4, MINT = 0x7affd4, MINT2 = 0x3ec9a0, RIVET = 0xd8d4e4, STEEL = 0x8a86a0, STEEL2 = 0x55526a;
const tin = (x, y, z) => { const h = H(x, y, z); return h < 0.12 ? TIN2 : h > 0.9 ? TIN3 : TIN; };
function toad(M, k = 1) {
  const r = v => Math.round(v * k);
  const body = M.part('body', null, [0, r(7), 0]);
  body.ell(0, r(8), 0, r(8), r(6), r(10), (x, y, z) => (y < r(5) ? (H(x, y, z) < 0.2 ? MINT2 : MINT) : Math.abs(x) <= 1 && y > r(12) ? 0xffe04a : tin(x, y, z)));
  for (let z = -r(8); z <= r(6); z += 3) for (const sd of [1, -1]) body.set(sd * r(8), r(9), z, RIVET);     // the rivets
  for (let x = -r(6); x <= r(6); x += 3) body.set(x, r(8), -r(10), RIVET);
  const head = M.part('head', 'body', [0, r(10), r(5)]);
  head.ell(0, r(11), r(9), r(7), r(4), r(6), (x, y, z) => (Math.abs(x) <= 1 && y > r(13) ? 0xffe04a : tin(x, y, z)));
  for (const sd of [1, -1]) {                                                  // the headlamp eyes
    head.ell(sd * r(4), r(15), r(9), r(2.6), r(2.6), r(2.6), STEEL2);
    head.ell(sd * r(4), r(15), r(10), r(2), r(2), r(2), glow(0x4af0ff));
    head.set(sd * r(4) + sd, r(16), r(12), glow(0xffffff));
  }
  for (let x = -r(6); x <= r(6); x++) head.set(x, r(8), r(9) + Math.round(Math.sqrt(Math.max(0, 36 - x * x)) * 0.9), x % 2 ? RIVET : STEEL);   // the upper teeth
  head.box(-r(5), r(8), r(4), r(5), r(9), r(12), 0x5a1438);                    // the mouth's inside
  const J = M.part('jaw', 'head', [0, r(7), r(4)]);
  J.box(-r(6), r(5), r(4), r(6), r(6), r(14), MINT);
  for (let x = -r(6); x <= r(6); x++) J.set(x, r(7), r(14) - (Math.abs(x) > r(4) ? 2 : 0), x % 2 ? RIVET : STEEL);
  for (let z = r(5); z <= r(13); z += 2) for (const sd of [1, -1]) J.set(sd * r(6), r(7), z, RIVET);
  const sp = M.part('spring', 'body', [0, r(13), -r(4)]);                        // the coil spring
  for (let i = 0; i < r(7); i++) { const rr = i % 2 ? 2 : 3; for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; sp.set(Math.round(Math.cos(t) * rr), r(13) + i, -r(4) + Math.round(Math.sin(t) * rr), i % 2 ? STEEL : RIVET); } }
  sp.ell(0, r(13) + r(7) + 1, -r(4), 2, 1.5, 2, TIN3);
  for (const sd of [1, -1]) {
    const n = sd > 0 ? 'L' : 'R';
    const F = M.part('legF' + n, 'body', [sd * r(5), r(6), r(6)]);             // a little front leg
    F.box(sd * r(5) - 1, 1, r(6), sd * r(5) + 1, r(6), r(7), TIN2);
    F.box(sd * r(5) - 1, 0, r(6), sd * r(5) + 1, 0, r(10), MINT2);
    const B = M.part('legB' + n, 'body', [sd * r(7), r(7), -r(5)]);            // a big folded back leg
    B.ell(sd * r(8), r(6), -r(4), r(2.4), r(3.5), r(5), tin);
    B.box(sd * r(8) - 1, 0, -r(9), sd * r(8) + 1, r(3), -r(7), TIN2);
    B.box(sd * r(8) - 2, 0, -r(9), sd * r(8) + 2, 0, r(1), MINT2);
  }
  return 22 * k * S;
}

// Elegy's creatures (docs/characters/elegy.md). A lantern moth: a velvet-black body with a glowing crimson lantern for an
// abdomen, feathered antennae, four wings held up like a resting butterfly's (so the side-on camera sees them), black
// shading to crimson (or violet) at the edges with a glowing eye-spot on each forewing. A night owl: a round dark body
// barred in ash, crimson-tipped flight feathers, a pale ash face disc with two crimson eyes, ear tufts, a hooked beak. The
// Garden of Thorns: a crimson rose open on the floor in black-green leaves; thorned black vines rise out of it (a part of
// its own, grown by `rise`), crimson-tipped, with buds
const VEL = 0x15101a, VEL2 = 0x221a28, CR = 0xc0204a, CR2 = 0x8a1430, PALEG = 0xffd0a0;
const vel = (x, y, z) => { const h = H(x, y, z); return h < 0.2 ? 0x0c080e : h > 0.85 ? VEL2 : VEL; };
function moth(M, edge, edge2, k = 1) {
  const r = v => Math.round(v * k);
  const body = M.part('body', null, [0, 0, 0]);
  body.ell(0, 0, r(1), r(2.2), r(2.2), r(3), vel);                                   // the thorax
  body.ell(0, -1, r(-4), r(2.4), r(2.4), r(4), (x, y, z) => glow(Math.abs(z + r(4)) % 3 === 0 ? edge2 : edge));   // the lantern abdomen
  body.ell(0, 1, r(4.5), r(1.6), r(1.6), r(1.6), vel);                               // the head
  for (const s of [1, -1]) { body.set(s, 2, r(5.5), glow(PALEG)); for (let i = 0; i < r(5); i++) { body.set(s * (1 + (i >> 1)), 3 + i, r(5) + (i >> 1), VEL2); if (i % 2) body.set(s * (2 + (i >> 1)), 3 + i, r(5) + (i >> 1), edge2); } }
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', w = M.part('wing' + n, 'body', [s * r(2), r(1), r(1)]);
    const span = r(11);
    for (let i = 0; i < span; i++) {
      // the forewing: broad, swept forward a little; the hindwing behind it, rounder and shorter
      const fw = Math.round(r(4) + i * 0.35), hw = Math.round(Math.max(0, r(4) - Math.abs(i - span * 0.35) * 0.6));
      for (let j = -fw; j <= 1; j++) {
        const rim = i >= span - 2 || j === -fw, spot = Math.hypot(i - span * 0.62, j + fw * 0.45) < 1.6 * k;
        w.set(s * (r(2) + i), 0, r(1) - j + Math.round(i * 0.25), spot ? glow(PALEG) : rim ? glow(edge) : i > span * 0.55 ? (H(i, j, s) < 0.5 ? edge2 : VEL2) : vel(i, j, s));
      }
      for (let j = 0; j < hw; j++) w.set(s * (r(2) + i), 0, r(-1) - j, j === hw - 1 || i === span - 1 ? glow(edge2) : i > span * 0.4 ? edge2 : VEL);
    }
  }
  return 10 * k * S;
}
function owl(M, k = 1) {
  const r = v => Math.round(v * k), O1 = 0x2a2026, O2 = 0x3c3036, O3 = 0x140e12, ASH = 0xb8acb2, ASH2 = 0x8a7e86;
  const feath = (x, y, z) => { const h = H(x, y, z); return (y + 40) % 3 === 0 ? ASH2 : h < 0.2 ? O3 : h > 0.8 ? O2 : O1; };
  const body = M.part('body', null, [0, 0, 0]);
  body.ell(0, 0, 0, r(5), r(5.5), r(7), feath);
  body.ell(0, r(-1), r(3), r(3.6), r(4), r(4), (x, y, z) => ((y + 40) % 2 ? ASH : ASH2));       // the barred chest
  const head = M.part('head', 'body', [0, r(3), r(5)]);
  head.ell(0, r(6), r(6), r(4.8), r(4.4), r(4.4), feath);
  head.ell(0, r(6), r(9), r(4), r(3.6), r(1.4), (x, y, z) => (Math.hypot(x, y - r(6)) > r(3.2) ? ASH2 : ASH));   // the face disc
  for (const s of [1, -1]) {
    head.ell(s * r(1.8), r(7), r(10), r(1.3), r(1.3), r(0.8), glow(0xff3050)); head.set(s * r(1.8), r(7), r(11), O3);   // the eyes
    for (let i = 0; i < r(4); i++) head.set(s * (r(3) + (i >> 1)), r(10) + i, r(6), i === r(4) - 1 ? CR2 : O2);   // the ear tufts
  }
  head.set(0, r(5), r(11), BONE2); head.set(0, r(4), r(11), BONE3); head.set(0, r(4), r(10), BONE2);   // the beak
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', wg = M.part('wing' + n, 'body', [s * r(4), r(2), r(1)]);
    const span = r(18), chord = r(10);
    for (let i = 0; i < span; i++) for (let j = 0; j < chord - Math.max(0, i - span * 0.6) * 0.8; j++) {
      const trail = j >= chord - Math.max(0, i - span * 0.6) * 0.8 - 2;
      wg.set(s * (r(4) + i), r(2) + Math.round(Math.sin(i / span * Math.PI) * 1.5 * k), r(4) - j, trail ? (i % 3 === 0 ? CR : CR2) : (i + j) % 4 === 0 ? ASH2 : feath(i, j, s));
    }
  }
  const tail = M.part('tail', 'body', [0, 0, r(-6)]);
  for (let i = 0; i < r(5); i++) for (let x = -r(2) - (i >> 1); x <= r(2) + (i >> 1); x++) tail.set(x, 0, r(-6) - i, i === r(5) - 1 ? CR2 : (x + i) % 2 ? O1 : ASH2);
  for (const s of [1, -1]) { const t = M.part('talon' + (s > 0 ? 'L' : 'R'), 'body', [s * r(2), r(-4), r(1)]); t.box(s * r(2), r(-7), r(1), s * r(2), r(-4), r(1), ASH2); t.set(s * r(2), r(-7), r(2), 0x2a2a2a); t.set(s * r(2), r(-7), r(3), 0x2a2a2a); }
  return 18 * k * S;
}
function briar(M, k = 1) {
  const r = v => Math.round(v * k), LEAF = 0x1a2a1e, LEAF2 = 0x0e1a12, VINE = 0x2a0a14, VINE2 = 0x40101e;
  const fl = M.part('flower', null, [0, 0, 0]);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; for (let j = 2; j < r(7); j++) fl.set(Math.round(Math.cos(a) * j), j > r(5) ? 0 : 1, Math.round(Math.sin(a) * j), (i + j) % 3 ? LEAF : LEAF2); }   // leaves
  fl.ell(0, r(2), 0, r(3.6), r(2), r(3.6), (x, y, z) => { const rr = Math.hypot(x, z); return (Math.round(rr * 2 + Math.atan2(z, x) * 1.3) & 3) === 0 ? CR2 : y > r(3) ? 0xe0306a : CR; });   // the rose
  fl.ell(0, r(3), 0, r(1.2), r(1), r(1.2), glow(0xff6a8a));
  const th = M.part('thorns', null, [0, 0, 0]);
  const vines = [[-0.7, 0.15, 1.0], [0.55, -0.2, 0.92], [-0.2, 0.45, 0.8], [0.25, 0.1, 1.05], [0.85, 0.3, 0.7], [-0.9, -0.3, 0.75]];
  for (const [ax, az, hk] of vines) {
    const h = r(66 * hk), x0 = Math.round(az * r(4)), z0 = Math.round(ax * r(5)), z1 = Math.round(ax * r(20)), x1 = Math.round(az * r(6));
    for (let y = 1; y <= h; y++) {
      const t = y / h, bend = Math.sin(t * Math.PI) * r(3) * Math.sign(ax || 1), x = Math.round(lerpN(x0, x1, t)), z = Math.round(lerpN(z0, z1, t * t) + bend * 0.4);
      th.set(x, y, z, y % 5 ? VINE : VINE2); if (t < 0.6) th.set(x + 1, y, z, VINE);
      if (y % 6 === 3) { const s = (y / 6 | 0) % 2 ? 1 : -1; th.set(x, y + 1, z + s, VINE2); th.set(x, y + 2, z + 2 * s, glow(CR)); }   // a thorn
      if (y === h) { th.ell(x, y + 1, z, 1.6, 2, 1.6, CR); th.set(x, y + 3, z, glow(0xff6a8a)); }                                // a bud at the tip
    }
  }
  return 4 * k * S;
}
// Palimpsest's liquid (docs/characters/palimpsest.md): a starry violet mass round a small diamond core. The Liquid
// Familiar is a floating drop with crescent eyes and a tail it trails; a Liquid Copy is a small figure of the same
// water, hunched forward, arms reaching, its base a puddle; the eruption copy is a column with the figure rising in it
const PV = 0x6a2ad0, PV2 = 0x4a1a9a, PV3 = 0x2a0e5a, PVL = 0xb48aff, PTQ = 0x3ad0c8, PSV = 0xd8dce8;
const starry = (x, y, z) => { const h = H(x, y, z); return h > 0.985 ? glow(PSV) : h > 0.965 ? glow(PTQ) : h > 0.94 ? glow(PVL) : h < 0.25 ? PV2 : h < 0.32 ? PV3 : PV; };
function psDiamond(P, x0, y0, z0, r) {
  for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); for (let x = -w; x <= w; x++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(z) <= w) P.set(x0 + x, y0 + y, z0 + z, glow(Math.abs(y) === r || Math.abs(x) === w ? PSV : PVL)); }
}
function psCrescents(P, x0, y0, z0, w) {
  for (const s of [1, -1]) for (let i = -w; i <= w; i++) { const y = y0 + Math.round(Math.abs(i) * 0.45); P.set(x0 + s * (w + 2) + i, y, z0, glow(PSV)); }
}
function psDroplet(M, k = 1) {
  const r = v => Math.round(v * k), body = M.part('body', null, [0, 0, 0]);
  // a drop: round below, drawn to a point that leans back above (+z ahead)
  for (let y = -r(8); y <= r(13); y++) {
    const t = y < 0 ? Math.sqrt(1 - (y / r(8.5)) ** 2) : Math.max(0, 1 - y / r(13.5)) ** 1.25, R = r(9) * t, zc = -Math.max(0, y) * 0.28;
    for (let x = -Math.ceil(R); x <= R; x++) for (let z = -Math.ceil(R); z <= R; z++) if (x * x + z * z <= R * R) body.set(x, y, Math.round(z + zc), starry(x, y, z));
  }
  psDiamond(body, 0, 0, r(6), r(3));
  psCrescents(body, 0, r(4), r(9), r(1.6));
  const tail = M.part('tail', 'body', [0, r(-7), r(-3)]);
  for (let i = 0; i < r(9); i++) { const rr = Math.max(0, r(2.4) - i * 0.3); tail.ell(0, r(-8) - (i >> 1), r(-4) - i, rr, rr, 1, starry); }
  for (const [x, y, z] of [[r(11), r(2), 0], [-r(10), r(5), r(-2)], [r(4), r(-11), r(3)]]) body.set(x, y, z, glow(PVL));   // drops it sheds
  return 0;
}
function psCopy(M, k = 1, tall = false) {
  const r = v => Math.round(v * k);
  const body = M.part('body', null, [0, 0, 0]);
  // the puddle it stands in, the body rising out of it, hunched toward +z
  body.ell(0, 1, r(2), r(15), 1.5, r(13), starry);
  const top = tall ? r(70) : r(30);
  for (let y = 1; y <= top; y++) {
    const t = y / top, R = tall ? r(8) * (1 - t * 0.35) + (t > 0.82 ? r(2) : 0) : r(10) * (1 - t * 0.55), zc = tall ? Math.sin(t * Math.PI) * r(2) : t * r(8);
    for (let x = -Math.ceil(R); x <= R; x++) for (let z = -Math.ceil(R); z <= R; z++) if (x * x + z * z <= R * R) body.set(x, y, Math.round(z + zc), starry(x, y, z));
  }
  const hy = top + r(5), hz = tall ? r(3) : r(11);
  const head = M.part('head', 'body', [0, top, hz - r(2)]);
  head.ell(0, hy, hz, r(6), r(6), r(6), starry);
  psCrescents(head, 0, hy + r(1), hz + r(6), r(1.2));
  psDiamond(body, 0, Math.round(top * 0.62), (tall ? r(2) : r(6)) + r(6), r(2.5));
  for (const s of [1, -1]) {
    // arms reaching forward: tendrils that thin to a point (they carry the strike: the box ends at their tips)
    const n = s > 0 ? 'L' : 'R', sy = Math.round(top * 0.78), sz = tall ? r(3) : r(7);
    const a = M.part('arm' + n, 'body', [s * r(6), sy, sz]);
    const L = tall ? r(14) : r(16);
    for (let i = 0; i < L; i++) { const rr = Math.max(0.6, r(3) - i * 0.16); a.ell(s * (r(6) + Math.round(i * 0.25)), sy - Math.round(i * 0.35), sz + i, rr, rr, 1, starry); }
    a.set(s * (r(6) + Math.round(L * 0.25)), sy - Math.round(L * 0.35), sz + L, glow(PVL));
  }
  return 0;
}
const lerpN = (a, b, t) => a + (b - a) * t;

const BUILD = {
  crow: M => bird(M, 1), raven: M => bird(M, 1.45), serpent: M => serpent(M, 1.1),
  stag: M => quadruped(M, 'stag', 1.05), hound: M => quadruped(M, 'hound', 1.15), viper: M => riser(M, 1), maw: M => riser(M, 1.35), toad: M => toad(M, 1),
  moth: M => moth(M, CR, CR2), mothV: M => moth(M, 0x8a3ad0, 0x5a1a90), owl: M => owl(M, 1.15), briar: M => briar(M, 1),
  psDroplet: M => psDroplet(M, 1), psCopy: M => psCopy(M, 1), psCopyL: M => psCopy(M, 1.3), psPillar: M => psCopy(M, 1, true),
};
export const CREATURES = Object.keys(BUILD);

// a creature's head for the end of a limb (a transformation normal: the forearm becomes a wolf, a serpent, jaws,
// a stag, a crocodile, a bear's paw): its back at the origin, pointing +z, a jaw that opens
const HEADS = { wolf: 1.35, serpent: 1.25, maw: 1.75, stag: 1.3, croc: 1.3, claw: 1.4, raven: 1.5 };
function limbHead(M, kind, k) {
  const r = v => Math.round(v * k), P = M.part('head', null, [0, 0, 0]);
  if (kind === 'raven') {                                                                 // a raven's head: a bone beak that stabs
    P.ell(0, 0, r(3), r(3.6), r(3.4), r(4.4), ink);
    skull(P, 0, r(1), r(5), r(2.6), r(2.2), r(9), { beak: true });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) P.set(s * r(2 + i * 0.4), r(3 - i), r(1 - i), i % 2 ? INK3 : SHEEN);   // ruffled feathers
    return 12 * k * S;
  }
  if (kind === 'claw') {                                                                  // a bear's paw, bone claws out
    P.ell(0, 0, r(3), r(4.5), r(3.2), r(4), ink);
    for (const i of [-1.5, -0.5, 0.5, 1.5]) { const x = Math.round(i * r(2.2)); P.line(x, r(1), r(6), x, r(-1), r(11), BONE, 0.8); P.set(x, r(-2), r(11), BONE2); }
    return 12 * k * S;
  }
  const big = kind === 'maw', long = kind === 'croc' ? 1.9 : kind === 'serpent' ? 1.25 : 1;
  P.ell(0, 0, r(3), r(big ? 6 : 4), r(big ? 5 : 3.6), r(big ? 5.5 : 4.5), ink);
  skull(P, 0, r(1), r(big ? 7 : 5), r(big ? 4.6 : kind === 'croc' ? 2.4 : 3), r(big ? 2.6 : 1.8), r(7 * long));
  if (big) for (const s of [1, -1]) for (let z = r(9); z <= r(15); z += 2) P.set(s * r(3.5), r(-1), z, BONE);       // a second row of teeth
  const J = M.part('jaw', 'head', [0, r(-1.5), r(4)]);
  jaw(J, 0, r(-2.5), r(4), r(big ? 4.4 : kind === 'croc' ? 2.4 : 2.8), r((big ? 10 : 9) * long), 1);
  if (kind === 'wolf') for (const s of [1, -1]) P.box(s * r(3), r(3), r(1), s * r(4), r(7), r(2), INK3);              // ears
  if (kind === 'serpent') for (const s of [1, -1]) P.box(s * r(2), r(-2), r(11), s * r(2), r(0), r(11), BONE);        // fangs
  if (kind === 'stag') for (const s of [1, -1]) {                                       // antlers swept forward: it gores
    const b0 = [s * r(3), r(3), r(4)], tip = [s * r(9), r(9), r(17)];
    P.line(...b0, ...tip, INK2, 1.2); P.set(...tip, BONE);
    for (const f of [0.35, 0.7]) { const q = b0.map((v, i) => Math.round(v + (tip[i] - v) * f)); P.line(...q, q[0] + s * r(3), q[1] + r(5), q[2] + r(2), INK2, 0.9); P.set(q[0] + s * r(3), q[1] + r(5), q[2] + r(2), BONE); }
  }
  return 12 * k * S;
}
export function buildHead(kind) {
  const M = new VX.Model(S), k = HEADS[kind] || 1.3;
  limbHead(M, HEADS[kind] ? kind : 'wolf', k);
  const R = M.build();
  return { root: R.root, parts: R.parts, kind };
}
export function animHead(h, open) { if (h.parts.jaw) h.parts.jaw.rotation.x = open * 0.95; }

// A great mouth seen from the front, for the cinematics: two arcs of jaw lined with fangs round a dark throat,
// eyes above. Built at double voxel size (it's huge). Parts: upper, lower, throat; open them by moving the jaws
// apart (animMouth). Faces +z, centred on its own origin; about 3.3 m wide, 2.1 m tall shut.
export function buildMouth() {
  const M = new VX.Model(S * 2), R = 34;
  const up = M.part('upper', null, [0, 0, 0]), lo = M.part('lower', null, [0, 0, 0]), th = M.part('throat', null, [0, 0, 0]);
  for (const [P, sg] of [[up, 1], [lo, -1]]) {
    for (let x = -R; x <= R; x++) {
      const t = x / R, yb = sg * (Math.sqrt(Math.max(0, 1 - t * t)) * 13 + 2);
      for (let k = 0; k < 7; k++) for (let z = -3; z <= 2; z++) {
        if (k > 4 && Math.abs(z) > 1) continue;
        P.set(x, Math.round(yb + sg * k), z, k < 2 ? (z > 0 ? RED2 : RED) : ink(x, k, z));
      }
      // fangs every few voxels, pointing at the middle, longest toward the front of the arc
      if ((x + R) % 5 === 2) {
        const L = Math.round(6 + Math.sqrt(Math.max(0, 1 - t * t)) * 7 + ((x * 7) & 3));
        for (let i = 0; i < L; i++) {
          const w = (L - i) / L > 0.6 ? 1 : 0;
          for (let dx = -w; dx <= w; dx++) for (let dz = 0; dz <= w; dz++) P.set(x + dx, Math.round(yb - sg * (i + 1)), 1 + dz, i > L - 3 ? BONE2 : bone(x, i, dz));
        }
      }
    }
  }
  // the eyes over it, in the dark
  for (const ex of [-22, -13, 13, 22]) for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) up.set(ex + dx, 22 + dy + (Math.abs(ex) > 15 ? -2 : 0), 0, EYE);
  for (let x = -26; x <= 26; x++) for (let y = 17; y <= 24; y++) if ((x / 26) ** 2 + ((y - 17) / 8) ** 2 <= 1 && !(Math.abs(Math.abs(x) - 18) < 6 && y >= 20)) up.set(x, y, -1, ink(x, y, 0));
  // the throat: a dark oval well behind the teeth
  for (let x = -R + 3; x <= R - 3; x++) for (let y = -15; y <= 15; y++) if ((x / (R - 3)) ** 2 + (y / 15) ** 2 <= 1) th.set(x, y, -20, (x * x + y * y) % 7 === 0 ? INK2 : INK3);
  const Rr = M.build();
  return { root: Rr.root, parts: Rr.parts, kind: 'mouth' };
}
// open: 0 shut, 1 wide (the jaws part by about 1.6 m); the throat widens with them
export function animMouth(m, open) {
  const P = m.parts, d = open * 0.8;
  if (P.upper) P.upper.position.y = d; if (P.lower) P.lower.position.y = -d;
  if (P.throat) P.throat.scale.set(1, 0.15 + open * 0.95, 1);
}

export function buildCreature(kind) {
  const M = new VX.Model(S), h = (BUILD[kind] || BUILD.crow)(M);
  const R = M.build();
  return { root: R.root, parts: R.parts, kind, h };
}

// one pose from a small state; every joint is set outright, so a pooled model reused later starts clean
export function animCreature(c, s) {
  const P = c.parts, t = s.t || 0, set = (n, x = 0, y = 0, z = 0) => { if (P[n]) P[n].rotation.set(x, y, z); };
  const open = s.open || 0;
  if (c.kind === 'crow' || c.kind === 'raven') {
    const f = s.flap ?? 1, w = Math.sin(t * (c.kind === 'raven' ? 13 : 17)) * 0.95 * f + (1 - f) * -0.2;
    set('wingL', 0, 0, w); set('wingR', 0, 0, -w);
    set('head', -0.15 + (s.dive || 0) * 0.5, 0, 0); set('tail', 0.1 * Math.sin(t * 6), 0, 0);
    set('talonL', (s.dive || 0) * -1.1); set('talonR', (s.dive || 0) * -1.1);
    set('body', (s.dive || 0) * 0.6 + Math.sin(t * 17) * 0.05 * f, 0, 0);
  } else if (c.kind === 'serpent') {
    for (let i = 1; i < 8; i++) set('seg' + i, 0, Math.sin(t * 9 - i * 0.9) * 0.32, 0);
    set('head', -0.1 - open * 0.25, Math.sin(t * 9) * 0.15, 0); set('jaw', open * 0.9);
  } else if (c.kind === 'stag' || c.kind === 'hound') {
    const ph = t * TAU * (s.run || 0), a = s.run ? 0.75 : 0, lunge = s.lunge || 0;
    set('legFL', Math.sin(ph) * a - lunge * 0.9); set('legFR', Math.sin(ph + 0.6) * a - lunge * 0.9);
    set('legBL', Math.sin(ph + Math.PI) * a + lunge * 0.7); set('legBR', Math.sin(ph + Math.PI + 0.6) * a + lunge * 0.7);
    set('body', Math.sin(ph * 2) * 0.04 * (s.run ? 1 : 0) - lunge * 0.25); set('neck', c.kind === 'stag' ? 0.2 + (s.lower || 0) * 0.9 : 0.1 - lunge * 0.3);
    set('head', c.kind === 'stag' ? (s.lower || 0) * 0.6 : -open * 0.3); set('jaw', open * 0.8); set('tail', 0, Math.sin(t * 8) * 0.3, 0);
  } else if (c.kind === 'toad') {
    // thrown: tucked, tumbling forward; arming: the spring spins; waiting: a slow breath; biting: the back legs kick out
    const air = s.st === 'move', lunge = s.lunge || 0, br = Math.sin(t * 3.2) * 0.04;
    set('body', air ? -0.25 : -lunge * 0.3 + br, 0, 0); set('head', -open * 0.35, 0, 0); set('jaw', open * 0.85);
    set('spring', 0, s.st === 'arm' ? t * 26 : Math.sin(t * 2) * 0.15, 0);
    for (const n of ['L', 'R']) { set('legF' + n, air ? -0.6 : -lunge * 0.8); set('legB' + n, air ? 0.5 : lunge * 1.1 + (s.run ? Math.sin(t * TAU * s.run) * 0.4 : 0)); }
  } else if (c.kind === 'moth' || c.kind === 'mothV') {
    // wings held up like a resting butterfly's, beating slowly; the body bobs
    const w = 1.05 + 0.42 * Math.sin(t * 9) * (s.flap ?? 1);
    set('wingL', 0, 0, w); set('wingR', 0, 0, -w); set('body', Math.sin(t * 3) * 0.08, 0, 0);
  } else if (c.kind === 'owl') {
    const f = s.flap ?? 1, w = Math.sin(t * 10) * 0.85 * f + (1 - f) * -0.3;
    set('wingL', 0, 0, w); set('wingR', 0, 0, -w); set('head', -0.1 + (s.dive || 0) * 0.4, Math.sin(t * 2.3) * 0.2, 0); set('tail', 0.1 * Math.sin(t * 5), 0, 0);
    set('talonL', -0.4 - (s.open || 0) * 0.8); set('talonR', -0.4 - (s.open || 0) * 0.8); set('body', Math.sin(t * 10) * 0.04 * f, 0, 0);
  } else if (c.kind === 'briar') {
    // the rose stays open on the floor; the vines grow out of it (rise) and sway
    if (P.thorns) { P.thorns.scale.set(1, Math.max(0.02, s.rise ?? 1), 1); P.thorns.rotation.set(Math.sin(t * 2.4) * 0.05, 0, Math.sin(t * 1.9) * 0.05); }
    if (P.flower) P.flower.rotation.set(0, t * 0.4, 0);
    c.root.scale.set(1, 1, 1); return;
  } else if (c.kind === 'psDroplet') {
    // it breathes (a slow squash), wags its tail; it stretches toward what it strikes
    const q = Math.sin(t * 4) * 0.06, st = (s.open || 0) > 0.5 ? 0.25 : 0;
    if (P.body) { P.body.scale.set(1 + q - st * 0.4, 1 - q - st * 0.3, 1 + st); P.body.rotation.set(Math.sin(t * 2.2) * 0.1, 0, 0); }
    set('tail', Math.sin(t * 7) * 0.35, Math.sin(t * 5) * 0.3, 0);
    c.root.scale.set(1, 1, 1); return;
  } else if (c.kind === 'psCopy' || c.kind === 'psCopyL' || c.kind === 'psPillar') {
    // a liquid wobble; the arms sway and lunge; crawling, the whole body ripples along the floor
    const q = Math.sin(t * 6) * 0.05, ph = t * TAU * (s.run || 0), lunge = Math.max(s.lunge || 0, (s.open || 0) > 0.5 ? 1 : 0);
    if (P.body) { P.body.scale.set(1 + q, 1 - q + (s.run ? Math.sin(ph) * 0.06 : 0), 1); P.body.rotation.set(lunge * 0.15, 0, Math.sin(t * 3) * 0.04); }
    set('armL', -lunge * 0.5 + Math.sin(t * 4) * 0.12, 0, 0); set('armR', -lunge * 0.5 + Math.sin(t * 4 + 1.3) * 0.12, 0, 0);
    set('head', Math.sin(t * 3.4) * 0.08, 0, 0);
  } else if (c.kind === 'viper' || c.kind === 'maw') {
    set('neck', 0.1 + Math.sin(t * 5) * 0.06, Math.sin(t * 3) * 0.2, 0);
    set('head', 0.35 - open * 0.55, 0, 0); set('jaw', open * 1.0);
  }
  const rise = s.rise ?? 1;
  c.root.scale.set(1, Math.max(0.02, rise), 1);
}
