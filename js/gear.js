/* ============================================================================
   gear.js -- the fighters of Hall of Legends, built the way the townsfolk of
   Trap Trick and the adventurers of Overlord are built: PEOPLE.build (the
   2.4 cm voxel people, story mode, so faces and hands change shape), then
   armour, helms, cloaks and weapons painted on in the same model space.
   The plate armour is Overlord's (folk.js plateArmour), the rest is new:
   a samurai's laced do, sode and kusazuri, open and closed helms, hoods,
   masks, surcoats with emblems, long capes, and the guardians (a griffin,
   a dire wolf and a stone golem) built straight from VX.Model.
   ========================================================================== */
import { VX } from './vox.js';
import { PEOPLE } from './people.js';

const S = 0.024, TAU = Math.PI * 2, H = VX.hash3, glow = VX.glow;
const ch = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = v => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const mix = (a, b, t) => { const A = ch(a), B = ch(b); return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
const noise = (c, x, y, z, k = 0.16) => (H(x, y, z) < k ? shade(c, 0.92) : c);

const WOOD = 0x7a5032, WOOD_D = 0x553620, WOOD_L = 0xa8743e, LEATHER = 0x6a4228, LEATHER_D = 0x4a2e1c, BRASS = 0xc8a24a, GOLD = 0xe0b440;
const IRON = 0x585c66, STEEL = 0xa4aab4, STEEL_L = 0xd2d8e0, STEEL_D = 0x70767f, BRONZE = 0xb07a3a, BRONZE_L = 0xe0aa5c, BRONZE_D = 0x7a4e22;

const carve = (g, test) => { const gone = []; g.each((x, y, z, v) => { if (test(x, y, z, v)) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); };
const outer = (g, x, y, z) => g.get(x + 1, y, z) < 0 || g.get(x - 1, y, z) < 0 || g.get(x, y, z + 1) < 0 || g.get(x, y, z - 1) < 0 || g.get(x, y + 1, z) < 0;
function skinCoat(g, skins, fn) { const up = []; g.each((x, y, z, v) => { if (skins.has(v)) return; if (outer(g, x, y, z)) up.push([x, y, z, v]); }); for (const [x, y, z, v] of up) { const c = fn(x, y, z, v); if (c != null) g.set(x, y, z, c); } }

/* ------------------------------------------------------------------ armour -- */
// Overlord's plate (folk.js): a ridged cuirass, tassets, layered pauldrons, couters, vambraces, greaves
function plateArmour(M, r, base, trim) {
  const P = M.parts, skins = new Set([r.skin, r.skin2]);
  const lo = shade(base, 0.72), hi = tint(base, 0.28), mid = shade(base, 0.88);
  skinCoat(P.torso.grid, skins, (x, y, z) => {
    if (y >= r.topRow) return mid;
    if (z > 0 && Math.abs(x) === 0) return hi;
    if (y < r.Wt + 5 && (y - r.Wt) % 2 === 1) return lo;
    return z > 1 && H(x, y, z) < 0.1 ? hi : base;
  });
  const tor = P.torso.grid;
  for (let a = 0; a < 20; a++) { const t = a / 20 * TAU; tor.set(Math.round(Math.sin(t) * 3.2), r.topRow + 1, Math.round(Math.cos(t) * 2.8), mid); }
  const hips = P.hips.grid;
  for (let y = Math.round(r.Hp - 5); y <= r.Wt - 1; y++) for (let x = -Math.round(r.b.hipW) - 1; x <= Math.round(r.b.hipW) + 1; x++) {
    const zf = r.frontOf(hips, x, y); if (zf == null) continue;
    if (Math.abs(x) <= 1 && y < r.Wt - 2) continue;
    hips.set(x, y, zf + 1, (r.Wt - 1 - y) % 3 === 2 ? lo : base);
  }
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    const ua = P['uArm' + n].grid;
    for (let k = 0; k < 3; k++) ua.ell(ax + s * 0.4, r.Sh - 0.4 - k * 1.6, 0, r.b.upR + 2.1 - k * 0.35, 1.3, r.b.upR + 2.0 - k * 0.3, (x, y, z) => (y < r.Sh - 3.6 - k * 1.6 ? -1 : k === 0 ? (trim && H(x, y, z) < 0.25 ? trim : hi) : k === 1 ? base : lo));
    ua.disc(ax, 0, r.b.upR + 0.4, r.E + 1, r.Sh - 4, (x, y) => ((y & 3) === 0 ? lo : base));
    const fa = P['fArm' + n].grid;
    fa.ell(ax, r.E - 0.5, 0.6, r.b.foR + 1.1, 1.4, r.b.foR + 1.1, hi);
    fa.disc(ax, 0, r.b.foR + 0.5, r.Wr + 0.5, r.E - 2, (x, y) => (y === Math.round(r.Wr + 0.5) ? lo : base));
    const sh = P['shin' + n].grid, cx = s * r.b.legX;
    sh.disc(cx, 0, r.b.caR + 0.6, 3, r.K - 1.5, (x, y, z) => (z > 0 && Math.abs(x - cx) === 0 ? hi : (y === 3 ? lo : base)));
    sh.ell(cx, r.K - 0.5, 0.8, r.b.knR + 1.2, 1.6, r.b.knR + 1, hi);
    P['thigh' + n].grid.disc(cx, 0, r.b.thR + 0.4, r.K + 1, r.Hp - 3, (x, y) => ((y & 3) === 1 ? lo : base));
  }
}
function leatherBits(M, r, base) {
  const P = M.parts, lo = shade(base, 0.78), hi = tint(base, 0.15);
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    P['uArm' + n].grid.ell(ax + s * 0.3, r.Sh - 1, 0, r.b.upR + 1.2, 1.6, r.b.upR + 1.1, (x, y, z) => (y < r.Sh - 2.5 ? -1 : H(x, y, z) < 0.2 ? lo : hi));
    P['fArm' + n].grid.disc(ax, 0, r.b.foR + 0.45, r.Wr + 0.5, r.Wr + 5, (x, y) => (y === Math.round(r.Wr + 0.5) || y === Math.round(r.Wr + 5) ? lo : base));
  }
}
function belt(M, r, col, buckle) {
  const hips = M.parts.hips.grid, y = r.Wt - 1;
  hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (z > 1 && Math.abs(x) <= 1 ? buckle : col));
}
// a fur mantle over the shoulders (Overlord's hide armour)
function furMantle(M, r, base) {
  const fur = tint(base, 0.25), furD = shade(base, 0.8), tor = M.parts.torso.grid;
  tor.ell(0, r.topRow, -0.5, r.chestX + 2.2, 2.4, r.b.dC + 2.4, (x, y, z) => (y < r.topRow - 1.4 ? -1 : H(x, y, z) < 0.45 ? furD : fur));
  carve(tor, (x, y, z, v) => (v === fur || v === furD) && y >= r.topRow - 1 && Math.abs(x) <= 2 && z >= 1 && Math.hypot(x, z) < 3.2);
  for (const n of ['L', 'R']) { const s = n === 'L' ? 1 : -1; M.parts['uArm' + n].grid.ell(s * (r.armX + 0.5), r.Sh, 0, r.b.upR + 1.6, 1.8, r.b.upR + 1.5, (x, y, z) => (y < r.Sh - 1 ? -1 : H(x, y, z) < 0.5 ? furD : fur)); }
}
// a samurai's armour: a lacquered do laced in rows, sode on the shoulders, kusazuri over the hips, kote on the forearms
function samuraiArmour(M, r, lac, lace) {
  const P = M.parts, skins = new Set([r.skin, r.skin2]), lacD = shade(lac, 0.7), lacL = tint(lac, 0.2);
  skinCoat(P.torso.grid, skins, (x, y, z) => {
    if (y > r.topRow - 3) return null;                                          // the kimono collar stays
    const row = (y - r.Wt) % 3;
    if (row === 0) return ((x + z) & 1) ? lace : shade(lace, 0.8);               // the lacing between the lames
    return z > 1 && H(x, y, z) < 0.12 ? lacL : lac;
  });
  // the collar: a white under-kimono crossing left over right
  const tor = P.torso.grid;
  for (let y = r.topRow - 6; y <= r.topRow; y++) { const k = y - (r.topRow - 6); for (const s of [1, -1]) { const x = s * Math.max(0, 3 - Math.floor(k * 0.5)), z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z, 0xf2ece0); } }
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid;
    for (let y = Math.round(r.Sh) + 1; y >= Math.round(r.Sh) - 9; y--) {       // the sode, flaring out as it falls
      const k = Math.round(r.Sh) + 1 - y, xo = ax + s * (r.b.upR + 1 + Math.floor(k / 4));
      for (let z = -3; z <= 3; z++) ua.set(xo, y, z, k % 3 === 2 ? (((z + y) & 1) ? lace : shade(lace, 0.8)) : (Math.abs(z) === 3 ? lacD : lac));
    }
    const fa = P['fArm' + n].grid;
    fa.paint((x, y, z) => y > r.Wr + 0.5 && y < r.E - 1 && outer(fa, x, y, z) && (x * s) > Math.abs(ax) - 0.5, (x, y, z) => ((y + z) % 3 === 0 ? GOLD : 0x2a2630));
  }
  // kusazuri: four laced panels hanging from the waist, gaps between them
  const hips = P.hips.grid, top = r.Wt - 1, bot = Math.round(r.Hp - 8);
  for (let y = bot; y <= top; y++) {
    const t = (top - y) / (top - bot), rx = r.b.hipW + 1.4 + t * 1.6, rz = r.b.dW + 1.4 + t * 1.4;
    for (let a = 0; a < 64; a++) {
      const th = a / 64 * TAU, k = Math.floor(((th + TAU / 16) % TAU) / (TAU / 4));
      const mid = k * TAU / 4, d = Math.abs(((th - mid + Math.PI * 3) % TAU) - Math.PI);
      if (d > 0.62) continue;                                                     // the gaps
      const x = Math.round(Math.sin(th) * rx), z = Math.round(Math.cos(th) * rz);
      const row = (top - y) % 3;
      hips.set(x, y, z, y === bot ? lacD : row === 2 ? (((x + y) & 1) ? lace : shade(lace, 0.8)) : lac);
    }
  }
}
// a surcoat front and back to mid-thigh, its edges trimmed, an emblem on the chest
function surcoat(M, r, col, trim, emblem, ecol) {
  const tor = M.parts.torso.grid, hips = M.parts.hips.grid, tw = r.chestX - 1, bot = Math.round(r.Hp - 8);
  for (let y = bot; y <= r.topRow - 1; y++) for (let x = -tw; x <= tw; x++) {
    const g = y >= r.Wt ? tor : hips, edge = Math.abs(x) === tw || y === bot;
    if (y < r.Wt && Math.abs(x) <= 0 && y < r.Wt - 3) continue;                  // the split for riding
    let zf = r.frontOf(g, x, y), zb = r.backOf(g, x, y);
    if (zf == null) { zf = r.b.dW + 2; zb = -(r.b.dW + 2); }
    const c = edge ? trim : noise(col, x, y, 0, 0.1);
    g.set(x, y, zf + 1, c); g.set(x, y, zb - 1, c);
  }
  const cy = r.Wt + Math.round((r.topRow - r.Wt) * 0.5), put = (x, y, c) => { const z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z, c); };
  if (emblem === 'cross') { for (let y = cy - 5; y <= cy + 4; y++) put(0, y, ecol); for (let x = -3; x <= 3; x++) put(x, cy + 1, ecol); for (const x of [-1, 1]) for (let y = cy - 1; y <= cy + 3; y++) if (y !== cy + 1) put(x, y, x === -1 ? ecol : shade(ecol, 0.85)); }
  if (emblem === 'sun') { for (let a = 0; a < 16; a++) { const t = a / 16 * TAU, L = a & 1 ? 3 : 4.5; for (let d = 1; d <= L; d++) put(Math.round(Math.sin(t) * d), cy + Math.round(Math.cos(t) * d), a & 1 ? shade(ecol, 0.85) : ecol); } put(0, cy, tint(ecol, 0.5)); }
}
// a long cape from the shoulders, its own part so it can swing
function cape(M, r, col, trim, toY) {
  const tor = M.parts.torso.grid, zb = (r.backOf(tor, 0, r.topRow - 1) || -3) - 0.5;
  const cp = M.part('cape', 'torso', [0, r.topRow, zb]);
  const bot = Math.round(toY), z0 = (r.backOf(tor, 0, r.topRow - 3) || -3) - 1;
  for (let y = bot; y <= r.topRow; y++) {
    const t = (r.topRow - y) / (r.topRow - bot), hw = Math.round(r.chestX + 0.6 + t * 3.2);
    for (let x = -hw; x <= hw; x++) {
      const fold = Math.cos(x * 1.05 + t * 0.6), z = Math.round(z0 - 0.4 - t * 2.4 - fold * 0.5 * t);
      const c = y === bot || (Math.abs(x) === hw && t > 0.06) ? trim : fold < -0.4 ? shade(col, 0.82) : noise(col, x, y, z, 0.12);
      cp.set(x, y, z, c); if (t < 0.1) cp.set(x, y, z + 1, col);
    }
  }
  for (const s of [1, -1]) for (let z = z0; z <= 1; z++) for (let x = r.chestX - 2; x <= r.chestX; x++) tor.set(s * x, r.topRow + 1, z, col);
  return cp;
}

/* --------------------------------------------------------------------- heads -- */
// take the hair off where a helm or hood will sit (a beard stays)
const unhair = (M, r, keep) => carve(M.parts.head.grid, (x, y, z) => !r.inSkull(x, y, z) && !(keep && keep(x, y, z)));
// a shell fitted to the box of the skull (as people.js fits hair): rows from `from`, `th` thick, an opening, painted by col
function helm(M, r, from, th, open, col) {
  const hd = M.parts.head.grid, { B, W, Z0, FZ, HR } = r, ext = [];
  for (let rr = 0; rr < HR; rr++) { let w = 0, z0 = 99, z1 = -99; for (let x = 0; x <= W + 1; x++) for (let z = Z0 - 1; z <= FZ + 1; z++) if (r.inSkull(x, B + rr, z)) { w = Math.max(w, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } ext.push([w, z0, z1]); }
  for (let y = B + from; y <= B + HR + 3; y++) {
    const rr = y - B, e = ext[Math.max(0, Math.min(HR - 1, rr))], qy = Math.max(0, rr - (HR - 1));
    for (let x = -W - 4; x <= W + 4; x++) for (let z = Z0 - 4; z <= FZ + 4; z++) {
      if (r.inSkull(x, y, z)) continue;
      const qx = Math.max(0, Math.abs(x) - e[0]), qz = Math.max(0, z - e[2], e[1] - z), d = Math.hypot(qx, qy, qz);
      if (d > th) continue;
      if (qx >= th - 0.01 && qz >= th - 0.01) continue;
      if (qy >= th - 0.01 && (qx >= 1 || qz >= 1)) continue;
      if (open && open(x, rr, z)) continue;
      hd.set(x, y, z, col(x, y, z, d));
    }
  }
}
function knightHelm(M, r, steel, plume) {
  const { B, W, FZ, HR } = r, hd = M.parts.head.grid, hi = tint(steel, 0.35), lo = shade(steel, 0.7);
  unhair(M, r, (x, y, z) => y < r.B + 5 && z >= 0);
  helm(M, r, 1, 1.5, (x, rr, z) => z > FZ - 1 && Math.abs(x) <= W - 1 && rr >= 1 && rr <= 9, (x, y, z) => (y - B === 1 ? lo : z > 0 && H(x, y, z) < 0.2 ? hi : steel));
  for (let rr = 5; rr <= 10; rr++) hd.set(0, B + rr, FZ + 1, hi);                // the nasal
  for (let x = -W - 1; x <= W + 1; x++) hd.set(x, B + 10, FZ + 1, lo);                       // the brow band
  // a mail aventail over the neck and shoulders
  const tor = M.parts.torso.grid;
  for (let y = r.topRow - 2; y <= r.topRow + 2; y++) { const k = (r.topRow + 2 - y), rx = 4.4 + k * 0.7, rz = 3.6 + k * 0.6; for (let a = 0; a < 48; a++) { const t = a / 48 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz) - 0.5; tor.set(x, y, z, ((x + y + z) & 1) ? STEEL : STEEL_D); } }
  if (plume) for (let i = 0; i < 14; i++) { const z = 2 - i, y = B + HR + 3 - Math.max(0, i - 6) * 0.9 + Math.sin(i * 0.8) * 0.4; hd.ell(0, y, z, 0.9, 1.1, 0.8, i % 3 ? plume : shade(plume, 0.8)); }
}
function vikingHelm(M, r, steel, band) {
  const { B, W, HR, FZ } = r, hd = M.parts.head.grid;
  carve(hd, (x, y, z) => !r.inSkull(x, y, z) && y >= B + HR - 4);
  helm(M, r, HR - 4, 1.5, null, (x, y, z) => (y - B <= HR - 4 ? band : x === 0 || z === Math.round((r.Z0 + FZ) / 2) ? band : H(x, y, z) < 0.2 ? tint(steel, 0.3) : steel));
  for (let rr = 6; rr <= HR - 3; rr++) hd.set(0, B + rr, FZ + 1, tint(steel, 0.3));
  for (const s of [1, -1]) for (let rr = 8; rr <= 10; rr++) hd.set(s * 3, B + rr, FZ + 1, rr === 8 ? -1 : band);   // brow guards
  for (const s of [1, -1]) { hd.set(s * 2, B + 10, FZ + 1, band); hd.set(s * 4, B + 10, FZ + 1, band); hd.set(s * 1, B + 10, FZ + 1, band); hd.set(s * 5, B + 10, FZ + 1, band); }
}
// a hood with a pointed back, falling to a short mantle over the shoulders
function hood(M, r, col, lining) {
  const { B, W, HR, FZ, Z0 } = r, hd = M.parts.head.grid, dk = shade(col, 0.78);
  unhair(M, r, (x, y, z) => z >= FZ - 1 && y >= B + HR - 4);                     // the fringe peeps out
  helm(M, r, -1, 2.4, (x, rr, z) => z > FZ - 1 && Math.abs(x) <= W && rr <= HR - 2, (x, y, z, d) => (z >= FZ - 1 && d < 1.2 ? lining : H(x, y, z) < 0.3 ? dk : col));
  for (let i = 0; i < 9; i++) hd.ell(0, B + HR + 1 - i * 1.3, Z0 - 3 - i * 0.9, 2.2 - i * 0.2, 1.4, 1.4, i & 1 ? dk : col);   // the point behind
  const tor = M.parts.torso.grid;
  for (let y = r.topRow - 5; y <= r.topRow + 2; y++) { const k = r.topRow + 2 - y, rx = r.chestX + 0.8 + k * 0.45, rz = r.b.dC + 1.2 + k * 0.3; for (let a = 0; a < 64; a++) { const t = a / 64 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz) - 0.5; if (z > 0 && Math.abs(x) <= 2 && y > r.topRow - 1) continue; tor.set(x, y, z, y === r.topRow - 5 ? dk : noise(col, x, y, z, 0.2)); } }
}
// a shinobi's head-wrap: everything covered but a band over the eyes
function shinobiWrap(M, r, col, mask) {
  const { B, W, HR, FZ } = r, hd = M.parts.head.grid;
  unhair(M, r);
  helm(M, r, -2, 1.5, (x, rr, z) => z > FZ - 1 && Math.abs(x) <= W - 1 && rr >= 5 && rr <= 9, (x, y, z) => (z > FZ && y - B <= 4 ? (y - B === 4 ? shade(mask, 0.8) : noise(mask, x, y, z, 0.2)) : H(x, y, z) < 0.18 ? shade(col, 0.85) : col));
  // the knot's tails behind
  const k = M.part('tails', 'head', [0, B + 9, r.Z0 - 2]);
  for (const s of [1, -1]) k.line(s, B + 9, r.Z0 - 2, s * 3, B + 2, r.Z0 - 9, col, 0.6);
}
function corinthian(M, r, bronze, crest) {
  const { B, W, HR, FZ, Z0 } = r, hd = M.parts.head.grid, hi = tint(bronze, 0.3), lo = shade(bronze, 0.7);
  unhair(M, r);
  // a closed bowl: a T-shaped opening, the eyes and a slot down to the chin
  helm(M, r, -2, 1.5, (x, rr, z) => z > FZ - 1 && ((Math.abs(x) <= W - 1 && rr >= 5 && rr <= 8) || (Math.abs(x) <= 1 && rr >= -2 && rr <= 8)), (x, y, z) => (z > 1 && H(x, y, z) < 0.18 ? hi : y - B < 0 ? lo : bronze));
  for (let rr = 4; rr <= 9; rr++) hd.set(0, B + rr, FZ + 2, hi);
  for (let x = -W - 1; x <= W + 1; x++) hd.set(x, B + 9, FZ + 1, hi);
  // the crest, front to back over the crown
  const cr = M.part('crest', 'head', [0, B + HR + 2, 0]);
  for (let z = FZ + 1; z >= Z0 - 9; z--) { const t = (FZ + 1 - z) / (FZ - Z0 + 10), h = Math.round(3 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 6) - (t > 0.8 ? Math.round((t - 0.8) * 30) : 0); for (let y = 0; y <= h; y++) for (let x = -1; x <= 1; x++) cr.set(x, B + HR + 1 + y - Math.round(Math.max(0, t - 0.7) * 12), z, y === h ? tint(crest, 0.2) : x === 0 ? ((z & 1) ? crest : shade(crest, 0.86)) : shade(crest, 0.8)); }
  for (let z = FZ; z >= Z0 - 2; z -= 1) hd.set(0, B + HR + 1, z, lo);
}
function headband(M, r, col, tail) {
  const { B, HR } = r, hd = M.parts.head.grid, y = B + HR - 3;
  hd.paint((x, yy, z) => (yy === y || yy === y - 1) && !r.inSkull(x, yy, z) && outer(hd, x, yy, z), (x, yy) => (yy === y ? col : shade(col, 0.85)));
  // the band over the brow (where the fringe was)
  for (let x = -r.W; x <= r.W; x++) for (const yy of [y, y - 1]) { const z = r.frontOf(hd, x, yy); if (z != null) hd.set(x, yy, z, yy === y ? col : shade(col, 0.85)); }
  if (tail) { const t = M.part('bandTail', 'head', [0, y, r.Z0 - 2]); t.line(0, y, r.Z0 - 2, -2, y - 8, r.Z0 - 7, col, 0.5); t.line(0, y, r.Z0 - 2, 2, y - 6, r.Z0 - 8, tint(col, 0.15), 0.5); }
}
function beads(M, r, col, big) {
  const tor = M.parts.torso.grid;
  for (let a = 0; a < 26; a++) { const t = a / 26 * TAU, x = Math.sin(t) * (r.chestX - 0.8), z = Math.cos(t) * (r.b.dC + 0.9), y = r.topRow - 1 - Math.max(0, Math.cos(t)) * 7; tor.ell(x, y, z, 0.7, 0.7, 0.7, a === 0 ? big : (a & 1 ? col : shade(col, 0.8))); }
  tor.ell(0, r.topRow - 9, r.b.dC + 1.6, 1.3, 1.3, 1.0, big);
}

/* ------------------------------------------------------------------- weapons -- */
// a weapon is a part of its own on the hand, pivoting at the grip; drawn with its handle along +z
// (forward when the arm hangs: raise the arm and it points up), blades with their edge down (-y)
function grip(M, r, n) {
  const s = n === 'L' ? 1 : -1, ax = s * r.armX, w = Math.round(r.Wr - 0.5), gy = w - 1;
  return { s, ax, gy, w };
}
function weapon(M, r, n, kind) {
  const { s, ax, gy } = grip(M, r, n);
  const g = M.part('wpn' + n, 'hand' + n, [ax, gy, 0.5]);
  const along = (z0, z1, c, dy = 0, dx = 0) => { for (let z = z0; z <= z1; z++) g.set(ax + dx, gy + dy, z, typeof c === 'function' ? c(z) : c); };
  switch (kind) {
    case 'katana': {
      along(-7, 2, z => (z & 1) ? 0x1c1a22 : 0xece6da); g.set(ax, gy, -8, GOLD);
      for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; g.set(ax + Math.round(Math.sin(t) * 2.2), gy + Math.round(Math.cos(t) * 2.2), 3, 0x2a2420); }
      g.box(ax - 1, gy - 1, 3, ax + 1, gy + 1, 3, GOLD); g.set(ax, gy, 4, GOLD);
      for (let z = 5; z <= 44; z++) { const t = (z - 5) / 39, cy = Math.round(t * t * 3.2), tip = z > 41; g.set(ax, gy + cy, z, STEEL_L); if (!tip) g.set(ax, gy + cy + 1, z, z === 5 ? GOLD : STEEL); if (!tip) g.set(ax, gy + cy - 1, z, glow(0xf4f8ff)); }
      break;
    }
    case 'longsword': {
      along(-7, 1, z => z === -7 ? GOLD : ((z & 1) ? LEATHER : LEATHER_D)); g.ell(ax, gy, -8, 1.1, 1.1, 1.1, GOLD);
      for (let y = -4; y <= 4; y++) g.set(ax, gy + y, 2, Math.abs(y) === 4 ? GOLD : BRASS);
      for (let z = 3; z <= 42; z++) { const w = z > 38 ? (z > 40 ? 0 : 1) : 1; for (let y = -w; y <= w; y++) g.set(ax, gy + y, z, y === 0 ? (z < 30 ? STEEL : STEEL_L) : y < 0 ? glow(0xeef4ff) : STEEL_L); }
      break;
    }
    case 'axe': {
      along(-6, 20, z => z <= -5 ? IRON : ((z % 6 === 0) ? WOOD_D : WOOD_L));
      for (let k = 0; k <= 8; k++) { const zf = 15 + Math.max(0, k - 2) * 0.55, zb = 18 + Math.max(0, k - 3) * 0.7; for (let z = Math.round(zf - k * 0.25); z <= Math.round(zb); z++) g.set(ax, gy - k, z, k >= 7 ? glow(0xe8eef6) : k >= 5 ? STEEL_L : IRON); }
      g.box(ax - 1, gy - 1, 16, ax + 1, gy + 1, 18, STEEL_D); g.set(ax, gy + 2, 17, STEEL_D);
      for (let z = 4; z <= 8; z++) g.set(ax, gy + 1, z, 0x7a2a22);              // a wrap of red leather
      break;
    }
    case 'tanto': {                                                               // held reverse: the blade down past the little finger
      g.box(ax, gy - 2, 0, ax, gy + 4, 0, y => 0x1c1a22); g.set(ax, gy + 5, 0, 0xc03a3a);
      g.box(ax - 1, gy - 3, -1, ax + 1, gy - 3, 1, GOLD);
      for (let y = 4; y <= 17; y++) { g.set(ax, gy - y, 0, STEEL_L); if (y < 16) g.set(ax, gy - y, 1, glow(0xf0f4ff)); }
      break;
    }
    case 'staff': {                                                               // upright: shaft along y, a crystal in a cage of roots
      for (let y = -27; y <= 30; y++) g.set(ax, gy + y, 0, (y % 9 === 0) ? WOOD_D : (H(0, y, 3) < 0.3 ? 0x5a3c24 : 0x6e4a2c));
      for (let a = 0; a < 3; a++) for (let k = 0; k <= 8; k++) { const t = a / 3 * TAU + k * 0.5, rr = 1 + Math.sin(k / 8 * Math.PI) * 3; g.set(ax + Math.round(Math.sin(t) * rr), gy + 30 + k, Math.round(Math.cos(t) * rr), WOOD_D); }
      g.ell(ax, gy + 35, 0, 2, 2.6, 2, (x, y, z) => glow(y > gy + 35 ? 0xd8b4ff : 0x9a5cf0));
      break;
    }
    case 'khakkhara': khakkhara(g, ax, gy, 0); break;                            // Exodus: upright, a ringed loop at the top
    case 'hammer': {
      along(-6, 20, z => z <= -5 ? GOLD : (z <= 1 ? (z & 1 ? LEATHER : LEATHER_D) : (z % 7 === 0 ? GOLD : 0xece4d4)));
      g.box(ax - 2, gy - 4, 17, ax + 2, gy + 3, 22, (x, y, z) => (y === gy - 4 ? STEEL_L : (z === 17 || z === 22) ? GOLD : STEEL));
      for (let y = 4; y <= 8; y++) g.set(ax, gy + y, 19 + (y > 6 ? 1 : 0), y > 7 ? GOLD : STEEL_L);
      g.set(ax, gy, 23, glow(0xfff0b0)); g.set(ax + 1, gy - 1, 23, glow(0xfff0b0)); g.set(ax - 1, gy - 1, 23, glow(0xfff0b0));
      break;
    }
    case 'spear': {
      along(-22, 40, z => (z === -22 ? BRONZE_D : (z % 13 === 0 ? 0x3a2414 : (H(z, 1, 1) < 0.3 ? WOOD : WOOD_L))));
      for (let z = -26; z <= -23; z++) g.set(ax, gy, z, BRONZE);
      const BL = [1, 2, 2, 2, 2, 1, 1, 1, 0, 0];
      for (let k = 0; k < BL.length; k++) for (let y = -BL[k]; y <= BL[k]; y++) g.set(ax, gy + y, 41 + k, y === 0 ? BRONZE_D : BRONZE_L);
      g.set(ax, gy, 51, BRONZE_L);
      break;
    }
    case 'rapier': {
      along(-5, 1, z => (z & 1) ? 0x2a2a30 : GOLD); g.ell(ax, gy, -6, 1, 1, 1, GOLD);
      for (let a = 0; a < 20; a++) { const t = a / 20 * Math.PI; g.set(ax + s * Math.round(Math.sin(t) * 3), gy - Math.round(Math.sin(t) * 1), Math.round(-Math.cos(t) * 4) + 1, GOLD); }   // the swept guard
      for (let y = -3; y <= 3; y++) g.set(ax, gy + y, 2, GOLD);
      for (let z = 3; z <= 44; z++) g.set(ax, gy, z, z > 30 ? STEEL_L : STEEL);
      break;
    }
    case 'pistol': {
      for (let z = 0; z <= 11; z++) { g.set(ax, gy + 2, z, z > 9 ? 0x2a2a2e : 0x4a4a52); if (z < 6) g.set(ax, gy + 1, z, z === 0 ? GOLD : WOOD); }
      g.box(ax, gy - 3, -2, ax, gy, 0, WOOD); g.set(ax, gy - 3, -2, GOLD); g.set(ax, gy + 3, 1, STEEL_D); g.set(ax, gy + 3, 2, STEEL_D);
      break;
    }
    case 'bow': {                                                                 // limbs along z (raise the arm and it stands up), the string toward +y (the archer)
      const L = 30;
      for (let z = -L; z <= L; z++) { const t = Math.abs(z) / L, y = Math.round(t * t * 6); g.set(ax, gy + y, z, Math.abs(z) < 3 ? LEATHER : (t > 0.92 ? WOOD_D : WOOD)); if (t < 0.6) g.set(ax, gy + y - 1, z, WOOD_D); }
      for (let z = -L + 1; z <= L - 1; z++) g.set(ax, gy + 6, z, 0xeee6cc);
      break;
    }
  }
  return g;
}
// shields ride on the forearm, faced forward when the arm hangs
function shield(M, r, kind, a, b2) {
  const s = 1, ax = r.armX, cy = Math.round(r.Wr + 4), z0 = 4;
  const g = M.part('shield', 'fArmL', [ax, cy, 2]);
  if (kind === 'heater') {
    for (let y = -12; y <= 9; y++) {
      const t = y < -1 ? (-1 - y) / 11 : 0, hw = Math.round(8 * Math.sqrt(1 - t * t * 0.96));
      for (let x = -hw; x <= hw; x++) {
        const edge = Math.abs(x) >= hw - 0 || y === 9 || (y === -12);
        let c = edge ? STEEL_L : a;
        const v = Math.abs(x) * 1.1 + (y + 2) * 0.9;                             // a gold chevron
        if (!edge && Math.abs(v - 6) < 1.1 && y < 6) c = GOLD;
        if (!edge && x === 0 && y > 4) c = b2;
        g.set(ax + x, cy + y, z0 + (Math.abs(x) > hw - 3 ? 0 : 1), c);
        g.set(ax + x, cy + y, z0 - 1, shade(a, 0.5));
      }
    }
  } else {                                                                        // round: planks (or bronze), a rim, a boss
    const R = kind === 'aspis' ? 11 : 10;
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
      const d = Math.hypot(x, y); if (d > R + 0.4) continue;
      let c;
      if (kind === 'aspis') c = d > R - 1.4 ? BRONZE_L : d < 2.4 ? BRONZE_L : (H(x, y, 4) < 0.15 ? BRONZE_D : BRONZE);
      else c = d > R - 1 ? IRON : d < 2.4 ? STEEL : (((x + 30) >> 2) & 1 ? a : b2);
      if (kind === 'aspis' && d < R - 2 && d > 3 && Math.abs(Math.atan2(y, x) - 1.2) < 0.12 && d > 5) c = 0x8a2a2a;
      g.set(ax + x, cy + y, z0 + (d < 2.4 ? 2 : d < R - 1 ? 1 : 0), c);
      g.set(ax + x, cy + y, z0 - 1, kind === 'aspis' ? BRONZE_D : WOOD_D);
    }
    if (kind === 'aspis') for (let a2 = 0; a2 < 3; a2++) { const t = a2 / 3 * TAU + 0.3; for (let d = 4; d < R - 2; d++) g.set(ax + Math.round(Math.cos(t) * d), cy + Math.round(Math.sin(t) * d), z0 + 2, 0x8a2a2a); }
  }
  return g;
}
function scabbard(M, r, col) {
  const hips = M.parts.hips.grid, x = Math.round(r.b.hipW + 1.5), y0 = r.Wt - 2;
  hips.line(x, y0, 5, x + 1, y0 - 9, -18, col, 0.5);
  hips.line(x, y0, 5, x, y0 + 1, 7, 0x1c1a22, 0.5);
  hips.set(x, y0 - 1, 3, GOLD);
}
function quiver(M, r) {
  const tor = M.parts.torso.grid, zb = (r.backOf(tor, 0, r.Wt + 6) || -3) - 2;
  tor.line(-4, r.Wt + 2, zb, 3, r.topRow + 4, zb - 1, LEATHER, 1.6);
  tor.line(-4, r.Wt + 2, zb, 3, r.topRow + 4, zb - 1, LEATHER_D, 0.5);
  for (let i = 0; i < 5; i++) { const x = 2 + (i % 3), z = zb - 1 + (i >> 1) * 0.6, y = r.topRow + 5 + (i & 1); tor.line(x - 1, y - 3, z, x + 1, y + 2, z - 0.5, 0x9a2a2a, 0.4); tor.set(x + 1, y + 2, z, 0xf0ead8); }
  // the strap across the chest
  tor.paint((x, y, z) => { const k = (y - r.Wt) / (r.topRow - r.Wt), sx = 4 - k * 8; return y >= r.Wt && y <= r.topRow && Math.abs(x - sx) <= 0.8 && z >= 1 && outer(tor, x, y, z); }, LEATHER_D);
}
function scarf(M, r, col) {
  const tor = M.parts.torso.grid;
  for (let y = r.topRow - 1; y <= r.topRow + 1; y++) for (let a = 0; a < 40; a++) { const t = a / 40 * TAU, x = Math.round(Math.sin(t) * 4.2), z = Math.round(Math.cos(t) * 3.6) - 0.5; tor.set(x, y, z, noise(col, x, y, z, 0.25)); }
  const sc = M.part('scarf', 'torso', [0, r.topRow, -3]);
  for (let i = 0; i < 22; i++) { const z = -3 - i, y = r.topRow - i * 0.35 + Math.sin(i * 0.5) * 1.1; for (let x = -1; x <= 1; x++) sc.set(x + Math.round(Math.sin(i * 0.3)), Math.round(y), z, i > 19 ? shade(col, 0.8) : noise(col, x, i, z, 0.2)); }
}
function wraps(M, r, n, col) {
  const fa = M.parts['fArm' + n].grid, s = n === 'L' ? 1 : -1, ax = s * r.armX;
  fa.paint((x, y, z) => y > r.Wr && y < r.E - 1 && outer(fa, x, y, z), (x, y) => ((y & 1) ? col : shade(col, 0.86)));
  M.parts['shin' + n].grid.paint((x, y, z) => y >= 4 && y < r.K - 3 && outer(M.parts['shin' + n].grid, x, y, z), (x, y) => ((y & 1) ? col : shade(col, 0.86)));
}

/* ------------------------------------------------------------ the grappler -- */
// a giant in an olive uniform: a closed gunmetal helmet with an amber slit visor, shoulder plates over a
// thick neck, brown straps and buckles, armoured knees, black boots, and a pair of huge burnt-orange
// mechanical gauntlets (rings, rivets, pistons, vents, a glowing core) with fists of steel plate
const OLIVE_D = 0x353d26, GUN = 0x4e535c, GUN_L = 0x7a808a, GUN_D = 0x2e3238, RUST = 0xb85a26, RUST_L = 0xd87a3a, RUST_D = 0x7e3c1a, STRAP = 0x4a2e1c, AMBER = 0xffb43a;
function bulwarkGear(M, r) {
  const P = M.parts, b = r.b, { B, W, FZ, HR } = r, hd = P.head.grid, tor = P.torso.grid;
  // the helmet
  unhair(M, r);
  helm(M, r, -3, 1.6, null, (x, y, z) => (y - B <= -1 ? GUN_D : z > 1 && H(x, y, z) < 0.14 ? GUN_L : GUN));
  for (let x = -W - 1; x <= W + 1; x++) for (let yy = B + 5; yy <= B + 7; yy++) {
    const zf = r.frontOf(hd, x, yy); if (zf == null || zf < FZ - 1) continue;
    const lens = yy === B + 6 && [-4, -3, 0, 3, 4].includes(x);
    hd.set(x, yy, zf, yy === B + 6 ? glow(lens ? AMBER : 0xc8761e) : 0x17181c);
  }
  for (const sx of [1, -1]) { hd.ell(sx * (W + 2), B + 7, 0, 1.2, 1.6, 1.6, GUN_D); hd.set(sx * (W + 3), B + 7, 0, GUN_L); }   // the ear joints, bolted
  for (let x = -2; x <= 2; x += 2) for (let yy = B; yy <= B + 2; yy++) { const zf = r.frontOf(hd, x, yy); if (zf != null) hd.set(x, yy, zf, 0x17181c); }   // the jaw guard's vents
  for (let z = FZ - 2; z >= r.Z0 - 1; z -= 2) hd.set(0, B + HR + 2, z, GUN_L);                                                   // a riveted ridge over the crown
  // a thick neck and trapezius, a barrel chest
  for (const sx of [1, -1]) tor.ell(sx * 3.2, r.topRow + 0.5, -0.5, 3.4, 2.4, 3.2, (x, y, z) => noise(OLIVE_D, x, y, z, 0.2));
  tor.ell(0, r.topRow + 1.5, -0.3, 3.4, 2.2, 3.2, GUN_D);                                                           // the collar ring
  // straps: two across the chest, a belt with buckles
  tor.paint((x, y, z) => { const k = (y - r.Wt) / (r.topRow - r.Wt); return y >= r.Wt && y <= r.topRow && (Math.abs(x - (6 - k * 12)) <= 0.9 || Math.abs(x + (6 - k * 12)) <= 0.9) && z >= 1 && outer(tor, x, y, z); }, STRAP);
  for (const yy of [r.Wt + 1]) for (let x = -10; x <= 10; x++) { const zf = r.frontOf(tor, x, yy); if (zf != null) { tor.set(x, yy, zf, Math.abs(x) <= 1 ? GUN_L : STRAP); tor.set(x, yy + 1, zf, Math.abs(x) <= 1 ? GUN_L : STRAP); } }
  const cz = r.frontOf(tor, 0, r.Wt + 9); if (cz != null) tor.box(-1, r.Wt + 8, cz, 1, r.Wt + 10, cz + 1, GUN_L);               // where the straps cross
  for (const n of ['L', 'R']) {
    const sx = n === 'L' ? 1 : -1, ax = sx * r.armX;
    // shoulder plates
    const ua = P['uArm' + n].grid;
    for (let k = 0; k < 2; k++) ua.ell(ax + sx * 0.6, r.Sh - 0.2 - k * 2, 0, b.upR + 3.0 - k * 0.6, 1.8, b.upR + 2.6 - k * 0.5, (x, y, z) => (y < r.Sh - 3.8 - k * 2 ? -1 : k === 0 ? (H(x, y, z) < 0.1 ? GUN_L : GUN) : GUN_D));
    for (const dz of [-2, 2]) ua.set(ax + sx * (b.upR + 3), r.Sh - 1, dz, GUN_L);
    ua.disc(ax, 0, b.upR + 0.5, r.Sh - 7, r.Sh - 6, STRAP);                                                         // a strap round the arm
    // the gauntlet: forearm to fist, much bigger than the arm
    const fa = P['fArm' + n].grid, R0 = b.foR + 3.4;
    for (let y = Math.round(r.Wr - 1); y <= r.E + 1; y++) {
      const t = (y - r.Wr) / (r.E - r.Wr), rr = R0 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.9 - (t > 0.92 ? 1.2 : 0);
      fa.disc(ax, 0, rr, y, y, (x, yy, z) => {
        if ((yy - Math.round(r.Wr)) % 4 === 0) return GUN_D;                                                     // the plate seams
        const ang = Math.atan2(z, (x - ax) * sx);
        if (Math.abs(ang - 0.4) < 0.25 && yy % 2 === 0) return 0x1e1f22;                                          // vents along the outside
        return H(x, yy, z) < 0.12 ? RUST_D : z > 0 && H(x, yy, z) > 0.9 ? RUST_L : RUST;
      });
    }
    // a ring (with a glowing core) on the outside of each gauntlet, pistons along the top, rivets
    const ry = Math.round((r.Wr + r.E) / 2), ox = ax + sx * (R0 + 1);
    for (let a = 0; a < 24; a++) { const t = a / 24 * TAU; fa.set(ox, ry + Math.round(Math.sin(t) * 3), Math.round(Math.cos(t) * 3), GUN_D); }
    fa.disc(ox, 0, 1.6, ry - 1, ry + 1, glow(AMBER)); fa.set(ox, ry, 0, glow(0xfff0c0));
    for (const dx of [-1.5, 1.5]) fa.line(ax + dx, r.E, -(R0 + 0.7), ax + dx, r.Wr + 1, -(R0 + 0.7), dx > 0 ? GUN_L : GUN_D, 0.6);
    // the fist: steel plates and orange knuckle guards, on the hand so it turns at the wrist
    const hg = P['hand' + n].grid, w = Math.round(r.Wr - 0.5);
    hg.box(ax - 3, w - 6, -3, ax + 3, w, 4, (x, y, z) => (y === w - 6 || z === 4 ? (((x + z) & 1) ? RUST : RUST_L) : Math.abs(x - ax) === 3 ? GUN_D : GUN));
    for (let x = ax - 2; x <= ax + 2; x += 2) hg.set(x, w - 4, 5, GUN_L);
    // armoured knee, black boot cuff
    const sh = P['shin' + n].grid, cx = sx * b.legX;
    sh.ell(cx, r.K - 0.5, 1.2, b.knR + 1.6, 2.2, b.knR + 1.4, (x, y, z) => (z > 1 && H(x, y, z) < 0.2 ? GUN_L : GUN));
  }
}

// Myriad (BLACK_MENAGERIE): a collector's long charcoal mantle lined in moss green, a slate waistcoat with brass
// buttons, a bone ribcage clasp at the chest, specimen tags of bone on the belt, coat tails over the legs
const COAT = 0x1b1a20, COAT_D = 0x121116, LINING = 0x2e4a2c, LINING_D = 0x22381f, WAIST = 0x34343c, BONE = 0xe6dcc6, BONE_D = 0xb8ad96;
function myriadGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt;
  // the waistcoat: a slate panel down the front that widens toward the chest, lapel lines either side, brass buttons
  tor.paint((x, y, z) => y >= Wt && y <= top - 3 && z >= 1 && outer(tor, x, y, z), (x, y, z) => {
    const w = 2 + Math.round((y - Wt) / (top - Wt) * 2.5);
    if (Math.abs(x) < w) return x === 0 && (y - Wt) % 3 === 1 ? BRASS : noise(WAIST, x, y, z, 0.12);
    if (Math.abs(x) === w) return LINING_D;
    return null;
  });
  // the clasp: a little ribcage of bone, a spine and three ribs a side
  const cy = Math.round(Wt + (top - Wt) * 0.62), put = (x, y, c) => { const z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z + 1, c); };
  for (let y = cy - 3; y <= cy + 3; y++) put(0, y, y === cy + 3 ? BONE_D : BONE);
  for (let k = 0; k < 3; k++) for (const s of [1, -1]) for (let i = 1; i <= 3 - (k === 2 ? 1 : 0); i++) put(s * i, cy + 2 - k * 2 - (i === 3 ? 1 : 0), i === 3 ? BONE_D : BONE);
  // the belt and its specimen tags
  belt(M, r, COAT_D, BRASS);
  for (const tx of [-5, -3, 3, 5]) {
    const z = r.frontOf(hips, tx, Wt - 2); if (z == null) continue;
    for (let y = Wt - 4; y <= Wt - 2; y++) hips.set(tx, y, z + 1, y === Wt - 4 ? BONE_D : BONE);
    hips.set(tx, Wt - 1, z + 1, BRASS);
  }
  // a high collar standing up behind the neck, open at the throat
  for (let y = top; y <= top + 3; y++) {
    const k = y - top, rx = r.chestX * 0.62 + 0.4 - k * 0.15, rz = b.dC + 0.4;
    for (let a = 0; a < 56; a++) {
      const t = a / 56 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz - 0.6);
      if (z > -1 && Math.abs(x) <= 2 + k * 0.5) continue;
      tor.set(x, y, z, k === 3 ? LINING : noise(COAT, x, y, z, 0.15));
    }
  }
  // the long mantle, down to the ankles, its edges showing the moss lining
  cape(M, r, COAT, LINING, 6);
  // coat tails over each leg: open at the front, wrapping the outside and the back, the inner facing in moss
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, cx = s * b.legX, th = P['thigh' + n].grid;
    const lo = Math.round(r.K + 1), hi = Math.round(r.Hp + 1);
    for (let y = lo; y <= hi; y++) {
      const t = (hi - y) / (hi - lo), rad = b.thR + 1.4 + t * 0.9;
      for (let a = 0; a <= 40; a++) {
        const ang = (0.35 + a / 40 * 2.7), x = Math.round(cx + s * Math.sin(ang) * rad), z = Math.round(Math.cos(ang) * rad);
        th.set(x, y, z, a === 0 ? LINING : y === lo ? COAT_D : noise(COAT, x, y, z, 0.14));
      }
    }
  }
  // cuffs turned back in moss
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    P['fArm' + n].grid.disc(ax, 0, b.foR + 0.7, r.Wr + 0.5, r.Wr + 2.5, (x, y) => (y === Math.round(r.Wr + 2.5) ? LINING_D : LINING));
  }
}

// Ordeal (WRATHFUL_ASCETIC): bare to the waist, a fur mantle of dark grey-brown, a mane and beard of ash white, ash
// markings on the forearms (that burn crimson at low health), a hide sash with an iron buckle and a rope over it,
// charcoal-indigo trousers torn at the shin, wrapped ankles, bare feet. Round his neck an iron chain strung with seven
// river stones, the middle one the biggest (it comes off and circles him in the ritual). On his back, shown only when
// he has awakened, a broken ring crossed by a falling stroke, burning crimson.
const ASH = 0x8e8a86, ASH_D = 0x6c6864, HIDE = 0x5a4232, HIDE_D = 0x3e2c20, ROPE = 0xa88a5a, ROPE_D = 0x7a6240, TROU = 0x2c2e3c, CHAIN = 0x4a4c52, STONE = 0x6a6660, STONE_D = 0x4c4844, WRAP = 0xc8bca4, EMBER = 0xff3040;
function ordealGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, skin = r.skin, skinD = shade(skin, 0.82), skinL = tint(skin, 0.12);
  // the eyes burn: every coloured eye voxel in every expression turns to a crimson glow
  const eyeSet = new Set([r.eyeC, shade(r.eyeC, 0.5), tint(r.eyeC, 0.4), 0xffffff]);
  for (const k in P.eyes.variants) { const g = P.eyes.variants[k], up = []; g.each((x, y, z, v) => { if (eyeSet.has(v)) up.push([x, y, z, v === 0xffffff ? glow(0xffb0a0) : glow(EMBER)]); }); for (const [x, y, z, c] of up) g.set(x, y, z, c); }
  // the muscle: a line under the pectorals, the centre line, three rows of the abdomen, shadow under the arms
  const chestY = Math.round(Wt + (top - Wt) * 0.62);
  tor.paint((x, y, z) => z >= 1 && outer(tor, x, y, z) && y >= Wt && y < top, (x, y, z) => {
    const ax = Math.abs(x);
    if (y === chestY && ax >= 1 && ax <= r.chestX - 2) return skinD;
    if (y > chestY && ax <= 1 && x === 0) return skinD;
    if (y < chestY - 1 && x === 0) return skinD;
    if (y < chestY - 1 && ax <= 2 && (y - Wt) % 3 === 0) return skinD;
    if (y > chestY && ax >= 2 && ax <= 4 && y < top - 1) return skinL;
    return null;
  });
  // the fur mantle over the shoulders
  furMantle(M, r, 0x4e4640);
  // ash markings on the forearms; a second set, glowing, that the game shows at low health
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, fa = P['fArm' + n].grid, R = b.foR;
    const mk = M.part('marks' + n, 'fArm' + n, [ax, r.E, 0]);
    for (let y = Math.round(r.Wr + 2); y <= r.E - 2; y++) for (const [a0, step] of [[0.3, 0.9], [2.1, 1.1], [4.0, 0.8]]) {
      const t = a0 + (y - r.Wr) * 0.35 * step, x = Math.round(ax + Math.cos(t) * R), z = Math.round(Math.sin(t) * R);
      if (fa.get(x, y, z) >= 0) fa.set(x, y, z, (y & 1) ? ASH : ASH_D);
      mk.set(Math.round(ax + Math.cos(t) * (R + 0.6)), y, Math.round(Math.sin(t) * (R + 0.6)), glow(EMBER));
    }
    // a worn binding at each wrist, frayed
    fa.disc(ax, 0, R + 0.5, r.Wr + 0.5, r.Wr + 2.5, (x, y, z) => (H(x, y, z) < 0.25 ? shade(WRAP, 0.8) : WRAP));
  }
  // the hide sash, two rows deep with an iron buckle, a tail hanging at the left hip; a twisted rope above it
  for (let y = Wt - 3; y <= Wt - 1; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (z > 1 && Math.abs(x) <= 1 ? (yy === Wt - 2 && x === 0 ? STEEL_D : IRON) : H(x, yy, z) < 0.2 ? HIDE_D : HIDE));
  const rz = r.frontOf(hips, 0, Wt - 1);
  for (let a = 0; a < 64; a++) { const t = a / 64 * TAU, x = Math.round(Math.sin(t) * (b.wW + 1.3)), z = Math.round(Math.cos(t) * (b.dW + 1.3)); hips.set(x, Wt, z, (a & 3) < 2 ? ROPE : ROPE_D); }
  const tail = M.part('sashTail', 'hips', [b.hipW, Wt - 2, rz != null ? rz - 2 : 2]);
  for (let i = 0; i < 12; i++) for (let w = 0; w <= 1; w++) tail.set(Math.round(b.hipW + 1 + i * 0.12), Wt - 3 - i, (rz != null ? rz - 2 : 2) + w - Math.round(i * 0.15), i > 9 ? HIDE_D : H(i, w, 0) < 0.2 ? HIDE_D : HIDE);
  // trousers torn at mid-shin, the ankles wrapped, bare feet: the boots are rebuilt as skin
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, cx = s * b.legX, sh = P['shin' + n].grid, bt = Math.round(3 + (r.K - 3) * 0.5) + 1;
    carve(sh, (x, y) => y <= bt);
    for (let y = 3; y <= bt; y++) {
      const t = (y - 3) / (bt - 3), R = b.anR + (b.caR - b.anR) * Math.min(1, t * 1.2);
      sh.disc(cx, 0, R, y, y, (x, yy, z) => {
        const tear = bt - 2 + Math.round((H(x, 7, z) - 0.5) * 3);
        if (yy >= tear) return noise(TROU, x, yy, z, 0.2);
        if (yy <= 6 && yy >= 4) return (yy & 1) ? WRAP : shade(WRAP, 0.86);
        return z < 0 ? skinD : skin;
      });
    }
    sh.disc(cx, 0, b.caR + 0.6, bt - 1, bt - 1, (x, y, z) => (H(x, y, z) < 0.45 ? -1 : shade(TROU, 0.85)));     // the ragged hem
    const ft = P['foot' + n]; if (ft) { const g = ft.grid, up = []; g.each((x, y, z) => up.push([x, y, z])); for (const [x, y, z] of up) g.set(x, y, z, y === 0 ? shade(skin, 0.7) : z >= 5 && y === 1 ? skinD : skin); }
  }
  // the chain of stones: an iron chain hanging from the neck in a loop, seven stones on it, the middle one bigger
  const ch = M.part('chain', 'torso', [0, top, 0]);
  const pts = [];
  for (let a = 0; a <= 80; a++) {
    const t = a / 80 * TAU, front = Math.cos(t) > 0, x = Math.sin(t) * (r.chestX - 0.8);
    const sag = front ? Math.cos(t) * (top - chestY + 2) : 0, y = top + 1 - sag, z = Math.cos(t) * (b.dC + 0.8) + (front ? 1.2 : -0.6);
    const zf = front ? Math.max(z, (r.frontOf(tor, Math.round(x), Math.round(y)) ?? z - 1) + 1) : z;
    pts.push([x, y, zf, t]);
    ch.set(Math.round(x), Math.round(y), Math.round(zf), (a & 1) ? CHAIN : tint(CHAIN, 0.25));
  }
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) * 0.34, [x, y, z] = pts.reduce((m, p) => Math.abs(p[3] - (t + TAU) % TAU) < Math.abs(m[3] - (t + TAU) % TAU) ? p : m, pts[0]);
    const big = i === 3, rad = big ? 2.0 : 1.3;
    ch.ell(x, y - (big ? 1.4 : 0.8), z + 0.6, rad, rad, 0.9, (xx, yy, zz) => (H(xx, yy, zz) < 0.3 ? STONE_D : STONE));
    if (big) ch.set(Math.round(x), Math.round(y - 1.4), Math.round(z + 1.6), STONE_D);
  }
  // the emblem on his back: a broken ring and a stroke falling through it, crimson; hidden until he awakens
  const cy = Math.round(Wt + (top - Wt) * 0.42), zAt = (x, y) => (r.backOf(tor, x, y) ?? -4) - 1, em = M.part('emblem', 'torso', [0, cy, zAt(0, cy)]);
  for (let a = 0; a < 64; a++) {
    const t = a / 64 * TAU; if (t > 0.3 && t < 1.0) continue;                                   // the break in the ring, up and to one side
    for (const rr of [4.4, 5.2]) { const x = Math.round(Math.sin(t) * rr), y = Math.round(cy + Math.cos(t) * rr); em.set(x, y, zAt(x, y), glow(rr > 5 ? 0xb01828 : EMBER)); }
  }
  for (let y = cy - 8; y <= cy + 7; y++) { const x = Math.round((cy + 7 - y) * 0.2 - 1.5); for (const dx of [0, 1]) em.set(x + dx, y, zAt(x + dx, y) - 0.5, glow(y <= cy - 7 ? 0xffd0c0 : dx ? 0xb01828 : 0xff6050)); }
}

// Caprice (AZURE_HERETIC): a stage magician who plays the villain and enjoys it. An ivory tailcoat lined in crimson over
// a black waistcoat with gold buttons, a white shirt and a crimson cravat; long tails at the back to the knee, split
// at the seam; grey trousers, black pointed shoes, white gloves with a gold cuff. A gold monocle over the right eye. A
// conductor's baton in the right hand (black, an ivory grip, a gold tip) and a gold pocket watch on a chain at the
// waistcoat. Behind the head floats a broken nimbus: two gold arcs that never close.
const IVORY = 0xece4d2, IVORY_D = 0xcfc5ae, CRIMSON = 0xa8182c, CRIMSON_D = 0x7a1020, WAISTC = 0x1c1a22, SHIRTW = 0xf6f2ea, CAP_GOLD = 0xe8be4a;
function capriceGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt;
  // the front: shirt, cravat and waistcoat in a narrowing V, the coat's lapels lined in crimson, the coat round the rest
  tor.paint((x, y, z) => z >= 1 && outer(tor, x, y, z) && y >= Wt && y <= top, (x, y, z) => {
    const ax = Math.abs(x), k = (y - Wt) / Math.max(1, top - Wt), vw = 1.6 + k * 2.6;
    if (ax <= 1 && y >= top - 3) return y === top - 3 ? CRIMSON_D : CRIMSON;                  // the cravat, knotted at the throat
    if (ax === 0 && y >= top - 6) return CRIMSON;                                            // its tail
    if (ax <= 1 && y > Wt + 1) return SHIRTW;
    if (ax <= vw) return x === 2 && (y - Wt) % 3 === 1 ? CAP_GOLD : noise(WAISTC, x, y, z, 0.1);
    if (ax <= vw + 1) return CRIMSON;                                                        // the lapel's lining
    return noise(IVORY, x, y, z, 0.1);
  });
  tor.paint((x, y, z) => z < 1 && outer(tor, x, y, z) && y >= Wt, (x, y, z) => (x === 0 && z < 0 ? IVORY_D : noise(IVORY, x, y, z, 0.1)));
  // the coat's waist and the trousers' band: ivory at the sides and back, the waistcoat's point at the front
  hips.paint((x, y, z) => y >= Wt - 2 && outer(hips, x, y, z), (x, y, z) => (z >= 1 && Math.abs(x) <= 3 ? (y === Wt - 2 && Math.abs(x) <= 1 ? WAISTC : WAISTC) : IVORY));
  // the tails: from the back of the waist to the knee, split at the seam, crimson inside; their own part, so they swing
  const zb = (r.backOf(hips, 0, Wt - 1) ?? -(b.dW + 1)) - 0.5, tl = M.part('cape', 'hips', [0, Wt, zb]), bot = Math.round(r.K + 2);
  for (let y = bot; y <= Wt; y++) {
    const t = (Wt - y) / Math.max(1, Wt - bot), hw = Math.round(b.hipW + 1 + t * 1.6);
    for (let x = -hw; x <= hw; x++) {
      if (Math.abs(x) <= Math.round(t * 2.2)) continue;                                      // the split widens toward the hem
      const z = Math.round(zb - 0.3 - t * 1.8 - Math.cos(x * 0.9) * 0.3 * t);
      const edge = y === bot || Math.abs(x) === hw || Math.abs(x) === Math.round(t * 2.2) + 1;
      tl.set(x, y, z, edge ? (y === bot ? CRIMSON_D : IVORY_D) : noise(IVORY, x, y, z, 0.1));
      tl.set(x, y, z + 1, CRIMSON);                                                          // the lining, seen as they swing
    }
  }
  // the cuffs: ivory turned back, a gold band at the white glove
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, R = b.foR;
    P['fArm' + n].grid.disc(ax, 0, R + 0.6, r.Wr + 1.5, r.Wr + 3.5, (x, y) => (y === Math.round(r.Wr + 1.5) ? CAP_GOLD : IVORY_D));
  }
  // the monocle over his right eye, in every expression: a gold ring, a glint of glass, a fine chain toward the ear
  for (const k in P.eyes.variants) {
    const g = M.variant('eyes', k), { B, FZ } = r, s = -1;
    for (let a = 0; a < 20; a++) { const t = a / 20 * TAU; g.set(s * 3 + Math.round(Math.cos(t) * 2.2), B + 6 + Math.round(Math.sin(t) * 2.2), FZ + 1, CAP_GOLD); }
    g.set(s * 2, B + 7, FZ + 1, glow(0xf8f4ff));
  }
  // the pocket watch on its chain, from a waistcoat button to the pocket
  for (let i = 0; i <= 5; i++) { const x = 1 + i, y = Wt + 4 - Math.round(Math.sin(i / 5 * Math.PI) * 1.5) - Math.round(i * 0.3); const z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z + 1, (i & 1) ? CAP_GOLD : BRASS); }
  { const x = 6, y = Wt + 1, z = (r.frontOf(tor, x, y) ?? r.frontOf(hips, x, y) ?? b.dW + 1) + 1; tor.ell(x, y, z, 1.2, 1.2, 0.5, (xx, yy, zz) => (xx === x && yy === y ? glow(0xfff0c0) : CAP_GOLD)); }
  // the shoes: black, pointed, a gold buckle
  for (const n of ['L', 'R']) {
    const ft = P['foot' + n]; if (!ft) continue;
    const g = ft.grid; let zmax = -99, xs = 0, n0 = 0; g.each((x, y, z) => { if (z > zmax) zmax = z; xs += x; n0++; });
    const cx = Math.round(xs / Math.max(1, n0));
    g.set(cx, 1, zmax + 1, 0x16141a); g.set(cx, 0, zmax + 1, 0x16141a); g.set(cx, 0, zmax + 2, 0x16141a);
    g.set(cx, 3, zmax - 2, CAP_GOLD);
  }
  // the baton, in the right fist: points along +z
  {
    const { ax, gy } = grip(M, r, 'R'), g = M.part('wpnR', 'handR', [ax, gy, 0.5]);
    for (let z = -3; z <= 1; z++) g.set(ax, gy, z, z === -3 ? CAP_GOLD : IVORY);              // the grip
    g.box(ax - 1, gy - 1, 2, ax + 1, gy + 1, 2, CAP_GOLD);                                   // the collar
    for (let z = 3; z <= 17; z++) g.set(ax, gy, z, 0x141218);
    g.set(ax, gy, 18, glow(0xffe8a0)); g.set(ax, gy, 19, glow(0xfff6d8));
  }
  // the broken nimbus: two gold arcs on a ring behind the head, in the plane the side-on camera sees face on, a gap
  // at the top and the bottom
  const { B, HR, Z0 } = r, cy = B + HR + 1, cz = Z0 - 5, nb = M.part('nimbus', 'head', [0, cy, cz]);
  for (let a = 0; a < 72; a++) {
    const t = a / 72 * TAU; if (Math.abs(Math.sin(t)) < 0.3) continue;                     // the two gaps (top and bottom of the ring)
    const y = Math.round(cy + Math.cos(t) * 6), z = Math.round(cz + Math.sin(t) * 6);
    nb.set(0, y, z, glow(a % 9 === 0 ? 0xfff6d8 : CAP_GOLD));
  }
}

// Halcyon (EMERALD_CIRCUIT): a lean cyborg in teal-black plating with copper trim and emerald channels that glow along
// the chest, the forearms and the shins. A closed helmet; the face is a copper plate with a short beak-like ridge and
// two round emerald lenses (no visor slit); a small swept crest at the back of the helmet, like a kingfisher's. A pale
// grey sash knotted at the back of the waist, its two tails trailing (no headband, no scarf). Hidden until his
// installs: luminous jade wings on his back and talon blades of light along the forearms (game.js shows them)
const TEAL = 0x1d3236, TEAL_L = 0x2e4c52, TEAL_D = 0x12201f, COPPER = 0xc0773a, COPPER_L = 0xe2a066, COPPER_D = 0x8a4f22, SASH = 0xc9ccce, SASH_D = 0x9fa3a6, JADE = 0x3cffa0, AMBER_B = 0xff9a3a;
function halcyonGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ, Z0 } = r, hd = P.head.grid;
  const plate = (x, y, z) => (H(x, y, z) < 0.12 ? TEAL_L : TEAL);
  // the plating: seams every few rows, a copper collar, the chest's emerald channels
  const chestY = Math.round(Wt + (top - Wt) * 0.6);
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    const ax = Math.abs(x);
    if (y >= top) return COPPER;
    if (z >= 1 && (ax === 2 || ax === 3) && y > Wt + 2 && y < top - 1 && ax === 2 + (y > chestY ? 1 : 0)) return glow(JADE);
    if (z >= 1 && y === chestY && ax >= 2 && ax <= r.chestX - 1) return COPPER_D;
    if (z >= 1 && x === 0 && y < chestY) return TEAL_D;
    if (z < 0 && x === 0) return TEAL_D;
    return plate(x, y, z);
  });
  for (let a = 0; a < 24; a++) { const t = a / 24 * TAU; tor.set(Math.round(Math.sin(t) * 3.3), top + 1, Math.round(Math.cos(t) * 2.8), a & 1 ? COPPER : COPPER_L); }
  // the shoulders: a rounded copper-edged cap over each upper arm; the forearms: a plate with a glowing line and a
  // copper wrist ring
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid;
    ua.ell(ax + s * 0.3, r.Sh - 0.6, 0, b.upR + 1.6, 1.4, b.upR + 1.5, (x, y, z) => (y < r.Sh - 1.6 ? COPPER : TEAL_L));
    fa.disc(ax, 0, b.foR + 0.5, r.Wr + 2, r.E - 1.5, (x, y, z) => (z > 0 && Math.abs(x - ax) <= 0 && y > r.Wr + 3 ? glow(JADE) : y === Math.round(r.E - 1.5) ? COPPER_D : plate(x, y, z)));
    fa.disc(ax, 0, b.foR + 0.7, r.Wr + 1, r.Wr + 2, COPPER);
    // the legs: a copper knee cap, a glowing line down the front of the shin, plated feet with a copper toe
    const sh = P['shin' + n].grid, cx = s * b.legX;
    sh.ell(cx, r.K - 0.5, 0.8, b.knR + 1.1, 1.5, b.knR + 1, COPPER);
    sh.paint((x, y, z) => outer(sh, x, y, z) && y >= 4 && y < r.K - 2, (x, y, z) => (z > 0 && Math.abs(x - cx) === 0 && y > 5 ? glow(JADE) : plate(x, y, z)));
    P['thigh' + n].grid.paint((x, y, z) => outer(P['thigh' + n].grid, x, y, z), (x, y, z) => ((y & 3) === 1 ? TEAL_D : plate(x, y, z)));
    const ft = P['foot' + n]; if (ft) { const g = ft.grid; let zmax = -99; g.each((x, y, z) => { if (z > zmax) zmax = z; }); const up = []; g.each((x, y, z) => up.push([x, y, z])); for (const [x, y, z] of up) g.set(x, y, z, z >= zmax - 1 ? COPPER : y === 0 ? TEAL_D : TEAL); }
  }
  // the hands: dark gloves with a copper knuckle line
  // the waist: plated, and the sash round it, knotted at the back; two tails trail behind him (their own part: they sway)
  hips.paint((x, y, z) => outer(hips, x, y, z) && y < Wt - 3, (x, y, z) => plate(x, y, z));
  for (let y = Wt - 3; y <= Wt - 1; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (yy === Wt - 2 && H(x, yy, z) < 0.25 ? SASH_D : SASH));
  const zb = (r.backOf(hips, 0, Wt - 2) ?? -(b.dW + 1)) - 1;
  hips.ell(0, Wt - 2, zb, 1.6, 1.4, 1.0, SASH_D);                                                  // the knot
  const tl = M.part('scarf', 'hips', [0, Wt - 2, zb]), bot = Math.round((Wt + r.K) / 2 - 1);
  for (const k of [-1, 1]) for (let y = bot; y <= Wt - 3; y++) {
    const t = (Wt - 3 - y) / Math.max(1, Wt - 3 - bot), x = Math.round(k * (1 + t * 1.4)), z = Math.round(zb - 0.6 - t * (k > 0 ? 3.0 : 2.2));
    for (const dx of [-k, 0, k]) tl.set(x + dx, y, z, y === bot || dx === k ? SASH_D : noise(SASH, x, y, z, 0.18));   // a cloth band, three wide
  }
  // the head: a closed helmet (the hair goes), a copper crest from brow to nape, a swept crest of plates behind
  unhair(M, r);
  helm(M, r, -2, 1.5, (x, rr, z) => z > FZ - 1 && Math.abs(x) <= W - 1 && rr >= 1 && rr <= 10, (x, y, z) => (x === 0 && y - B > HR - 2 ? COPPER : H(x, y, z) < 0.15 ? TEAL_L : TEAL));
  const cr = M.part('crest', 'head', [0, B + HR, Z0]);
  for (let i = 0; i < 9; i++) { const y = B + HR - 1 - i * 0.55, z = Z0 - 1 - i * 1.0; cr.ell(0, y, z, 0.7, 1.2 - i * 0.06, 0.7, i % 3 === 2 ? COPPER : TEAL_L); }
  // the face: every expression is the same copper plate, two round emerald lenses ringed in copper; the beak ridge
  // stands out of the plate below them
  const face = (g, rows) => { for (let x = -W; x <= W; x++) for (const rr of rows) if (r.inSkull(x, B + rr, FZ) || Math.abs(x) <= W - 1) g.set(x, B + rr, FZ, (rr === 4 && Math.abs(x) >= 2) ? COPPER_D : COPPER); };
  for (const k in P.eyes.variants) {
    const g = M.variant('eyes', k); g.each((x, y, z) => g.del(x, y, z)); face(g, [4, 5, 6, 7, 8, 9, 10]);
    for (const s2 of [1, -1]) {
      for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; g.set(s2 * 3 + Math.round(Math.cos(t) * 1.6), B + 7 + Math.round(Math.sin(t) * 1.6), FZ + 1, COPPER_D); }
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) g.set(s2 * 3 + dx, B + 7 + dy, FZ + 1, glow(dx === -s2 && dy === 1 ? 0xe8fff4 : JADE));
    }
  }
  for (const k in P.mouth.variants) { const g = M.variant('mouth', k); g.each((x, y, z) => g.del(x, y, z)); face(g, [1, 2, 3]); }
  for (let rr = 2; rr <= 6; rr++) { const out = rr <= 3 ? 3 : rr <= 5 ? 2 : 1; for (let dz = 1; dz <= out; dz++) hd.set(0, B + rr, FZ + dz, dz === out ? COPPER_L : COPPER); if (rr >= 4) for (const s2 of [1, -1]) hd.set(s2, B + rr, FZ + 1, COPPER_D); }
  hd.set(0, B + 1, FZ + 3, COPPER_D);
  // Jade Wings and Spiritual Transcendence (hidden until then): wings of light on the back, talons of light along the forearms
  const zt = (r.backOf(tor, 0, chestY) ?? -4) - 1, wg = M.part('wings', 'torso', [0, chestY, zt]);
  // each wing sweeps up and out from between the shoulder blades, its feathers hanging from the leading edge (jade, the
  // long outer ones tipped amber like a kingfisher's)
  for (const s2 of [1, -1]) for (let i = 0; i < 28; i++) {
    const k = i / 28, x = Math.round(s2 * (2 + i * 0.95)), z = Math.round(zt - 1 - i * 0.3);
    const top = Math.round(chestY + 1 + k * 15), bot = Math.round(chestY - 4 + k * 5 - [0, 1, 3, 1][i % 4]);   // the lower edge in scallops
    for (let y = bot; y <= top; y++) wg.set(x, y, z, glow(y === top ? 0xe0fff0 : y <= bot + 1 && k > 0.4 ? AMBER_B : (i % 4 === 2 && y < top - 2) ? 0x24c880 : JADE));
  }
  for (const n of ['L', 'R']) {
    const s2 = n === 'L' ? 1 : -1, ax = s2 * r.armX, tg = M.part('talon' + n, 'fArm' + n, [ax, r.Wr, 0]);
    for (let y = Math.round(r.Wr - 1); y <= r.E - 1; y++) { const k = (y - r.Wr) / (r.E - r.Wr); tg.set(Math.round(ax + s2 * (b.foR + 1.5)), y, Math.round(-1 + k * 2), glow(y < r.Wr + 1 ? 0xe8fff4 : JADE)); }
    for (let i = 0; i < 6; i++) tg.set(Math.round(ax + s2 * (b.foR + 1.5)), Math.round(r.Wr - 1 - i), Math.round(1 + i * 0.8), glow(i > 3 ? 0xe8fff4 : JADE));
  }
}

// Crucible (IRON_DOMINION): a foundry marshal. An iron-grey flat-top and a short grey beard, a slate plate set into the
// left temple with an amber sensor line; a sleeveless slate-blue armoured vest (bare arms), a bronze epaulette on the
// left shoulder, bronze plates down the spine; a deep teal sash knotted at the left hip; slate trousers with copper
// piping, armoured knees, black boots with bronze ankle plates. The right arm is the forge gauntlet: a slate pauldron
// rimmed in bronze, a plated upper arm, a huge forearm in slate and bronze bands with a furnace grate along it that glows
// amber (blue-white when he is Tempered: part grateB), and a fist of articulated slate fingers with bronze knuckles
const VEST = 0x34465a, VEST_L = 0x46607a, VEST_D = 0x243242, SLATE = 0x4a525e, SLATE_L = 0x6a7480, SLATE_D = 0x30363e, CRU_TROU = 0x3a3f48, CRU_SASH = 0x1f4f55, CRU_SASH_D = 0x153a3f;
const FURN = 0xff9a3a, FURN_L = 0xffd08a, BLUEW = 0x58c8ff, BLUEW_L = 0xe0f6ff;
function crucibleGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ, Z0 } = r, hd = P.head.grid, skin = r.skin, skinD = shade(skin, 0.8);
  // the flat-top: cropped close at the sides (the 'shaved' shadow), a flat block of iron grey on top
  for (let x = -W; x <= W; x++) for (let z = Z0 - 1; z <= FZ; z++) {
    if (!r.inSkull(x, B + HR - 4, z) || Math.abs(x) > W - 1 || z > FZ - 2) continue;
    for (let y = B + HR - 3; y <= B + HR + 2; y++) if (!r.inSkull(x, y, z)) hd.set(x, y, z, y === B + HR + 2 && H(x, y, z) < 0.35 ? r.hairD : r.hairC);
  }
  // the temple plate (his own left: +x) with an amber sensor line, bolted
  for (let y = B + 6; y <= B + 10; y++) for (let z = -1; z <= 3; z++) hd.set(W + 1, y, z, y === B + 8 && z >= 0 ? glow(FURN) : (y === B + 6 || y === B + 10) ? SLATE_D : SLATE);
  hd.set(W + 2, B + 8, -1, SLATE_L); hd.set(W + 2, B + 8, 3, SLATE_L);
  // the vest: slate-blue plates (a seam every few rows), a V at the neck where the skin shows, bronze edges at the
  // armholes and hem; bronze plates down the spine
  const chestY = Math.round(Wt + (top - Wt) * 0.6);
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    const ax = Math.abs(x);
    if (z >= 1 && y >= chestY + 1 && ax <= Math.max(0, (y - chestY - 1) * 0.7)) return null;            // the V of the neck: skin
    if (y >= top || ax >= r.chestX) return BRONZE;                                                     // collar and armholes
    if (y === Wt) return BRONZE_D;
    if (z < 0 && ax <= 1 && y > Wt + 1 && y < top - 1) return (y & 1) ? BRONZE : BRONZE_L;              // the spine plates
    if ((y - Wt) % 4 === 0) return VEST_D;
    if (z >= 1 && ax === 1 && y < chestY) return VEST_D;                                               // the front closure
    return H(x, y, z) < 0.12 ? VEST_L : VEST;
  });
  // the left epaulette: three tiers of bronze
  { const ua = P.uArmL.grid, ax = r.armX;
    for (let k = 0; k < 3; k++) ua.ell(ax + 0.5, r.Sh - 0.4 - k * 1.3, 0, b.upR + 2.2 - k * 0.5, 1.1, b.upR + 1.9 - k * 0.4, k === 2 ? BRONZE_D : k === 1 ? BRONZE : BRONZE_L);
    ua.set(ax + b.upR + 2, r.Sh - 0.4, 0, BRONZE_L); }
  // the gauntlet (right arm, -x): the pauldron, the plated upper arm, the forearm, the fist
  const ax = -r.armX, sx = -1, ua = P.uArmR.grid, fa = P.fArmR.grid, hg = P.handR.grid;
  for (let k = 0; k < 2; k++) ua.ell(ax + sx * 0.8, r.Sh - 0.2 - k * 2.2, 0, b.upR + 3.4 - k * 0.6, 2.0, b.upR + 3.0 - k * 0.5, (x, y, z) => (y < r.Sh - 3.6 - k * 2.2 ? -1 : k === 0 ? (H(x, y, z) < 0.12 ? SLATE_L : SLATE) : SLATE_D));
  for (let a = 0; a < 36; a++) { const t = a / 36 * TAU; ua.set(Math.round(ax + sx * 0.8 + Math.cos(t) * (b.upR + 3.6)), r.Sh - 2, Math.round(Math.sin(t) * (b.upR + 3.2)), BRONZE); }   // its bronze rim
  ua.disc(ax, 0, b.upR + 1.2, r.E + 1, r.Sh - 4, (x, y, z) => ((y & 3) === 0 ? BRONZE_D : H(x, y, z) < 0.1 ? SLATE_L : SLATE));
  const R0 = b.foR + 4.0;
  for (let y = Math.round(r.Wr - 1); y <= r.E + 1; y++) {
    const t = (y - r.Wr) / (r.E - r.Wr), rr = R0 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 1.0 - (t > 0.92 ? 1.4 : 0);
    fa.disc(ax, 0, rr, y, y, (x, yy, z) => {
      const k = (yy - Math.round(r.Wr)) % 5;
      if (k === 0) return BRONZE;                                                                       // the bronze bands
      return H(x, yy, z) < 0.1 ? SLATE_L : z < -1 && H(x, yy, z) > 0.88 ? SLATE_D : SLATE;
    });
  }
  // the furnace grate along the outside and front of the forearm: slots that glow (two copies: amber, and the Tempered
  // blue-white one the game shows instead)
  const gy0 = Math.round(r.Wr + 2), gy1 = Math.round(r.E - 2);
  const grate = (name, c0, c1) => {
    const g = M.part(name, 'fArmR', [ax, r.Wr, 0]);
    for (let y = gy0; y <= gy1; y++) {
      if ((y - Math.round(r.Wr)) % 5 === 0 || (y & 1)) continue;
      const t = (y - r.Wr) / (r.E - r.Wr), rr = R0 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 1.0 + 0.6;
      for (let a = -2; a <= 8; a++) { const ang = a * 0.16; g.set(Math.round(ax + sx * Math.cos(ang) * rr), y, Math.round(Math.sin(ang) * rr), glow(a === 3 ? c1 : c0)); }
    }
    // the knuckles' glow
    const w = Math.round(r.Wr - 0.5);
    for (let x = ax - 3; x <= ax + 3; x += 2) g.set(x, w - 7, 6, glow(c1));
    return g;
  };
  grate('grateO', FURN, FURN_L); grate('grateB', BLUEW, BLUEW_L);
  // the fist: four articulated fingers of slate, bronze knuckle plates, a thumb plate
  const w = Math.round(r.Wr - 0.5);
  hg.box(ax - 4, w - 8, -4, ax + 4, w, 5, (x, y, z) => (y === w - 8 ? SLATE_D : z === 5 ? (Math.abs(x - ax) % 2 === 0 ? BRONZE : SLATE_D) : Math.abs(x - ax) === 4 ? SLATE_D : y > w - 3 ? BRONZE_D : SLATE));
  for (let x = ax - 3; x <= ax + 3; x += 2) for (let y = w - 6; y <= w - 3; y += 3) hg.set(x, y, 6, BRONZE_L);
  hg.box(ax + 4, w - 5, 0, ax + 5, w - 1, 4, SLATE_L);
  // the left forearm: a slim bronze bracer (the natural arm, bare above it)
  P.fArmL.grid.disc(r.armX, 0, b.foR + 0.6, r.Wr + 1, r.Wr + 4, (x, y, z) => (y === Math.round(r.Wr + 4) ? BRONZE_D : BRONZE));
  // the sash: deep teal, knotted at the left hip, two tails
  for (let y = Wt - 3; y <= Wt - 1; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (yy === Wt - 2 && H(x, yy, z) < 0.22 ? CRU_SASH_D : CRU_SASH));
  const kz = r.frontOf(hips, b.hipW, Wt - 2) ?? 2;
  hips.ell(b.hipW + 0.5, Wt - 2, kz, 1.4, 1.3, 1.0, CRU_SASH_D);
  const tl = M.part('sashTail', 'hips', [b.hipW, Wt - 2, kz]);
  for (const dz of [-1, 1]) for (let i = 0; i < 10; i++) for (let wd = 0; wd <= 1; wd++) tl.set(Math.round(b.hipW + 1 + i * 0.1), Wt - 3 - i, Math.round(kz + dz * (0.5 + i * 0.12)) + wd * dz, i > 8 ? CRU_SASH_D : CRU_SASH);
  // the legs: copper piping down the outer seam, armoured knees, bronze ankle plates
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, cx = s * b.legX, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
    for (const g of [th, sh]) {
      let xo = -99 * s; g.each((x) => { if (x * s > xo * s) xo = x; });
      g.paint((x, y, z) => x === xo && Math.abs(z) <= 0 && outer(g, x, y, z), COPPER_L);
    }
    sh.ell(cx, r.K - 0.5, 1.2, b.knR + 1.4, 2.0, b.knR + 1.2, (x, y, z) => (z > 1 && H(x, y, z) < 0.2 ? SLATE_L : SLATE));
    sh.disc(cx, 0, b.anR + 1.0, 3, 4, (x, y, z) => (z > 0 ? BRONZE : BRONZE_D));
  }
  // the bare arm's skin: a few scars across the left upper arm
  for (const [y, z] of [[r.Sh - 6, 2], [r.Sh - 8, 1]]) for (let dx = -1; dx <= 1; dx++) { const g = P.uArmL.grid, x = r.armX + dx; if (g.get(x, y, z + b.upR) >= 0) g.set(x, y, z + b.upR, skinD); }
}

/* ------------------------------------------------------------------- Exodus -- */
// Exodus (VIOLET_SOVEREIGN; an original redesign of the spec's look): a tall mechanical monk. Graphite plating, a pale
// face plate with narrow violet eye slits, a long segmented jaw and three lit dots on the brow; behind the head a fan of
// segmented prayer fins and a floating ring of violet light (in place of the spec's head cables). A royal-purple kasaya
// over his left shoulder with a gold edge, a sash, front and back robe panels; pale forearm and shin plates, black
// joints, gold rings. He carries a khakkhara (a monk's ringed staff): a graphite shaft banded in gold, a gold loop with
// floating rings round a violet core. Colossus Form (exodusC): the same monk risen to 2.5 m: two enormous arms of black
// and pale temple plating with gold knuckle rings and violet seams, a massive chest plate with a violet heart, a
// reliquary shrine on his back that the arms unfold from, his own small arms folded in prayer at the chest, the
// khakkhara floating across his back. The spec's palette is kept (graphite, pale silver, royal purple, black, gold,
// violet).
const EX_GR = 0x3c3e48, EX_GR_L = 0x565a68, EX_GR_D = 0x26272e, EX_PALE = 0xdfe0e8, EX_PALE_D = 0xb6b8c4, EX_PUR = 0x4b2a7e, EX_PUR_D = 0x321a58,
  EX_PUR_L = 0x6c44a8, EX_GOLD = 0xd8ae48, EX_GOLD_D = 0xa07a26, EX_JOINT = 0x17171d, EX_VIO = 0xb27aff, EX_VIO_L = 0xe8d4ff;
// the khakkhara, upright: its shaft along y through (ax, gy), the loop in the plane the camera sees
function khakkhara(g, ax, gy, oz) {
  for (let y = -30; y <= 31; y++) g.set(ax, gy + y, oz, y <= -29 || y % 10 === 0 ? EX_GOLD : y > 26 ? EX_GOLD_D : (H(ax, y, 5) < 0.2 ? EX_GR_L : EX_GR_D));
  g.ell(ax, gy + 32, oz, 1.2, 1, 1.2, EX_GOLD);
  const cy = gy + 38;
  for (let i = 0; i < 72; i++) { const t = i / 72 * TAU; g.set(ax, cy + Math.cos(t) * 6.2 + Math.max(0, Math.cos(t)) ** 2 * 1.6, oz + Math.sin(t) * 4.4, EX_GOLD); }
  g.set(ax, cy + 9, oz, EX_GOLD); g.set(ax, cy + 10, oz, EX_GOLD_D);
  for (const s of [1, -1]) for (const dy of [-3, 0.5, 4]) {                   // the rings, floating off the loop
    const z = oz + s * 6.8, y = cy + dy;
    for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; g.set(ax, y + Math.cos(t) * 1.4, z + Math.sin(t) * 1.4, EX_GOLD_D); }
  }
  g.ell(ax, cy - 0.5, oz, 1.0, 2.0, 1.1, (x, y, z) => glow(y > cy ? EX_VIO_L : EX_VIO));                                   // the violet core
}
function exodusHead(M, r, spread) {
  const P = M.parts, hd = P.head.grid, { B, W, HR, FZ, Z0 } = r;
  unhair(M, r);
  helm(M, r, -2, 1.5, (x, rr, z) => z > FZ - 1 && Math.abs(x) <= W - 1 && rr >= 0 && rr <= 11,
    (x, y, z) => ((y - B) % 4 === 3 && z < FZ - 2 ? EX_GR_D : H(x, y, z) < 0.12 ? EX_GR_L : EX_GR));
  for (const s of [1, -1]) { hd.ell(s * (W + 1.6), B + 5, FZ - 4, 0.5, 1.2, 1.2, EX_GOLD); hd.set(s * (W + 2), B + 5, FZ - 4, EX_JOINT); }   // the jaw hinges
  // the face: a pale plate in every expression; narrow violet slits for eyes, a brow ridge, three lit dots above it
  const face = (g, rows) => { for (let x = -W; x <= W; x++) for (const rr of rows) if (Math.abs(x) <= W - 1 || r.inSkull(x, B + rr, FZ)) g.set(x, B + rr, FZ, rr === 11 ? EX_PALE_D : EX_PALE); };
  for (const k in P.eyes.variants) {
    const g = M.variant('eyes', k); g.each((x, y, z) => g.del(x, y, z)); face(g, [4, 5, 6, 7, 8, 9, 10, 11]);
    for (const s of [1, -1]) {
      for (let i = 1; i <= 4; i++) g.set(s * i, B + 7 + (i === 4 ? 1 : 0), FZ, glow(i === 1 ? EX_VIO_L : EX_VIO));
      for (let i = 0; i <= 4; i++) g.set(s * i, B + 9, FZ + 1, EX_PALE_D);
    }
    for (const x of [-2, 0, 2]) g.set(x, B + 11, FZ + 1, glow(EX_VIO));
  }
  // the jaw: plates in segments, down past the chin, a dark grille for a mouth
  for (const k in P.mouth.variants) {
    const g = M.variant('mouth', k); g.each((x, y, z) => g.del(x, y, z)); face(g, [1, 2, 3]);
    for (let x = -2; x <= 2; x++) g.set(x, B + 2, FZ, EX_GR_D);
    for (let rr = 0; rr >= -4; rr--) {
      const w = Math.max(1, W - 2 + rr);
      for (let x = -w; x <= w; x++) for (let dz = 0; dz <= 1; dz++) g.set(x, B + rr, FZ - dz, (rr & 1) ? EX_PALE_D : EX_PALE);
    }
  }
  // the prayer fins: segmented blades fanned up and back from the crown (they rise on his powers; Colossus spreads them)
  const fn = M.part('fins', 'head', [0, B + HR - 3, Z0]);
  for (const [s, deg] of [[0, 74], [1, 52], [-1, 52], [1, 28], [-1, 28]]) {
    const a = deg * Math.PI / 180, dx = s * 0.34 * spread, dy = Math.sin(a), dz = -Math.cos(a), n = s ? 9 : 10;
    for (let i = 0; i < n; i++) {
      const x = s * 2 + dx * i, y = B + HR - 3 + dy * i, z = Z0 + 1 + dz * i, c = i >= n - 2 ? EX_GOLD : i % 3 === 2 ? EX_JOINT : EX_GR_L;
      fn.set(x, y, z, c); fn.set(x, y + Math.round(-dz), z + Math.round(dy), i >= 3 && i <= n - 3 && i % 3 !== 2 ? glow(EX_VIO) : c);
    }
  }
  // the ring of light behind the head (gold beads at the quarters)
  const hc = [0, B + HR - 1, Z0 - 5], ha = M.part('halo', 'head', hc), al = 40 * Math.PI / 180, R0 = 6.5;
  for (let i = 0; i < 72; i++) { const t = i / 72 * TAU; ha.set(hc[0] + Math.sin(t) * Math.sin(al) * R0, hc[1] + Math.cos(t) * R0, hc[2] - Math.sin(t) * Math.cos(al) * R0, i % 18 === 0 ? EX_GOLD : glow(EX_VIO)); }
}
function exodusGear(M, r, big) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, cx = r.chestX;
  exodusHead(M, r, big ? 1.7 : 1);
  const chestY = Math.round(Wt + (top - Wt) * 0.6);
  // the torso: graphite plating with seams, a pale chest plate with violet channels (Cantor), a gold collar; the kasaya
  // from the left shoulder (+x) across the chest and back to the right hip, edged in gold
  const band = (x, y) => x - (-cx + (y - Wt) / Math.max(1, top - Wt) * 2 * cx);
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    const ax = Math.abs(x), k = Math.abs(band(x, y));
    if (y >= top) return EX_GOLD;
    if (k <= 2.6) return k > 1.7 ? EX_GOLD : (H(x, y, z) < 0.15 ? EX_PUR_D : EX_PUR);
    if (!big && z >= 1 && y >= chestY - 3 && y < top - 1 && ax <= cx - 2) return ax === 2 && y > chestY - 3 ? glow(EX_VIO) : y === chestY - 3 ? EX_PALE_D : EX_PALE;
    if ((y - Wt) % 4 === 0) return EX_GR_D;
    if (z < 0 && ax === 0) return EX_JOINT;
    return H(x, y, z) < 0.12 ? EX_GR_L : EX_GR;
  });
  // the sash: deep purple, a gold line through it; the robe panels before and behind (they swing with the legs)
  for (let y = Wt - 3; y <= Wt - 1; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (yy === Wt - 2 ? EX_GOLD : EX_PUR_D));
  const zf = r.frontOf(hips, 0, Wt - 2) ?? b.dW, zb = r.backOf(hips, 0, Wt - 2) ?? -b.dW, bot = Math.round(r.K + 1);
  const panel = (name, z0, sg) => {
    const g = M.part(name, 'hips', [0, Wt - 1, z0]);
    for (let y = bot; y <= Wt - 1; y++) {
      const t = (Wt - 1 - y) / Math.max(1, Wt - 1 - bot), w = Math.round(2.6 + t * 1.6 + (big ? 1 : 0)), z = z0 + sg * Math.round(1 + t * 1.2);
      for (let x = -w; x <= w; x++) g.set(x, y, z, y === bot ? EX_GOLD : Math.abs(x) === w ? EX_GOLD_D : (x === 0 && sg > 0 ? EX_PUR_L : noise(EX_PUR, x, y, z, 0.14)));
    }
  };
  panel('robeF', zf, 1); panel('robeB', zb, -1);
  // the legs: a gold knee ring, a pale shin plate with a violet line
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, lx = s * b.legX, sh = P['shin' + n].grid;
    sh.ell(lx, r.K - 0.5, 0.8, b.knR + 1.1, 1.5, b.knR + 1, EX_GOLD);
    sh.paint((x, y, z) => outer(sh, x, y, z) && z > 0 && y >= 4 && y < r.K - 2, (x, y, z) => (Math.abs(x - lx) === 0 && y > 6 && y < r.K - 4 ? glow(EX_VIO) : EX_PALE));
  }
  if (!big) {
    // the arms: the kasaya over the left shoulder, a pale cap on the right, black elbows, pale forearm plates
    for (const n of ['L', 'R']) {
      const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid;
      if (n === 'L') ua.ell(ax + s * 0.4, r.Sh - 0.8, 0, b.upR + 1.5, 2.4, b.upR + 1.4, (x, y, z) => (y < r.Sh - 2.6 ? EX_GOLD : H(x, y, z) < 0.15 ? EX_PUR_D : EX_PUR));
      else ua.ell(ax + s * 0.3, r.Sh - 0.6, 0, b.upR + 1.2, 1.5, b.upR + 1.1, (x, y, z) => (y < r.Sh - 1.6 ? EX_GOLD : EX_PALE));
      ua.disc(ax, 0, b.upR + 0.3, r.E + 0.5, r.E + 1.5, EX_JOINT);
      fa.disc(ax, 0, b.foR + 0.6, r.Wr + 1.5, r.E - 1.5, (x, y, z) => (z > 0 && Math.abs(x - ax) === 0 && y > r.Wr + 3 && y < r.E - 3 ? glow(EX_VIO) : y === Math.round(r.E - 1.5) ? EX_GOLD_D : EX_PALE));
      fa.disc(ax, 0, b.foR + 0.8, r.Wr + 0.5, r.Wr + 1.5, EX_GOLD);
    }
    weapon(M, r, 'R', 'khakkhara');
    return;
  }
  // Colossus: the giant arms (black plating, pale temple plates, gold rings, violet seams) and blocky fists
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, hg = P['hand' + n].grid;
    // the pauldron: a dome of pale plate over the shoulder, a gold rim and a violet seam round it
    ua.ell(ax + s * 0.8, r.Sh - 0.8, 0, b.upR + 2.2, 3.4, b.upR + 1.9, (x, y, z) => (y < r.Sh - 3.2 ? null : y < r.Sh - 2.2 ? EX_GOLD : Math.round(y) === Math.round(r.Sh - 0.6) ? glow(EX_VIO) : H(x, y, z) < 0.12 ? EX_PALE_D : EX_PALE));
    ua.disc(ax, 0, b.upR + 0.2, r.E + 0.5, r.Sh - 5, (x, y, z) => ((Math.round(y) & 3) === 0 ? EX_GOLD_D : z > 0 && Math.abs(x - ax) <= 1 ? EX_PALE : EX_JOINT));
    for (let y = Math.round(r.Wr); y <= r.E - 0.5; y++) {
      const t = (y - r.Wr) / (r.E - r.Wr), rr = b.foR + 1.0 + Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 0.6;
      fa.disc(ax, 0, rr, y, y, (x, yy, z) => {
        if (yy === Math.round(r.Wr) || yy === Math.round(r.E - 0.5)) return EX_GOLD;
        if ((x - ax) * s >= rr - 0.9 && Math.abs(z) <= 1 && t > 0.12 && t < 0.88) return glow(EX_VIO);
        return z >= 0 ? (H(x, yy, z) < 0.1 ? EX_PALE_D : EX_PALE) : EX_JOINT;
      });
    }
    const w = Math.round(r.Wr - 0.5);
    hg.box(ax - 4, w - 8, -4, ax + 4, w, 5, (x, y, z) => (y === w - 8 ? ((x - ax) % 2 === 0 && Math.abs(x - ax) < 4 ? EX_GOLD : EX_PALE_D) : z === 5 ? (Math.abs(x - ax) < 4 && y < w - 2 && (x - ax) % 2 !== 0 ? glow(EX_VIO) : EX_GR) : Math.abs(x - ax) === 4 ? EX_JOINT : y > w - 3 ? EX_GOLD_D : EX_GR));
    hg.box(ax - s * 4, w - 5, 0, ax - s * 5, w - 1, 4, EX_PALE);
  }
  // the chest: a massive pale plate rimmed in gold, a violet heart; the reliquary on his back; his own small arms
  // folded in prayer
  const zf2 = r.frontOf(tor, 0, chestY) ?? 4, zb2 = r.backOf(tor, 0, chestY) ?? -4;
  tor.ell(0, chestY + 1, zf2 - 1.5, cx - 0.5, 5.5, 2.6, (x, y, z) => {
    const d = Math.hypot(x, y - chestY - 1);
    if (z < zf2 - 1) return null;
    return d < 2.3 ? glow(d < 1.2 ? EX_VIO_L : EX_VIO) : Math.abs(x) >= cx - 1.5 || y >= chestY + 6 ? EX_GOLD : H(x, y, z) < 0.12 ? EX_PALE_D : EX_PALE;
  });
  const rq0 = chestY - 5, rq1 = top + 1;
  tor.box(-5, rq0, zb2 - 6, 5, rq1, zb2, (x, y, z) => (Math.abs(x) === 5 || y === rq0 || y === rq1 || z === zb2 - 6 && Math.abs(x) === 4 ? EX_GOLD
    : z === zb2 - 6 && (x === -2 || x === 2) && y > rq0 + 1 && y < rq1 - 1 ? glow(EX_VIO) : H(x, y, z) < 0.12 ? EX_GR_L : EX_GR));
  for (let k = 1; k <= 4; k++) tor.box(-5 + k, rq1 + k, zb2 - 6, 5 - k, rq1 + k, zb2, k === 4 ? EX_GOLD : EX_PUR_D);
  tor.ell(0, rq1 + 6, zb2 - 3, 0.6, 1.2, 0.6, EX_GOLD);
  const pr = M.part('prayer', 'torso', [0, chestY - 4, zf2]);
  for (const s of [1, -1]) {
    pr.line(s * (cx - 0.5), chestY - 6, zf2 - 1, s * 1.2, chestY - 5, zf2 + 3, EX_GR, 1.0);
    pr.ell(s * 0.7, chestY - 3, zf2 + 3.5, 0.7, 2.2, 1.0, EX_JOINT);
    pr.set(s * 1.4, chestY - 5, zf2 + 3, EX_GOLD);
  }
  const wb = M.part('wpnBack', 'torso', [0, chestY, zb2 - 8]);
  khakkhara(wb, 0, chestY - 4, zb2 - 8);
}

/* ------------------------------------------------------------------ the cast -- */
// Ruckus (NEON_HAVOC; docs/characters/ruckus.md): a small, wiry party-chaos inventor. Hot-pink hair in two big curly
// pom-pom pigtails, mint at the tips, a blunt fringe, welding goggles pushed up on it; mint eyes (pink while Sugar Rush
// lasts: rushEyes). A black crop tee with a doodled smiley, a purple mechanic's jumpsuit tied at the waist by its sleeves
// (the legs rolled to below the knee), a tool belt, mismatched striped knee socks, chunky boots. Marker doodles on her
// left arm (stars, a bolt, a smiley). On her right arm the Mitt: a chunky home-made gauntlet with hazard bands, its
// lights cyan in Rapid mode and magenta in Heavy (mittRapid / mittHeavy), an emitter ring at the knuckles. On her back a
// boombox with a cartoon face (its speakers are eyes). No guns, no shark, no cloud tattoos, no braids.
const RK_PINK = 0xff4fa8, RK_PINK_D = 0xd8307e, RK_MINT = 0x7affd4, RK_MINT_D = 0x3ad8a4, RK_TEE = 0x1c1a22, RK_TEE_L = 0x2c2834,
  RK_SUIT = 0x6a3aa8, RK_SUIT_D = 0x4a2878, RK_SUIT_L = 0x8a5ac8, RK_TAN = 0x9a6a3a, RK_TAN_D = 0x6e4a26, RK_BOOT = 0x22202a, RK_SOLE = 0xeceaf2,
  RK_YEL = 0xffd23a, RK_CYAN = 0x4af0ff, RK_MAG = 0xff4ad8, RK_METAL = 0x4a4258, RK_METAL_L = 0x6a6080, RK_METAL_D = 0x2e2838;
function ruckusGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ, Z0 } = r, hd = P.head.grid, skin = r.skin, skin2 = r.skin2;
  const clear = g => { const all = []; g.each((x, y, z) => all.push([x, y, z])); for (const q of all) g.del(...q); };
  // the hair: the blunt fringe, straight across; the people builder's little tufts go, the pom-poms come in
  for (let x = -W; x <= W; x++) for (let rr = HR - 2; rr >= HR - 4; rr--) hd.set(x, B + rr, FZ + 1, rr === HR - 4 ? RK_PINK_D : RK_PINK);
  for (const n of ['tuftL', 'tuftR']) if (P[n]) clear(P[n].grid);
  const curl = (x, y, z) => { const h = H(x, y, z); return h < 0.22 ? RK_PINK_D : h > 0.9 ? tint(RK_PINK, 0.3) : RK_PINK; };
  for (const sd of [1, -1]) {
    const cx = sd * (W + 5), cy = B + HR - 3, g = M.part(sd > 0 ? 'pomL' : 'pomR', 'head', [sd * (W + 1), B + HR - 3, -2]);
    g.box(sd * (W + 1), cy - 1, -3, sd * (W + 2), cy + 1, -1, RK_MINT_D);                        // the band that ties it
    g.ell(cx, cy, -2.5, 3.6, 3.4, 3.4, curl);                                                    // the pom-pom ...
    for (let i = 0; i < 14; i++) {                                                               // ... lumpy with curls
      const a = H(i, sd + 3, 7) * TAU, e = (H(i, 2, sd + 5) - 0.5) * 2.4;
      g.ell(cx + Math.cos(a) * 3.4, cy + e * 1.3, -2.5 + Math.sin(a) * 3.2, 1.3, 1.3, 1.3, curl);
    }
    for (let i = 0; i < 9; i++) {                                                                // a curly fall below it, mint at the tips
      const y = cy - 4 - i, x = cx + sd * Math.round(Math.sin(i * 1.3) * 1.2), z = -2.5 + Math.round(Math.cos(i * 1.3) * 1.2);
      g.ell(x, y, z, 1.6 - i * 0.06, 1.0, 1.6 - i * 0.06, i >= 6 ? (i === 8 ? RK_MINT : (x, yy, zz) => (H(x, yy, zz) < 0.5 ? RK_MINT : RK_MINT_D)) : curl);
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ell(cx + Math.cos(a) * 2.6, cy + 3.2, -2.5 + Math.sin(a) * 2.4, 0.9, 0.7, 0.9, (x, y, z) => (H(x, y, z) < 0.5 ? RK_MINT : tint(RK_PINK, 0.2))); }   // mint flecks on top
  }
  // the welding goggles, pushed up on the fringe: a strap round the head, two round lenses
  for (let x = -W - 1; x <= W + 1; x++) hd.set(x, B + HR - 1, FZ + 2, Math.abs(x) <= W - 1 ? RK_METAL_D : RK_METAL);
  for (const s2 of [1, -1]) {
    for (let z = Z0 - 1; z <= FZ + 1; z++) hd.set(s2 * (W + 1), B + HR - 1, z, RK_METAL_D);
    for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; hd.set(s2 * 3 + Math.round(Math.cos(t) * 1.6), B + HR + Math.round(Math.sin(t) * 1.6), FZ + 2, RK_METAL_L); }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) hd.set(s2 * 3 + dx, B + HR + dy, FZ + 3, glow(dx === -1 && dy === 1 ? 0xfff6c0 : 0xffb84a));
  }
  // her eyes in Sugar Rush: pink light over them (hidden till then)
  { const g = M.part('rushEyes', 'head', [0, B + 7, FZ]);
    for (const s2 of [1, -1]) for (const dx of [1, 2, 3]) for (const dy of [6, 7]) g.set(s2 * dx, B + dy, FZ + 1, glow(dx === 2 && dy === 7 ? 0xffe0f4 : RK_MAG)); }
  // the crop tee: black from the shoulders to above the navel (the midriff bare), a doodled smiley and a bolt on the
  // chest; the boombox's straps over the shoulders
  const chestY = Math.round(Wt + (top - Wt) * 0.6), crop = Wt + 4;
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    if (y < crop) return H(x, y, z) < 0.1 ? skin2 : skin;
    if (y === crop) return RK_TEE_L;
    if (z >= 1 && Math.abs(x) === 2 && y > chestY + 1) return RK_SUIT_D;                          // the straps
    return H(x, y, z) < 0.1 ? RK_TEE_L : RK_TEE;
  });
  { const cy = chestY - 1;
    for (let a = 0; a < 14; a++) { const t = a / 14 * TAU, x = Math.round(Math.cos(t) * 2.2), y = Math.round(cy + Math.sin(t) * 2.2), z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z, RK_YEL); }
    for (const [x, y, c] of [[-1, cy + 1, RK_YEL], [1, cy + 1, RK_YEL], [-1, cy - 1, RK_YEL], [0, cy - 1, RK_YEL], [1, cy - 1, RK_YEL]]) { const z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z, c); }
    for (const [x, y] of [[4, cy + 3], [3, cy + 2], [4, cy + 1], [3, cy]]) { const z = r.frontOf(tor, x, y); if (z != null) tor.set(x, y, z, RK_CYAN); } }
  // the boombox on her back: a box with two speaker eyes, a grin, a handle on top, antennae
  { const zb = (r.backOf(tor, 0, chestY) ?? -(b.dC + 1)) - 1, bx = M.part('boombox', 'torso', [0, chestY, zb]);
    const y0 = crop + 1, y1 = top - 1, z0 = zb - 4;
    bx.box(-5, y0, z0, 5, y1, zb, (x, y, z) => (y === y1 || y === y0 || Math.abs(x) === 5 ? RK_METAL_D : z === z0 ? RK_MAG : RK_METAL));
    for (const s2 of [1, -1]) {
      const sx = s2 * 2.6, sy = y1 - 3;
      for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) { const d = Math.hypot(x, y); if (d <= 2.4) bx.set(sx + x, sy + y, z0 - 1, d > 1.6 ? RK_SOLE : d > 0.8 ? 0x141218 : glow(RK_CYAN)); }
    }
    for (let x = -3; x <= 3; x++) bx.set(x, y0 + 2 - (Math.abs(x) === 3 ? -1 : 0), z0 - 1, RK_SOLE);   // the grin
    bx.box(-3, y1 + 1, zb - 2, -3, y1 + 2, zb - 2, RK_METAL_D); bx.box(3, y1 + 1, zb - 2, 3, y1 + 2, zb - 2, RK_METAL_D); bx.box(-3, y1 + 2, zb - 2, 3, y1 + 2, zb - 2, RK_METAL_L);
    bx.line(4, y1 + 1, zb - 1, 6, y1 + 6, zb - 1, RK_METAL_L); bx.set(6, y1 + 7, zb - 1, glow(RK_MAG)); }
  // the arms: the tee's short sleeves, then bare; marker doodles on the left; a black wristband on the left
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid;
    ua.paint((x, y, z) => true, (x, y, z) => (y >= r.Sh - 2.5 ? (y < r.Sh - 2 ? RK_TEE_L : RK_TEE) : z < 0 ? skin2 : skin));
    fa.paint((x, y, z) => true, (x, y, z) => (z < 0 ? skin2 : skin));
    if (n === 'L') {
      fa.disc(ax, 0, b.foR + 0.45, r.Wr + 0.5, r.Wr + 2, (x, y) => (y === Math.round(r.Wr + 2) ? RK_MAG : RK_TEE));
      const doodle = (g, pts, c) => { for (const [dy, a] of pts) { const y = Math.round(dy), t = a * Math.PI / 180, x = Math.round(ax + Math.sin(t) * (s * 4)), z = Math.round(Math.cos(t) * 4); for (let k = 0; k < 4; k++) { const xx = Math.round(ax + Math.sin(t) * (b.upR + 1 - k * 0.3)), zz = Math.round(Math.cos(t) * (b.upR + 1 - k * 0.3)); if (g.get(xx, y, zz) >= 0) { g.set(xx, y, zz, c); break; } } } };
      doodle(ua, [[r.Sh - 5, 60], [r.Sh - 4, 70], [r.Sh - 6, 70], [r.Sh - 5, 80], [r.Sh - 5, 70]], RK_MAG);          // a star
      doodle(ua, [[r.E + 3, 20], [r.E + 2, 30], [r.E + 1, 20], [r.E + 2, 10]], 0x2a7aff);                             // a bolt
      doodle(fa, [[r.Wr + 6, 40], [r.Wr + 6, 60], [r.Wr + 4, 40], [r.Wr + 4, 50], [r.Wr + 4, 60]], 0xe8a020);         // a smiley
      doodle(fa, [[r.E - 2, 110], [r.E - 3, 120], [r.E - 2, 130]], 0x2aa84a);                                       // a squiggle
    }
  }
  // the Mitt (right arm, -x): a chunky casing over the forearm, hazard bands, rivets, a big fist with an emitter ring;
  // two copies of its lights (cyan for Rapid, magenta for Heavy; the game shows the one in use)
  const ax = -r.armX, sx = -1, fa = P.fArmR.grid, hg = P.handR.grid, R0 = b.foR + 1.9;
  for (let y = Math.round(r.Wr - 1); y <= Math.round(r.E - 1); y++) {
    const t = (y - r.Wr) / (r.E - r.Wr), rr = R0 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.9 - (t > 0.9 ? 1.2 : 0);
    fa.disc(ax, 0, rr, y, y, (x, yy, z) => {
      const k = (yy - Math.round(r.Wr)) % 6;
      if (k === 1) return ((x + z + 40) % 4 < 2) ? RK_YEL : 0x18161e;                               // the hazard bands
      if (k === 4 && Math.abs(z) <= 1) return RK_METAL_L;                                             // rivets
      return H(x, yy, z) < 0.12 ? RK_METAL_L : z < -1 && H(x, yy, z) > 0.9 ? RK_METAL_D : RK_METAL;
    });
  }
  const lights = (name, c0, c1) => {
    const g = M.part(name, 'fArmR', [ax, r.Wr, 0]);
    for (let y = Math.round(r.Wr + 2); y <= Math.round(r.E - 3); y++) {
      if ((y - Math.round(r.Wr)) % 6 === 1) continue;
      const t = (y - r.Wr) / (r.E - r.Wr), rr = R0 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.9 + 0.6;
      for (const a of [0.2, 1.4]) g.set(Math.round(ax + sx * Math.cos(a) * rr), y, Math.round(Math.sin(a) * rr), glow((y & 1) ? c0 : c1));
    }
    const w = Math.round(r.Wr - 0.5);
    for (let a = 0; a < 10; a++) { const t = a / 10 * TAU; g.set(Math.round(ax + Math.cos(t) * 1.6), Math.round(w - 4 + Math.sin(t) * 1.6), 6, glow(a & 1 ? c0 : c1)); }   // the emitter ring
    g.set(ax, w - 4, 6, glow(0xffffff));
    return g;
  };
  lights('mittRapid', RK_CYAN, 0xc8fcff); lights('mittHeavy', RK_MAG, 0xffc8f4);
  { const w = Math.round(r.Wr - 0.5);
    hg.box(ax - 3, w - 7, -3, ax + 3, w, 4, (x, y, z) => (y === w - 7 ? RK_METAL_D : z === 4 ? (Math.abs(x - ax) % 2 === 0 ? RK_YEL : RK_METAL_D) : Math.abs(x - ax) === 3 ? RK_METAL_D : y > w - 2 ? RK_METAL_D : RK_METAL));
    for (let a = 0; a < 14; a++) { const t = a / 14 * TAU; hg.set(Math.round(ax + Math.cos(t) * 2.2), Math.round(w - 4 + Math.sin(t) * 2.2), 5, RK_METAL_L); }
    hg.box(ax + 3, w - 5, 0, ax + 4, w - 1, 3, RK_METAL_L); }
  // the jumpsuit tied at the waist: its sleeves round her, knotted in front, the cuffs hanging (they swing: 'scarf');
  // the tool belt over it, a pouch each side and a wrench
  for (let y = Wt - 2; y <= Wt; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (yy === Wt ? RK_SUIT_L : H(x, yy, z) < 0.2 ? RK_SUIT_D : RK_SUIT));
  hips.paint((x, y, z) => y === Wt - 3 && outer(hips, x, y, z), (x, y, z) => (z > 1 && Math.abs(x) <= 1 ? RK_YEL : RK_TAN));
  for (const s2 of [1, -1]) { const x = s2 * (b.hipW + 0.5), z = r.frontOf(hips, Math.round(s2 * (b.hipW - 1)), Wt - 4) ?? 1; hips.box(x - 1, Wt - 6, z - 2, x + 1, Wt - 3, z, (xx, y) => (y === Wt - 3 ? RK_TAN_D : RK_TAN)); }
  { const z = (r.frontOf(hips, 0, Wt - 1) ?? 2) + 1; hips.ell(0, Wt - 1, z, 1.4, 1.2, 1.0, RK_SUIT_D);
    const tl = M.part('scarf', 'hips', [0, Wt - 1, z]);
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const x = k * (1 + Math.round(i * 0.25)), y = Wt - 2 - i, zz = z + (i > 6 ? 0 : 0); for (const dx of [0, k]) tl.set(x + dx, y, zz, i === 8 ? RK_SUIT_L : H(x, y, zz) < 0.2 ? RK_SUIT_D : RK_SUIT); } }
  { const wx = -(b.hipW + 1); hips.line(wx, Wt - 4, 0, wx - 1, Wt - 9, 1, RK_METAL_L); hips.box(wx - 2, Wt - 10, 0, wx, Wt - 9, 2, RK_METAL_L); }
  // the legs: purple to below the knee (the cuff rolled up), then socks (left mint and white, right pink and black)
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
    th.paint((x, y, z) => true, (x, y, z) => (H(x, y, z) < 0.12 ? RK_SUIT_D : RK_SUIT));
    const cuff = r.K - 3;
    sh.paint((x, y, z) => true, (x, y, z) => {
      if (y >= cuff + 1) return H(x, y, z) < 0.12 ? RK_SUIT_D : RK_SUIT;
      if (y >= cuff - 1) return RK_SUIT_L;
      const odd = ((y + 40) >> 1) & 1;
      return n === 'L' ? (odd ? RK_MINT : 0xf4f4f8) : (odd ? RK_PINK : 0x1a181e);
    });
    sh.disc(s * b.legX, 0, b.caR + 0.7, cuff - 1, cuff, RK_SUIT_L);
    const ft = P['foot' + n]; if (ft) {
      const g = ft.grid; let zmax = -99, zmin = 99; g.each((x, y, z) => { if (z > zmax) zmax = z; if (z < zmin) zmin = z; });
      g.paint(() => true, (x, y, z) => (y === 0 ? RK_SOLE : z >= zmax - 1 && y <= 2 ? RK_SOLE : RK_BOOT));
      const xs = []; g.each((x, y, z) => { if (y === 0) xs.push(x); }); const x0 = Math.min(...xs), x1 = Math.max(...xs);
      for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = zmin - 1; z <= zmax + 1; z++) g.set(x, -1, z, RK_SOLE);   // the chunky sole
      for (let x = x0; x <= x1; x++) g.set(x, 3, zmax - 2, RK_MAG);                                               // laces
    }
  }
}

// each fighter's look: the PEOPLE description, then what goes on top
// Elegy (CRIMSON_REVENANT; docs/characters/elegy.md): tall, pale, crimson-eyed. Long black hair with a violet sheen and
// one braid over the right shoulder tied with a crimson ribbon. A wide-brimmed black garden hat (not a top hat) with a
// crimson band, a crimson rose and a bud, a short black lace veil over the eyes. A high-collared black coat-dress lined
// in crimson, crimson clasps down the front, a rose brooch at the throat, the skirt cut long behind and longer on the
// left (its tails are their own part: they swing), long black gloves with crimson cuffs, black stockings, heeled boots.
// A closed black lace parasol (wpnR): a silver crook, crimson ribs, a crimson ribbon, a silver tip with a crimson stone
// where their crescents bloom. In Eternal Twilight, two great moth wings of crimson light on their back (twiWings)
const EL_BLK = 0x18121a, EL_BLK_D = 0x0e0a10, EL_BLK_L = 0x2a2030, EL_CR = 0xc0204a, EL_CR_D = 0x8a1430, EL_CR_L = 0xe0406a, EL_VIO = 0x4a2a6a,
  EL_SKIN = 0xf0e4e8, EL_SILV = 0xc8c0d0, EL_HAIR = 0x1c1622;
function elegyGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ, Z0, hcz } = r, hd = P.head.grid;
  // the hair under the hat goes; a violet sheen over what shows
  { const gone = []; hd.each((x, y, z) => { if (y - B >= HR - 1 && !r.inSkull(x, y, z)) gone.push([x, y, z]); }); for (const q of gone) hd.del(...q); }
  hd.paint((x, y, z) => !r.inSkull(x, y, z) && y > B + 2 && z < FZ - 1 && H(x, y, z) < 0.12, (x, y, z) => EL_VIO);
  // the hat: its own part on the head (a pose can tip it)
  const T0 = B + HR, y0 = T0 - 1, hat = M.part('hat', 'head', [0, y0, hcz]);
  for (let x = -13; x <= 13; x++) for (let z = -14; z <= 13; z++) {
    const d = Math.hypot(x, z - hcz); if (d > 12.4) continue;
    const droop = d > 10.6 ? 1 : 0;
    hat.set(x, y0 - droop, z, d > 11.6 ? EL_BLK_D : noise(EL_BLK, x, y0, z, 0.15));
    if (d > 6.5 && d <= 11.6) hat.set(x, y0 - droop - 1, z, EL_CR_D);                                   // crimson under the brim
  }
  const CRW = [7.3, 7.3, 7.1, 6.7, 5.8, 4.2];
  for (let i = 0; i < CRW.length; i++) hat.disc(0, hcz, CRW[i], y0 + 1 + i, y0 + 1 + i, (x, y, z) => i < 2 ? (i === 0 ? EL_CR_D : EL_CR) : noise(EL_BLK, x, y, z, 0.14));
  const rose = (g, x0, y, z0, k) => {
    g.ell(x0, y, z0, 2.0 * k, 1.7 * k, 2.0 * k, (x, yy, z) => ((Math.round(Math.hypot(x - x0, z - z0) * 2 + Math.atan2(z - z0, x - x0) * 1.4) & 3) === 0 ? EL_CR_D : yy > y ? EL_CR_L : EL_CR));
    g.set(x0, y + Math.round(1.7 * k), z0, EL_CR_D);
  };
  rose(hat, 7, y0 + 2, hcz + 3, 1.25); rose(hat, 6, y0 + 2, hcz - 2, 0.8);
  for (const [x, z] of [[8, hcz + 6], [8, hcz], [7, hcz - 4]]) hat.set(x, y0 + 1, z, 0x1a2a1e);           // leaves
  // the veil: black lace from the brim's front edge down over the eyes
  for (let x = -7; x <= 7; x++) for (let k = 1; k <= 4; k++) {
    const z = Math.round(hcz + Math.sqrt(Math.max(0, 11.2 * 11.2 - x * x))) - Math.round(k * 0.6), y = y0 - 1 - k;
    if ((x + k) & 1 || (k === 4 && x % 3)) continue;
    hat.set(x, y, z, k === 1 ? EL_BLK : EL_BLK_L);
  }
  // the braid: from behind the right ear over the shoulder to the chest, a crimson ribbon at its end
  const br = M.part('braid', 'head', [-(W + 1), B + 4, 1]);
  for (let i = 0; i < 20; i++) {
    const y = B + 4 - i, x = -(W + 1) + Math.round(Math.min(i, 8) * 0.15), z = 1 + Math.round(Math.sin(Math.min(1, i / 14) * Math.PI / 2) * 3);
    const tw = (i % 3) - 1;
    br.ell(x, y, z, 1.4, 0.9, 1.4, (xx, yy, zz) => (i >= 16 ? (i === 16 ? EL_CR_D : EL_HAIR) : (xx - x) === tw ? EL_VIO : EL_HAIR));
    if (i === 15 || i === 16) { br.set(x - 1, y, z + 2, EL_CR); br.set(x + 1, y, z + 2, EL_CR); br.set(x - 2, y - 1, z + 2, EL_CR); br.set(x + 2, y - 2, z + 2, EL_CR); }
  }
  // the coat-dress's bodice: black; crimson clasps down the front; a high collar lined crimson; a rose brooch
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => (z >= 1 && x === 0 && (y - Wt) % 3 === 1 && y < top - 2 ? EL_CR : noise(EL_BLK, x, y, z, 0.12)));
  for (let y = top; y <= top + 3; y++) {
    const k = y - top, rx = r.chestX * 0.6 + 0.4 - k * 0.15, rz = b.dC + 0.4;
    for (let a = 0; a < 56; a++) {
      const t = a / 56 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz - 0.6);
      if (z > -1 && Math.abs(x) <= 1 + k * 0.6) continue;
      tor.set(x, y, z, k === 3 ? EL_CR : z > 0 && k >= 2 ? EL_CR_D : noise(EL_BLK, x, y, z, 0.15));
    }
  }
  { const z = (r.frontOf(tor, 0, top - 1) ?? b.dC) + 1; rose(tor, 0, top - 1, z, 0.75); }
  // the tails: long behind, longer on her left; crimson inside; their own part, so they swing
  const zb = (r.backOf(hips, 0, Wt - 1) ?? -(b.dW + 1)) - 0.5, tl = M.part('cape', 'hips', [0, Wt, zb]);
  for (let x = -(b.hipW + 4); x <= b.hipW + 4; x++) {
    const bot = Math.round(lerpG(r.K - 1, 3, (x + b.hipW + 4) / (2 * (b.hipW + 4))));
    for (let y = bot; y <= Wt; y++) {
      const t = (Wt - y) / Math.max(1, Wt - bot), hw = b.hipW + 1 + t * 3;
      if (Math.abs(x) > hw) continue;
      const z = Math.round(zb - 0.3 - t * 2.2 - Math.cos(x * 0.8) * 0.4 * t);
      tl.set(x, y, z, y === bot ? EL_CR : Math.abs(x) >= Math.floor(hw) ? EL_BLK_D : noise(EL_BLK, x, y, z, 0.12));
      tl.set(x, y, z + 1, EL_CR_D);
    }
  }
  // long gloves: black from the hand to above the elbow, a crimson cuff at the top
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    P['fArm' + n].grid.paint(() => true, (x, y, z) => noise(EL_BLK, x, y, z, 0.12));
    P['uArm' + n].grid.paint((x, y, z) => y <= r.E + 3, (x, y, z) => (y >= r.E + 2 ? EL_CR : noise(EL_BLK, x, y, z, 0.12)));
    if (P['hand' + n]) P['hand' + n].grid.paint(() => true, (x, y, z) => EL_BLK_L);
  }
  // the parasol
  { const { ax, gy } = grip(M, r, 'R'), g = M.part('wpnR', 'handR', [ax, gy, 0.5]);
    for (let z = -3; z <= 42; z++) g.set(ax, gy, z, z < 0 ? EL_SILV : z > 36 ? EL_SILV : 0x1a1418);
    for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI; g.set(ax, gy - Math.round(Math.sin(a) * 2.5) + 0, -3 - Math.round((1 - Math.cos(a)) * 1.6), EL_SILV); }   // the crook
    for (let z = 6; z <= 34; z++) {
      const t = (z - 6) / 28, rr = 1.7 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62 + 0.25), 0.8) * (1 - t * 0.55);
      for (let a = 0; a < 16; a++) {
        const th = a / 16 * TAU, x = ax + Math.round(Math.cos(th) * rr), y = gy + Math.round(Math.sin(th) * rr);
        g.set(x, y, z, a % 4 === 0 ? EL_CR : ((a + z) & 1) ? EL_BLK : EL_BLK_L);
      }
    }
    for (let a = 0; a < 12; a++) { const th = a / 12 * TAU; g.set(ax + Math.round(Math.cos(th) * 1.8), gy + Math.round(Math.sin(th) * 1.8), 21, EL_CR); }   // the ribbon tie
    g.set(ax + 2, gy - 2, 22, EL_CR); g.set(ax + 2, gy - 3, 23, EL_CR_D);
    g.ell(ax, gy, 43, 1.1, 1.1, 1.3, glow(EL_CR)); }
  // Eternal Twilight: two great moth wings of crimson light, swept up and back from the shoulder blades
  { const chestY = Math.round(Wt + (top - Wt) * 0.6), zb2 = (r.backOf(tor, 0, chestY) ?? -(b.dC + 1)) - 1, g = M.part('twiWings', 'torso', [0, chestY, zb2]);
    // a forewing up and out past the shoulders, a smaller hindwing below it; a gold eye on each forewing
    const lobes = [[14, 9, 12, 9, -0.45], [9, -7, 8, 7, 0.35]];
    for (const sd of [1, -1]) for (let sx = 1; sx <= 27; sx++) for (let ty = -15; ty <= 19; ty++) {
      let best = 9;
      for (const [cx, cy, rx, ry, rot] of lobes) {
        const dx = sx - cx, dy = ty - cy, c = Math.cos(rot), sn = Math.sin(rot), qx = (dx * c + dy * sn) / rx, qy = (-dx * sn + dy * c) / ry;
        best = Math.min(best, Math.hypot(qx, qy));
      }
      if (best > 1 || sx < 3) continue;
      const eye = Math.hypot(sx - 16, ty - 10) < 2.6, eyeR = Math.hypot(sx - 16, ty - 10) < 3.6, vein = (sx + ty * 2) % 7 === 0;
      g.set(sd * sx, chestY + ty, zb2 - Math.round(sx * 0.32), glow(eye ? 0xffd0a0 : eyeR ? EL_CR_D : best > 0.84 ? EL_CR_L : vein ? 0x8a3ad0 : EL_CR));
    }
  }
}
// Cinnabar (VIOLET_APOCRYPHA; docs/characters/cinnabar.md): short, slender and pale, crimson-eyed. Quicksilver hair (silver
// with a steel sheen) cut at the jaw, and a long high tail tied with a vermilion ribbon, a brass pin through the knot (its
// own part: it swings). A brass monocle on a fine chain over her left eye. A white alchemist's coat worn open, its turned-up
// collar lined vermilion, its cuffs and hem stained vermilion, its skirts their own part (they swing); under it a black
// high-necked dress with vermilion piping and a vermilion cravat pinned with brass; black gloves; a black belt with a brass
// buckle and three vials on her right hip (vermilion, quicksilver, violet); black tights; black ankle boots with brass
// buckles. Hidden until she strikes: great claws of black and vermilion over each hand (cnClawR, cnClawL; the game shows
// them for her claw attacks). In Boiling Point: vermilion cracks of light on her cheeks and a ring of quicksilver drops
// turning behind her head (cnBoil)
const CN_VER = 0xe34234, CN_VER_D = 0x9a1a14, CN_VER_L = 0xff7a5a, CN_QS = 0xd8dde6, CN_QS_D = 0x9aa2b0, CN_QS_L = 0xf6f9ff,
  CN_INK = 0x141218, CN_INK_L = 0x26222c, CN_COAT = 0xeee8de, CN_COAT_D = 0xc9c1b2, CN_BRASS = 0xc9a24a, CN_BRASS_D = 0x8a6a2a,
  CN_SKIN = 0xf3e7e6;
// a great claw over a hand (part `name` on hand n): a black shell over the hand and wrist cracked with vermilion light,
// four long fingers curling to the palm side, spread front to back (a vertical fan when the arm strikes forward), tips
// of light; k scales it (the homunculi's own claws)
function clawHand(M, r, n, name, col, edge, tip, k = 1) {
  const s = n === 'L' ? 1 : -1, ax = s * r.armX, w = Math.round(r.Wr - 0.5), g = M.part(name, 'hand' + n, [ax, w, 0]);
  for (let y = w - 6; y <= w + 5; y++) {
    const t = (y - (w - 6)) / 11, rr = (2.2 + Math.sin(t * Math.PI) * 0.6) * Math.max(0.8, k * 0.9);
    g.disc(ax, 0, rr, y, y, (x, yy, z) => (H(x, yy, z) < 0.1 ? glow(edge) : H(x, yy, z) > 0.9 ? shade(col, 0.75) : col));
  }
  const L = Math.round(14 * k);
  for (const [dz, lk] of [[-2.6, 0.82], [-0.9, 1], [0.9, 1], [2.6, 0.86]]) {
    const n2 = Math.round(L * lk);
    for (let i = 0; i <= n2; i++) {
      const t = i / n2, y = w - 6 - i, x = ax - s * Math.round(t * t * 3.2), z = Math.round(dz * (1 + t * 0.35));
      const rr = t < 0.7 ? 1 : 0;
      for (let dx = -rr; dx <= rr; dx++) for (let dd = -rr; dd <= rr; dd++) if (Math.abs(dx) + Math.abs(dd) <= rr) g.set(x + dx, y, z + dd, i >= n2 - 1 ? glow(tip) : dx === -s ? glow(edge) : col);
    }
  }
  for (let i = 0; i <= Math.round(6 * k); i++) g.set(ax + s * (2 + Math.round(i * 0.2)), w - 3 - i, 3 + Math.round(i * 0.4), i >= Math.round(6 * k) - 1 ? glow(tip) : col);   // the thumb
  return g;
}
function cinnabarGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ } = r, hd = P.head.grid;
  // the hair: a steel sheen through the silver
  hd.paint((x, y, z) => !r.inSkull(x, y, z) && H(x, y, z) < 0.18, (x, y, z) => (H(x, y, z) < 0.06 ? CN_QS_L : CN_QS_D));
  // the tail: high on the back of the crown, out and down to between the shoulder blades
  const ty = B + HR - 1, tz = (r.backOf(hd, 0, ty) ?? -6) - 1, tl = M.part('hairTail', 'head', [0, ty, tz]);
  tl.ell(0, ty, tz, 1.8, 1.8, 1.6, (x, y, z) => (H(x, y, z) < 0.3 ? CN_QS_D : CN_QS));
  for (let x = -4; x <= 4; x++) tl.set(x, ty + 1, tz - 1, Math.abs(x) === 4 ? CN_VER : CN_BRASS);        // the brass pin
  for (const [x, y] of [[-1, ty - 2], [1, ty - 2], [-2, ty - 3], [2, ty - 3], [0, ty - 2]]) tl.set(x, y, tz - 1, CN_VER);   // the ribbon
  for (let i = 0; i < 30; i++) {
    const t = i / 29, y = ty - 3 - i, z = tz - 1 + 2.5 * t - 2.6 * Math.sin(t * Math.PI) - 0.5, rx = 1.7 - t * 0.9, rz = 1.4 - t * 0.6;
    tl.ell(0, y, z, Math.max(0.6, rx), 0.8, Math.max(0.6, rz), (xx, yy, zz) => (i >= 27 ? CN_QS_L : H(xx, yy, zz) < 0.22 ? CN_QS_D : (i % 5 === 2 && xx === 0) ? CN_QS_L : CN_QS));
  }
  // the monocle over her left eye (+x), a brass chain to behind the ear
  { const cx = 2.5, cy = B + 7;
    for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; hd.set(Math.round(cx + Math.cos(t) * 2.1), Math.round(cy + Math.sin(t) * 2.1), FZ + 1, a % 4 === 0 ? CN_BRASS_D : CN_BRASS); }
    for (let i = 0; i <= 6; i++) if (i % 2 === 0) hd.set(Math.round(cx + 2 + i * 0.45), Math.round(cy - 2 - i * 0.5), FZ - Math.round(i * 0.7), CN_BRASS); }
  // the dress (black, vermilion piping down the front) and the coat over it (white, open at the front, lapels)
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    const front = z >= 1;
    if (front && Math.abs(x) <= 1) return x === 0 && y < top - 2 ? CN_VER : noise(CN_INK, x, y, z, 0.12);
    if (front && Math.abs(x) === 2) return y > Wt + 3 ? CN_COAT_D : CN_COAT;                                  // the lapels
    return H(x, y, z) < 0.08 ? CN_COAT_D : CN_COAT;
  });
  // the turned-up collar: white outside, vermilion inside, open at the throat; the cravat and its pin
  for (let y = top; y <= top + 3; y++) {
    const k = y - top, rx = r.chestX * 0.62 + 0.5 - k * 0.12, rz = b.dC + 0.5;
    for (let a = 0; a < 56; a++) {
      const t = a / 56 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz - 0.6);
      if (z > -1 && Math.abs(x) <= 1 + k * 0.7) continue;
      tor.set(x, y, z, z > 0 && k >= 1 ? CN_VER : k === 3 ? CN_COAT_D : CN_COAT);
    }
  }
  { const z = (r.frontOf(tor, 0, top - 1) ?? b.dC) + 1;
    tor.ell(0, top - 1, z, 1.3, 1.0, 0.8, CN_VER); for (const [x, y] of [[-1, top - 3], [1, top - 3], [0, top - 2], [-1, top - 4], [1, top - 4]]) tor.set(x, y, z, x === 0 ? CN_VER : CN_VER_D);
    tor.set(0, top - 1, z + 1, CN_BRASS); }
  // the arms: the coat's sleeves; the cuffs turned back and stained vermilion; black gloves below
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX;
    P['uArm' + n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.08 ? CN_COAT_D : CN_COAT));
    P['fArm' + n].grid.paint(() => true, (x, y, z) => (y <= r.Wr + 0.5 ? CN_INK_L : y <= r.Wr + 3 ? (H(x, y, z) < 0.45 ? CN_VER_D : CN_VER) : H(x, y, z) < 0.08 ? CN_COAT_D : CN_COAT));
    P['fArm' + n].grid.disc(ax, 0, b.foR + 0.7, Math.round(r.Wr + 1), Math.round(r.Wr + 2), (x, y, z) => (H(x, y, z) < 0.4 ? CN_VER_D : CN_COAT_D));
    if (P['hand' + n]) P['hand' + n].grid.paint(() => true, () => CN_INK_L);
  }
  // the hips: the dress's skirt, the belt and its buckle, the vials on her right hip
  hips.paint((x, y, z) => outer(hips, x, y, z), (x, y, z) => (y >= Wt - 1 ? (z > 1 && Math.abs(x) <= 1 ? CN_BRASS : CN_INK_L) : noise(CN_INK, x, y, z, 0.14)));
  for (const [i, c] of [[0, CN_VER], [1, CN_QS], [2, 0x8a4ad0]]) {
    const x = -(b.hipW + 1), z = -1 + i * 1.6;
    hips.box(x, Wt - 5, Math.round(z), x, Wt - 3, Math.round(z), glow(c)); hips.set(x, Wt - 2, Math.round(z), CN_BRASS_D);
  }
  // the coat's skirts: round her from the waist to above the knee, open at the front, the hem stained
  { const bot = Math.round(r.K + 3), sk = M.part('cape', 'hips', [0, Wt, 0]);
    for (let y = bot; y <= Wt; y++) {
      const t = (Wt - y) / Math.max(1, Wt - bot), rx = b.hipW + 1.3 + t * 1.6, rz = b.dW + 1.4 + t * 1.3;
      for (let a = 0; a < 72; a++) {
        const th = a / 72 * TAU, x = Math.round(Math.sin(th) * rx), z = Math.round(Math.cos(th) * rz);
        if (z > 0 && Math.abs(x) < 2.2 + t * 1.2) continue;                                               // open in front
        const hem = y <= bot + 1, stain = hem && H(x, y, z) < 0.5;
        sk.set(x, y, z, stain ? CN_VER_D : hem ? CN_COAT_D : (z > 0 && Math.abs(x) < 3.4 + t * 1.2) ? CN_VER : H(x, y, z) < 0.07 ? CN_COAT_D : CN_COAT);
      }
    }
  }
  // the legs: black tights; ankle boots with brass buckles
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
    th.paint(() => true, (x, y, z) => noise(CN_INK, x, y, z, 0.1));
    sh.paint(() => true, (x, y, z) => (y <= 6 ? (y === 5 && z > 0 ? CN_BRASS : CN_INK_L) : noise(CN_INK, x, y, z, 0.1)));
    const ft = P['foot' + n]; if (ft) ft.grid.paint(() => true, (x, y, z) => (y === 0 ? 0x0a090c : CN_INK_L));
  }
  // the claws
  clawHand(M, r, 'R', 'cnClawR', CN_INK, CN_VER, CN_VER_L);
  clawHand(M, r, 'L', 'cnClawL', CN_INK, CN_VER, CN_VER_L);
  // Boiling Point: cracks of vermilion light on her cheeks, a ring of quicksilver drops behind her head
  { const g = M.part('cnBoil', 'head', [0, B + 7, 0]);
    for (const s2 of [1, -1]) for (const [dx, dy] of [[4, 4], [5, 3], [4, 2], [5, 5], [3, 5]]) g.set(s2 * dx, B + dy, FZ + 1, glow(dx === 5 && dy === 3 ? CN_VER_L : CN_VER));
    const zb = (r.backOf(hd, 0, B + 8) ?? -7) - 3;
    for (let a = 0; a < 40; a++) { const t = a / 40 * TAU; g.set(Math.round(Math.cos(t) * 10), Math.round(B + 8 + Math.sin(t) * 10), zb, glow(a % 4 === 0 ? CN_QS_L : a % 2 ? CN_VER_D : CN_VER)); }
    for (let a = 0; a < 10; a++) { const t = a / 10 * TAU; g.ell(Math.round(Math.cos(t) * 10), Math.round(B + 8 + Math.sin(t) * 10), zb, 0.9, 0.9, 0.9, glow(CN_QS_L)); } }
}
// the homunculi (game.js "the hungry theorem": drawn see-through and tinted in their own colour; built like people, so
// they're posed like people). Albedo: small, crouched, a blank porcelain mask, long claws on both hands, torn ribbons.
// Rubedo: a lean runner, a horned half-mask, one great claw, a scarf of red light that streams behind. Nigredo: tall and
// broad, hooded, a heavy cloak, great fists of black iron. Pavo: tall and slender, a crystal diadem, a fan of crystal
// feathers spread behind like a peacock's tail, each with an eye
function phMask(M, r, col, eye, horns) {
  const { B, W, FZ } = r, hd = M.parts.head.grid;
  for (let x = -W + 1; x <= W - 1; x++) for (let y = B + 1; y <= B + 11; y++) {
    const z = r.frontOf(hd, x, y); if (z == null) continue;
    const slit = (Math.abs(x) >= 1 && Math.abs(x) <= 3 && (y === B + 7 || y === B + 6));
    hd.set(x, y, z + 1, slit ? glow(eye) : Math.abs(x) === W - 1 ? shade(col, 0.85) : col);
  }
  if (horns) for (const s of [1, -1]) for (let i = 0; i < 6; i++) hd.set(s * (W - 1 + Math.round(i * 0.4)), B + 12 + i, FZ - 2 - Math.round(i * 0.5), i > 3 ? glow(eye) : shade(col, 0.8));
}
function phAlbedoGear(M, r) {
  const P = M.parts, c = 0xf4f2f8, c2 = 0xc8c8d4;
  phMask(M, r, 0xffffff, 0x9ad8ff, false);
  for (const n of ['torso', 'hips', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) if (P[n]) P[n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.2 ? c2 : c));
  clawHand(M, r, 'R', 'phClawR', 0xe8e8f0, 0x9ad8ff, 0xffffff, 0.8); clawHand(M, r, 'L', 'phClawL', 0xe8e8f0, 0x9ad8ff, 0xffffff, 0.8);
  const sc = M.part('scarf', 'torso', [0, r.topRow, 0]);
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) sc.set(s * (2 + Math.round(i * 0.3)), r.topRow - i, -(r.b.dC + 2) - Math.round(i * 0.4), i & 1 ? c2 : c);
}
function phRubedoGear(M, r) {
  const P = M.parts, c = 0xd02a30, c2 = 0x8a1418;
  phMask(M, r, 0x4a0a10, 0xffb040, true);
  for (const n of ['torso', 'hips', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) if (P[n]) P[n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.25 ? c2 : c));
  clawHand(M, r, 'R', 'phClawR', 0x5a0a10, 0xffb040, 0xfff0c0, 1.1);
  const sc = M.part('scarf', 'torso', [0, r.topRow, 0]);
  for (let i = 0; i < 16; i++) for (const dx of [-1, 0, 1]) sc.set(dx, r.topRow + 1 - Math.round(i * 0.35), -(r.b.dC + 2) - i, glow(i > 11 ? 0xffb040 : 0xe34234));
}
function phNigredoGear(M, r) {
  const P = M.parts, c = 0x2a1e38, c2 = 0x140e1e;
  hood(M, r, c, c2);
  for (const n of ['torso', 'hips', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) if (P[n]) P[n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.25 ? c2 : c));
  cape(M, r, c, 0x5a3a80, r.K - 6);
  const hd = P.head.grid; for (const s of [1, -1]) hd.set(s * 2, r.B + 7, r.FZ, glow(0xb07aff));
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, w = Math.round(r.Wr - 0.5), g = M.part('phFist' + n, 'hand' + n, [ax, w, 0]);
    g.box(ax - 3, w - 8, -3, ax + 3, w + 2, 4, (x, y, z) => (y === w - 8 || Math.abs(x - ax) === 3 ? 0x0a080e : (y - w) % 3 === 0 ? 0x5a3a80 : 0x1e1626));
  }
}
function phPavoGear(M, r) {
  const P = M.parts, c = 0x2a90d8, c2 = 0x14507a, G = 0x3ad8a0;
  for (const n of ['torso', 'hips', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) if (P[n]) P[n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.22 ? c2 : c));
  const { B, HR, W } = r, hd = P.head.grid;
  for (let x = -W; x <= W; x++) { const h = Math.max(0, 4 - Math.abs(x)); for (let k = 0; k <= h; k++) hd.set(x, B + HR + 1 + k, (r.frontOf(hd, x, B + HR) ?? 3) - 1, glow(k === h ? 0xd8f0ff : c)); }   // the diadem
  const tor = P.torso.grid, cy = Math.round(r.Wt + (r.topRow - r.Wt) * 0.4), zb = (r.backOf(tor, 0, cy) ?? -3) - 1, fan = M.part('fan', 'torso', [0, cy, zb]);
  for (let f = 0; f < 9; f++) {
    const a = (-0.5 + f / 8) * 2.2, len = 24 - Math.abs(f - 4) * 1.5;
    for (let i = 0; i < len; i++) {
      const x = Math.round(Math.sin(a) * i), y = cy + Math.round(Math.cos(a) * i * 0.95), z = zb - 1 - Math.round(i * 0.18);
      fan.set(x, y, z, i > len - 4 ? (i > len - 2 ? glow(0xffd84a) : glow(G)) : (i & 1) ? c : glow(0x8ad0ff));
    }
  }
}
// Palimpsest (the SHAPESHIFTER; docs/characters/palimpsest.md), they/them. Humanoid Form: slender and androgynous, warm
// brown skin with an iridescent sheen, violet eyes; midnight-purple hair framing the face to the jaw and falling to the
// shoulders behind, magenta then silver at the ends, which come apart into floating droplets (psDrops). A charcoal high-collared undersuit, its throat open on luminous collarbone
// marks; a circle of violet light at the sternum. A long asymmetrical ivory coat (to mid-calf on the left, the knee on the
// right) worn open, lined deep violet, silver at the cuffs; a wide violet sash with a tail. Black tapered trousers;
// charcoal boots trimmed silver; a silver mark of light on the back of each hand. Two little geometric tiles float over
// the shoulders (psOrnL, psOrnR). Spring Tide's parts, hidden until it starts: wings of liquid starlight (psWings), a thin
// crown of geometry over the head (psCrown), a mantle of light over the shoulders (psMantle)
const PS_SKIN = 0x8a5a44, PS_HAIR = 0x2a1848, PS_HAIR_L = 0x4a2a78, PS_MAG = 0xc83a9a, PS_SIL = 0xd8dce8, PS_IV = 0xeee8dc, PS_IV_D = 0xc8c0b0,
  PS_LIN = 0x3a1a6a, PS_VIO = 0x6a2ad0, PS_VIO_L = 0xb48aff, PS_VIO_D = 0x2a0e52, PS_CHAR = 0x2a2a30, PS_CHAR_L = 0x3a3a44, PS_BLK = 0x141218,
  PS_GOLD = 0xe8c878, PS_TURQ = 0x2ad8c8;
// a small floating tile: a flat diamond of light (k its size)
function psTile(g, cx, cy, cz, k, col, edge) {
  for (let dy = -k; dy <= k; dy++) { const w = k - Math.abs(dy); for (let dx = -w; dx <= w; dx++) g.set(cx + dx, cy + dy, cz, glow(Math.abs(dx) === w || Math.abs(dy) === k ? edge : col)); }
}
function palimpsestGear(M, r) {
  const P = M.parts, b = r.b, tor = P.torso.grid, hips = P.hips.grid, top = r.topRow, Wt = r.Wt, { B, W, HR, FZ } = r, hd = P.head.grid, cx = r.chestX;
  // the hair: midnight purple, magenta toward the ends, silver at the very ends (the face-framing locks end at the jaw; behind,
  // it falls to the shoulders (style 'shoulder'), its ends coloured there (L.tips))
  hd.paint((x, y, z) => !r.inSkull(x, y, z) && hd.get(x, y, z) !== r.skin, (x, y, z) => {
    if (z < r.hcz && y <= B + 3) return H(x, y, z) < 0.12 ? PS_HAIR_L : PS_HAIR;
    if (y <= B + 1) return y <= B ? PS_SIL : PS_MAG;
    if (y <= B + 3) return H(x, y, z) < 0.5 ? PS_MAG : PS_HAIR_L;
    return H(x, y, z) < 0.12 ? PS_HAIR_L : PS_HAIR;
  });
  // (the face-framing locks end in a few droplets beside the jaw)
  { const g = M.part('psDropsF', 'head', [0, B, 0]);
    for (const s2 of [1, -1]) for (let i = 0; i < 3; i++) g.set(s2 * (W + 1), B + 1 - i * 2, FZ - 1 - i, glow(i === 1 ? PS_MAG : PS_SIL));
  }
  // the undersuit (charcoal, a high collar open at the throat on the luminous collarbone marks) and the coat over it (ivory,
  // open in front: the violet lining shows at its edges), the core of light at the sternum
  const chestY = Math.round(Wt + (top - Wt) * 0.62);
  // (the hair that falls down the back is on the torso: kept aside from the coat and the collar, put back over them after)
  const hairCols = new Set([PS_HAIR, r.hairD, tint(PS_HAIR, 0.22), PS_SIL, PS_MAG]), backHair = [];
  tor.paint((x, y, z) => { const c = tor.get(x, y, z); if (z < 0 && hairCols.has(c)) backHair.push([x, y, z, c]); return false; }, () => 0);
  tor.paint((x, y, z) => outer(tor, x, y, z) && y >= Wt, (x, y, z) => {
    const front = z >= 1, ax = Math.abs(x), lap = 2 + (x > 0 ? 1 : 0);                       // (asymmetrical: wider on the left)
    if (front && ax <= lap - 1) return y >= top - 2 && ax <= 1 ? r.skin : (H(x, y, z) < 0.1 ? PS_CHAR_L : PS_CHAR);
    if (front && ax === lap) return PS_LIN;
    return H(x, y, z) < 0.08 ? PS_IV_D : PS_IV;
  });
  for (const s2 of [1, -1]) for (let i = 0; i < 3; i++) { const z = r.frontOf(tor, s2 * (1 + i), top - 2 - Math.round(i * 0.4)); if (z != null) tor.set(s2 * (1 + i), top - 2 - Math.round(i * 0.4), z, glow(PS_VIO_L)); }
  // the high collar: charcoal, a silver rim, open at the throat
  for (let y = top; y <= top + 2; y++) {
    const rx = cx * 0.55 + 0.6, rz = b.dC * 0.85;
    for (let a = 0; a < 48; a++) { const t = a / 48 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz - 0.3); if (z > 0 && Math.abs(x) <= 1) continue; tor.set(x, y, z, y === top + 2 ? PS_SIL : PS_CHAR); }
  }
  for (const [x, y, z, c] of backHair) tor.set(x, y, z, c);
  // the ends come apart: droplets under the hair behind, floating (glowing silver and magenta)
  if (backHair.length) {
    const bot = Math.min(...backHair.map(h => h[1])), g = M.part('psDrops', 'torso', [0, bot, 0]);
    for (let i = 0; i < 12; i++) {
      const x = Math.round((i / 11 - 0.5) * 2 * (W - 1)), col = backHair.filter(h => h[0] === x), z = (col.length ? Math.min(...col.map(h => h[2])) : -4) - (i % 2);
      const y = (col.length ? Math.min(...col.map(h => h[1])) : bot) - 2 - (i % 3) - (i % 5 === 0 ? 2 : 0);
      g.set(x, y, z, glow(i % 3 === 0 ? PS_SIL : PS_MAG));
      if (i % 4 === 1) g.set(x, y - 2, z, glow(PS_VIO_L));
    }
  }
  { const z = (r.frontOf(tor, 0, chestY) ?? b.dC) + 1;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) { const d = Math.hypot(dx, dy); if (d <= 2.3) tor.set(dx, chestY + dy, z, glow(d < 0.9 ? 0xffffff : d < 1.6 ? PS_VIO_L : PS_VIO)); } }
  // the arms: ivory sleeves, the cuffs turned back (violet, a silver rim); the hands bare, a silver mark on the back of each
  for (const n of ['L', 'R']) {
    const s2 = n === 'L' ? 1 : -1, ax = s2 * r.armX;
    P['uArm' + n].grid.paint(() => true, (x, y, z) => (H(x, y, z) < 0.08 ? PS_IV_D : PS_IV));
    P['fArm' + n].grid.paint(() => true, (x, y, z) => (y <= r.Wr + 2.5 ? (y >= r.Wr + 2 ? PS_SIL : PS_LIN) : H(x, y, z) < 0.08 ? PS_IV_D : PS_IV));
    P['fArm' + n].grid.disc(ax, 0, b.foR + 0.6, Math.round(r.Wr + 1), Math.round(r.Wr + 2), (x, y, z) => (y >= r.Wr + 2 ? PS_SIL : PS_LIN));
    if (P['hand' + n]) { const hg = P['hand' + n].grid, w = Math.round(r.Wr - 2); const zb = r.backOf(hg, ax, w); if (zb != null) hg.set(ax, w, zb, glow(PS_SIL)); }
  }
  // the sash: wide and violet, a silver line; its tail hangs at the left hip
  for (let y = Wt - 3; y <= Wt; y++) hips.paint((x, yy, z) => yy === y && outer(hips, x, yy, z), (x, yy, z) => (yy === Wt - 1 ? PS_SIL : PS_VIO));
  hips.paint((x, y, z) => outer(hips, x, y, z) && y < Wt - 3, (x, y, z) => noise(PS_BLK, x, y, z, 0.12));
  { const zf = r.frontOf(hips, b.hipW - 1, Wt - 2) ?? b.dW, g = M.part('sash', 'hips', [b.hipW - 1, Wt - 3, zf]);
    for (let i = 0; i < 12; i++) for (const dx of [0, 1]) g.set(b.hipW - 1 + dx + Math.round(i * 0.15), Wt - 3 - i, zf + 1, i === 11 ? PS_SIL : (i % 4 === 3 ? PS_VIO_D : PS_VIO)); }
  // the coat's skirts: open in front, lined violet; to mid-calf on the left (+x), to the knee on the right
  { const sk = M.part('cape', 'hips', [0, Wt, 0]), botL = Math.round(r.K - 6), botR = Math.round(r.K + 1);
    for (let y = botL; y <= Wt - 1; y++) {
      const t = (Wt - y) / Math.max(1, Wt - botL), rx = b.hipW + 1.2 + t * 2.0, rz = b.dW + 1.3 + t * 1.6;
      for (let a = 0; a < 80; a++) {
        const th = a / 80 * TAU, x = Math.round(Math.sin(th) * rx), z = Math.round(Math.cos(th) * rz);
        if (y < (x > 0 ? botL : botR)) continue;
        const open = 2.0 + t * 2.4;
        if (z > 0 && Math.abs(x) < open) continue;
        const hem = y <= (x > 0 ? botL : botR) + 1, edge = z > 0 && Math.abs(x) < open + 1.2;
        sk.set(x, y, z, edge ? PS_LIN : hem ? PS_SIL : H(x, y, z) < 0.07 ? PS_IV_D : PS_IV);
      }
    } }
  // the legs: black tapered trousers; charcoal boots, a silver trim at the top
  for (const n of ['L', 'R']) {
    const th = P['thigh' + n].grid, sh = P['shin' + n].grid, bt = Math.round(3 + (r.K - 3) * 0.5);
    th.paint(() => true, (x, y, z) => noise(PS_BLK, x, y, z, 0.1));
    sh.paint(() => true, (x, y, z) => (y === bt ? PS_SIL : y < bt ? (H(x, y, z) < 0.15 ? PS_CHAR_L : PS_CHAR) : noise(PS_BLK, x, y, z, 0.1)));
    const ft = P['foot' + n]; if (ft) ft.grid.paint(() => true, (x, y, z) => (y === 0 ? 0x0a090c : PS_CHAR));
  }
  // the tiles over the shoulders (on the torso: they float, the arms swing under them)
  for (const n of ['L', 'R']) {
    const s2 = n === 'L' ? 1 : -1, g = M.part('psOrn' + n, 'torso', [s2 * (r.armX + 1), r.Sh + 4, 0]);
    psTile(g, s2 * (r.armX + 1), r.Sh + 4, 0, 2, PS_VIO, PS_SIL);
  }
  // Spring Tide: wings of liquid starlight from the shoulder blades, the crown, the mantle
  { const zb = (r.backOf(tor, 0, chestY) ?? -4) - 1, g = M.part('psWings', 'torso', [0, chestY, zb]);
    for (const s2 of [1, -1]) for (let f = 0; f < 6; f++) {
      const a = 0.25 + f * 0.24, len = 30 - f * 3;
      for (let i = 2; i < len; i++) {
        const x = s2 * Math.round(Math.cos(a) * i * 0.95 + 1), y = chestY + 2 + Math.round(Math.sin(a) * i * 0.9) - (f > 3 ? Math.round(i * 0.25) : 0), z = zb - 1 - Math.round(i * 0.12);
        g.set(x, y, z, glow(i > len - 3 ? PS_SIL : f % 2 ? PS_VIO_L : (i % 7 === 3 ? 0xffffff : PS_TURQ)));
      }
    } }
  { const g = M.part('psCrown', 'head', [0, B + HR + 3, 0]), cy = B + HR + 3;
    for (let a = 0; a < 40; a++) { const t = a / 40 * TAU, x = Math.round(Math.cos(t) * (W + 1)), z = Math.round(Math.sin(t) * (W + 1) - 0.5); g.set(x, cy, z, glow(PS_GOLD)); if (a % 5 === 0) { g.set(x, cy + 1, z, glow(PS_SIL)); g.set(x, cy + 2, z, glow(PS_VIO_L)); } } }
  { const g = M.part('psMantle', 'torso', [0, top, 0]);
    for (let y = top - 3; y <= top + 1; y++) {
      const rx = cx + 2.6 - (y - top) * 0.6, rz = b.dC + 1.6;
      for (let a = 0; a < 64; a++) { const t = a / 64 * TAU, x = Math.round(Math.sin(t) * rx), z = Math.round(Math.cos(t) * rz); if (z > 1 && Math.abs(x) < 3) continue; if ((a + y) % 3 === 0) g.set(x, y, z, glow(y === top - 3 ? PS_SIL : PS_VIO_L)); }
    } }
}
// Palimpsest's Primordial Form: a tall teardrop of dark iridescent liquid, its point up, spreading into a pool where it meets
// the floor: violet, darker toward the pool, lighter on the upper front, stars inside it (points of white and pale gold,
// flecks of turquoise and magenta). A diamond core of gold and white light in its chest. Two crescent eyes, curved like
// closed smiling eyes, high on the point. Its arms are tendrils that taper to a point; there are no legs (the pool hides
// them). Never round, never blue, no dot eyes. (Built on the small frame: about three-quarters of the Humanoid's height.)
// Spring Tide: a crown of geometry over the point, wings of starlight (psCrown, psWings)
function palimpsestPGear(M, r) {
  const P = M.parts, b = r.b, Wt = r.Wt, Sh = r.Sh;
  for (const n of Object.keys(P)) { carve(P[n].grid, () => true); for (const v in P[n].variants || {}) carve(P[n].variants[v], () => true); }   // (the face's eyes and mouth too)
  const star = (x, y, z) => { const h = H(x * 3 + 7, y * 5 + 1, z * 7 + 3); return h < 0.03 ? glow(h < 0.012 ? PS_GOLD : 0xffffff) : h < 0.045 ? glow(h < 0.04 ? PS_TURQ : PS_MAG) : null; };
  const body = (y, z, hi) => star(0, y, z) ?? 0;
  const col = (x, y, z, top) => {
    const s0 = star(x, y, z); if (s0 != null) return s0;
    const t = Math.min(1, y / top), up = z > 0 && y > top * 0.45 ? 0.35 : 0;
    const h = H(x, y, z);
    return h < 0.1 ? PS_VIO_D : mix(PS_VIO_D, PS_VIO, Math.min(1, t * 1.2 + up * (h < 0.5 ? 1 : 0.4)));
  };
  // the radius at height y (rows): the pool, the swell, the taper to the point
  // (a teardrop, its point up: a pool, the swell low down, narrowing to the shoulders, a dome drawn up into the point)
  const T = Sh + 13, R = y => (y <= 1 ? 11.5 : y <= 2 ? 10.2 : y <= 12 ? 8.2 + (y - 3) * 0.2 : y <= Sh ? 10.0 - (y - 12) * (4.0 / (Sh - 12))
    : Math.max(0.5, 6.0 * Math.sqrt(Math.max(0, 1 - ((y - Sh) / (T - Sh)) ** 1.6))));
  const lean = y => (y > Sh + 4 ? -Math.round((y - (Sh + 4)) ** 1.6 * 0.1) : 0);      // (the point curls back a little)
  const fill = (g, y0, y1) => {
    for (let y = y0; y <= y1; y++) {
      const rr = R(y), rz = rr * (y <= 2 ? 0.9 : 0.82), zc = lean(y);
      for (let x = -Math.ceil(rr); x <= Math.ceil(rr); x++) for (let z = -Math.ceil(rz); z <= Math.ceil(rz); z++) {
        if ((x / (rr + 0.4)) ** 2 + (z / (rz + 0.4)) ** 2 > 1) continue;
        g.set(x, y, z + zc, col(x, y, z, T));
      }
    }
  };
  fill(P.hips.grid, 0, Wt - 1); fill(P.torso.grid, Wt, Sh - 1); fill(P.head.grid, Sh, T);
  // the pool's rim: lighter, a few droplets standing off it
  P.hips.grid.paint((x, y, z) => y === 1 && Math.hypot(x, z / 0.9) > 10.5, () => PS_VIO);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; P.hips.grid.set(Math.round(Math.cos(a) * 13.5), 0, Math.round(Math.sin(a) * 11.5), glow(i % 3 ? PS_VIO_L : PS_TURQ)); }
  // the diamond core in the chest
  { const tor = P.torso.grid, cy = Math.round(Wt + (Sh - Wt) * 0.42), z = (r.frontOf(tor, 0, cy) ?? 5) + 1;
    for (let dy = -4; dy <= 4; dy++) { const w = Math.round((4 - Math.abs(dy)) * 0.75); for (let dx = -w; dx <= w; dx++) tor.set(dx, cy + dy, z, glow(Math.abs(dx) === w || Math.abs(dy) === 4 ? PS_GOLD : dx === 0 || dy === 0 ? 0xffffff : 0xfff2c8)); }
    for (let a = 0; a < 28; a++) { const t = a / 28 * TAU, x = Math.round(Math.cos(t) * 4.6), y = cy + Math.round(Math.sin(t) * 5.6); const zz = r.frontOf(tor, x, y); if (zz != null && a % 2 === 0) tor.set(x, y, zz, glow(PS_VIO_L)); } }
  // the crescent eyes, high on the point: two arcs bowed upward
  { const hd = P.head.grid, ey = Sh + 4;
    for (const s2 of [1, -1]) for (let dx = -3; dx <= 3; dx++) {
      const ax = Math.abs(dx), x = s2 * 3 + dx, y = ey + (ax <= 1 ? 2 : ax === 2 ? 1 : 0);
      for (const yy of ax <= 2 ? [y, y - 1] : [y]) { const z = r.frontOf(hd, x, yy); if (z != null) hd.set(x, yy, z + 1, glow(ax === 3 || yy < y ? PS_VIO_L : 0xfff6dc)); }
    } }
  // the tendrils: from the sides of the mass, tapering to a point past where a hand would be
  for (const n of ['L', 'R']) {
    const s2 = n === 'L' ? 1 : -1, ax = s2 * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, hg = P['hand' + n].grid;
    for (let y = Math.round(r.E); y <= Sh; y++) { const t = (Sh - y) / Math.max(1, Sh - r.E), rr = 2.6 - t * 0.5; ua.disc(ax - s2 * 1.2 * (1 - t), 0, rr, y, y, (x, yy, z) => col(x, yy + 10, z, T)); }
    for (let y = Math.round(r.Wr); y < r.E; y++) { const t = (r.E - y) / Math.max(1, r.E - r.Wr), rr = 2.0 - t * 0.6; fa.disc(ax, 0, rr, y, y, (x, yy, z) => col(x, yy + 10, z, T)); }
    for (let i = 0; i <= 7; i++) { const y = Math.round(r.Wr) - 1 - i, rr = 1.4 - i * 0.18; if (rr < 0.45) hg.set(ax, y, 0, glow(PS_VIO_L)); else hg.disc(ax, 0, rr, y, y, (x, yy, z) => col(x, yy + 10, z, T)); }
    // a couple of droplets turning round the tendril's root
    ua.set(ax + s2 * 3, Sh - 1, 2, glow(PS_VIO_L));
  }
  // Spring Tide: the crown over the point, wings of starlight from its back
  { const g = M.part('psCrown', 'head', [0, T + 2, lean(T)]), cy = T + 2, z0 = lean(T);
    for (let a = 0; a < 32; a++) { const t = a / 32 * TAU, x = Math.round(Math.cos(t) * 4), z = z0 + Math.round(Math.sin(t) * 3.4); g.set(x, cy, z, glow(PS_GOLD)); if (a % 4 === 0) g.set(x, cy + 1, z, glow(PS_SIL)); } }
  { const tor = P.torso.grid, cy = Math.round(Wt + (Sh - Wt) * 0.5), zb = (r.backOf(tor, 0, cy) ?? -5) - 1, g = M.part('psWings', 'torso', [0, cy, zb]);
    for (const s2 of [1, -1]) for (let f = 0; f < 5; f++) {
      const a = 0.3 + f * 0.26, len = 24 - f * 3;
      for (let i = 2; i < len; i++) g.set(s2 * Math.round(Math.cos(a) * i + 2), cy + Math.round(Math.sin(a) * i * 0.85), zb - 1 - Math.round(i * 0.1), glow(i > len - 3 ? PS_SIL : f % 2 ? PS_VIO_L : PS_TURQ));
    } }
}
const lerpG = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));

export const LOOKS = {
  samurai: { L: { h: 1, skin: 1, hair: 'black', style: 'topknot', eye: 0x3a2a20, shirt: 0x2c3460, legs: 0x262a40, boots: 0x2a2226, sleeve: 0x2c3460 },
    gear: (M, r) => { samuraiArmour(M, r, 0x9a2028, 0xd8c070); headband(M, r, 0xe8e2d4, true); scabbard(M, r, 0x1e1a22); weapon(M, r, 'R', 'katana'); } },
  knight: { L: { big: true, skin: 0, hair: 'chestnut', style: 'short', eye: 0x4568b4, shirt: 0xb8bcc4, legs: 0xb8bcc4, boots: 0x8a8e96, gloves: 0x9a9ea6 },
    gear: (M, r) => { plateArmour(M, r, 0xb4bac4, GOLD); surcoat(M, r, 0x2a4a9a, GOLD, 'cross', 0xf4f0e6); knightHelm(M, r, 0xb4bac4, 0x2a4a9a); cape(M, r, 0x23408a, GOLD, r.K - 6); weapon(M, r, 'R', 'longsword'); shield(M, r, 'heater', 0x2a4a9a, 0xf4f0e6); } },
  archer: { L: { fem: true, skin: 1, hair: 'red', style: 'braid', eye: 0x3f7c4e, freckles: true, shirt: 0x5a6a3a, legs: 0x4a3a2a, boots: 0x5a3a24, sleeve: 0x4a5a30, ribbon: 0x3a5a2a },
    gear: (M, r) => { leatherBits(M, r, 0x7a5030); belt(M, r, LEATHER_D, BRASS); hood(M, r, 0x3e5a2c, 0x2a3a1e); cape(M, r, 0x3e5a2c, 0x2e4420, r.Hp - 6); quiver(M, r); weapon(M, r, 'L', 'bow'); } },
  monk: { L: { skin: 2, style: 'shaved', hair: 'black', eye: 0x3a2a20, shirt: 0xe08a2a, legs: 0xc8701e, boots: 0x6a4a2a, sleeve: 0xe08a2a },
    gear: (M, r) => { beads(M, r, 0x6a3a1e, 0xc8302a); belt(M, r, 0x8a2a1e, 0x8a2a1e); wraps(M, r, 'L', 0xece2c8); wraps(M, r, 'R', 0xece2c8); } },
  viking: { L: { fem: true, h: 2, skin: 0, hair: 'blond', style: 'twinbraids', eye: 0x4a7aa8, shirt: 0x6a4a3a, legs: 0x4a3a2a, boots: 0x5a4030, sleeve: 0x6a4a3a, ribbon: 0x8a2a22 },
    gear: (M, r) => { leatherBits(M, r, 0x5a3a24); furMantle(M, r, 0x8a7a64); belt(M, r, LEATHER_D, BRONZE_L); vikingHelm(M, r, 0x8a8e96, BRONZE); weapon(M, r, 'R', 'axe'); shield(M, r, 'round', 0x9a2a22, 0xe8dcc4); } },
  shinobi: { L: { skin: 1, hair: 'black', style: 'short', eye: 0x8a3a2a, shirt: 0x22243a, legs: 0x1e2034, boots: 0x18182a, sleeve: 0x22243a, gloves: 0x1a1a28 },
    gear: (M, r) => { shinobiWrap(M, r, 0x2a2c44, 0x1e2036); scarf(M, r, 0xb02a2a); wraps(M, r, 'L', 0x2e3048); wraps(M, r, 'R', 0x2e3048); belt(M, r, 0xb02a2a, 0xb02a2a); weapon(M, r, 'R', 'tanto'); } },
  sorceress: { L: { fem: true, skin: 0, hair: 'white', style: 'long', eye: 0x8a4ad0, dress: 0x3a2266, long: true, sleeve: 0x3a2266, shirt: 0x3a2266, hat: 'witch', hatColor: 0x2e1a52, band: GOLD, lips: true },
    gear: (M, r) => { belt(M, r, GOLD, glow(0xd8b4ff)); weapon(M, r, 'R', 'staff'); } },
  paladin: { L: { fem: true, h: 1, skin: 1, hair: 'blond', style: 'crownbraid', eye: 0x6e4628, shirt: 0xd8dce4, legs: 0xd8dce4, boots: 0xa8acb4, gloves: 0xc8ccd4 },
    gear: (M, r) => { plateArmour(M, r, 0xdcdfe6, GOLD); surcoat(M, r, 0xf4efe4, GOLD, 'sun', GOLD); cape(M, r, 0xf0e8d6, GOLD, r.K - 2); weapon(M, r, 'R', 'hammer'); } },
  hoplite: { L: { big: true, skin: 2, hair: 'black', style: 'short', beard: true, eye: 0x6e4628, shirt: 0x8a2222, legs: 0xc4a888, boots: 0x6a4428, rolled: true },
    gear: (M, r) => { plateArmour(M, r, BRONZE, BRONZE_L); corinthian(M, r, BRONZE, 0xb02222); cape(M, r, 0xa02020, 0x7a1616, r.K - 4); weapon(M, r, 'R', 'spear'); shield(M, r, 'aspis'); } },
  bulwark: { scale: 1.35, L: { big: true, girth: 1.3, skin: 2, hair: 'black', style: 'short', eye: 0x3a2a20, shirt: 0x4a5434, legs: 0x3e4630, boots: 0x18181c, sleeve: 0x4a5434, tunic: false },
    gear: (M, r) => bulwarkGear(M, r) },
  myriad: { L: { big: true, h: 2, girth: 0.92, skin: 0, hair: 'grey', style: 'ponytail', beard: true, eye: 0xd89a20, shirt: COAT, legs: 0x1c1b22, boots: 0x111014, sleeve: COAT, tunic: false },
    gear: (M, r) => myriadGear(M, r) },
  ordeal: { L: { big: true, girth: 1.12, skin: 0x7a4430, hair: 0xd6d2cc, style: 'mane', beard: true, eye: 0xd8202e, shirt: 0x7a4430, sleeve: 0x7a4430, legs: TROU, boots: 0x7a4430, tunic: false },
    gear: (M, r) => ordealGear(M, r) },
  caprice: { L: { h: 1, girth: 0.9, skin: 0xd8cdd8, hair: 0x2a1c36, style: 'ponytail', ribbon: CAP_GOLD, eye: 0xc89a30, shirt: IVORY, sleeve: IVORY, legs: 0x5a5a64, boots: 0x16141a, gloves: 0xf4f2ec, tunic: false },
    gear: (M, r) => capriceGear(M, r) },
  halcyon: { L: { h: 1, girth: 0.86, skin: 0x2a3a3e, hair: 0x1a1a1e, style: 'shaved', eye: JADE, shirt: TEAL, sleeve: TEAL, legs: TEAL_D, boots: TEAL_D, gloves: 0x182426, tunic: false },
    gear: (M, r) => halcyonGear(M, r) },
  crucible: { scale: 1.18, L: { big: true, girth: 1.18, skin: 0x5a3626, hair: 'grey', style: 'shaved', beard: true, eye: 0x3a2a20, shirt: VEST, sleeve: 0x5a3626, legs: CRU_TROU, boots: 0x18181c, tunic: false },
    gear: (M, r) => crucibleGear(M, r) },
  exodus: { scale: 1.03, L: { big: true, h: 2, girth: 0.86, skin: EX_GR, hair: 0x1a1a1e, style: 'shaved', eye: EX_VIO, shirt: EX_GR, sleeve: EX_GR, legs: EX_GR_D, boots: EX_JOINT, gloves: EX_JOINT, tunic: false },
    gear: (M, r) => exodusGear(M, r, false) },
  // Colossus Form: bigger all over (not one uniform scale: longer, thicker arms set wider, a heavier frame), the head
  // kept the size of Cantor's
  exodusC: { scale: 1.24, L: { big: true, h: 2, girth: 1.12, ua: 13, fa: 12, armOut: 3, armGirth: 1.7, skin: EX_GR, hair: 0x1a1a1e, style: 'shaved', eye: EX_VIO, shirt: EX_GR, sleeve: EX_JOINT, legs: EX_GR_D, boots: EX_JOINT, gloves: EX_JOINT, tunic: false },
    gear: (M, r) => exodusGear(M, r, true), post: R => { R.parts.head.scale.setScalar(0.84); R.parts.wpnBack.rotation.z = 0.32; } },
  // (girth 0.8: small and wiry; long-legged for her size)
  ruckus: { scale: 0.95, L: { fem: true, girth: 0.8, skin: 0xf4d8c8, hair: RK_PINK, style: 'pigtails', ribbon: RK_MINT_D, eye: 0x3affc0, shirt: RK_TEE, sleeve: RK_TEE, legs: RK_SUIT, boots: RK_BOOT, tunic: false, lips: true },
    gear: (M, r) => ruckusGear(M, r) },
  // (tall and slender; the coat-dress's skirt in two halves, so it swings with her kicks)
  elegy: { scale: 1.04, L: { fem: true, h: 3, girth: 0.82, skin: EL_SKIN, hair: EL_HAIR, style: 'long', eye: 0xd81a3a, dress: EL_BLK, bodice: EL_BLK, trim: EL_CR_D, shirt: EL_BLK,
    sleeve: EL_BLK, legs: 0x1c1620, boots: 0x120e14, gloves: EL_BLK, lips: true },
    gear: (M, r) => elegyGear(M, r) },
  // (short and slender; long-legged for her height)
  cinnabar: { scale: 0.96, L: { fem: true, h: 1, girth: 0.8, skin: CN_SKIN, hair: CN_QS, style: 'bob', eye: 0xd81a2a, shirt: CN_INK, sleeve: CN_COAT, legs: CN_INK,
    boots: CN_INK_L, gloves: CN_INK_L, tunic: false, lips: true },
    gear: (M, r) => cinnabarGear(M, r) },
  // her homunculi (drawn see-through, tinted in their colour: game.js phantomVis)
  phAlbedo: { scale: 0.86, L: { fem: true, girth: 0.72, skin: 0xf4f2f8, hair: 0xf4f2f8, style: 'messy', eye: 0x9ad8ff, shirt: 0xf4f2f8, sleeve: 0xf4f2f8, legs: 0xe0e0ea, boots: 0xc8c8d4, tunic: false },
    gear: (M, r) => phAlbedoGear(M, r) },
  phRubedo: { scale: 0.95, L: { h: 1, girth: 0.82, skin: 0xd02a30, hair: 0x8a1418, style: 'swept', eye: 0xffb040, shirt: 0xd02a30, sleeve: 0xd02a30, legs: 0x8a1418, boots: 0x5a0a10, tunic: false },
    gear: (M, r) => phRubedoGear(M, r) },
  phNigredo: { scale: 1.22, L: { big: true, h: 3, girth: 1.2, skin: 0x2a1e38, hair: 0x140e1e, style: 'short', eye: 0xb07aff, shirt: 0x2a1e38, sleeve: 0x2a1e38, legs: 0x1e1626, boots: 0x140e1e, tunic: false },
    gear: (M, r) => phNigredoGear(M, r) },
  phPavo: { scale: 1.02, L: { fem: true, h: 2, girth: 0.78, skin: 0x8ad0ff, hair: 0x14507a, style: 'long', eye: 0xffd84a, shirt: 0x2a90d8, sleeve: 0x2a90d8, legs: 0x14507a, boots: 0x14507a, tunic: false, lips: true },
    gear: (M, r) => phPavoGear(M, r) },
  musketeer: { L: { fem: true, skin: 3, hair: 'black', style: 'ringlets', eye: 0x6e4628, shirt: 0xf2ece0, legs: 0x2a2a3a, boots: 0x3a2618, sleeve: 0x2a4a8a, hat: 'feather', hatColor: 0x1e1e2a, feather: 0xf4f0e8, band: 0x2a4a8a, gloves: 0xe8dcc0, lips: true },
    gear: (M, r) => { surcoat(M, r, 0x2a4a8a, 0xf4f0e6, 'cross', 0xf4f0e6); belt(M, r, LEATHER_D, GOLD); weapon(M, r, 'R', 'rapier'); weapon(M, r, 'L', 'pistol'); } },
  // (slender and androgynous: the man's frame, slight)
  palimpsest: { L: { fem: false, girth: 0.84, skin: PS_SKIN, hair: PS_HAIR, style: 'shoulder', tips: [PS_SIL, PS_MAG], eye: PS_VIO_L, shirt: PS_CHAR, sleeve: PS_IV, legs: PS_BLK, boots: PS_CHAR, tunic: false },
    gear: (M, r) => palimpsestGear(M, r) },
  // (the Primordial Form: the small frame, every part redrawn as the mass, its point and its tendrils; armOut: the tendrils
  // come from its sides)
  palimpsestP: { L: { kid: true, armOut: 2, skin: PS_VIO, hair: PS_VIO_D, style: 'shaved', eye: PS_VIO_L, shirt: PS_VIO, sleeve: PS_VIO, legs: PS_VIO, boots: PS_VIO, tunic: false },
    gear: (M, r) => palimpsestPGear(M, r) },
};

export function buildFighter(key) {
  const D = LOOKS[key];
  const L = Object.assign({ story: true }, D.L);
  const M = PEOPLE.build(L);
  const r = M.raw;
  D.gear(M, r);
  const R = M.build();
  R.info = M.info; R.raw = r;
  // a giant: the whole rig scaled, and its measurements with it
  const k = D.scale || 1;
  if (k !== 1) { R.root.scale.setScalar(k); R.info = Object.fromEntries(Object.entries(M.info).map(([a, v]) => [a, typeof v === 'number' ? v * k : v])); R.info.scale = k; }
  if (D.post) D.post(R);                                               // after the build: a part resized or set (Colossus' head)
  return R;
}

/* ------------------------------------------------------------------ guardians -- */
// built straight from the kit: +z forward, feet at y 0
export function buildBeast(kind) {
  const M = new VX.Model(S);
  if (kind === 'griffin') {
    const fur = 0xc8964a, furD = 0x9a6a32, fth = 0xf0ece0, fthD = 0xc8c0ae, brn = 0x6a4a2e, beak = 0xf0b030, tal = 0xe8a028;
    const body = M.part('body', null, [0, 30, 0]);
    body.ell(0, 32, -6, 9, 9, 13, (x, y, z) => (z > 0 ? (H(x, y, z) < 0.3 ? fthD : fth) : (H(x, y, z) < 0.25 ? furD : fur)));
    body.ell(0, 38, 6, 8, 9, 7, (x, y, z) => (H(x, y, z) < 0.3 ? fthD : fth));
    const head = M.part('head', 'body', [0, 46, 8]);
    head.ell(0, 52, 9, 6, 6.5, 6.5, (x, y, z) => (y > 54 && H(x, y, z) < 0.4 ? fthD : fth));
    for (let k = 0; k < 7; k++) head.box(-2 + Math.floor(k / 4), 52 - k * 0.7, 15 + k, 2 - Math.floor(k / 4), 53 - k * 0.5, 15 + k, k > 4 ? shade(beak, 0.8) : beak);
    for (const s of [1, -1]) { head.set(s * 4, 54, 14, 0x1a1208); head.set(s * 4, 55, 14, glow(0xffd040)); head.set(s * 5, 54, 13, 0x1a1208); for (let k = 0; k < 5; k++) head.set(s * (4 + k * 0.4), 58 + k, 5 - k, fthD); }
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R';
      const wg = M.part('wing' + n, 'body', [s * 7, 42, 2]);
      for (let i = 0; i < 30; i++) for (let j = 0; j < 16 - i * 0.35; j++) {
        const x = s * (7 + i), y = 42 + Math.sin(i / 30 * Math.PI) * 6 - j * 0.6 + i * 0.25, z = 2 - j;
        wg.set(x, Math.round(y), z, j > 10 - i * 0.2 ? (j & 1 ? brn : shade(brn, 0.8)) : (i + j) % 5 === 0 ? fthD : (j > 5 ? 0xb08a5a : fth));
      }
      const fl = M.part('legF' + n, 'body', [s * 4, 30, 8]);
      fl.box(s * 4 - 1, 4, 7, s * 4 + 1, 30, 9, fth); fl.box(s * 4 - 1, 0, 7, s * 4 + 1, 4, 9, tal);
      for (const dz of [0, 1, 2]) fl.set(s * 4 + dz - 1, 0, 11, shade(tal, 0.7));
      const bl = M.part('legB' + n, 'body', [s * 5, 28, -14]);
      bl.ell(s * 5, 22, -14, 3, 7, 4, fur); bl.box(s * 5 - 1, 0, -13, s * 5 + 1, 16, -11, furD); bl.ell(s * 5, 1, -11, 2, 1.5, 2.5, furD);
    }
    const tail = M.part('tail', 'body', [0, 34, -18]);
    tail.line(0, 34, -18, 0, 26, -32, fur, 0.9); tail.ell(0, 24, -34, 2, 2.5, 2.5, brn);
    M.info = { h: 62 * S, kind };
  } else if (kind === 'wolf') {
    const g1 = 0x4a4a56, g2 = 0x6a6a78, g3 = 0x2e2e38, belly = 0x9a9aa6;
    const body = M.part('body', null, [0, 26, 0]);
    body.ell(0, 28, -2, 7, 8, 16, (x, y, z) => (y < 23 ? belly : y > 33 && H(x, y, z) < 0.5 ? g3 : H(x, y, z) < 0.3 ? g2 : g1));
    body.ell(0, 31, 10, 8, 9, 7, (x, y, z) => (H(x, y, z) < 0.45 ? g2 : g1));
    const head = M.part('head', 'body', [0, 36, 14]);
    head.ell(0, 38, 17, 5.5, 5, 5.5, g1); head.box(-2, 34, 21, 2, 37, 28, (x, y, z) => (y === 34 ? belly : g2)); head.box(-1, 37, 27, 1, 38, 28, 0x101014);
    for (const s of [1, -1]) { head.box(s * 3, 43, 15, s * 4, 47, 16, g3); head.set(s * 3, 39, 22, glow(0xffb020)); head.set(s * 2, 39, 22, 0x101014); for (let y = 34; y <= 35; y++) head.set(s * 2, y, 26, 0xf4f0e4); }
    for (const s of [1, -1]) for (const f of [1, -1]) {
      const n = (f > 0 ? 'F' : 'B') + (s > 0 ? 'L' : 'R'), z = f > 0 ? 10 : -13;
      const lg = M.part('leg' + n, 'body', [s * 4, 26, z]);
      lg.ell(s * 4, 20, z, 2.6, 6, 3, g1); lg.box(s * 4 - 1, 1, z - 1, s * 4 + 1, 15, z + 1, g2); lg.box(s * 4 - 1, 0, z, s * 4 + 1, 1, z + 3, g3);
    }
    const tail = M.part('tail', 'body', [0, 31, -17]);
    for (let i = 0; i < 12; i++) tail.ell(0, 31 - i * 0.8, -17 - i * 1.1, 2 + Math.sin(i / 12 * Math.PI) * 1.6, 2 + Math.sin(i / 12 * Math.PI) * 1.6, 1.4, i > 9 ? belly : g2);
    M.info = { h: 48 * S, kind };
  } else {                                                                        // the golem: stacked boulders, moss, a rune that glows
    const st = 0x8a8478, stD = 0x6a645a, stL = 0xa8a294, moss = 0x5a7a3a, rune = glow(0x6ff0e0);
    const rock = (x, y, z) => (H(x >> 1, y >> 1, z >> 1) < 0.12 ? moss : H(x, y, z) < 0.3 ? stD : H(x, y, z) > 0.85 ? stL : st);
    const hips = M.part('hips', null, [0, 40, 0]);
    hips.ell(0, 42, 0, 11, 6, 8, rock);
    const tor = M.part('torso', 'hips', [0, 46, 0]);
    tor.ell(0, 62, 0, 16, 15, 11, rock);
    for (let y = 56; y <= 68; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) === 3 - Math.abs(y - 62) % 4 || (x === 0 && y % 3 === 0)) tor.set(x, y, 11, rune);
    const head = M.part('head', 'torso', [0, 76, 2]);
    head.ell(0, 80, 3, 7, 6, 6, rock);
    for (const s of [1, -1]) { head.set(s * 3, 81, 9, rune); head.set(s * 2, 81, 9, rune); }
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R';
      const ua = M.part('uArm' + n, 'torso', [s * 17, 70, 0]);
      ua.ell(s * 19, 70, 0, 6, 6, 6, rock); ua.ell(s * 20, 60, 0, 5, 7, 5, rock);
      const fa = M.part('fArm' + n, 'uArm' + n, [s * 20, 53, 0]);
      fa.ell(s * 20, 46, 1, 5.5, 7, 5.5, rock); fa.ell(s * 20, 35, 2, 7, 6, 7, rock);
      const lg = M.part('leg' + n, 'hips', [s * 7, 40, 0]);
      lg.ell(s * 8, 30, 0, 6, 9, 6, rock); lg.ell(s * 8, 12, 0, 6.5, 10, 6.5, rock); lg.box(s * 8 - 6, 0, -5, s * 8 + 6, 3, 8, stD);
    }
    M.info = { h: 88 * S, kind };
  }
  const R = M.build();
  R.info = M.info;
  return R;
}
