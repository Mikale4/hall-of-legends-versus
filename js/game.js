/* ============================================================================
   game.js -- Hall of Legends: Versus. A 1v1 voxel anime fighter.
   Each player picks a fighter and an assist. The fighter has the one health
   bar; the assist has none: called in, it drops onto the stage, does its
   move (or chases a state the rival is in) and leaves. Rounds run on a
   99-count clock, first to two. The combat system follows the owner's spec
   (docs/combat-spec.md, a Guilty Gear Strive x Melty Blood AACC hybrid):
   five buttons (A B C D E), numpad motions read by input.js, frame-data
   moves compiled by engine.js, gatlings with Reverse Beat, jump cancels,
   Roman Cancels, Psych Burst, Faultless Defense, Shield, throws and techs,
   Dust and homing jump, counter hits, wall splat and wall break, Overdrives.
   ========================================================================== */
import * as THREE from './three.module.min.js';
import { VX } from './vox.js';
import { buildFighter } from './gear.js';
import { ROSTER, STATES, KEYS } from './roster.js';
import { STANCE, POSE, Poser } from './anim.js';
import { fr, SIM, makeHistory, pushDir, pushBtn, noteFacing, numAt, cmdMatch, motionMatch, chordAt, doubleTap, downTap, upEdge, parseCmd, ARROW as GLYPH } from './input.js';
import { compileChar, LEVELS, SCALE, TENSION, UNI, STRENGTH, frameData, validate } from './engine.js';
import { buildCreature, animCreature, buildHead, animHead, buildMouth, animMouth } from './beasts.js';
import * as BK from './binds.js';
import { initOnline } from './online.js';

const $ = (s, el = document) => el.querySelector(s);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = Math.random;                    // looks: sparks, dust, petals (never decides anything in a fight)
// the fight's own chances (the CPU's choices, which victory scene plays): seeded in an online match, so both
// screens draw the same numbers (mulberry32); Math.random otherwise
let srnd = Math.random;
function seedRnd(seed) {
  let s = seed >>> 0;
  srnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V3 = () => new THREE.Vector3();
const TAU = Math.PI * 2;

/* ================================================================= scene == */
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1830);
const hemi = new THREE.HemisphereLight(0xd8ccff, 0x5a4030, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffcfa0, 2.1);
sun.position.set(-8, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 50 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun);
const rim = new THREE.DirectionalLight(0x8a9cff, 0.7); rim.position.set(6, 6, -10); scene.add(rim);
const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 160);

/* ================================================================= arena == */
// the hall, side-on: the fight runs along the flagstones in front of the arcade, a low wall at either end
const WALL_X = 7.55;
const torches = [];

function buildArena() {
  const V = 0.12, H = VX.hash3;
  // the floor: flagstones in staggered courses, mortar between, a worn ring in the middle
  const fl = new VX.Grid(); fl.jit = 0; fl.merge = true;
  const STONE = [0x8c8174, 0x7f7468, 0x958a7c, 0x766c62, 0x887c6c];
  for (let x = -64; x <= 64; x++) for (let z = -36; z <= 44; z++) {
    const zc = Math.floor((z + 600) / 6), xs = x + 600 + (zc & 1) * 3, xc = Math.floor(xs / 6);
    const mortar = xs % 6 === 0 || (z + 600) % 6 === 0;
    const ring = Math.abs(Math.hypot(x * V, z * V * 1.4) - 1.6) < 0.18;
    let c = mortar ? 0x4a403a : STONE[Math.floor(H(xc, zc, 7) * STONE.length)];
    if (ring && !mortar) c = 0xa8946a;
    fl.set(x, -1, z, c);
  }
  const floor = VX.object(fl, V); floor.position.y = 0.06; floor.traverse(o => { o.receiveShadow = true; o.castShadow = false; }); scene.add(floor);
  // the low walls at either end of the hall, crenellated
  const wall = new VX.Grid(); wall.jit = 0.03;
  for (const s of [-1, 1]) for (let z = -35; z <= 42; z++) for (let y = 0; y <= 9; y++) for (let t = 0; t <= 2; t++) {
    const x = s * (64 + t);
    if (y === 9 && ((z + 400) >> 2) % 2) continue;
    const course = y >> 1, brick = ((z + 400 + (course & 1) * 2) >> 2), joint = (z + 400 + (course & 1) * 2) % 4 === 0 || y % 2 === 0;
    wall.set(x, y, z, joint && y < 9 ? 0x5a504a : [0x9a8e80, 0x8a7e72, 0xa49884][Math.floor(H(brick, course, s) * 3)]);
  }
  // the back wall: an arcade of pillars and arches, banners of both sides
  for (let x = -70; x <= 70; x++) for (let y = 0; y <= 32; y++) for (let z = -41; z <= -38; z++) {
    const ax = ((x + 700) % 18), inArch = ax >= 4 && ax <= 13 && (y < 20 || Math.hypot(ax - 8.5, y - 20) < 5);
    if (inArch && z > -40) continue;
    const course = y >> 1, joint = (x + 700 + (course & 1) * 3) % 6 === 0 || y % 2 === 0;
    let c = inArch ? 0x2e2630 : joint ? 0x5e544c : [0x9a8e80, 0x8c8074, 0xa69a8a][Math.floor(H(x >> 1, course, z) * 3)];
    if (y >= 31) c = 0x7a6e62;
    wall.set(x, y, z, c);
  }
  for (let x = -70; x <= 70; x++) if (((x + 700) % 18) < 4) for (let y = 0; y <= 33; y++) wall.set(x, y, -37, y > 31 ? 0xb4a690 : [0xa49884, 0x968a7a][(x + y) & 1]);   // pillars stand proud
  const banner = (cx, col, trim, emblem) => {
    for (let y = 12; y <= 31; y++) for (let x = cx - 3; x <= cx + 3; x++) {
      if (y < 15 && Math.abs(x - cx) > (y - 12)) continue;                    // a swallowtail
      let c = Math.abs(x - cx) === 3 || y === 31 ? trim : col;
      if (emblem(x - cx, y - 23)) c = trim;
      wall.set(x, y, -36, (H(x, y, 3) < 0.2 && c === col) ? VX.glow ? c : c : c);
    }
    for (let x = cx - 4; x <= cx + 4; x++) wall.set(x, 32, -36, 0x4a3a2a);
  };
  const star = (x, y) => (Math.abs(x) + Math.abs(y) <= 2 && (x === 0 || y === 0)) || (Math.abs(x) === 1 && Math.abs(y) === 1 && false);
  const sword = (x, y) => (x === 0 && y >= -4 && y <= 4) || (y === 1 && Math.abs(x) <= 2);
  for (const cx of [-61, -43, -25]) banner(cx + 2, 0x2a5ab8, 0xe8c050, cx === -43 ? sword : star);
  for (const cx of [25, 43, 61]) banner(cx - 2, 0xa82a2a, 0x1e1a1e, cx === 43 ? sword : star);
  const walls = VX.object(wall, V); walls.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); scene.add(walls);
  // braziers at the corners of the back wall
  for (const s of [-1, 1]) {
    const b = new VX.Grid(); b.jit = 0.04;
    for (let y = 0; y <= 7; y++) b.disc(0, 0, y < 2 ? 2.2 : 0.8, y, y, 0x3a3430);
    for (let y = 8; y <= 10; y++) b.disc(0, 0, 1.8 + (y - 8) * 0.8, y, y, (x, yy, z) => (Math.hypot(x, z) > 1.6 + (yy - 8) * 0.8 ? 0x8a6a3a : 0x2a2220));
    for (let i = 0; i < 26; i++) { const a = H(i, 1, s) * TAU, r = H(i, 2, s) * 2.2, h = 11 + Math.floor(H(i, 3, s) * (5 - r)); for (let y = 11; y <= h; y++) b.set(Math.round(Math.cos(a) * r), y, Math.round(Math.sin(a) * r), VX.glow(y > h - 1 ? 0xffe8a0 : y > 12 ? 0xff9a2a : 0xe0501a)); }
    const o = VX.object(b, V); o.position.set(s * 7.05, 0, -4.15); o.traverse(m => { m.castShadow = true; }); scene.add(o);
    const L = new THREE.PointLight(0xff9a4a, 9, 9, 1.6); L.position.set(s * 6.9, 1.8, -3.9); scene.add(L); torches.push(L);
  }
  // the land beyond: dusk ridges, a dark field
  const far = new VX.Grid(); far.jit = 0.06;
  for (let x = -90; x <= 90; x++) { const h = 4 + Math.floor((Math.sin(x * 0.09) * 0.5 + 0.5) * 7 + (Math.sin(x * 0.23 + 1) * 0.5 + 0.5) * 4 + H(x, 0, 1) * 1.5); for (let y = 0; y <= h; y++) far.set(x, y, 0, y > h - 1 ? 0x5a4870 : 0x3a2e52); }
  const ridge = VX.object(far, 0.32); ridge.position.set(0, 1.2, -7.2); scene.add(ridge);
  // the dusk behind the hall: a painted backdrop, since a side-on camera never sees the horizon
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 256; const bg = bc.getContext('2d');
  const gr = bg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#15122c'); gr.addColorStop(0.45, '#3a2a5a'); gr.addColorStop(0.78, '#c46a4c'); gr.addColorStop(0.9, '#f0a060'); gr.addColorStop(1, '#5a3a3a');
  bg.fillStyle = gr; bg.fillRect(0, 0, 4, 256);
  const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 26), new THREE.MeshBasicMaterial({ map: btex, depthWrite: false, fog: false }));
  back.position.set(0, 10.5, -9); scene.add(back);
  const stars = new VX.Grid(); for (let i = 0; i < 90; i++) stars.set(Math.floor((H(i, 9, 1) - 0.5) * 300), 60 + Math.floor(H(i, 8, 2) * 60), 0, VX.glow(H(i, 7, 3) < 0.3 ? 0xffe8c0 : 0xdcd8ff));
  const st = VX.object(stars, 0.12); st.position.set(0, 0, -8.8); scene.add(st);
  const moon = new VX.Grid(); moon.ell(0, 0, 0, 9, 9, 1, VX.glow(0xfff0d0)); moon.ell(3, 2, 0, 3, 2, 1, VX.glow(0xf0dcb0));
  const mo = VX.object(moon, 0.12); mo.position.set(4.5, 11.5, -8.7); scene.add(mo);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x3a3028 }));
  field.rotation.x = -Math.PI / 2; field.position.y = -0.14; field.receiveShadow = true; scene.add(field);
}
buildArena();

/* ================================================================== time == */
let speed = 1, hitstop = 0, clock = 0;
const tasks = [];
function tween(dur, fn) { return new Promise(res => tasks.push({ t: 0, dur: Math.max(dur, 1e-4), fn, res })); }
const wait = s => tween(s, null);
function later(s, fn) { tasks.push({ t: 0, dur: s, fn: null, res: fn }); }
function stepTasks(dt) {
  // oldest first, so a newer tween on the same thing has the last word
  const now = tasks.slice(), fin = [];
  for (const k of now) {
    k.t += dt;
    const done = k.t >= k.dur;
    if (k.fn) k.fn(done ? 1 : k.t / k.dur);
    if (done) fin.push(k);
  }
  for (const k of fin) { const i = tasks.indexOf(k); if (i >= 0) tasks.splice(i, 1); k.res(); }
}
const easeOut = t => 1 - (1 - t) ** 3, easeIn = t => t * t * t, easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/* ================================================================= audio == */
const sfx = (() => {
  let ac = null, master = null, on = true, noiseBuf = null;
  const ensure = () => {
    if (ac || !on) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; }
    return ac;
  };
  const noise = (dur, f0, f1, type, gain, q) => {
    if (!ensure()) return; const t = ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  };
  const tone = (dur, f0, f1, type, gain, delay = 0) => {
    if (!ensure()) return; const t = ac.currentTime + delay, o = ac.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  return {
    unlock() { ensure(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    set on(v) { on = v; if (master) master.gain.value = v ? 0.5 : 0; }, get on() { return on; },
    hit(h) { noise(0.12, 2400, 500, 'lowpass', 0.5 + (h ? 0.3 : 0)); tone(0.16, h ? 120 : 160, 50, 'sine', h ? 0.6 : 0.35); },
    slash() { noise(0.16, 5000, 1400, 'bandpass', 0.35, 0.8); },
    whoosh() { noise(0.25, 600, 2400, 'bandpass', 0.18, 0.7); },
    bow() { tone(0.18, 330, 180, 'triangle', 0.25); noise(0.08, 3000, 1500, 'bandpass', 0.15); },
    shot() { noise(0.22, 1800, 200, 'lowpass', 0.7); tone(0.12, 90, 40, 'square', 0.25); },
    magic() { tone(0.35, 660, 1320, 'sine', 0.16); tone(0.4, 990, 1980, 'sine', 0.1, 0.05); },
    art() { tone(0.7, 220, 440, 'sawtooth', 0.08); tone(0.7, 277, 554, 'sawtooth', 0.06); tone(0.9, 330, 660, 'sine', 0.12); noise(0.6, 300, 3000, 'bandpass', 0.12, 0.5); },
    boom() { noise(0.5, 900, 80, 'lowpass', 0.8); tone(0.5, 80, 30, 'sine', 0.7); },
    wall() { noise(0.35, 1200, 120, 'lowpass', 0.8); tone(0.25, 110, 45, 'square', 0.25); },
    heal() { tone(0.5, 523, 784, 'sine', 0.12); tone(0.5, 659, 988, 'sine', 0.1, 0.08); },
    ko() { tone(0.6, 200, 60, 'triangle', 0.3); },
    ui() { tone(0.06, 880, 990, 'sine', 0.08); },
    block() { noise(0.08, 3200, 1800, 'bandpass', 0.35, 2); tone(0.08, 900, 640, 'square', 0.06); },
    state(st) { const f = { launch: 520, lift: 440, down: 220, reel: 330 }[st] || 400; tone(0.14, f, f * 1.5, 'triangle', 0.12); },
    // heavy metal: armour taking a hit, steam vents, footfalls, a body slammed into the floor, a grip closing
    clank() { noise(0.1, 4200, 2600, 'bandpass', 0.32, 3); tone(0.18, 1250, 820, 'square', 0.07); tone(0.3, 330, 260, 'triangle', 0.14, 0.01); },
    steam() { noise(0.45, 3200, 6400, 'highpass', 0.12, 0.6); },
    step(h) { tone(h ? 0.24 : 0.12, h ? 72 : 110, 34, 'sine', h ? 0.55 : 0.25); noise(0.12, 600, 110, 'lowpass', h ? 0.4 : 0.15); },
    thud() { tone(0.45, 62, 24, 'sine', 0.85); noise(0.4, 520, 60, 'lowpass', 0.75); },
    grip() { noise(0.08, 1800, 900, 'bandpass', 0.32, 1.5); tone(0.1, 210, 140, 'square', 0.1); },
  };
})();

/* =================================================================== fx == */
const fx = (() => {
  const N = 900, box = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const mesh = new THREE.InstancedMesh(box, mat, N); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); scene.add(mesh);
  const P = []; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Sv = V3(), C = new THREE.Color();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) mesh.setMatrixAt(i, zero);
  let next = 0;
  function spawn(pos, o) {
    const p = { i: next, pos: pos.clone(), v: o.v || V3(), life: o.life || 0.6, t: 0, size: o.size || 0.05, g: o.g ?? 6, col: new THREE.Color(o.col ?? 0xffffff), spin: rnd() * 6, drag: o.drag ?? 0.6, shrink: o.shrink ?? true };
    next = (next + 1) % N; const old = P.findIndex(q => q.i === p.i); if (old >= 0) P.splice(old, 1); P.push(p);
  }
  function burst(pos, col, n = 16, sp = 3, size = 0.06, life = 0.5, g = 6) {
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 - 0.2, rnd() - 0.5).normalize().multiplyScalar(sp * (0.4 + rnd() * 0.8)); spawn(pos, { v, col: Array.isArray(col) ? col[i % col.length] : col, size: size * (0.6 + rnd() * 0.8), life: life * (0.6 + rnd() * 0.7), g }); }
  }
  function dust(pos, n = 14, col = 0xa89a86) { for (let i = 0; i < n; i++) { const a = rnd() * TAU; spawn(pos.clone().add(new THREE.Vector3(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3)), { v: new THREE.Vector3(Math.cos(a) * 2.2, 0.6 + rnd(), Math.sin(a) * 2.2), col, size: 0.09 + rnd() * 0.06, life: 0.7, g: 1.5, drag: 2.5 }); } }
  function rise(pos, col, n = 10, h = 1.6, r = 0.45) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, rr = rnd() * r; spawn(pos.clone().add(new THREE.Vector3(Math.cos(a) * rr, rnd() * 0.3, Math.sin(a) * rr)), { v: new THREE.Vector3(0, h * (0.6 + rnd() * 0.6), 0), col: Array.isArray(col) ? col[i % col.length] : col, size: 0.05 + rnd() * 0.05, life: 0.8 + rnd() * 0.4, g: -0.5, drag: 0.4 }); } }
  // slash arcs: a ring segment that sweeps and fades
  const arcs = [];
  function arc(pos, yaw, col = 0xffffff, size = 1, tilt = 0, roll = 0) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.55 * size, 0.78 * size, 24, 1, -1.1, 2.2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.position.copy(pos); m.rotation.set(tilt, yaw, roll, 'YXZ'); scene.add(m); arcs.push({ m, t: 0, life: 0.26, s0: 0.7 });
  }
  function ring(pos, col = 0xffffff, size = 1.4, life = 0.4) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.position.copy(pos); m.rotation.x = -Math.PI / 2; scene.add(m); arcs.push({ m, t: 0, life, s0: 0.2, s1: size, ring: true });
  }
  // a mesh of the caller's own (new geometry and material: both are disposed after), shown `life` seconds and animated
  // by upd(mesh, u) with u running 0..1 (Elegy's crescents)
  function addMesh(m, life, upd) { scene.add(m); arcs.push({ m, t: 0, life, upd }); }
  function update(dt) {
    for (let k = P.length - 1; k >= 0; k--) {
      const p = P[k]; p.t += dt;
      if (p.t >= p.life) { mesh.setMatrixAt(p.i, zero); P.splice(k, 1); continue; }
      p.v.y -= p.g * dt; p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.pos.addScaledVector(p.v, dt);
      if (p.pos.y < 0.02) { p.pos.y = 0.02; p.v.y *= -0.3; p.v.x *= 0.7; p.v.z *= 0.7; }
      const s = p.size * (p.shrink ? 1 - p.t / p.life : 1); p.spin += dt * 4;
      E.set(p.spin, p.spin * 0.7, 0); Q.setFromEuler(E); Sv.set(s, s, s); M4.compose(p.pos, Q, Sv); mesh.setMatrixAt(p.i, M4); mesh.setColorAt(p.i, p.col);
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    for (let k = arcs.length - 1; k >= 0; k--) {
      const a = arcs[k]; a.t += dt; const u = a.t / a.life;
      if (u >= 1) { scene.remove(a.m); a.m.geometry.dispose(); a.m.material.dispose(); arcs.splice(k, 1); continue; }
      if (a.upd) a.upd(a.m, u);
      else if (a.ring) { const s = lerp(a.s0, a.s1, easeOut(u)); a.m.scale.set(s, s, s); a.m.material.opacity = 0.8 * (1 - u); }
      else { const s = lerp(a.s0, 1.15, easeOut(u)); a.m.scale.set(s, s, s); a.m.material.opacity = 0.95 * (1 - u * u); }
    }
  }
  return { spawn, burst, dust, rise, arc, ring, mesh: addMesh, update };
})();
// grey vapour off a fighter's hands (or its back): the grappler's vents
function steamAt(u, n = 8, part) {
  if (fxLevel() === 0 || !u || !u.g.visible) return;
  const parts = part ? [part] : ['handR', 'handL'];
  for (let i = 0; i < n; i++) {
    const at = worldOf(u, parts[i % parts.length]);
    fx.spawn(at.add(V3().set((rnd() - 0.5) * 0.15, rnd() * 0.1, (rnd() - 0.5) * 0.15)), { v: V3().set((rnd() - 0.5) * 0.8, 0.9 + rnd() * 0.9, (rnd() - 0.5) * 0.5), col: rnd() < 0.5 ? 0xd8dadc : 0xb4b8bc, size: 0.07 + rnd() * 0.07, life: 0.6 + rnd() * 0.5, g: -0.6, drag: 1.6, shrink: false });
  }
}

// the ascetic's Smouldering Wrath (spec section 23, visual only): above half health a flicker in the eyes; at half
// and below dark wisps and crimson sparks rise off him; at a quarter it burns and the ash marks on his forearms glow;
// awakened, it burns at its fullest whatever his health
function wrathAura(u, dt) {
  const k = u.hp / u.max, lv = u.awake ? 3 : k <= 0.25 ? 2 : k <= 0.5 ? 1 : 0, P = u.rig.parts;
  for (const n of ['marksL', 'marksR']) if (P[n]) P[n].visible = lv >= 2;
  if (fxLevel() === 0 || !u.g.visible) return;
  if (rnd() < dt * (lv ? 3 + lv * 4 : 0.6)) { const h = worldOf(u, 'head'); h.y += 0.1; fx.spawn(h.add(V3().set((rnd() - 0.5) * 0.2, 0, 0.1)), { v: V3().set(0, 0.4, 0), col: 0xff3040, size: 0.04, life: 0.3, g: -0.5, drag: 3 }); }
  if (!lv) return;
  const n = lv === 1 ? 6 : lv === 2 ? 16 : 26;
  if (rnd() < dt * n) {
    const at = worldOf(u, ['torso', 'hips', 'uArmL', 'uArmR', 'head'][(rnd() * 5) | 0]);
    const c = rnd() < 0.45 ? 0x1a0c22 : rnd() < 0.6 ? 0x7a2ad0 : 0xff3040;
    fx.spawn(at.add(V3().set((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4)), { v: V3().set((rnd() - 0.5) * 0.4, 1.0 + rnd() * 1.2 * lv, (rnd() - 0.5) * 0.3), col: c, size: 0.04 + 0.012 * lv, life: 0.45 + 0.15 * lv, g: -0.6, drag: 1.5 });
  }
  if (lv >= 2 && rnd() < dt * 4) { const a = worldOf(u, rnd() < 0.5 ? 'fArmL' : 'fArmR'); fx.spawn(a, { v: V3().set((rnd() - 0.5) * 1.5, rnd() * 1.5, 0), col: 0xff5040, size: 0.035, life: 0.2, g: 0, drag: 4 }); }
}

// projectiles: a small voxel object flown along a path, the promise settling on arrival
const projGeo = {};
function voxObj(key, draw, s = 0.024) {
  if (!projGeo[key]) { const g = new VX.Grid(); draw(g); projGeo[key] = VX.meshGrid(g, s, {}); }
  return VX.meshPair(projGeo[key]);
}
const ARROW = () => voxObj('arrow', g => { for (let z = -14; z <= 14; z++) g.set(0, 0, z, z > 12 ? 0xd8dce4 : 0x9a6a3a); g.set(0, 1, 13, 0xd8dce4); g.set(0, -1, 13, 0xd8dce4); for (let z = -14; z <= -10; z++) { g.set(0, 1, z, 0xc83a3a); g.set(0, -1, z, 0xc83a3a); g.set(1, 0, z, 0xf0eadc); g.set(-1, 0, z, 0xf0eadc); } });
const ORB = (col) => voxObj('orb' + col, g => { g.ell(0, 0, 0, 3, 3, 3, VX.glow(col)); g.ell(0, 0, 0, 1.5, 1.5, 1.5, VX.glow(0xffffff)); });
const STAR = () => voxObj('star', g => { g.ell(0, 0, 0, 4, 4, 4, VX.glow(0xffe6a0)); g.ell(0, 0, 0, 2.4, 2.4, 2.4, VX.glow(0xffffff)); for (const [x, y, z] of [[6, 0, 0], [-6, 0, 0], [0, 6, 0], [0, -6, 0], [0, 0, 6], [0, 0, -6]]) g.line(0, 0, 0, x, y, z, VX.glow(0xffd070)); });
const KUNAI = () => voxObj('kunai', g => { for (let z = -5; z <= 6; z++) g.set(0, 0, z, z > 0 ? 0xd2d8e0 : 0x2a2a30); g.set(1, 0, 4, 0xd2d8e0); g.set(-1, 0, 4, 0xd2d8e0); g.ell(0, 0, -7, 1.2, 1.2, 1, 0x2a2a30); });
async function fly(obj, from, to, dur, arcH = 0, trail = null) {
  scene.add(obj); obj.position.copy(from); const prev = from.clone();
  await tween(dur, k => {
    const p = new THREE.Vector3().lerpVectors(from, to, k); p.y += arcH * 4 * k * (1 - k);
    obj.position.copy(p); if (p.distanceToSquared(prev) > 1e-6) obj.lookAt(p.clone().add(p.clone().sub(prev))); prev.copy(p);
    if (trail && rnd() < 0.7) fx.spawn(p, { col: trail, size: 0.05, life: 0.3, g: 0, drag: 2 });
  });
  scene.remove(obj);
}

/* ================================================================ camera == */
// An orthographic camera, low and side-on like a versus fighter: it tracks the two fighters and keeps the
// floor above the meters and the fighters under the health bars. The menus get a still shot of two legends.
const cam = { x: 0, y: 0.7, z: 0, w: 16, pitch: 0.42, yaw: 0, shake: 0, cine: null, cineO: null, k: 4, extra: [] };
const camL = V3();
function aspectNow() { return (canvas.clientWidth || 1) / (canvas.clientHeight || 1); }
function overview() {
  const a = aspectNow(), pitch = 0.17, wide = a >= 1.1;
  const w = a < 0.8 ? 6.4 : a < 1.3 ? 8.2 : 9.6, halfH = w / 2 / a;
  // on a wide screen the menu sits on the left, so the pair stands right of centre; on a tall one, above the menu
  const f = wide ? 0.2 : 0.56;
  return { x: wide ? -w * 0.17 : 0, y: (1 - 2 * f) * halfH / Math.cos(pitch), z: DUEL_Z, w, pitch };
}
function duelView() {
  const D = battle.duel, a = aspectNow();
  let x0 = Infinity, x1 = -Infinity, top = 2.2;
  const take = u => { const p = worldOf(u); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); top = Math.max(top, p.y + 2.1 * ((u.d && u.d.size && u.d.size.h) || 1)); };
  for (const s of ['A', 'B']) { const F = D.f[s]; if (F.met && F.met.hide) { x0 = Math.min(x0, F.met.x); x1 = Math.max(x1, F.met.x); } else take(F.u); }
  for (const u of cam.extra) if (u && u.g.visible) take(u);
  const pitch = 0.17, hud = hudFrac(), f = hud.lo + 0.035;
  let w = clamp(x1 - x0 + 4.4, a < 1 ? 6.4 : 7.6, 15);
  w = Math.max(w, a * (top + 0.35) / Math.max(0.4, 1 - f - hud.hi));   // tall enough for a launch, under the health bars
  const halfH = w / 2 / a;
  const lo = -WALL_X - 0.3 + w / 2, x = lo > -lo ? 0 : clamp((x0 + x1) / 2, lo, -lo);
  return { x, y: (1 - 2 * f) * halfH / Math.cos(pitch), z: DUEL_Z, w, pitch };
}
// how much of the screen the HUD takes at the bottom and the top (measured now and then, not every frame)
const hudFr = { lo: 0.18, hi: 0.12, t: -1e9 };
function hudFrac() {
  const now = performance.now();
  if (now - hudFr.t < 500) return hudFr;
  hudFr.t = now;
  const r = canvas.getBoundingClientRect(), H = r.height || 1;
  let lo = r.bottom, hi = r.top, bar = r.top;
  for (const e of document.querySelectorAll('#duel .dp, #timer')) { const b = e.getBoundingClientRect(); if (b.height) bar = Math.max(bar, b.bottom); }
  if (bar > r.top) document.body.style.setProperty('--duelH', Math.round(bar + 6) + 'px');   // where the meters go when the touch pad needs the bottom
  hi = bar;
  const mid = r.top + H / 2;
  for (const e of document.querySelectorAll('#top .sp, #ctl, #keys')) {
    const b = e.getBoundingClientRect(); if (!b.height) continue;
    if (b.top > mid) lo = Math.min(lo, b.top); else hi = Math.max(hi, b.bottom);
  }
  // the touch pad's buttons sit over the floor's corners: lift the floor part of the way
  // (all the way above them on a tall phone, where there is height to spare)
  const pb = document.querySelector('#pad .btns').getBoundingClientRect(), ps = document.querySelector('#pad .stick').getBoundingClientRect();
  if (pb.height) lo = Math.min(lo, r.bottom - (r.bottom - Math.min(pb.top, ps.top)) * (r.height > r.width ? 1.08 : 0.6));
  hudFr.lo = clamp((r.bottom - lo) / H, 0.08, 0.4); hudFr.hi = clamp((hi - r.top) / H, 0.06, 0.3);
  return hudFr;
}
function cineView(u) {
  const p = worldOf(u), a = aspectNow(), o = cam.cineO;
  // (yaw: the shot swings round the fighters, radians; it eases there like the rest of the shot)
  if (o) return { x: p.x + DIR(u) * (o.dx ?? 0.6), y: (o.y0 ?? 1.2) + p.y * (o.yk ?? 0.8), fy: p.y * (o.yk ?? 0.8), z: p.z, w: o.w * (a < 1 ? 0.85 : 1), pitch: o.pitch ?? 0.12, yaw: (o.yaw || 0) * DIR(u) };
  const w = a < 1 ? 3.6 : 4.6;
  return { x: p.x + DIR(u) * 0.5, y: 1.0 + p.y * 0.7, z: p.z, w, pitch: 0.1 };
}
function camTarget() {
  if (cam.cine) return cineView(cam.cine);
  if (battle && battle.duel && battle.duel.f.A && !battle.duel.out) return duelView();
  return overview();
}
function camSnap() { Object.assign(cam, { yaw: 0 }, camTarget()); }
function camUpdate(dt) {
  const v = camTarget(), k = 1 - Math.exp(-cam.k * dt);
  // a grab scene's shot rides with the grabber's height (fy) without lag; only the framing around it eases
  if (v.fy != null && cam.fy != null) cam.y += v.fy - cam.fy;
  cam.fy = v.fy ?? null;
  for (const key of ['x', 'y', 'z', 'w', 'pitch']) cam[key] += (v[key] - cam[key]) * k;
  cam.yaw += ((v.yaw || 0) - cam.yaw) * k;
  const a = aspectNow();
  camera.left = -cam.w / 2; camera.right = cam.w / 2; camera.top = cam.w / 2 / a; camera.bottom = -camera.top; camera.updateProjectionMatrix();
  camL.set(cam.x, cam.y, cam.z);
  cam.shake = Math.max(0, cam.shake - dt * 2.4);
  if (cam.shake > 0) camL.add(new THREE.Vector3((rnd() - 0.5) * cam.shake * 0.6, (rnd() - 0.5) * cam.shake * 0.6, 0));
  camera.position.set(camL.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * 40, camL.y + Math.sin(cam.pitch) * 40, camL.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * 40);
  camera.lookAt(camL);
}
const shake = (s) => { cam.shake = Math.max(cam.shake, s * fxLevel()); };

/* ================================================================= units == */
// Every legend is built once at boot. A mirror match (or the same legend as both sides' assist) builds a
// second, tinted copy on demand: units is keyed by instance ('samurai', 'samurai#2'), u.key is the legend.
const units = {};
function makeUnit(key, id = key) {
  const d = ROSTER[key];
  const rig = buildFighter(d.look || key);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.add(rig.root);
  rig.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  rig.mat.emissive = new THREE.Color(0, 0, 0);
  partsShow(rig, d.hideParts, false);                                   // parts an install shows (data hideParts; form.parts)
  // a character's moves, compiled once (engine.js); hp and the assist's attack/defence have defaults
  if (d.hp == null) d.hp = 1000;
  if (d.atk == null) d.atk = 100;
  if (d.def == null) d.def = 40;
  const u = { id, key, beast: false, d, C: compileChar(key, d), rig, g, body, poser: new Poser(rig), side: null, role: null, hp: d.hp, max: d.hp, shield: 0, alive: true, state: null,
    burn: null, daze: 0, busy: false, run: false, moveId: 0, yawT: 0, phase: rnd() * 10, flash: 0, stance: STANCE[d.stance], dmg: 0, anchor: null, buf: null };
  if (d.altForm) altBuild(u);                                           // a second body (the dual-form stance fighter)
  g.visible = false; scene.add(g);
  units[id] = u; return u;
}
// the first copy of a legend not already taken in this match (up to four: both fighters and both assists).
// The points are picked first, so a mirror's second fighter is always the cool-tinted copy.
const COPY_TINT = [0xffffff, 0xaab6ff, 0xffc8a8, 0xb8f0c0];
function getUnit(key, used) {
  for (let n = 0; n < COPY_TINT.length; n++) {
    const id = n ? key + '#' + (n + 1) : key;
    if (used.includes(id)) continue;
    if (!units[id]) { const u = makeUnit(key, id); addAuras(u); u.rig.mat.color.setHex(COPY_TINT[n]); if (u.forms) for (const f of u.forms) f.rig.mat.color.setHex(COPY_TINT[n]); }
    used.push(id); return units[id];
  }
  return units[key];
}
// an assist waits off the stage, above and behind its own side
const offstage = u => V3().set((u.side === 'B' ? 1 : -1) * (WALL_X + 4), 5, DUEL_Z - 0.5);
const home = u => (u.anchor ? u.anchor : u.role === 'assist' ? offstage(u) : V3().set(u.g.position.x, 0, DUEL_Z));
// which way a unit faces: toward the rival while a round is on (the sides cross over), by side otherwise
function DIR(u) {
  const D = battle && battle.duel;
  if (D && D.f.A && u.side) {
    const O = D.f[foe(u.side)].u, dx = O.g.position.x - u.g.position.x;
    if (O !== u && Math.abs(dx) > 0.02) return Math.sign(dx);
  }
  return u.side === 'B' ? -1 : 1;
}
const FACE = u => (DIR(u) > 0 ? Math.PI / 2 : -Math.PI / 2);
const CHEAT = u => FACE(u) - DIR(u) * 0.28;
function rest(u, dur = 0.25) { u.poser.set(u.stance, dur); }
function placeUnit(u, side, x) {
  u.side = side; u.g.visible = true;
  u.g.position.set(x, 0, DUEL_Z); u.yawT = side === 'A' ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28; u.g.rotation.y = u.yawT;
  u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
}
function setFace(u, eyes, mouth) { if (eyes) u.rig.setVariant('eyes', eyes); if (mouth) u.rig.setVariant('mouth', mouth); }
const worldOf = (u, part) => { const v = V3(); (part ? (u.rig.parts[part] || u.body) : u.body).getWorldPosition(v); return v; };
function chest(u) { const v = worldOf(u, 'torso'); v.y += u.state === 'down' ? 0.05 : 0.3; return v; }
function headPos(u) { const v = worldOf(u, 'head'); v.y += 0.55; return v; }

/* ----------------------------------------------------------------- gait -- */
// Walking and running (the owner's rule: what the legs do matches how fast the body really moves, and who the
// character is; a slow giant stomps, he never looks like he's running). Each foot follows a path: planted on
// the floor while the body passes over it, then lifted through an arc to the next footfall one step ahead. The
// feet move with the ground the body covers (one step every `step` metres), so a planted foot stays put and the
// cadence always matches the speed; walking backward runs the cycle backward. The hips ride as low as the two
// feet need, and each leg's thigh and knee are solved to reach its foot. A gait's style is the character's
// (move.gait); dashes, and anything moving much faster than the walk, blend into the run.
//   step: a step's length (× leg length; move.step overrides, in metres), lift: the swinging foot's highest point
//   (× leg), late: when in the swing it is highest (0-1; late = the foot comes down hard), bob: × the hips' natural
//   rise and fall, dip: the extra drop as a foot lands (× leg), sway: the side-to-side roll over the planted
//   foot, twist: hips and shoulders turning against each other, arms: the arm swing, lean: leaning into it.
const GAIT = {
  walk:  { step: 0.75, lift: 0.12, late: 0.5, bob: 1, dip: 0, sway: 0.03, twist: 0.07, arms: 0.4, lean: 0.02 },
  // heavy, deliberate steps: the knee comes up high, the foot comes down flat and hard, the body drops and rocks
  // over it and stays upright
  stomp: { step: 1.0, lift: 0.3, late: 0.62, bob: 1.3, dip: 0.05, sway: 0.09, twist: 0.05, arms: 0.14, lean: -0.08 },
  // low and ready to spring: short, quick steps, knees bent
  stride: { step: 1.15, lift: 0.1, late: 0.55, bob: 0.55, dip: 0, sway: 0.012, twist: 0.025, arms: 0.06, lean: -0.03 },
  prowl: { step: 0.6, lift: 0.1, late: 0.45, bob: 0.6, dip: 0, sway: 0.02, twist: 0.05, arms: 0.2, lean: 0.1 },
  // unhurried and loose: long easy steps, the hips rolling, the shoulders turning against them, leaning back a little
  saunter: { step: 0.85, lift: 0.1, late: 0.42, bob: 0.8, dip: 0, sway: 0.05, twist: 0.11, arms: 0.22, lean: -0.05 },
  // a big man's unhurried advance: long flat-footed steps, shoulders square, the body rolling a little over each foot,
  // the gauntlet barely swinging
  march: { step: 1.0, lift: 0.16, late: 0.55, bob: 1.1, dip: 0.025, sway: 0.06, twist: 0.04, arms: 0.12, lean: -0.03 },
  // springy and quick: short steps up on the toes, a big bob, the knees kicking up, arms loose (Ruckus)
  bounce: { step: 0.62, lift: 0.22, late: 0.4, bob: 1.9, dip: 0, sway: 0.03, twist: 0.08, arms: 0.5, lean: 0.06 },
  // composed and unhurried: long gliding steps, the feet barely lifting, almost no bob, upright, the arms still (Elegy)
  glide: { step: 0.9, lift: 0.07, late: 0.5, bob: 0.35, dip: 0, sway: 0.03, twist: 0.05, arms: 0.08, lean: -0.02 },
  // low and predatory: quick, light steps, the body leaning in and kept down, the hands loose and ready (Cinnabar)
  stalk: { step: 0.8, lift: 0.09, late: 0.48, bob: 0.45, dip: 0.02, sway: 0.02, twist: 0.06, arms: 0.1, lean: 0.14 },
  run:   { step: 1.4, lift: 0.32, late: 0.45, bob: 0.5, dip: 0, sway: 0.025, twist: 0.12, arms: 0.85, lean: 0.12 },
};
function gait(u, dt, add) {
  const mv = u.mvd || u.d.move || {}, P = u.g.position, base = GAIT[mv.gait] || GAIT.walk, R = u.rig;   // (u.mvd: a dual-form fighter's current body)
  if (!u.gk) {
    // the legs, in the rig's own units: hip height, thigh, and knee to floor
    const hp = R.frames.hips, L = (R.rest.hips && R.rest.hips.y) || 0.9, sh = R.rest.shinL, l1 = sh ? Math.hypot(sh.x, sh.y, sh.z) : L / 2;
    let unit = 1; if (hp && hp.parent) { hp.parent.updateWorldMatrix(true, false); unit = clamp(hp.parent.matrixWorld.getMaxScaleOnAxis(), 0.2, 5); }
    u.gk = { L, l1, l2: Math.max(0.05, L - l1), unit, foot: !!R.parts.footL }; u.gp = 0; u.gw = 0; u.gr = 0; u.gs = 0;
  }
  const K = u.gk, L = K.L;
  if (mv.gait === 'flow') return flowGait(u, dt, add, mv);                  // (no legs: the Primordial Form flows)
  // how far the body moved this frame, along the way it faces (a jump of the root, a teleport, isn't walking)
  let dx = u.gx == null ? 0 : P.x - u.gx; if (Math.abs(dx) > 0.6) dx = 0;
  const face = Math.sign(Math.sin(u.g.rotation.y)) || 1, fwd = dx * face / K.unit, k = 1 - Math.exp(-12 * dt);
  u.gs += (Math.abs(dx) / Math.max(dt, 1e-4) - u.gs) * k;
  const walkV = mv.walk || 3, F = battle && battle.duel && battle.duel.f && Object.values(battle.duel.f).find(f => f && f.u === u);
  const runT = F ? (F.mode === 'dash' ? 1 : 0) : clamp((u.gs - walkV * 1.4) / (walkV * 0.8 + 0.5), 0, 1);
  u.gr += (runT - u.gr) * k;
  const on = u.run && P.y < 0.05 ? 1 : 0;
  u.gw += (on - u.gw) * (1 - Math.exp(-(on ? 14 : 9) * dt));
  const r = u.gr, G = {}; for (const n in base) G[n] = base[n] + (GAIT.run[n] - base[n]) * r;
  const stepL = (mv.step ? mv.step / K.unit : base.step * L) * (1 - r) + GAIT.run.step * L * r, h = stepL / 2;
  const before = Math.floor(u.gp / Math.PI);
  u.gp += fwd / stepL * Math.PI;
  const after = Math.floor(u.gp / Math.PI);
  // a foot's place in its cycle (θ 0: it lands one half-step ahead; π: it leaves the floor one half-step behind)
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const footAt = th => {
    th = ((th % TAU) + TAU) % TAU;
    if (th < Math.PI) return { z: h * (1 - 2 * th / Math.PI), y: 0, down: true, at: th };
    const s = (th - Math.PI) / Math.PI, pk = Math.log(0.5) / Math.log(G.late);          // the arc peaks at s = late
    return { z: -h + 2 * h * (1 - (1 - s) ** 2), y: G.lift * L * Math.sin(Math.PI * s ** pk), down: false, s };
  };
  const fL = footAt(u.gp), fR = footAt(u.gp + Math.PI), c = u.poser.cur, w = u.gw;
  // the hips: as high as the stance allows, as low as both feet need (lowest when a foot lands)
  const reach = (K.l1 + K.l2) * 0.985, H0 = L - (c.drop || 0);
  let Hmin = H0; for (const f of [fL, fR]) Hmin = Math.min(Hmin, f.y + Math.sqrt(Math.max(0, reach * reach - f.z * f.z)));
  const st = fL.down ? fL : fR, land = G.dip * L * Math.max(0, Math.sin(st.at * 2)) * (st.at < Math.PI / 2 ? 1 : 0);
  const Hh = H0 - G.bob * Math.max(0, H0 - Hmin) - land;
  add.drop = w * (H0 - Hh);
  // each leg reaches its foot: the thigh points past the hip-to-foot line so the knee bends forward
  const pitch = (c.hips ? c.hips[0] : 0);
  const legTo = (n, f) => {
    const dz = f.z, dy = f.y - Hh, D = clamp(Math.hypot(dz, dy), Math.abs(K.l1 - K.l2) + 1e-3, K.l1 + K.l2 - 1e-4);
    const phi = Math.atan2(dz, -dy), al = Math.acos(clamp((K.l1 * K.l1 + D * D - K.l2 * K.l2) / (2 * K.l1 * D), -1, 1));
    const flex = Math.PI - Math.acos(clamp((K.l1 * K.l1 + K.l2 * K.l2 - D * D) / (2 * K.l1 * K.l2), -1, 1));
    const tx = -(phi + al) - pitch, sx = flex;
    add['thigh' + n] = [w * (tx - c['thigh' + n][0]), 0, 0];
    add['shin' + n] = [w * (sx - c['shin' + n][0]), 0, 0];
    // the foot stays flat on the floor; in the air its toe hangs a little
    if (K.foot && c['foot' + n]) add['foot' + n] = [w * (-(tx + sx + pitch) + (f.down ? 0 : 0.25 * Math.sin(Math.PI * f.s)) - c['foot' + n][0]), 0, 0];
  };
  legTo('L', fL); legTo('R', fR);
  const ph = u.gp;
  add.hips = [0, -w * G.twist * Math.cos(ph), w * G.sway * 0.5 * Math.sin(ph)];
  add.torso = [w * G.lean, w * G.twist * 1.6 * Math.cos(ph), -w * G.sway * Math.sin(ph)];
  add.head = [-w * G.lean * 0.7, -w * G.twist * 0.8 * Math.cos(ph), w * G.sway * 0.6 * Math.sin(ph)];
  add.uArmL = [w * G.arms * 0.5 * Math.cos(ph), 0, 0]; add.uArmR = [-w * G.arms * 0.5 * Math.cos(ph), 0, 0];     // each arm swings with the other leg
  u.gAdd = {}; for (const n of ['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'hips', 'torso', 'head', 'uArmL', 'uArmR']) if (add[n]) u.gAdd[n] = add[n];
  u.gAdd.drop = add.drop;
  // a foot lands: heavy walkers thud and raise dust where it comes down
  if (after !== before && w > 0.5 && mv.heavy && battle && battle.duel && P.y < 0.02) {
    const at = P.x + h * K.unit * (Math.sign(fwd) || 1) * face;
    sfx.step(false); fx.dust(V3().set(at, 0, DUEL_Z), r > 0.5 ? 3 : 5); shake(r > 0.5 ? 0.02 : 0.035);
  }
}
// the 'flow' gait (Palimpsest's Primordial Form): no legs step. The mass leans into the way it goes and ripples, the point
// sways behind, the tendrils trail; faster, it stretches lower and longer (a wave). The ripple keeps time with the ground
// covered (`step` metres a ripple), so it matches the speed
function flowGait(u, dt, add, mv) {
  const P = u.g.position, K = u.gk;
  let dx = u.gx == null ? 0 : P.x - u.gx; if (Math.abs(dx) > 0.6) dx = 0;
  const face = Math.sign(Math.sin(u.g.rotation.y)) || 1, fwd = dx * face, k = 1 - Math.exp(-12 * dt);
  u.gs += (Math.abs(dx) / Math.max(dt, 1e-4) - u.gs) * k;
  const walkV = mv.walk || 3, F = battle && battle.duel && battle.duel.f && Object.values(battle.duel.f).find(f => f && f.u === u);
  const runT = F ? (F.mode === 'dash' ? 1 : 0) : clamp((u.gs - walkV * 1.4) / (walkV * 0.8 + 0.5), 0, 1);
  u.gr += (runT - u.gr) * k;
  const on = u.run && P.y < 0.05 ? 1 : 0;
  u.gw += (on - u.gw) * (1 - Math.exp(-(on ? 14 : 9) * dt));
  u.gp += fwd / (mv.step || 1.2) * TAU;
  const w = u.gw, r = u.gr, ph = u.gp, back = fwd < 0 ? -1 : 1, lean = (0.1 + 0.22 * r) * back;
  add.torso = [w * (lean + 0.05 * Math.sin(ph)), 0, w * 0.06 * Math.sin(ph * 0.5)];
  add.head = [w * (-lean * 0.3 - 0.12 * Math.sin(ph + 0.9)), 0, -w * 0.08 * Math.sin(ph * 0.5 + 0.6)];
  add.hips = [w * 0.04 * Math.sin(ph + 1.8), 0, 0];
  add.uArmL = [w * (0.5 + 0.4 * r) * back + w * 0.15 * Math.sin(ph), 0, 0]; add.uArmR = [w * (0.5 + 0.4 * r) * back + w * 0.15 * Math.sin(ph + Math.PI), 0, 0];
  add.fArmL = [-w * 0.2 * Math.sin(ph + 0.6), 0, 0]; add.fArmR = [-w * 0.2 * Math.sin(ph + 0.6 + Math.PI), 0, 0];
  add.drop = 0;
  u.gAdd = {}; for (const n of ['hips', 'torso', 'head', 'uArmL', 'uArmR', 'fArmL', 'fArmR']) if (add[n]) u.gAdd[n] = add[n];
  u.gAdd.drop = 0;
}
// a generic pose for this body: a form's own (altForm.poses: { crouch: 'pmCrouch', run: ..., leap: ... }) or the common one
const pz = (u, n) => { const f = u.forms && u.forms[u.formI], k = f && f.poses && f.poses[n]; return (k && (POSE[k] || STANCE[k])) || POSE[n]; };
function unitUpdate(u, dt) {
  if (!u.g.visible) return;
  if (u.frz > 0) { u.frz = Math.max(0, u.frz - dt); return; }      // stopped by a far creature's hit
  u.phase += dt;
  const add = {};
  if (!u.beast) {
    if (u.run || u.gw > 0.02) gait(u, dt, add);
    else if (u.alive && !u.state && !u.busy) {
      const b = Math.sin(clock * 2.3 + u.phase);
      add.torso = [b * 0.03, 0, 0]; add.head = [-b * 0.02, 0, 0]; add.drop = (b + 1) * 0.006;
      add.uArmL = [b * 0.03, 0, 0]; add.uArmR = [-b * 0.03, 0, 0];
    } else if (u.state === 'launch' || u.state === 'lift') {
      const b = Math.sin(clock * 7 + u.phase); add.thighL = [b * 0.2, 0, 0]; add.thighR = [-b * 0.2, 0, 0]; add.uArmL = [b * 0.15, 0, 0];
    }
    if (u.d.steam && u.alive && u.g.visible && rnd() < dt * (u.busy ? 0.4 : 1.4)) steamAt(u, 2);
    if (u.d.wrath && u.alive) wrathAura(u, dt);
    // a cape swings back as they walk and run (capeSwing: less for a long, heavy one)
    if (u.rig.parts.cape) add.cape = [0.08 + Math.sin(clock * 1.7 + u.phase) * 0.05 + (u.gw || 0) * (0.18 + 0.32 * (u.gr || 0)) * (u.d.capeSwing ?? 1), 0, 0];
    if (u.rig.parts.scarf) add.scarf = [Math.sin(clock * 3 + u.phase) * 0.12, Math.sin(clock * 2.1 + u.phase) * 0.2, 0];
    // robe panels swing with the legs; head fins and the halo drift (Exodus)
    if (u.rig.parts.robeF) { const sw = (u.gw || 0) * Math.sin(u.gp || 0) * 0.22; add.robeF = [-0.04 + sw + Math.sin(clock * 1.9 + u.phase) * 0.02, 0, 0]; add.robeB = [0.06 + (u.gw || 0) * 0.18 - sw * 0.6, 0, 0]; }
    if (u.rig.parts.fins) add.fins = [Math.sin(clock * 1.3 + u.phase) * 0.05, 0, Math.sin(clock * 0.9 + u.phase) * 0.03];
    if (u.rig.parts.halo) add.halo = [0, 0, Math.sin(clock * 1.1 + u.phase) * 0.06];
    if (u.rig.parts.twiWings) add.twiWings = [Math.sin(clock * 2.4 + u.phase) * 0.06, 0, 0];
    // pom-pom pigtails bounce with her step and sway when she's still (Ruckus)
    if (u.rig.parts.pomL) { const b = Math.sin(clock * 3.4 + u.phase), st = (u.gw || 0) * Math.sin((u.gp || 0) * 2); add.pomL = [b * 0.04 + st * 0.14, 0, b * 0.05 + st * 0.06]; add.pomR = [-b * 0.04 + st * 0.14, 0, -b * 0.05 - st * 0.06]; }
  } else if (u.alive && !u.busy) {
    const b = Math.sin(clock * 2 + u.phase);
    if (u.bk === 'griffin') { add.wingL = [0, 0, b * 0.08]; add.wingR = [0, 0, -b * 0.08]; add.head = [b * 0.05, 0, 0]; }
    if (u.bk === 'wolf') { add.tail = [0, b * 0.3, 0]; add.head = [b * 0.04, 0, 0]; }
    if (u.bk === 'golem') { add.torso = [b * 0.02, 0, 0]; add.head = [0, b * 0.1, 0]; }
  }
  if (u.d.aim && battle && battle.duel && battle.duel.f[u.side] && battle.duel.f[u.side].u === u) aimArmAdd(u, battle.duel.f[u.side], add);   // the baton points at the impact
  u.poser.update(dt, add);
  u.gx = u.g.position.x;
  if (u.stretch || u.stretchOn) applyStretch(u);
  if (u.swarmS || u.swarmV) applySwarm(u);
  // turn toward the wanted yaw
  let dy = u.yawT - u.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.g.rotation.y += dy * (1 - Math.exp(-14 * dt));
  if (u.flash > 0) { u.flash = Math.max(0, u.flash - dt * 4); u.rig.mat.emissive.setRGB(u.flash, u.flash * 0.9, u.flash * 0.8); }
  if (u.shieldMesh) { u.shieldMesh.visible = u.shield > 0 && u.alive && !u.d.oh && !u.d.altForm; u.shieldMesh.rotation.y += dt * 0.6; u.shieldMesh.material.opacity = 0.18 + Math.sin(clock * 3) * 0.05; }
  if (u.dazeMesh) { u.dazeMesh.visible = u.daze > 0 && u.alive; u.dazeMesh.rotation.y += dt * 4; }
  if (u.burn && u.alive && rnd() < dt * 14) fx.spawn(chest(u).add(new THREE.Vector3((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.4)), { v: new THREE.Vector3(0, 1.2, 0), col: rnd() < 0.5 ? 0xff7a2a : 0xffc04a, size: 0.05, life: 0.5, g: -1 });
}
function addAuras(u) {
  const h = u.beast ? u.rig.info.h : u.rig.info.top;
  const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x7ac0ff, transparent: true, opacity: 0.2, wireframe: true, depthWrite: false, toneMapped: false }));
  sm.scale.set(0.62, h * 0.6, 0.62); sm.position.y = h * 0.52; sm.visible = false; u.g.add(sm); u.shieldMesh = sm;
  const dz = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false })); const a = i / 3 * TAU; s.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); dz.add(s); }
  dz.position.y = h + 0.12; dz.visible = false; u.body.add(dz); u.dazeMesh = dz;
}

// moving a unit's root: on the ground (running) or on an arc; a newer move cancels an older one
function moveG(u, to, dur, arcH = 0, runLegs = true) {
  const id = ++u.moveId, from = u.g.position.clone();
  u.run = runLegs && arcH === 0;
  return tween(dur, k => {
    if (u.moveId !== id) return;
    const e = arcH ? k : easeIO(k);
    u.g.position.lerpVectors(from, to, e);
    if (arcH) u.g.position.y += arcH * 4 * k * (1 - k);
    if (k >= 1) u.run = false;
  });
}
function bodyTo(u, o, dur, fn = easeOut) {
  const p0 = u.body.position.clone(), r0 = u.body.rotation.x;
  const p1 = new THREE.Vector3(o.x ?? p0.x, o.y ?? p0.y, o.z ?? p0.z), r1 = o.rx ?? r0;
  return tween(dur, k => { const e = fn(k); u.body.position.lerpVectors(p0, p1, e); u.body.rotation.x = lerp(r0, r1, e); });
}

/* =================================================================== HUD == */
const hud = $('#hud'), floatLayer = $('#floats');
const portraits = {}, bodies = {};
const proj = V3();
function toScreen(p) { proj.copy(p).project(camera); return { x: (proj.x * 0.5 + 0.5) * canvas.clientWidth, y: (-proj.y * 0.5 + 0.5) * canvas.clientHeight, vis: proj.z < 1 }; }
function hudUpdate(dt) {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  for (const f of floats) { const s = toScreen(f.p); f.el.style.left = clamp(s.x, 90, W - 90) + 'px'; f.el.style.top = clamp(s.y, 70, H - 20) + 'px'; }
  vsHud(dt);
  trainUI();
}
// training: the input display and the frame advantage of the last hit or block
function trainUI() {
  const el = $('#trn'), D = battle && battle.duel, T = D && D.train;
  if (!el) return;
  el.classList.toggle('show', !!T && !pauseOn);
  if (!T) return;
  const c = D.combo.A, L = T.last;
  const adv = L ? `<div class="adv ${L.f > 0 ? 'plus' : L.f < 0 ? 'minus' : ''}"><b>${L.f > 0 ? '+' : ''}${L.f}</b><span>${esc(L.name || '')} on ${L.kind}${L.who === 'B' ? ' (dummy)' : ''}</span></div>` : '<div class="adv"><b>–</b><span>Frame advantage</span></div>';
  const cb = c ? `<div class="cmb">${c.n} hits · ${c.dmg} dmg · scale ${Math.round(100 * (c.scale || 1))}%</div>` : '';
  // a summoner: creatures out, stocks, the install, guard protections given, and why the last press was refused
  const FA = D.f.A, BS = FA.C && FA.C.beasts && Object.keys(FA.C.beasts).length;
  const sm = BS && !FA.blC && !FA.u.d.phHud && !FA.u.d.analysis ? `<div class="cmb">Creatures out ${beastsPending(D, FA)} · ${esc((FA.u.d.resource || {}).name || 'Stocks')} ${FA.res}/${(FA.u.d.resource || {}).max}${FA.inst > 0 ? ` · Install ${FA.inst.toFixed(1)}s` : ''}${T.gprot ? ` · Guard protection ×${T.gprot}` : ''}${T.gate && D.simT - T.gate.t < 1.5 ? ` · ${esc(T.gate.why)}` : ''}</div>` : '';
  // a targeting fighter (spec AZURE_HERETIC section 39): the state, Composure, the Spotlight's instability, the wait to
  // the next cue, cues, a curse on the rival, the understudy, a show, why the last press was refused; then E's history
  const AM = FA.aim, RA = FA.u.d.resource || {};
  let am = '';
  if (AM) {
    const dc = D.decoys.find(d => d.F === FA), cB = D.f.B.curse || 0;
    const parts = [AIM_NAME[AM.st] || AM.st, `Composure ${Math.round(AM.comp)}${AM.depT > 0 ? ` (resting ${AM.depT.toFixed(1)}s)` : ''}`];
    if (AM.st !== 'off') parts.push(`Spotlight ${AM.i <= AM.cfg.markHit ? 'steady' : Math.round(AM.i * 100) + '%'}`);
    parts.push(`${RA.name || 'Cues'} ${FA.res}/${RA.max}`);
    if (AM.rc > 0) parts.push(`next cue ${Math.ceil(AM.rc * 60 - 1e-6)}f`);
    if (cB > 0) parts.push(`Typecast ${cB.toFixed(1)}s`);
    if (dc) parts.push(`Understudy ${dc.hp}/${dc.hpMax} · ${dc.life.toFixed(1)}s`);
    if (FA.inst > 0 && FA.instKind) parts.push(`${FA.instKind === 'method' ? 'Method Acting' : 'The World Is a Stage'} ${FA.inst.toFixed(1)}s`);
    if (AM.mark) parts.push(`Mark ${(AM.mark.t).toFixed(1)}s`);
    if (T.gate && D.simT - T.gate.t < 1.5) parts.push(T.gate.why);
    am = `<div class="cmb">${parts.map(esc).join(' · ')}</div><div class="cmb">E ${AM.log.slice(-6).map(e => esc(e.what + (e.x ? ' ' + e.x : ''))).join(' › ') || '–'}</div>`;
  }
  // the cyber-ninja (spec EMERALD_CIRCUIT section 36): the charge and its refill, Streaks and resets this combo against
  // their limits, the last reset and why, the cooldowns, the install, the last reflect (perfect or not, its frame), why
  // the last press was refused
  let ci = '';
  if (FA.u.d.streak) {
    const c = D.combo.A, live = c && (HURT.includes(D.f.B.mode) || D.f.B.u.state), parts = [];
    parts.push(`${RA.name} ${FA.res >= RA.max ? 'ready' : `${Math.max(0, Math.ceil(((RA.regen || 180) / 60 - (FA.resT || 0)) * 60))}f`}`);
    parts.push(`Streaks ${live ? c.ss || 0 : 0}/${streakLim(FA, 'ss')} · resets ${live ? c.dr || 0 : 0}/${streakLim(FA, 'dr')}`);
    for (const [k, n] of [['refl', 'Still Water'], ['dart', 'Dart'], ['pstep', 'Step'], ['wave', 'Wave']]) if ((FA.cd[k] || 0) > 0) parts.push(`${n} ${Math.ceil(FA.cd[k] * 60 - 1e-6)}f`);
    if (FA.inst > 0 && FA.form) parts.push(`${FA.form.name} ${FA.inst.toFixed(1)}s`);
    if (T.gate && D.simT - T.gate.t < 1.5) parts.push(T.gate.why);
    const rs = T.reset && D.simT - T.reset.t < 3 ? `Reset: ${T.reset.why}${T.reset.limit ? ' (limit)' : T.reset.full ? ' (already full)' : ''}` : '';
    const rf = T.reflLast && D.simT - T.reflLast.t < 3 ? `${T.reflLast.perfect ? 'Perfect reflect' : 'Reflect'} on frame ${T.reflLast.frame}` : '';
    ci = `<div class="cmb">${parts.map(esc).join(' · ')}</div>${rs || rf ? `<div class="cmb">${[rs, rf].filter(Boolean).map(esc).join(' · ')}</div>` : ''}`;
  }
  // the cyber bruiser (spec IRON_DOMINION section 39): health and Overhealth (and the wait before it decays), the Temper,
  // the stocks, the cooldowns; his speed, a Forge Drive's charge level, what this combo still allows against the
  // wall and floor, the cancels open now; the last absorb, charge or slam cancel, rocket jump, Overhealth award
  let fg = '';
  if (FA.u.d.oh) {
    const u = FA.u, G = FA.u.d.gauge || {}, c = D.combo.A, live = c && (HURT.includes(D.f.B.mode) || D.f.B.u.state), m = FA.mv, p1 = [], p2 = [];
    p1.push(`Health ${Math.ceil(u.hp)} · Overhealth ${Math.round(u.shield)}/${ohCap(FA)}${u.shield > 0 ? FA.ohT > 0 ? ` (decays in ${Math.ceil(FA.ohT * 60 - 1e-6)}f)` : ' (decaying)' : ''}`);
    p1.push(FA.emp ? G.on || 'Tempered' : `${G.name} ${Math.floor(FA.gauge || 0)}/${G.max || 100}`);
    p1.push(`${RA.name} ${FA.res}/${RA.max}`);
    p1.push((FA.u.d.lamps || []).map(l => `${l.s} ${(FA.cd[l.key] || 0) > 0 ? Math.ceil(FA.cd[l.key] * 60 - 1e-6) + 'f' : 'ready'}`).join(' '));
    if (FA.inst > 0 && FA.form) p1.push(`${FA.form.name} ${FA.inst.toFixed(1)}s`);
    p2.push(`vx ${FA.vx.toFixed(1)} vy ${FA.vy.toFixed(1)}`);
    if (m && m.hold && m.coolKey === 'rp') p2.push(`Charge ${m.chgLv > 1 ? (m.hold.lv[m.chgLv - 2] || {}).name || 'level ' + m.chgLv : 'tap'}`);
    p2.push(`Wall stagger ${live && c.wst ? 'used' : 'ready'} · wall bounce ${live && (c.wb || c.wall) ? 'used' : 'ready'} · ground bounce ${live && c.gb ? 'used' : 'ready'}`);
    if (m && m.v2 && !m.sysMove && m.phase !== 'st' && (m.hit || m.blk)) {
      const cn = m.cancel || {}, op = [cn.chain && 'normal', cn.sp && (m.hit || cn.sp === 'always' || !cn.hitOnly) && 'special', cn.su && 'super', cn.jc && m.hit && 'jump'].filter(Boolean);
      p2.push(`Cancels: ${op.length ? op.join(', ') : 'none'}`);
    }
    const ev = [['absorb', e => `${e.perfect ? 'Perfect absorb' : 'Absorb'} (${e.cls}) +${Math.round(e.gain)}`], ['hcancel', () => 'Charge cancel'], ['acancel', () => 'Slam cancel'],
      ['rjump', e => `Rocket jump vx ${e.vx.toFixed(1)}`], ['oh', e => `Overhealth +${Math.round(e.add)}${e.n > 1 ? ` (combo award ${e.n})` : ''}`]]
      .map(([k, f]) => T[k] && D.simT - T[k].t < 2 ? f(T[k]) : '').filter(Boolean);
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    fg = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // the dual-form fighter (spec VIOLET_SOVEREIGN section 45): the form, the gauge (and whether 22E is open), the armour
  // and what the next change will grant, the beads, the wall and the fields, the rival's movement inside a Mandala,
  // transform cancels left this combo; the last change, cancel, armour grant, gauge gain, wall or field event
  let ex = '';
  if (FA.u.d.altForm && FA.u.d.altForm.gauge) {
    const AF = FA.u.d.altForm, G = AF.gauge, c = D.combo.A, live = c && (HURT.includes(D.f.B.mode) || D.f.B.u.state), p1 = [], p2 = [];
    p1.push(FA.alt ? `${AF.name}${FA.domT > 0 ? ` · Dominion ${FA.domT.toFixed(1)}s` : ''}` : FA.u.d.formName || 'Base');
    p1.push(`Gauge ${Math.floor(FA.cg)}/${G.max ?? 100}${FA.alt ? ` · draining ${((G.drain ?? 10) * (FA.domT > 0 ? G.domK ?? 0.5 : 1)).toFixed(0)}/s${FA.cgOut ? ' · spent' : ''}` : FA.cgLock > 0 ? ` · locked ${Math.ceil(FA.cgLock * 60 - 1e-6)}f` : FA.cg >= (G.min ?? 40) - 1e-9 ? ' · 22E ready' : ` · 22E at ${G.min ?? 40}`}`);
    p1.push(`Armour ${Math.round(FA.u.shield)}${FA.alt ? '' : FA.armorOk ? ' · next change: full' : ` · next change: ${Math.round(FA.armBank || 0)} (full in ${Math.max(0, Math.ceil((fr(G.armorAfter ?? 300) - FA.cantorT) * 60 - 1e-6))}f or ${Math.max(0, Math.ceil((G.armorGain ?? 30) - (FA.cgNew || 0)))} gauge)`}`);
    p1.push(`${RA.name} ${FA.res}/${RA.max}`);
    const bar = D.bars.find(b => b.F === FA), fld = D.fields.find(f => f.F === FA), O = D.f.B;
    if (bar) p2.push(`Wall ${Math.max(0, Math.round(bar.hp))}/${bar.hpMax} · ${bar.life.toFixed(1)}s`);
    if (fld) p2.push(`${fld.kind === 'horizon' ? 'Event Horizon' : 'Mandala'} ${fld.st === 'fly' ? 'in flight' : `${fld.life.toFixed(1)}s`}${fld.caught ? ' · caught' : ''}`);
    for (const l of FA.u.d.lamps || []) if ((FA.cd[l.key] || 0) > 0) p2.push(`${l.name} ${Math.ceil(FA.cd[l.key] * 60 - 1e-6)}f`);
    if (O.fld) p2.push(`Rival in the field: ground ×${fldK(O, 'gnd')} · gravity ×${fldK(O, 'air')} · drift ×${fldK(O, 'drift')}`);
    p2.push(`Transform cancels ${Math.max(0, (G.tcMax ?? 1) - (live ? c.tcN || 0 : 0))}/${G.tcMax ?? 1}`);
    const ev = [['form', e => `${e.on ? AF.name : FA.u.d.formName || 'Base'} (${e.why})`], ['tc', e => `Transform cancel from ${e.from}`], ['armG', e => `Armour ${e.got}${e.full ? ' (full)' : ' (left over)'}`], ['armor', e => `Armour hit (${e.left} left)`],
      ['cg', e => `Gauge +${(+e.add).toFixed(1)} (${e.why})`], ['barHit', e => `Wall took ${Math.round(e.wear)}`], ['barEnd', e => `Wall ${e.why}`], ['fieldEnd', e => `${e.kind === 'horizon' ? 'Event Horizon' : 'Mandala'} ${e.why}`],
      ['req', e => `Requiem ${e.dmg}${e.guard ? ' (guarded)' : ''} · ${e.left.toFixed(1)}s`], ['dom', () => 'Dominion']]
      .map(([k, f]) => T[k] && D.simT - T[k].t < 2 ? f(T[k]) : '').filter(Boolean);
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    ex = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // the trap zoner (spec NEON_HAVOC section 41): the mode, Excitement (or Sugar Rush's time and how much it has been
  // stretched), the stocks and the toads out (thrown, arming, waiting), the rush's movement cancel, the rival slowed; the
  // last gain, trap event, slow, bounce, burst or refusal
  if (FA.u.d.excite) {
    const X = FA.xcC, c = D.combo.A, live = c && (HURT.includes(D.f.B.mode) || D.f.B.u.state), p1 = [], p2 = [], O = D.f.B;
    p1.push(`${(FA.u.d.modes.names || {})[FA.emode] || FA.emode} mode`);
    p1.push(rushOn(FA) ? `Sugar Rush ${Math.ceil(FA.inst * 60 - 1e-6)}f (stretched ${Math.round((FA.rushExt || 0) * 60)}f)` : `Excitement ${Math.floor(FA.xc)}/${X.max}${FA.xc >= X.max - 1e-6 ? ' · 22E ready' : ''}`);
    if (live) p1.push(`this combo +${Math.round(c.xc || 0)}/${X.cap}${c.xcCats ? ` · ${c.xcCats.size} kinds` : ''}`);
    const toads = D.ents.filter(e => e.F === FA && e.path === 'trap' && beastLive(e));
    p2.push(`${RA.name} ${FA.res}/${RA.max}${(FA.trapRet || []).length ? ` · back in ${FA.trapRet.map(t => Math.ceil(t * 60 - 1e-6) + 'f').join(', ')}` : ''}`);
    if (toads.length) p2.push(`Out: ${toads.map(e => e.st === 'wait' ? `waiting ${Math.max(0, Math.ceil((fr(e.def.wait || 300) - e.t) * 60))}f` : e.st === 'arm' ? `arming ${Math.max(0, Math.ceil((e.armT - e.t) * 60))}f` : e.st === 'move' || e.st === 'emerge' ? 'thrown' : e.st).join(', ')}`);
    if (rushOn(FA)) p2.push(`Movement cancel ${FA.rushMvKey ? 'used' : 'ready'}`);
    if (O.mslT > 0) p2.push(`Rival slowed ${Math.round((O.mslK || 0) * 100)}% · ${Math.ceil(O.mslT * 60 - 1e-6)}f`); else if (O.mslR > 0) p2.push(`Slow resisted ${Math.ceil(O.mslR * 60 - 1e-6)}f`);
    const ev = [['xc', e => `Excitement +${(+e.pts).toFixed(1)} (${e.why})`], ['mode', e => `${e.to} (${e.why})`], ['trapArm', () => 'Toad armed'], ['trapGo', e => `Toad bites (${e.how})`],
      ['stockBack', e => `Stock back (${e.res})`], ['slow', e => (e.refused ? `Slow refused (${e.refused})` : `Slowed ${Math.round(e.k * 100)}%`)], ['bounce', e => `Bounce ${e.n}`], ['blast', e => `Burst (${e.why})`],
      ['rushMv', e => `${e.what} cancel`], ['hop', e => `Leap (${e.id})`], ['wallKick', () => 'Wall jump'], ['inst', e => (e.refresh != null ? `Sugar High +${Math.round(e.refresh * 60)}f` : '')], ['xcCap', () => 'Combo cap reached']]
      .map(([k, f]) => T[k] != null && D.simT - (T[k].t ?? T[k]) < 2 ? f(T[k]) : '').filter(Boolean);
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    ex = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // the night gardener (spec CRIMSON_REVENANT section 39): the Blight on the rival (frames left, the move that put it
  // there), a burst on its way, Eternal Twilight's time; the moths (each one's life left, an Overdrive one, one an owl is
  // flying to), owls and gardens out; the last Blight events in order, the last moth, owl, passage and sigil
  if (FA.blC) {
    const O = D.f.B, B = O.blight, nm = id => (FA.C.moves[id] && FA.C.moves[id].name) || id, p1 = [], p2 = [];
    p1.push(B && B.F === FA ? `Blight ${Math.ceil(B.t * 60 - 1e-6)}f (${nm(B.by)})` : 'No Blight');
    const pend = D.blEv.filter(e => e.F === FA); if (pend.length) p1.push(`Burst in ${pend.map(e => Math.max(0, Math.ceil((e.at - D.simT) * 60 - 1e-6)) + 'f').join(', ')}`);
    if (twiOn(FA)) p1.push(`${FA.form.name} ${Math.ceil(FA.inst * 60 - 1e-6)}f`);
    const L = anchorsOf(D, FA).sort((a, b) => a.id - b.id);
    p2.push(L.length ? `Moths: ${L.map(e => `${Math.max(0, Math.ceil(((e.lifeT || 0) - e.age) * 60 - 1e-6))}f${e.ex ? ' OD' : ''}${e.busy ? ' (owl)' : ''}`).join(', ')}` : 'No moth');
    const owls = D.ents.filter(e => e.F === FA && e.path === 'owl' && beastLive(e)).length, gds = D.ents.filter(e => e.F === FA && e.def.field && beastLive(e)).length;
    if (owls) p2.push(`${owls} owl${owls > 1 ? 's' : ''} out`); if (gds) p2.push(`${gds} garden${gds > 1 ? 's' : ''}`);
    const ev = (T.blLog || []).filter(e => D.simT - e.t < 2.5).slice(-4).map(e => `Blight ${e.ev}${e.by ? ' by ' + nm(e.by) : ''}${e.ev === 'triggered' ? ` (${e.delay}f)` : ''}${e.ev === 'resolved' ? ` (${e.r})` : ''}`);
    for (const [k, f] of [['anchor', e => `Moth ${e.n}${e.ex ? ' (Overdrive)' : ''}`], ['owl', e => `Owl to ${e.to === 'moth' ? 'the moth' : 'straight'}`], ['owlEnd', e => `Owl ${e.why}`],
      ['tele', e => (e.to === 'moth' ? `Passage to the moth${e.sel ? ` (${e.sel})` : ''}` : 'Passage feint')], ['sigil', e => `${nm(e.id)} at ${(e.x - FA.x >= 0 ? '+' : '') + (e.x - FA.x).toFixed(1)} m`]])
      if (T[k] && D.simT - T[k].t < 2) ev.push(f(T[k]));
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    ex = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // the hungry theorem (spec VIOLET_APOCRYPHA 58): the homunculus out (kind, where, its start-up or wait, its body, the life
  // left, whether a hit on her sends it away); OTG hits and relaunches this combo, air actions left, the command dash's
  // window, the healing left this round; Boiling Point's time and Q.E.D.; the cancels open now; the last events
  if (FA.u.d.phHud) {
    const O = D.f.B, c = D.combo.A, p1 = [], p2 = [], p3 = [], H = FA.u.d.phHud, fN = t => Math.max(0, Math.ceil(t * 60 - 1e-6)) + 'f';
    const P = D.ents.filter(e => e.F === FA && e.path === 'phantom' && beastLive(e));
    for (const e of P) {
      const d = e.def, dx = e.x - FA.x, q = [`${d.name}: ${phStateName(e)}`, `at ${(dx * FA.dir >= 0 ? '+' : '') + (dx * FA.dir).toFixed(1)} m`];
      if (e.st === 'pend') q.push(`in ${fN(e.pend)}`);
      else if (e.st === 'emerge') q.push(`up in ${fN(fr(d.emerge || 8) * e.kE - e.t)}`);
      else if (e.st === 'wait') q.push(`acts in ${fN(fr(d.wait || 0) * e.kW - e.t)}`);
      if (d.push) { const at = fr(e.far ? d.farPushAt ?? d.pushAt : d.pushAt); q.push(e.age >= at - EPS ? 'body: solid' : `body in ${fN(at - e.age)}`); } else q.push('no body');
      q.push(`life ${fN((e.lifeT || 0) - e.age)}`);
      q.push(e.committed ? 'stays if she is hit' : d.keepAt == null ? 'goes if she is hit' : `stays in ${fN(fr(d.keepAt) * e.kE - e.age)}`);
      p1.push(q.join(', '));
    }
    if (!P.length) p1.push('No homunculus');
    const live = c && (HURT.includes(O.mode) || O.mode === 'down' || O.u.state);
    p2.push(`OTG ${live ? c.otg || 0 : 0}/3 · relaunch ${live && c.rel ? `used ${c.rel}` : 'ready'}`);
    p2.push(airborne(FA) ? `Air: ${Math.max(0, FA.jumps)} jump${FA.jumps === 1 ? '' : 's'}, ${Math.max(0, FA.adash || 0)} dash` : `Air: ${FA.mvk.jumps - 1} jump, ${FA.mvk.airdash || 0} dash`);
    const cd = FA.C.moves.cdash;
    if (cd && cd.fromDash) p2.push(dashWin(FA, cd.fromDash) ? 'Command dash: NOW' : FA.mode === 'dash' && !airborne(FA) ? `Command dash: dash frame ${Math.round(FA.mt * 60) + 1} (${cd.fromDash[0]}-${cd.fromDash[1]})` : 'Command dash: from a dash');
    const cap = FA.u.d.healCap != null ? Math.round(FA.u.max * FA.u.d.healCap) : 0;
    if (cap) p2.push(`Healing left ${Math.max(0, cap - Math.round(FA.healed || 0))}/${cap}`);
    const on = !!(FA.form && FA.inst > 0 && FA.form.kind === H.form);
    p3.push(on ? `${FA.form.name} ${fN(FA.inst)}` : `${(FA.C.moves[H.form] || {}).name || 'Install'}: ${battle.tension.A >= 100 - 1e-6 ? 'ready' : '100 Tension'}`);
    p3.push(`${(FA.C.moves[H.last] || {}).name || 'Last'}: ${!on ? 'in Boiling Point' : (FA.pShOk || 0) > 0 ? `OPEN ${fN(FA.pShOk)}` : 'after a Perfect Shield'}`);
    const cur = FA.mode === 'atk' && FA.mv && FA.mv.v2 && !FA.mv.sysMove ? FA.mv : null;
    if (cur) {
      const cn = cur.cancel || {}, con = cn.hitOnly ? !!cur.hit : !!(cur.hit || cur.blk), w = [];
      if (con && cn.chain) w.push('chain'); if (cn.sp && (con || cn.sp === 'always')) w.push('special'); if (cn.su && (con || cn.su === 'always')) w.push('super');
      if (Array.isArray(cur.follow) && cur.follow.length && cur.phase !== 'st') w.push('follow-up');
      p3.push(`${cur.name}: ${w.length ? 'cancel into ' + w.join(', ') : 'no cancel'}`);
    }
    const nm = id => (FA.C.moves[id] && FA.C.moves[id].name) || id, ev = [];
    for (const [k, f] of [['phGo', e => `Homunculus ${e.st === 'advance' ? 'advances' : 'strikes'}`], ['phKeep', () => 'Homunculus stays now'], ['phPush', () => 'Nigredo blocks the way'],
      ['relaunch', e => `Relaunch (${nm(e.id)})`], ['otgPop', e => `OTG bounce (${nm(e.id)})`], ['heal', e => (e.got > 0 ? `Healed ${Math.round(e.got)} (${nm(e.id)})` : 'Sated: no healing left')],
      ['landSide', e => `Landing ${e.h > 0 ? 'across them' : e.h < 0 ? 'on her side' : 'where she is'}`], ['sClash', e => `Clash by ${nm(e.by)} (frame ${e.frame})`], ['pShield', () => 'Perfect Shield'], ['dissolve', () => 'Dissolved']])
      if (T[k] && D.simT - T[k].t < 2) ev.push(f(T[k]));
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    ex = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div><div class="cmb">${p3.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // the living archive (spec SHAPESHIFTER 52): the form and Essence (this combo's share of the hit cap, transform cancels
  // left), Analysis and the copy it opens, the Ward, recoverable health and Reconstructions left, the familiar or the copy
  // out, the Tide; the last events (Essence and Analysis gains, an absorption, a copy, a ward hit, a cancel, a teleport)
  if (FA.u.d.analysis) {
    const O = D.f.B, c = D.combo.A, live = c && (HURT.includes(O.mode) || O.u.state), AF = FA.u.d.altForm, R = FA.u.d.resource || {}, fN = t => Math.max(0, Math.ceil(t * 60 - 1e-6)) + 'f';
    const nm = id => (FA.C.moves[id] && FA.C.moves[id].name) || id, p1 = [], p2 = [], p3 = [], ev = [];
    const tide = !!(FA.form && FA.inst > 0 && FA.form.kind === 'tide'), TC = (AF && AF.tc) || {};
    p1.push(FA.alt ? AF.name : FA.u.d.formName || 'Humanoid');
    p1.push(`${R.name} ${Math.floor(FA.res)}/${R.max}${R.comboCap != null ? ` · from hits this combo ${Math.floor(live ? c.ess || 0 : 0)}/${R.comboCap}` : ''}`);
    const tcMax = (tide && FA.form.tcMax) || TC.max || 2;
    p1.push(`Transform cancels ${Math.max(0, tcMax - (live ? c.tcN || 0 : 0))}/${tcMax}${tide && FA.form.tcFree ? ' (free)' : ` (${TC.cost || 0} ${R.name})`}`);
    const amx = FA.u.d.analysis.max || 3, rid = repId(FA, O, false);
    p2.push(`Analysis ${FA.ana || 0}/${amx}${(FA.ana || 0) >= amx ? ` · ${nm(rid)} ready` : ''}${FA.repFree > 0 ? ' · next copy free' : ''}`);
    if (FA.ward) p2.push(`Ward ${FA.ward.n} hit${FA.ward.n === 1 ? '' : 's'} · ${fN(FA.ward.t)}`);
    if (FA.u.d.recov) p2.push(`Recoverable ${Math.round(FA.u.rec || 0)} · Reconstruction ${Math.max(0, 2 - (FA.reconN || 0))}/2`);
    const liq = D.ents.filter(e => e.F === FA && beastLive(e) && e.def.budget);
    p3.push(liq.length ? liq.map(e => `${e.def.name}: ${e.st}${e.path === 'familiar' ? ` (${(e.def.atkMax || 2) - (e.atkN || 0)} attacks left)` : ''}`).join(', ') : 'No familiar or copy');
    p3.push(tide ? `${FA.form.name} ${fN(FA.inst)}` : `Spring Tide: ${FA.res >= 100 - 1e-9 ? 'ready (4A+E)' : `${R.name} 100`}`);
    for (const [k, f] of [['ess', e => `+${Math.round(e.add)} ${R.name} (${e.why})`], ['ana', e => `Analysis ${e.now} (${e.why})`], ['assim', e => `Absorbed ${nm(e.what)}${e.ranged ? ' (a shot)' : ''}`],
      ['rep', e => `Copied: ${nm(e.id)}`], ['ward', e => `Ward ${e.n}`], ['recon', e => `Mended ${Math.round(e.got || 0)}`], ['fam', e => `Familiar: ${e.do === 'erupt' ? 'eruption' : 'attack ' + e.n}`],
      ['tc', e => `Transform cancel ${e.n}${e.paid ? ` (-${e.paid})` : ''}`], ['portal', e => (e.behind ? 'Teleport behind' : 'Teleport')], ['shotBreak', e => `${nm(e.id)} broke ${nm(e.what)}`], ['zone', e => `${nm(e.id)}: ${e.z}`]])
      if (T[k] && D.simT - T[k].t < 2) ev.push(f(T[k]));
    if (T.gate && D.simT - T.gate.t < 1.5) ev.push(T.gate.why);
    ex = `<div class="cmb">${p1.map(esc).join(' · ')}</div><div class="cmb">${p2.map(esc).join(' · ')}</div><div class="cmb">${p3.map(esc).join(' · ')}</div>${ev.length ? `<div class="cmb">${ev.map(esc).join(' · ')}</div>` : ''}`;
  }
  // an ultimate held back for low health, and a hidden ritual: whether they can be done now
  const ux = [];
  for (const m of (FA.C && FA.C.list) || []) {
    if (m.ultimate && m.lowHp) { const hpOk = FA.u.hp <= FA.u.max * m.lowHp + 1e-6, tOk = battle.tension.A >= m.cost - 1e-6; ux.push(`${m.name}: ${hpOk && tOk ? 'ready' : [!hpOk && `≤${Math.round(m.lowHp * 100)}% health`, !tOk && `${m.cost} Tension`].filter(Boolean).join(' + ')}`); }
    if (m.type === 'vigil') ux.push(FA.awake ? (FA.u.d.awakeName || 'Awakened') : !settings.secrets ? `${m.name.split(' ')[0]}: off (hidden techniques)` : T.vigil ? `${m.name.split(' ')[0]}: ${T.vigil.state}` : `${m.name.split(' ')[0]}: not tried`);
  }
  if (T.sceneLow && D.simT - T.sceneLow.t < 5) ux.push('Low-health ending');
  const uxl = ux.length ? `<div class="cmb">${ux.map(esc).join(' · ')}</div>` : '';
  const html = adv + cb + sm + am + ci + fg + ex + uxl + `<ol>${T.log.map(e => `<li><i>${Math.min(e.n, 99)}</i><span>${GLYPH[e.num]}</span><b>${e.b.split('').join(' ')}</b></li>`).join('')}</ol>`;
  if (el._h !== html) { el._h = html; el.innerHTML = html; }
}
const floats = [];
function floater(u, text, cls, dy = 0) {
  const el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
  const p = headPos(u); p.y += 0.1 + dy; floatLayer.appendChild(el);
  const f = { el, p }; floats.push(f);
  if (window.__onFloat) window.__onFloat(text, u);        // for test scripts
  setTimeout(() => { el.remove(); floats.splice(floats.indexOf(f), 1); }, 1100);
}
function floatAt(p, text, cls) {
  const el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text; floatLayer.appendChild(el);
  const f = { el, p: p.clone() }; floats.push(f); setTimeout(() => { el.remove(); floats.splice(floats.indexOf(f), 1); }, 1100);
}
function banner(text, sub, cls, ms = 1100) {
  const b = $('#banner'); b.className = 'show ' + (cls || ''); b.innerHTML = `<div class="b1">${esc(text)}</div>${sub ? `<div class="b2">${esc(sub)}</div>` : ''}`;
  clearTimeout(b._t); if (ms) b._t = setTimeout(() => { b.className = ''; }, ms);
}
function nameOf(u) { if (!u) return ''; if (u.beast) return u.d.name; const w = u.d.name.split(' '); return ['Sir', 'Dame', 'Brother'].includes(w[0]) ? w.slice(0, 2).join(' ') : w[0]; }
// the combo counter, and the chain it is made of
const comboEl = $('#combo');
function comboUI(c, show = true) {
  if (!c || !show || c.n < 1) { comboEl.classList.remove('show'); return; }
  comboEl._c = c; comboEl.classList.add('show'); comboEl.classList.toggle('foe', c.side === 'B');
  comboEl.querySelector('.n').textContent = c.n; comboEl.querySelector('.hits').textContent = c.n === 1 ? 'Hit' : 'Hits'; comboEl.querySelector('.dmg').textContent = c.dmg + ' damage';
  const rk = c.broken ? 'Broken' : c.n >= 14 ? 'Legendary' : c.n >= 10 ? 'Brutal' : c.n >= 6 ? 'Great' : '';
  const re = comboEl.querySelector('.rank'); if (re.textContent !== rk) { re.textContent = rk; re.className = 'rank ' + (c.broken ? 'broken' : rk ? 'on' : ''); }
  comboEl.querySelector('.chain').innerHTML = c.chain.slice(-6).map(x => `<div><span>${esc(x.who)}</span> ${esc(x.name)}${x.to ? ` <b style="--c:${STATES[x.to].col}">${STATES[x.to].icon} ${STATES[x.to].short}</b>` : ''}</div>`).join('');
  comboEl.classList.remove('pop'); void comboEl.offsetWidth; comboEl.classList.add('pop');
}
// the versus bars: portrait, name, health (with the damage trail and any shield), guard, rounds won and the
// assist along the top; the timer between; Tension, Burst, any gauge of the character's own, and the walls' gauges
function ctrlTag(F) {
  if (battle && battle.mode === 'online') return F.ctrl === 'p1' ? 'You' : netName(F.side);
  if (F.ctrl === 'p1') return settings.auto ? 'Auto' : battle && battle.mode === 'vs' ? 'P1' : 'You';
  if (F.ctrl === 'p2') return 'P2';
  return F.ctrl === 'dummy' ? 'Dummy' : 'CPU';
}
function hudOpen(D) {
  const need = settings.rounds;
  const side = s => {
    const F = D.f[s], u = F.u, sl = D.slots[s][0];
    const pips = battle.training ? '' : `<span class="pips" title="Rounds won">${Array.from({ length: need }, (_, i) => `<i class="${i < battle.wins[s] ? 'on' : ''}"></i>`).join('')}</span>`;
    const key = F.pl ? (F.pl === 1 && document.body.classList.contains('touch') ? 'Assist' : akey(F.pl)) : null;
    const as = sl ? `<span class="as" title="${esc(nameOf(sl.u))}: ${esc(sl.u.d.assist.name)}"><img alt="" src="${portraits[sl.u.key] || ''}"><i class="cdw"></i>${key != null ? `<b class="ak">${esc(key)}</b>` : ''}</span><span class="an"><b>${esc(nameOf(sl.u))}</b> ${esc(sl.u.d.assist.name)}</span>` : '<span class="an">No assist</span>';
    return `<div class="dp ${s === 'A' ? 'ally' : 'foe'}${u.d.altForm && u.d.altForm.gauge ? ' exo' : ''}${u.d.analysis ? ' psa' : ''}"><img class="pt" alt="" src="${portraits[u.key] || ''}">
      <div class="dm"><div class="dn"><b>${esc(nameOf(u))}</b><span class="tac">${ctrlTag(F)}</span><span class="stt"></span>${D.f[foe(s)].blC ? '<span class="blt" title="Blight: her next hit or block bursts on you"><i></i><em></em></span>' : ''}</div>
      <div class="dh"><i class="trail"></i><i class="fill"></i><i class="sh"></i>${u.d.oh ? '<i class="oh"></i>' : ''}${u.d.recov ? '<i class="rec"></i>' : ''}</div>
      <div class="dg" title="Guard"><i></i></div>
      <div class="dc">${pips}${as}</div>${u.d.analysis ? '<div class="mg"></div>' : ''}</div></div>`;
  };
  $('#duel').innerHTML = side('A') + `<div id="timer"><b>${isFinite(D.time) ? Math.ceil(D.time) : '∞'}</b><span>${battle.training ? 'Training' : D.final ? 'Final round' : 'Round ' + battle.round}</span></div>` + side('B');
  // Tension (the 50 mark is a Roman Cancel or an Overdrive), the Burst gauge, a character's own gauge,
  // and the two walls' gauges between
  // a gauge that makes the next ability stronger (Crucible's Temper) and lamps for the abilities on cooldowns
  // (the dual-form fighter's Colossus gauge: segmented, a mark where 22E opens, violet lamps)
  const gl = d => !d.gauge && !d.lamps && !(d.altForm && d.altForm.gauge) && !d.excite && !d.modes && !d.anchors && !d.phHud && !d.analysis ? '' : `<div class="row">${d.analysis ? `<div class="rs ana" title="Analysis: three segments (absorptions, Assimilation, the command grabs); full, 236E copies the rival's technique"><span>Analysis</span>${'<em></em>'.repeat(d.analysis.max || 3)}<s></s></div>` : ''}${d.phHud ? `<div class="rs cnp" title="Homunculus: the one out (white Albedo, red Rubedo, violet Nigredo, blue Pavo), what it is doing and the life it has left; Boiling Point's time beside it, with Total Transfusion and Q.E.D."><span>Homunculus</span><em></em><b class="ps">None</b><u title="Boiling Point"><i></i></u><s class="lm" data-k="tt" title="Total Transfusion (632146C in Boiling Point)">TT</s><s class="lm" data-k="qed" title="Q.E.D. (E after a Perfect Shield in Boiling Point)">QED</s></div>` : ''}${d.anchors ? `<div class="rs elm" title="Lantern moths: one where each lantern ends (two in Eternal Twilight); Moth Passage, Silent Wing and the gardens use them"><span>Moths</span><em></em><em></em><u title="Eternal Twilight"><i></i></u></div>` : ''}${d.modes ? `<div class="rs md" title="Energy mode (4E: the other one)"><em></em></div>` : ''}${d.excite ? `<div class="rs xc" title="Excitement: 22E at 100 is Sugar Rush; it fills with varied offence and drains when she goes quiet"><span>Excitement</span><b><i></i></b></div>` : ''}${d.gauge ? `<div class="rs tmp" title="${esc(d.gauge.tip || d.gauge.name)}"><span>${esc(d.gauge.name)}</span><b><i></i></b></div>` : ''}${d.altForm && d.altForm.gauge
    ? `<div class="rs cgs" title="${esc(d.altForm.name)} gauge: 22E at ${d.altForm.gauge.min ?? 40} or more; it drains in the ${esc(d.altForm.name)}" style="--m:${d.altForm.gauge.min ?? 40}%"><span>${esc(d.altForm.name)}</span><b><i></i><s></s></b></div>` : ''}${d.lamps
    ? `<div class="rs cdl${d.altForm ? ' exo' : ''}">${d.lamps.map(l => `<em data-k="${esc(l.key)}" title="${esc(l.name)}"><span>${esc(l.s)}</span></em>`).join('')}</div>` : ''}</div>`;
  const meter = s => {
    const r = D.f[s].u.d.resource;
    return `<div class="sp ${s === 'A' ? 'ally' : 'foe'}" id="sp${s}"><div class="lab"><span class="what">Tension</span><b class="val">0</b><span class="art">RC · OD 50</span><span class="pb">Positive Bonus</span></div><div class="bar"><i class="fill"></i><i class="cost" style="--c:50%"></i><s></s></div>
      <div class="row"><div class="bu" title="Psych Burst: A+D once full"><i></i><span>Burst</span></div>${r ? (r.diamond ? `<div class="rs dia" title="${esc(r.name)}"><span>${esc(r.name)}</span><em></em>${r.cdShow ? `<span class="rf" title="${esc(r.cdShow.name)}"></span>` : ''}<u title="Install"><i></i></u></div>` : r.pips ? `<div class="rs pips${r.col ? ' ' + r.col : ''}" title="${esc(r.name)}"><span>${esc(r.name)}</span><b>${'<i></i>'.repeat(r.max)}</b><u title="Install"><i></i></u></div>`
      : `<div class="rs" title="${esc(r.name)}"><span>${esc(r.name)}</span><b><i></i></b></div>`) : ''}</div>${gl(D.f[s].u.d)}${D.f[s].aim ? '<div class="row"><div class="rs cmp" title="Composure: targeting drains it, cues cost it; it comes back while the Spotlight is down"><span>Composure</span><b><i></i></b></div></div>' : ''}</div>`;
  };
  $('#top').innerHTML = meter('A') + '<div class="mid"><div class="wallg" title="Wall gauges: full, the next wall hit breaks it"><b class="wl"><i></i></b><span>Wall</span><b class="wr"><i></i></b></div></div>' + meter('B');
  for (const s of ['A', 'B']) D.f[s].trail = hpOf(D.f[s].u);
  meterUI(); hudFr.t = -1e9;
}
function meterUI() {
  const D = battle && battle.duel; if (!D || !D.f.A) return;
  for (const s of ['A', 'B']) {
    const el = document.getElementById('sp' + s); if (!el) continue;
    const t = battle.tension[s], v = Math.floor(t), b = battle.burst[s], F = D.f[s];
    el.querySelector('.fill').style.width = t.toFixed(1) + '%';
    const val = el.querySelector('.val'); if (val.textContent !== String(v)) val.textContent = v;
    el.querySelector('.art').classList.toggle('ready', t >= TENSION.rc);
    el.classList.toggle('pos', battle.pos[s] > 0);
    el.classList.toggle('fd', !!F.fd && F.mode === 'guard');
    const be = el.querySelector('.bu'); be.style.setProperty('--k', (b / 100).toFixed(3)); be.classList.toggle('ready', b >= 100);
    const R = F.u.d.resource || {};
    if (R.pips) {
      // one pip a stock; the next one fills as it regrows; a crimson line while an install runs
      const ps = el.querySelectorAll('.rs.pips b i'), per = (R.regen || 120) / 60;
      el.querySelector('.rs').classList.toggle('warn', R.warn != null && F.res <= R.warn);   // the last cue (or none): the pips pulse
      el.querySelector('.rs').classList.toggle('off', !!F.alt);                                 // (the Colossus can't spend the beads)
      if (R.trap) {
        // a toad's stock: lit when it's in hand; out (hollow) while its toad is on the stage; filling while it comes back
        const back = (F.trapRet || []).slice().sort((x, y) => x - y), T = fr(R.ret ?? 60);
        ps.forEach((p, i) => { const j = i - F.res, nx = j >= 0 && j < back.length; p.classList.toggle('on', i < F.res); p.classList.toggle('next', nx); p.classList.toggle('out', j >= back.length);
          if (nx) p.style.setProperty('--k', (100 * clamp(1 - back[j] / T, 0, 1)).toFixed(0) + '%'); });
      } else ps.forEach((p, i) => { p.classList.toggle('on', i < F.res); const nx = i === F.res && F.res < R.max; p.classList.toggle('next', nx); if (nx) p.style.setProperty('--k', (100 * clamp((F.resT || 0) / per, 0, 1)).toFixed(0) + '%'); });
      const ib = el.querySelector('.rs u'); ib.classList.toggle('on', F.inst > 0); if (F.inst > 0) ib.firstChild.style.width = (100 * F.inst / (F.instMax || 10)).toFixed(1) + '%';
    } else if (R.diamond) {
      // the Dash Charge's diamond (fills as it comes back, glows when ready, flashes on a reset); a cooldown's ring; the install
      const dm = el.querySelector('.rs.dia em'), full = F.res >= R.max - 1e-9;
      dm.classList.toggle('on', full); dm.classList.toggle('flash', clock - (F.resFlash ?? -9) < 0.35);
      if (!full) dm.style.setProperty('--k', (100 * clamp((F.resT || 0) / ((R.regen || 180) / 60), 0, 1)).toFixed(0) + '%');
      const rf = R.cdShow && el.querySelector('.rs.dia .rf');
      if (rf) { const k = R.cdShow.key, left = (F.cd && F.cd[k]) || 0, mx = (F.cdMax && F.cdMax[k]) || 1; rf.style.setProperty('--k', (100 * (1 - clamp(left / mx, 0, 1))).toFixed(0) + '%'); rf.classList.toggle('ready', left <= 0); }
      const ib = el.querySelector('.rs.dia u'); ib.classList.toggle('on', F.inst > 0); if (F.inst > 0) ib.firstChild.style.width = (100 * F.inst / (F.instMax || 10)).toFixed(1) + '%';
    } else if (F.u.d.analysis) {
      // Essence (violet; bright and named at 100, where Spring Tide opens); in the Tide, the time left, silver
      const rs = el.querySelector('.rs'), tide = !!(F.form && F.inst > 0 && F.form.kind === 'tide');
      const k = tide ? F.inst / (F.instMax || 1) : F.res / (R.max || 100), nm = tide ? 'Spring Tide' : `${R.name} ${Math.floor(F.res)}`;
      rs.querySelector('i').style.width = clamp(100 * k, 0, 100).toFixed(1) + '%';
      rs.classList.add('ess'); rs.classList.toggle('full', !tide && F.res >= (R.max || 100) - 1e-9); rs.classList.toggle('tide', tide);
      const sp = rs.querySelector('span'); if (sp.textContent !== nm) sp.textContent = nm;
      // Analysis: three segments, lit as they fill; full, the rival's copy is ready (named; gold)
      const an = el.querySelector('.rs.ana');
      if (an) {
        const n = F.ana || 0, mx = F.u.d.analysis.max || 3, full = n >= mx;
        an.querySelectorAll('em').forEach((e, i) => e.classList.toggle('on', i < n));
        an.classList.toggle('full', full);
        const O = D.f[foe(s)], rid = full ? repId(F, O, false) : null, rm = rid && F.C.moves[rid], tx = rm ? rm.name : '';
        const sv = an.querySelector('s'); if (sv.textContent !== tx) sv.textContent = tx;
      }
    } else { const rs = el.querySelector('.rs i'); if (rs) rs.style.width = clamp(100 * F.res / (R.max || 100), 0, 100).toFixed(1) + '%'; }
    // Excitement: pink, glowing at 100 (22E is open); in Sugar Rush it is the time left, flashing pink and cyan
    const xe = F.xcC && el.querySelector('.rs.xc');
    if (xe) {
      const k = clamp(F.xc / (F.xcC.max || 100), 0, 1), on = rushOn(F);
      xe.querySelector('i').style.width = (100 * k).toFixed(1) + '%';
      xe.classList.toggle('full', !on && k >= 1 - 1e-6); xe.classList.toggle('on', on);
      const nm = on ? 'Sugar Rush' : 'Excitement', sp = xe.querySelector('span'); if (sp.textContent !== nm) sp.textContent = nm;
    }
    const md = F.u.d.modes && el.querySelector('.rs.md');
    if (md) { const M = F.u.d.modes, nm = (M.names && M.names[F.emode]) || F.emode || '', em = md.firstChild; if (em.textContent !== nm) { em.textContent = nm; md.dataset.m = F.emode; } }
    // the Temper gauge: orange, turning blue as it fills; bright blue and named once he is Tempered
    const G = F.u.d.gauge, tg = G && el.querySelector('.rs.tmp');
    if (tg) {
      const k = F.emp ? 1 : clamp((F.gauge || 0) / (G.max || 100), 0, 1), gi = tg.querySelector('i'), sp = tg.querySelector('span'), nm = F.emp ? G.on || G.name : G.name;
      // (orange, the blue spreading back from its leading edge and glowing as it fills)
      gi.style.width = (100 * k).toFixed(1) + '%';
      gi.style.background = F.emp ? '' : `linear-gradient(${s === 'A' ? 90 : 270}deg, #ff9a3a ${(100 - 70 * k).toFixed(0)}%, ${mixHex(0xffd08a, 0x58c8ff, k)} 100%)`;
      gi.style.boxShadow = F.emp ? '' : `0 0 ${(8 * k).toFixed(1)}px rgba(88,200,255,${(0.8 * k).toFixed(2)})`;
      tg.classList.toggle('on', !!F.emp); if (sp.textContent !== nm) sp.textContent = nm;
    }
    // the Colossus gauge: violet, filling in Cantor (named and lit once 22E is open, a flash as it gets there); pale and
    // draining in the Colossus, pulsing red under a fifth
    const AF = F.u.d.altForm, cgs = AF && AF.gauge && el.querySelector('.rs.cgs');
    if (cgs) {
      const G = AF.gauge, k = clamp(F.cg / (G.max || 100), 0, 1);
      cgs.querySelector('i').style.width = (100 * k).toFixed(1) + '%';
      cgs.classList.toggle('on', !!F.alt); cgs.classList.toggle('ok', !F.alt && F.cg >= (G.min ?? 40) - 1e-9 && F.cgLock <= 0);
      cgs.classList.toggle('flash', clock - (F.cgFlash ?? -9) < 0.4); cgs.classList.toggle('low', !!F.alt && k < 0.2);
    }
    // ability lamps: lit when ready, white while the ability runs, a ring filling back on a cooldown, a flash when it's back
    const LP = F.u.d.lamps, cl = LP && el.querySelector('.rs.cdl');
    if (cl) {
      const was = F.lampWas || (F.lampWas = {}), done = F.lampDone || (F.lampDone = {});
      for (const l of LP) {
        const e = cl.querySelector(`em[data-k="${l.key}"]`); if (!e) continue;
        const left = Math.max(0, (F.cd && F.cd[l.key]) || 0), mx = (F.cdMax && F.cdMax[l.key]) || 1, act = !!F.mv && F.mode === 'atk' && (F.mv.coolKey || F.mv.id) === l.key && F.mv.phase !== 'rc';
        if ((was[l.key] || 0) > 0 && left <= 0) done[l.key] = clock;
        was[l.key] = left;
        e.classList.toggle('act', act); e.classList.toggle('cd', left > 0 && !act); e.classList.toggle('done', clock - (done[l.key] ?? -9) < 0.4);
        e.style.setProperty('--k', (100 * (1 - clamp(left / mx, 0, 1))).toFixed(0) + '%');
        const tip = `${l.name}: ${act ? 'in use' : left > 0 ? `${Math.ceil(left * 60 - 1e-6)}f` : 'ready'}`; if (e.title !== tip) e.title = tip;
      }
    }
    // the lantern moths: a pip each (the second only in Eternal Twilight), its life left as a ring, gold from an Overdrive
    // lantern, dim while an owl has it; the install's time under them
    const em = F.u.d.anchors && el.querySelector('.rs.elm');
    if (em) {
      const L = anchorsOf(D, F).sort((a, b) => a.id - b.id), max = twiOn(F) ? F.form.anchors || 2 : F.u.d.anchors.max || 1;
      em.querySelectorAll('em').forEach((q, i) => {
        const e = L[i]; q.classList.toggle('off', i >= Math.max(max, L.length)); q.classList.toggle('on', !!e); q.classList.toggle('ex', !!(e && e.ex)); q.classList.toggle('busy', !!(e && e.busy));
        q.style.setProperty('--k', e ? (100 * clamp(1 - e.age / Math.max(e.lifeT || 1, 1e-3), 0, 1)).toFixed(0) + '%' : '0%');
      });
      const ib = em.querySelector('u'); ib.classList.toggle('on', twiOn(F)); if (twiOn(F)) ib.firstChild.style.width = (100 * F.inst / (F.instMax || 8)).toFixed(1) + '%';
    }
    // the homunculus out (spec VIOLET_APOCRYPHA 58): a symbol in its colour with a ring of its life left, its state by it;
    // Boiling Point's crimson bar (pulsing in its last two seconds) with Total Transfusion's lamp and Q.E.D.'s (bright
    // while a Perfect Shield has it open)
    const cnp = F.u.d.phHud && el.querySelector('.rs.cnp');
    if (cnp) {
      const P = D.ents.filter(e => e.F === F && e.path === 'phantom' && beastLive(e)), e = P.find(x => x.st !== 'pend') || P[0] || null;
      const q = cnp.querySelector('em'), ps = cnp.querySelector('.ps'), kd = e ? (e.def.rig || '').replace(/^ph/, '').toLowerCase() : '';
      if (q.dataset.k !== kd) q.dataset.k = kd;
      q.classList.toggle('on', !!e); q.style.setProperty('--k', e ? (100 * clamp(1 - e.age / Math.max(e.lifeT || 1, 1e-3), 0, 1)).toFixed(0) + '%' : '0%');
      const tx = e ? phStateName(e) + (P.length > 1 ? ` +${P.length - 1}` : '') : 'None'; if (ps.textContent !== tx) ps.textContent = tx;
      const on = !!(F.form && F.inst > 0 && F.form.kind === F.u.d.phHud.form), ib = cnp.querySelector('u');
      cnp.classList.toggle('boil', on); ib.classList.toggle('low', on && F.inst < 2);
      if (on) ib.firstChild.style.width = (100 * F.inst / (F.instMax || 10)).toFixed(1) + '%';
      cnp.querySelector('.lm[data-k="tt"]').classList.toggle('ok', on);
      cnp.querySelector('.lm[data-k="qed"]').classList.toggle('ok', on);
      cnp.querySelector('.lm[data-k="qed"]').classList.toggle('hot', on && (F.pShOk || 0) > 0);
    }
    // Composure: grey while it waits to come back, gold while the Spotlight is up, slower drain shown by a glow
    const cm = F.aim && el.querySelector('.rs.cmp');
    if (cm) {
      const A = F.aim; cm.querySelector('i').style.width = clamp(100 * A.comp / A.cfg.comp, 0, 100).toFixed(1) + '%';
      cm.classList.toggle('out', A.depT > 0); cm.classList.toggle('on', A.st !== 'off'); cm.classList.toggle('low', A.depT <= 0 && A.comp < A.cfg.reEnter);
      cm.classList.toggle('calm', (F.inst > 0 && F.instKind === 'method') || A.lowDrain > 0);
    }
  }
  const wg = $('#top .wallg');
  if (wg && D.wallG) { wg.querySelector('.wl i').style.width = D.wallG[-1].toFixed(0) + '%'; wg.querySelector('.wr i').style.width = D.wallG[1].toFixed(0) + '%'; wg.classList.toggle('hot', D.wallG[-1] >= 100 || D.wallG[1] >= 100); }
}
// the targeting fighter's state and show, and a curse on anyone (Typecast), by the name
function hudState(F) {
  const t = [];
  if (F.aim && F.aim.st !== 'off') t.push(F.aim.st === 'prec' ? 'Limelight' : F.aim.st === 'exit' ? 'Lights up' : 'Spotlight');
  if (F.inst > 0 && F.instKind) t.push(`${F.instKind === 'form' ? (F.form && F.form.name) || 'Install' : F.instKind === 'method' ? 'Method Acting' : 'The World Is a Stage'} ${Math.ceil(F.inst)}s`);
  // a player-aimed landing (Heaven's Anvil): the aim left, then the commitment
  const M = F.met; if (M && M.st === 'aim') t.push(`Aim ${Math.max(0, fr(M.k.aim) - M.t).toFixed(1)}s`); else if (M && (M.st === 'lock' || M.st === 'fall')) t.push('Locked: incoming');
  if (F.curse > 0) t.push(`Typecast ${Math.ceil(F.curse)}s`);
  if (F.mslT > 0) t.push('Slowed');                                          // (Live Wire's movement slow)
  if (F.alt && !(F.inst > 0 && F.instKind)) t.unshift(F.domT > 0 ? `${F.u.d.altForm.name} · Dominion` : F.u.d.altForm.name);   // the dual-form fighter's giant body
  return t.join(' · ');
}
function vsHud(dt) {
  const D = battle && battle.duel; if (!D || !D.f.A) return;
  const el = $('#duel');
  for (const s of ['A', 'B']) {
    const F = D.f[s], u = F.u, p = el.querySelector(`.dp.${s === 'A' ? 'ally' : 'foe'}`); if (!p) continue;
    const k = hpOf(u); F.trail = Math.max(k, F.trail - dt * 0.35 * (D.paused ? 0.4 : 1));
    // health she takes back (Cinnabar's healCap, spec VIOLET_APOCRYPHA 58): the bar fills back smoothly, glowing crimson
    // as it does; in Boiling Point her portrait burns crimson
    let kS = k;
    if (u.d.healCap != null) {
      F.hpShow = F.hpShow == null || k < F.hpShow ? k : Math.min(k, F.hpShow + dt * 0.45);
      kS = F.hpShow; p.querySelector('.dh').classList.toggle('heal', k - kS > 1e-4);
      if (u.d.phHud) p.classList.toggle('boil', !!(F.form && F.inst > 0 && F.form.kind === u.d.phHud.form));
    }
    p.querySelector('.fill').style.width = (kS * 100).toFixed(1) + '%';
    p.querySelector('.trail').style.width = (F.trail * 100).toFixed(1) + '%';
    // Overhealth (spec IRON_DOMINION 39): a cyan extension of the bar, from the end of his health (back over it when
    // the bar is too full to hold it), pulsing when earned; other shields are the white strip under the bar
    const ohe = u.d.oh && p.querySelector('.oh'), shk = clamp(u.shield / u.max, 0, 1);
    p.querySelector('.sh').style.width = ohe ? '0%' : (100 * shk).toFixed(1) + '%';
    if (ohe) {
      ohe.style.width = (100 * shk).toFixed(1) + '%'; ohe.style.setProperty('--o', (100 * Math.min(k, 1 - shk)).toFixed(1) + '%');
      if (u.shield > (F.ohSeen || 0) + 0.5) { ohe.classList.remove('gain'); void ohe.offsetWidth; ohe.classList.add('gain'); }
      F.ohSeen = u.shield;
    }
    // recoverable health (Palimpsest): a pale violet band after the bar's end, as long as what can still be mended; it
    // shrinks as it fades. The margin note: what they just read, absorbed or copied, for a moment under the bar
    const rce = u.d.recov && p.querySelector('.rec');
    if (rce) { const rk = clamp((u.rec || 0) / u.max, 0, 1 - kS); rce.style.width = (100 * rk).toFixed(1) + '%'; rce.style.setProperty('--o', (100 * kS).toFixed(1) + '%'); rce.classList.toggle('mend', !!(F.mv && F.mv.type === 'recon')); }
    const mg = u.d.analysis && p.querySelector('.mg');
    if (mg) { const M = F.marg, on = !!M && settings.marg !== false && clock - M.at < 2.6, tx = on ? M.txt : ''; if (mg.textContent !== tx) mg.textContent = tx; mg.classList.toggle('on', on); }
    p.classList.toggle('low', k < 0.25 && k > 0);
    const g = p.querySelector('.dg'); g.firstChild.style.width = F.gg.toFixed(0) + '%'; g.classList.toggle('low', F.gg < 35);
    const sl = D.slots[s][0], e = p.querySelector('.as');
    if (sl && e) {
      e.style.setProperty('--cd', clamp(sl.cd / (sl.max || AST.cd), 0, 1).toFixed(3));
      e.classList.toggle('wait', sl.cd > 0 || D.acts.some(a => a.s === sl));
      e.classList.toggle('chase', sl.cd <= 0 && !!D.combo[s] && !!chaseOf(D, s, sl.u, stateOf(D.f[foe(s)])));
    }
    const tc = p.querySelector('.tac'), want = ctrlTag(F); if (tc.textContent !== want) tc.textContent = want;
    // the Blight on them: a crimson ring that empties as it runs out (faster pulse in its last second), popping in when
    // applied or refreshed, flashing white when consumed (its burst on the way), fading when it expires
    const bt = p.querySelector('.blt');
    if (bt) {
      const B = F.blight, sh = F.blHud || (F.blHud = { id: 0, t: 0, out: 0 });
      if (B) {
        bt.classList.add('on'); bt.classList.remove('out', 'burst'); bt.style.setProperty('--k', (100 * clamp(B.t / Math.max(B.max, 1e-3), 0, 1)).toFixed(0) + '%');
        const tx = Math.ceil(B.t * 10 - 1e-6) / 10 + 's'; if (bt.lastChild.textContent !== tx) bt.lastChild.textContent = tx;
        bt.classList.toggle('low', B.t < fr(60));
        if (B.id !== sh.id || B.t > sh.t + 0.1) { bt.classList.remove('pop'); void bt.offsetWidth; bt.classList.add('pop'); }
        sh.id = B.id; sh.t = B.t; sh.out = 0;
      } else if (sh.id && !sh.out) {
        sh.out = clock; bt.classList.remove('on', 'pop', 'low'); bt.classList.add('out'); bt.classList.toggle('burst', D.blEv.some(e => e.id === sh.id));
      } else if (sh.out && clock - sh.out > 0.6) { bt.classList.remove('out', 'burst'); sh.id = 0; sh.out = 0; }
    }
    // a fighter's own state by the name: a ritual counting down, then what it gave (the Vigil, Awakened)
    const st = p.querySelector('.stt'), vm = F.mode === 'atk' && F.mv && F.mv.type === 'vigil' && F.mv.phase === 'ac' ? F.mv : null;
    const sv = vm ? `${vm.name.split(' ')[0]} ${Math.max(0, Math.ceil(vm.st + vm.ac - vm.t))}s` : F.awake ? (u.d.awakeName || 'Awakened') : hudState(F);
    if (st && st.textContent !== sv) { st.textContent = sv; st.classList.toggle('awk', !vm && !!sv); }
  }
  meterUI();
  const t = el.querySelector('#timer b');
  if (t) { const v = isFinite(D.time) ? Math.max(0, Math.ceil(D.time)) : '∞'; if (t.textContent !== String(v)) t.textContent = v; el.querySelector('#timer').classList.toggle('low', isFinite(D.time) && D.time <= 10); }
  // the chase prompt, for a player who can make one right now
  let r = null;
  if (D.live && !D.paused && !D.ending) for (const s of ['A', 'B']) if (isHuman(D.f[s])) { const c = chaseReady(D, s); if (c) { r = { ...c, side: s, pl: D.f[s].pl }; break; } }
  cue(r);
}

/* ================================================================ battle == */
// battle: the match on now. u and as are each side's legend and assist, ctrl who plays each side
// ('p1', 'p2', 'cpu', 'dummy'); tension and burst carry from round to round; duel is the round being fought.
let battle = null;
const settings = { auto: false, speed: 1, sound: true, dummy: 'stand', dummyTech: false, tensionFill: true, trainHp: 'full', rounds: 2, timer: 99, cpu: 'normal', fx: 'full', secrets: true, intros: true, marg: true };
// screen shake and flashes: full, reduced or off (Options)
const FX_LV = { full: 1, low: 0.4, off: 0 };
function fxLevel() { return FX_LV[settings.fx] ?? 1; }
const foe = s => (s === 'A' ? 'B' : 'A');
const living = s => (battle && battle.u && battle.u[s] && battle.u[s].alive ? [battle.u[s]] : []);
function hpOf(u) { return u.hp / u.max; }
// a colour between two (0xRRGGBB), k from 0 to 1, as CSS
function mixHex(a, b, k) { const c = i => Math.round(((a >> i) & 255) * (1 - k) + ((b >> i) & 255) * k); return `rgb(${c(16)},${c(8)},${c(0)})`; }
// damage: Attack against Defence, prorated down the combo, scaled by what kind of hit it is (DUEL_CUT).
// No crits, no random spread: the same combo always does the same damage.
const DMG = 1.65;
function damage(a, t, mult, c, kind) {
  if (!t.alive) return 0;
  const ba = a.buf, bt = t.buf;
  // a character's own moves: the points the move data gives (already prorated), against the target's defMod
  if (kind === 'pts' || kind === 'ptsChip') {
    let dmg = mult * (t.d.defMod || 1);
    if (ba) dmg *= ba.dmg * (ba.pow || 1);
    if (bt) dmg *= bt.dmgIn * (1 - bt.dr);
    dmg = Math.round(dmg);
    if (!Number.isFinite(dmg) || dmg <= 0) return 0;
    return dealt(a, t, dmg, c, kind === 'ptsChip');
  }
  let atk = a.d.atk;
  if (ba) atk *= ba.dmg * (ba.pow || 1);
  const n = c ? c.n : 0;
  let dmg = atk * mult * Math.max(0.25, 1 - 0.07 * Math.max(0, n - 2)) * 100 / (100 + (t.d.def || 40));
  dmg *= DMG * (DUEL_CUT[kind] || 1);
  if (bt) dmg *= bt.dmgIn * (1 - bt.dr);
  dmg = Math.max(1, Math.round(dmg));
  if (!Number.isFinite(dmg)) dmg = 1;   // a bad multiplier never poisons hp
  return dealt(a, t, dmg, c, kind === 'chip');
}
function dealt(a, t, dmg, c, chip) {
  let left = dmg;
  if (t.shield >= 1) { const s = Math.min(Math.floor(t.shield), left); t.shield -= s; left -= s; }   // (whole points: Overhealth wears away smoothly)
  t.hp = Math.max((battle && battle.training) || t.keep1 ? 1 : 0, t.hp - left);   // keep1: a scene's blow before its last
  if (t.d.recov) recAdd(t, left);                                          // recoverable health (Palimpsest)
  a.dmg += dmg; if (c && !chip) { c.n++; c.dmg += dmg; }
  if (battle && battle.dealt && a.side) battle.dealt[a.side] += dmg;
  floater(t, String(dmg), chip ? 'dmg chip' : 'dmg', (rnd() - 0.5) * 0.3);
  t.flash = 0.7; setFace(t, 'squeeze', 'open'); later(0.35, () => t.alive && setFace(t, 'open', 'flat'));
  if (t.hp <= 0) ko(t);
  return dmg;
}
function heal(u, amt) {
  if (!u.alive) return;
  const h = Math.round(Math.min(u.max - u.hp, amt)); if (h <= 0) return;
  u.hp += h; floater(u, '+' + h, 'heal'); fx.rise(worldOf(u), [0x9af07a, 0xffe08a], 12, 1.8);
}
// a knockout: the round sees it and lets the body fall where the last hit sent it
function ko(u) {
  if (!u.alive) return;
  u.alive = false; u.daze = 0; u.burn = null; u.shield = 0;
  setFace(u, 'shut', 'open'); sfx.ko();
}

// where a target is put by a state
async function putState(t, st, a, c) {
  if (!t.alive || !st) return;
  const first = !t.state;
  t.state = st; c.target = t;
  if (first) { t.yawT = FACE(t); t.g.rotation.y = FACE(t); }
  floater(t, STATES[st].name + '!', 'state st-' + st, 0.35); sfx.state(st);
  const P = POSE;
  if (st === 'launch') { t.poser.set(P.air, 0.2); fx.burst(chest(t), [0xffffff, 0xffcf4a], 10, 3); await bodyTo(t, { y: 2.35, z: -0.3, rx: -0.55 }, 0.34); }
  else if (st === 'lift') { t.poser.set(P.air, 0.15); await bodyTo(t, { y: 1.0, z: -0.2, rx: -0.32 }, 0.26); }
  else if (st === 'down') {
    t.poser.set(P.lie, 0.2); await bodyTo(t, { y: 0.17, z: -0.45, rx: -1.48 }, t.body.position.y > 0.5 ? 0.22 : 0.26, t.body.position.y > 0.5 ? easeIn : easeOut);
    fx.dust(worldOf(t, 'torso'), 18); shake(0.12); sfx.hit(true);
  } else if (st === 'reel') {
    t.poser.set(P.hurt, 0.12);
    // the wall is wherever they are
    const behind = WALL_X + DIR(t) * t.g.position.x;
    const toWall = !c.wall && behind < 3.3;
    if (toWall) {
      const reach = battle && battle.duel ? behind - 0.45 : (WALL_X - Math.abs(home(t).x)) - 0.35;
      await bodyTo(t, { y: Math.min(t.body.position.y, 0.6), z: -reach, rx: -0.35 }, 0.22, easeIn);
      c.wall = true; shake(0.35); sfx.wall();
      const wp = worldOf(t, 'torso'); fx.burst(wp, [0xb4a690, 0x8a7e72, 0xffffff], 22, 4, 0.08, 0.7);
      floatAt(wp.clone().add(new THREE.Vector3(0, 0.9, 0)), 'Wall bounce!', 'state st-reel big');
      hitstop = Math.max(hitstop, 0.12);
      const w = damage(a, t, 0.35, c, 'wall');
      if (w > 0) c.chain.push({ who: 'Wall', name: 'Bounce', to: null }), comboUI(c);
      if (t.alive) await bodyTo(t, { y: 0, z: -0.8, rx: -0.2 }, 0.22);
    } else await bodyTo(t, { y: Math.max(0, t.body.position.y * 0.5), z: -0.95, rx: -0.28 }, 0.24);
  }
}

/* ------------------------------------------------------------- moves -- */
const MS = 0.1;
async function approach(a, t, dist = 0.9, dur = 0.26) {
  a.busy = true;
  const p = worldOf(t); const air = t.state === 'launch' || t.state === 'lift';
  const to = new THREE.Vector3(p.x - DIR(a) * dist, air ? Math.max(0, p.y - 0.55) : 0, p.z);
  a.yawT = FACE(a); a.g.rotation.y = a.yawT;
  sfx.whoosh();
  if (air) { a.poser.set(POSE.leap, 0.1); await moveG(a, to, dur * 1.1, 0.6, false); }
  else { if (!a.beast) a.poser.set(POSE.run, 0.1); await moveG(a, to, dur); }
  for (let i = 0; i < 4; i++) fx.spawn(chest(a), { v: new THREE.Vector3(-DIR(a) * 3, 0, 0), col: 0xffffff, size: 0.04, life: 0.2, g: 0 });
}
function goHome(a) {
  if (a.role === 'assist') return assistLeave(a);
  const id = a.moveId + 1, h = home(a), p = a.g.position;
  a.yawT = FACE(a);
  const air = p.y > 0.2, far = p.distanceTo(h) > 0.2;
  if (!far && !air) { a.busy = false; a.yawT = CHEAT(a); rest(a, 0.2); return Promise.resolve(); }
  if (!a.beast) a.poser.set(POSE.leap, 0.12);
  return moveG(a, h, air ? 0.4 : 0.34, air ? 0.3 : 0.55, false).then(() => {
    if (a.moveId === id) { a.busy = false; a.yawT = CHEAT(a); rest(a, 0.2); fx.dust(worldOf(a), 5); }
  });
}
async function swing(a, wind, strike, wt = 0.12, st = 0.07) {
  a.poser.set(wind, wt); setFace(a, 'stern', 'flat'); await wait(wt);
  a.poser.set(strike, st, true); setFace(a, 'stern', 'shout'); sfx.slash(); await wait(st);
  later(0.3, () => setFace(a, 'open', 'flat'));
}
function slashFx(a, t, col = 0xffffff, tilt = 0, roll = 0, size = 1) { fx.arc(chest(t), FACE(a) + Math.PI / 2, col, size, tilt, roll); }
// one blow landing: damage, sparks, a beat of hit-stop
function blow(a, t, mult, c, kind, o = {}) {
  const dmg = damage(a, t, mult, c, kind);
  if (dmg > 0) {
    const p = chest(t); fx.burst(p, o.cols || [0xffffff, 0xfff0b0, a.d.hue ? parseInt(a.d.hue.slice(1), 16) : 0xffffff], o.n || 12, o.sp || 3.2);
    sfx.hit(o.heavy); hitstop = Math.max(hitstop, o.heavy ? 0.1 : 0.05); if (o.heavy) shake(0.18);
    if (!t.state && t.alive) { t.poser.set(POSE.hurt, 0.05, true); later(0.25, () => { if (!t.state && t.alive && !t.busy) rest(t, 0.2); }); }
    if (o.arc !== false && !o.noArc) slashFx(a, t, o.arcCol || 0xffffff, o.tilt || 0, o.roll || 0);
    if (a.d.burn && o.burns && t.alive) { t.burn = { n: 3, dmg: Math.round(a.d.atk * a.d.burn) }; }
    if (a.d.lifeShare && kind !== 'strike-art') { const al = living(a.side).sort((p2, q) => hpOf(p2) - hpOf(q))[0]; if (al && (kind === 'chase' || o.share)) heal(al, dmg * a.d.lifeShare); }
  }
  comboUI(c);
  return dmg;
}

// each move: (attacker, targets, skill, combo, chaseState) -> lands its blows; returns whether the state may be applied
const MOVES = {
  async iai(a, T, sk, c) { const t = T[0]; await approach(a, t, 1.0); await swing(a, POSE.iaiReady, POSE.slashOut, 0.16, 0.06); const r = blow(a, t, sk.mult, c, 'strike', { roll: 0.2, heavy: true, arcCol: 0xe8f0ff }); await wait(0.12); return r > 0; },
  async crescent(a, T, sk, c) {
    let ok = false;
    for (let i = 0; i < sk.hits; i++) for (const t of T) {
      if (!t.alive) continue;
      await approach(a, t, 0.8, 0.12);
      await swing(a, i & 1 ? POSE.slashOut : POSE.slashIn, i & 1 ? POSE.slashIn : POSE.slashOut, 0.05, 0.05);
      const r = blow(a, t, sk.mult, c, 'art', { roll: i * 0.7 - 0.7, arcCol: 0xffd0d8, heavy: i === sk.hits - 1 }); if (t === T[0] && r > 0) ok = true;
    }
    await approach(a, T[0], 0.9, 0.1); await swing(a, POSE.low, POSE.upper, 0.08, 0.06); fx.arc(chest(T[0]), FACE(a) + Math.PI / 2, 0xffe0e8, 1.6, 0, Math.PI / 2);
    return ok && T[0].alive;
  },
  async airSpike(a, T, sk, c, t) {
    await approach(a, t, 0.75, 0.22); await swing(a, POSE.raise, POSE.chop, 0.1, 0.06); blow(a, t, sk.mult, c, 'chase', { tilt: 1.2, arcCol: 0xe8f0ff });
    await wait(0.06); await swing(a, POSE.slashIn, POSE.chop, 0.06, 0.05); return blow(a, t, sk.mult, c, 'chase', { tilt: 1.4, heavy: true }) > 0 || true;
  },
  async bash(a, T, sk, c) { const t = T[0]; await approach(a, t, 1.0); await swing(a, POSE.charge, POSE.bash, 0.12, 0.07); return blow(a, t, sk.mult, c, 'strike', { heavy: true, noArc: true, n: 16 }) > 0; },
  async oath(a, T, sk, c) {
    a.poser.set(POSE.victory, 0.2); await wait(0.25);
    for (const al of living(a.side)) { al.shield += Math.round(al.max * sk.shieldAll); fx.rise(worldOf(al), [0x7ac0ff, 0xffffff], 16, 2.2, 0.5); floater(al, 'Shield', 'shield'); }
    sfx.heal(); await wait(0.35);
    const t = T[0]; await approach(a, t, 1.0); await swing(a, POSE.raise, POSE.chop, 0.12, 0.07);
    fx.ring(worldOf(t), 0xffd070, 2.2); return blow(a, t, sk.mult, c, 'art', { heavy: true, tilt: 1.3, arcCol: 0xffe8a0, n: 22 }) > 0;
  },
  async scoop(a, T, sk, c, t) { await approach(a, t, 1.25, 0.2); await swing(a, POSE.scoop, POSE.bash, 0.1, 0.07); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true }) > 0 || true; },
  async shoot(a, T, sk, c) {
    const t = T[0]; a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT;
    a.poser.set(POSE.draw, 0.22); setFace(a, 'stern', 'flat'); await wait(0.26);
    a.poser.set(POSE.loose, 0.05, true); sfx.bow();
    await fly(ARROW(), worldOf(a, 'handL'), chest(t), 0.2);
    return blow(a, t, sk.mult, c, 'strike', { noArc: true, n: 10 }) > 0;
  },
  async rain(a, T, sk, c) {
    a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT;
    for (let i = 0; i < 3; i++) { a.poser.set(POSE.drawUp, 0.1); await wait(0.12); a.poser.set(POSE.loose, 0.04, true); sfx.bow(); fly(ARROW(), worldOf(a, 'handL'), worldOf(a, 'handL').add(new THREE.Vector3(DIR(a) * 2, 8, 0)), 0.3); await wait(0.08); }
    await wait(0.2); let ok = false;
    const drops = T.map((t, i) => (async () => {
      await wait(i * 0.06);
      for (let k = 0; k < 4; k++) fly(ARROW(), chest(t).add(new THREE.Vector3((rnd() - 0.5) * 1.2 - DIR(a) * 2, 7, (rnd() - 0.5) * 1.2)), chest(t).add(new THREE.Vector3((rnd() - 0.5) * 0.5, -0.4, (rnd() - 0.5) * 0.5)), 0.24);
      await wait(0.24); const r = blow(a, t, sk.mult, c, 'art', { noArc: true }); if (i === 0 && r > 0) ok = true;
    })());
    await Promise.all(drops); return ok && T[0].alive;
  },
  async shootAir(a, T, sk, c, t) {
    a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT;
    a.poser.set(POSE.drawUp, 0.16); await wait(0.18); a.poser.set(POSE.loose, 0.05, true); sfx.bow();
    await fly(ARROW(), worldOf(a, 'handL'), chest(t), 0.18);
    return blow(a, t, sk.mult, c, 'chase', { noArc: true, heavy: true }) > 0 || true;
  },
  async palm(a, T, sk, c) { const t = T[0]; await approach(a, t, 0.85); await swing(a, POSE.crouch, POSE.palmUp, 0.12, 0.06); fx.ring(worldOf(t), 0xffd070, 1.2); return blow(a, t, sk.mult, c, 'strike', { heavy: true, noArc: true, n: 16 }) > 0; },
  async flurry(a, T, sk, c) {
    const t = T[0]; await approach(a, t, 0.85); let ok = false;
    for (let i = 0; i < sk.hits; i++) { a.poser.set(i & 1 ? POSE.punchL : POSE.punchR, 0.045, true); sfx.whoosh(); await wait(0.06); const r = blow(a, t, sk.mult, c, 'art', { noArc: true, n: 6, sp: 2 }); if (r > 0) ok = true; }
    await swing(a, POSE.crouch, POSE.punchR, 0.08, 0.05); fx.ring(chest(t), 0xffb060, 1.4); blow(a, t, sk.mult * 1.5, c, 'art', { heavy: true, noArc: true, n: 18 });
    if (ok && t.alive && sk.daze) { t.daze = sk.daze; floater(t, 'Dazed', 'state st-launch', 0.6); }
    return ok && t.alive;
  },
  async kickUp(a, T, sk, c, t) { await approach(a, t, 0.8, 0.2); await swing(a, POSE.crouch, POSE.kick, 0.08, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 14 }) > 0 || true; },
  async exChase(a, T, sk, c, t) { await approach(a, t, 1.1, 0.2); await swing(a, POSE.straightWind, POSE.straight, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 14 }) > 0 || true; },
  async elChase(a, T, sk, c, t) { await approach(a, t, 1.35, 0.2); await swing(a, POSE.elSweepWind, POSE.elSweep, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 16 }) > 0 || true; },
  async psChase(a, T, sk, c, t) { await approach(a, t, 1.2, 0.2); await swing(a, POSE.crouch, POSE.psLowSweep, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 16 }) > 0 || true; },
  async cnChase(a, T, sk, c, t) { await approach(a, t, 0.9, 0.2); await swing(a, POSE.cnRaise, POSE.cnClawDown, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 16 }) > 0 || true; },
  async rkChase(a, T, sk, c, t) { await approach(a, t, 0.85, 0.2); await swing(a, POSE.rkTossWind, POSE.rkUpSwing, 0.08, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 16 }) > 0 || true; },
  async driveChase(a, T, sk, c, t) { await approach(a, t, 0.9, 0.2); await swing(a, POSE.forgeDraw, POSE.forgeDrive, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 16 }) > 0 || true; },
  async summitChase(a, T, sk, c, t) { await approach(a, t, 0.8, 0.2); await swing(a, POSE.crouch, POSE.summit, 0.08, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 14 }) > 0 || true; },
  // Halcyon: a Streak through the reeling rival, a jade line left behind
  async streakChase(a, T, sk, c, t) {
    await approach(a, t, 1.3, 0.16); a.poser.set(POSE.streakDash, 0.04, true); sfx.whoosh();
    const p0 = chest(a), to = worldOf(t).clone(); to.x = clamp(to.x + DIR(a) * 1.0, -STAGE_X, STAGE_X); to.y = 0;
    await moveG(a, to, 0.09, 0, false);
    const p1 = chest(a); for (let i = 0; i < 14; i++) { const k = i / 13; fx.spawn(p0.clone().lerp(p1, k), { v: V3(), col: 0x3cffa0, size: 0.07, life: 0.3, g: 0 }); }
    a.yawT = FACE(a); a.g.rotation.y = a.yawT; fx.ring(chest(t), 0x3cffa0, 1.2);
    return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true, n: 14 }) > 0 || true;
  },
  async palmChase(a, T, sk, c, t) { await approach(a, t, 0.8, 0.2); await swing(a, POSE.palmLow, POSE.palmUp, 0.08, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true }) > 0 || true; },
  async chop(a, T, sk, c) { const t = T[0]; await approach(a, t, 1.0); await swing(a, POSE.raise, POSE.chop, 0.14, 0.07); return blow(a, t, sk.mult, c, 'strike', { heavy: true, tilt: 1.3 }) > 0; },
  async whirl(a, T, sk, c) {
    let ok = false;
    for (let i = 0; i < sk.hits; i++) for (const t of T) {
      if (!t.alive) continue; await approach(a, t, 0.9, 0.14);
      a.poser.set(POSE.spin, 0.06); sfx.slash();
      await tween(0.16, k => { a.g.rotation.y = FACE(a) + k * TAU; });
      const r = blow(a, t, sk.mult, c, 'art', { tilt: 0.1 }); if (t === T[0] && r > 0) ok = true;
    }
    return ok && T[0].alive;
  },
  async chopChase(a, T, sk, c, t) { await approach(a, t, 0.95, 0.2); await swing(a, POSE.raise, POSE.chop, 0.1, 0.06); return blow(a, t, sk.mult, c, 'chase', { heavy: true, tilt: 1.3, share: true }) > 0 || true; },
  async blink(a, T, sk, c) {
    const t = T[0]; a.busy = true; fx.burst(chest(a), [0x2a2a3a, 0x4a4a6a], 16, 2, 0.1, 0.5, -1); sfx.whoosh();
    const p = worldOf(t); a.g.position.set(p.x + DIR(a) * 0.9, 0, p.z); a.yawT = FACE(a) + Math.PI; a.g.rotation.y = a.yawT; a.moveId++;
    fx.burst(chest(a), [0x2a2a3a, 0x4a4a6a], 16, 2, 0.1, 0.5, -1);
    await swing(a, POSE.slashIn, POSE.slashOut, 0.08, 0.05);
    const r = blow(a, t, sk.mult, c, 'strike', { arcCol: 0xb0a0ff });
    await wait(0.1); fx.burst(chest(a), [0x2a2a3a, 0x4a4a6a], 12, 2, 0.1, 0.5, -1); a.g.position.copy(home(a)); a.yawT = CHEAT(a); a.g.rotation.y = a.yawT; rest(a, 0.1); a.busy = false;
    return r > 0;
  },
  async shadows(a, T, sk, c) {
    let ok = false; a.busy = true;
    for (const [i, t] of T.entries()) {
      if (!t.alive) continue;
      fx.burst(chest(a), [0x2a2a3a, 0x5a4a8a], 14, 2, 0.1, 0.5, -1);
      const p = worldOf(t); a.g.position.set(p.x - DIR(a) * 0.85, 0, p.z); a.yawT = FACE(a); a.g.rotation.y = a.yawT; a.moveId++;
      await swing(a, POSE.slashOut, POSE.slashIn, 0.05, 0.05);
      for (let k = 0; k < 3; k++) fx.arc(chest(t), FACE(a) + Math.PI / 2 + (k - 1) * 0.5, 0x9a8aff, 1.1, (k - 1) * 0.8, k);
      const r = blow(a, t, sk.mult, c, 'art', { noArc: true }); if (i === 0 && r > 0) ok = true;
    }
    if (T[0].alive) { const p = worldOf(T[0]); a.g.position.set(p.x - DIR(a) * 0.85, 0, p.z); await swing(a, POSE.low, POSE.upper, 0.06, 0.05); }
    return ok && T[0].alive;
  },
  async fang(a, T, sk, c, t) {
    fx.burst(chest(a), [0x2a2a3a, 0x4a4a6a], 12, 2, 0.1, 0.5, -1); a.busy = true;
    const p = worldOf(t, 'torso'); a.g.position.set(p.x - DIR(a) * 0.8, 0, p.z); a.yawT = FACE(a); a.g.rotation.y = a.yawT; a.moveId++;
    await swing(a, POSE.low, POSE.upper, 0.08, 0.06); return blow(a, t, sk.mult, c, 'chase', { roll: Math.PI / 2, arcCol: 0xb0a0ff, heavy: true }) > 0 || true;
  },
  async bolt(a, T, sk, c) {
    a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT; a.poser.set(POSE.cast, 0.18); setFace(a, 'stern', 'flat'); await wait(0.2); sfx.magic();
    let from = worldOf(a, 'wpnR').add(new THREE.Vector3(0, 0.6, 0)), ok = false;
    for (const [i, t] of T.entries()) { const to = chest(t); await fly(ORB(0xb07aff), from, to, 0.12 + from.distanceTo(to) * 0.03, 0, 0xc8a0ff); const r = blow(a, t, sk.mult, c, 'strike', { noArc: true, cols: [0xd8b4ff, 0xffffff, 0x9a5cf0], burns: true }); if (i === 0 && r > 0) ok = true; from = to; }
    return ok;
  },
  async starfall(a, T, sk, c) {
    a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT; a.poser.set(POSE.castHigh, 0.3); await wait(0.35); sfx.magic(); let ok = false;
    await Promise.all(T.map((t, i) => (async () => {
      await wait(i * 0.12); const to = chest(t); await fly(STAR(), to.clone().add(new THREE.Vector3(-DIR(a) * 3, 9, -2)), to, 0.4, 0, 0xffd070);
      fx.ring(worldOf(t), 0xffd070, 2); sfx.boom(); shake(0.2); const r = blow(a, t, sk.mult, c, 'art', { noArc: true, heavy: true, cols: [0xffe6a0, 0xffffff, 0xb07aff], burns: true }); if (i === 0 && r > 0) ok = true;
    })()));
    return ok && T[0].alive;
  },
  async gust(a, T, sk, c, t) {
    a.busy = true; a.yawT = FACE(a); a.g.rotation.y = a.yawT; a.poser.set(POSE.cast, 0.15); await wait(0.16); sfx.magic();
    const p = worldOf(t, 'torso'); p.y = 0.1;
    for (let i = 0; i < 30; i++) { const ang = rnd() * TAU, r = 0.2 + rnd() * 0.5; fx.spawn(p.clone().add(new THREE.Vector3(Math.cos(ang) * r, rnd() * 0.3, Math.sin(ang) * r)), { v: new THREE.Vector3(-Math.sin(ang) * 2, 3 + rnd() * 2, Math.cos(ang) * 2), col: rnd() < 0.5 ? 0xd8f4ff : 0xb07aff, size: 0.05, life: 0.6, g: 0 }); }
    fx.ring(p, 0xd8f4ff, 1.4); await wait(0.1); return blow(a, t, sk.mult, c, 'chase', { noArc: true, cols: [0xd8f4ff, 0xffffff] }) > 0 || true;
  },
  async smite(a, T, sk, c) { const t = T[0]; await approach(a, t, 1.0); await swing(a, POSE.raise, POSE.chop, 0.13, 0.07); fx.ring(worldOf(t), 0xffe08a, 1.6); return blow(a, t, sk.mult, c, 'strike', { heavy: true, tilt: 1.3, arcCol: 0xffe8a0, share: true }) > 0; },
  async mercy(a, T, sk, c) {
    a.busy = true; a.poser.set(POSE.victory, 0.3); await wait(0.35); sfx.heal();
    for (const al of living(a.side)) { fx.ring(worldOf(al), 0xffe08a, 1.2, 0.7); fx.rise(worldOf(al), [0xffe08a, 0xffffff, 0x9af07a], 20, 2.6, 0.5); heal(al, al.max * sk.heal); al.burn = null; al.daze = 0; }
    await wait(0.5); return false;
  },
  async thrust(a, T, sk, c) {
    const t = T[0]; await approach(a, t, 1.25); await swing(a, POSE.charge, POSE.thrust, 0.12, 0.06); let ok = false;
    for (const [i, u] of T.entries()) { const r = blow(a, u, sk.mult, c, 'strike', { heavy: i === 0, noArc: true }); if (i === 0 && r > 0) ok = true; }
    fx.arc(chest(t), FACE(a) + Math.PI / 2, 0xffe0a0, 1.2, Math.PI / 2, 0); return ok;
  },
  async charge(a, T, sk, c) {
    a.shield += Math.round(a.max * sk.shieldSelf); floater(a, 'Shield', 'shield'); fx.rise(worldOf(a), [0x7ac0ff, 0xffe0a0], 14, 2); a.poser.set(POSE.charge, 0.2); await wait(0.3);
    const t = T[0]; await approach(a, t, 1.2, 0.2); await swing(a, POSE.thrust, POSE.toss, 0.08, 0.07); fx.ring(worldOf(t), 0xffd070, 2); shake(0.25);
    return blow(a, t, sk.mult, c, 'art', { heavy: true, noArc: true, n: 22 }) > 0;
  },
  async vault(a, T, sk, c, t) { await approach(a, t, 1.25, 0.2); await swing(a, POSE.low, POSE.toss, 0.1, 0.07); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true }) > 0 || true; },
  async lunge(a, T, sk, c) { const t = T[0]; await approach(a, t, 1.35, 0.3); await swing(a, POSE.charge, POSE.thrust, 0.08, 0.06); return blow(a, t, sk.mult, c, 'strike', { heavy: true, noArc: true, n: 12 }) > 0; },
  async coup(a, T, sk, c) {
    const t = T[0]; await approach(a, t, 1.3); let ok = false;
    for (let i = 0; i < sk.hits; i++) { a.poser.set(i & 1 ? POSE.charge : POSE.thrust, 0.05, true); sfx.slash(); await wait(0.07); const r = blow(a, t, sk.mult, c, 'art', { noArc: true, n: 6 }); if (r > 0) ok = true; }
    a.poser.set(POSE.aim, 0.1); await wait(0.12); sfx.shot(); fx.burst(worldOf(a, 'wpnL').add(new THREE.Vector3(DIR(a) * 0.3, 0, 0)), [0xffe08a, 0xffffff, 0x8a8a8a], 14, 2.5); shake(0.2);
    blow(a, t, sk.mult * 1.6, c, 'art', { heavy: true, noArc: true }); return ok && t.alive;
  },
  async pistol(a, T, sk, c, t) { await approach(a, t, 1.5, 0.2); a.poser.set(POSE.aim, 0.1); await wait(0.12); sfx.shot(); fx.burst(worldOf(a, 'wpnL').add(new THREE.Vector3(DIR(a) * 0.3, 0, 0)), [0xffe08a, 0xffffff, 0x8a8a8a], 14, 2.5); shake(0.15); return blow(a, t, sk.mult, c, 'chase', { heavy: true, noArc: true }) > 0 || true; },
};

function newCombo(side) { return { n: 0, dmg: 0, used: {}, count: {}, side, target: null, wall: false, chain: [] }; }

// the Legend Art's moment: letterbox, a close shot, the name
async function artIntro(u, sk) {
  document.body.classList.add('cine'); sfx.art();
  u.yawT = FACE(u) - DIR(u) * 0.95;
  cam.cine = u; cam.k = 7;
  u.poser.set(u.beast ? {} : POSE.charge, 0.25); setFace(u, 'stern', 'shout');
  const col = parseInt(u.d.hue.slice(1), 16);
  fx.ring(worldOf(u), col, 1.8, 0.8);
  const card = $('#artcard'); card.className = 'show ' + (u.side === 'A' ? 'ally' : 'foe');
  card.innerHTML = `<img alt="" src="${portraits[u.key] || ''}"><div><div class="a1">Overdrive · ${esc(u.d.title)}</div><div class="a2">${esc(sk.name)}</div><div class="a3">${esc(sk.desc)}</div></div>`;
  for (let i = 0; i < 10; i++) { fx.rise(worldOf(u), [col, 0xffffff], 4, 2.6, 0.5); await wait(0.09); }
  card.className = ''; cam.cine = null; cam.k = 4; u.yawT = FACE(u);
  document.body.classList.remove('cine');
}

/* ================================================================= duel == */
// The fight: a 2D fighter on one strip of the hall, a wall at each end. The combat system is the owner's
// spec, docs/combat-spec.md (Guilty Gear Strive × Melty Blood AACC); docs/engine-plan.md maps it onto this code.
// - Buttons A B C (light, medium, heavy), D (Shield; with back held while guarding, Faultless Defense),
//   E (Dust), and Assist. Chords: A+B dash, B+C throw, A+B+C Roman Cancel, A+D Psych Burst, A+C EX.
// - Directions in numpad notation, read against the way you face (input.js). Up jumps, 2 then 8 super
//   jumps, up again in the air double jumps; 66 / 44 dash and backdash. Hold back to block, crouch to block low.
// - Every character's moves are data (engine.js). A press picks the most specific command it completes
//   that can be done right now; one that can't yet waits a few frames for its chance.
// - Normals chain on contact by strength, A < B < C < E; going back down is a Reverse Beat (prorated).
//   Normals cancel into specials, specials into Overdrives, as each move's data allows.
// - States play out physically: launch and lift juggle, knockdowns can be hit off the ground, knockbacks
//   bounce off or splat on the wall, and a wall that has taken enough breaks. The assist works as before.
// what each kind of legacy hit (assists, chases, cinematics) is worth, against the base damage
const DUEL_CUT = { duel: 2.2, special: 1.15, chase: 0.55, art: 0.75, wall: 0.55, strike: 0.7, assist: 0.7, burst: 1, chip: 1 };
const DUEL_Z = 1.15, STAGE_X = WALL_X - 0.55;
const BUF = fr(UNI.buffer);              // how long a command waits for its chance (s)
const P_ = n => (n ? POSE[n] || STANCE[n] || null : null);
// how the AI plays: guard and evade chances on reaction, punish chance, aggression, teching. Damage is never
// scaled by tactic: both sides hit equally hard
const TP = {
  rush: { guard: 0.3, evade: 0.08, punish: 0.55, aggr: 0.85, tech: 0.5 },
  keep: { guard: 0.4, evade: 0.3, punish: 0.45, aggr: 0.35, tech: 0.6 },
  counter: { guard: 0.65, evade: 0.12, punish: 0.9, aggr: 0.3, tech: 0.7 },
  setup: { guard: 0.42, evade: 0.15, punish: 0.6, aggr: 0.55, tech: 0.55 },
  manual: { guard: 0.45, evade: 0.14, punish: 0.6, aggr: 0.62, tech: 0.55 },
};
// the CPU's level: how fast it reacts, how much of its tactic's defence it keeps, and how often it drops a string
const CPU = {
  easy: { name: 'Easy', react: [0.17, 0.16], def: 0.5, punish: 0.5, tech: 0.4, drop: 0.3 },
  normal: { name: 'Normal', react: [0.07, 0.09], def: 1, punish: 1, tech: 1, drop: 0.08 },
  hard: { name: 'Hard', react: [0.045, 0.05], def: 1.25, punish: 1.25, tech: 1.3, drop: 0.03 },
};
// a CPU's tactic for a round, by the character's style
function cpuTactic(u) {
  const r = srnd(), st = (u.d.ai && u.d.ai.style) || 'all';
  if (st === 'zone') return r < 0.7 ? 'keep' : 'setup';
  if (st === 'grapple') return r < 0.5 ? 'counter' : 'rush';
  if (st === 'rush') return r < 0.7 ? 'rush' : 'setup';
  return r < 0.4 ? 'rush' : r < 0.75 ? 'setup' : 'counter';
}
// the assist: one each, no health bar. Back after cd seconds (a heal takes longer); one that gets hit is
// knocked off the stage and back punish seconds later still
const AST = { mul: 1, cd: 5, heal: 9, punish: 6 };
const HURT = ['stun', 'tumble', 'crush', 'down', 'crumple', 'splat', 'thrown'];
const NORMALS = ['normal', 'command', 'dust'];
const isHuman = F => F.ctrl === 'p2' || (F.ctrl === 'p1' && !settings.auto);
const airborne = F => F.y > 0.001 || F.vy > 0;
const isOtg = m => !!(m.otg || (m.onHit && m.onHit.otg) || m.proj === 'wave' || m.type === 'drop' || (!m.v2 && (m.type === 'grab' || (m.sp === 'd' && ['hit', 'shot'].includes(m.type)))));
const EPS = 1e-6;                        // frame times are sums of 1/60: compare with a little slack
const frameOf = m => Math.max(1, Math.round(m.t * 60));
const frameIn = (m, w) => !!w && frameOf(m) >= w[0] && frameOf(m) <= w[1];
const invNow = (O, k) => !!(O.mode === 'atk' && O.mv && O.mv.invW && frameIn(O.mv, O.mv.invW[k]));
// the system's own commands, read like any move's
const SYS = [
  { id: '#burst', sys: 'burst', name: 'Psych Burst', cmds: [parseCmd('A+D')], score: 1100 },
  { id: '#rc', sys: 'rc', name: 'Roman Cancel', cmds: [parseCmd('A+B+C')], score: 1000 },
  { id: '#dash', sys: 'dash', name: 'Dash', kind: 'dash', cmds: [parseCmd('A+B')], score: 350 },
];
const SYSID = Object.fromEntries(SYS.map(m => [m.id, m]));
const HW = 0.38;                         // a standard fighter's half-width (hurtbox and pushbox)
const MOVE_DEF = { walk: 3.3, back: 2.6, dash: 'run', runV: 7, dashV: 12, backdash: 'hop', jump: 9.6, jumpX: 3.1, grav: 24, jumps: 2, airdash: 1, airBack: true, superJump: true, guard: 'normal' };

function makeF(u, ctrl, tac, x) {
  const d = u.d, mvk = { ...MOVE_DEF, ...(d.move || {}) }, sz = d.size || {};
  const lv = ctrl === 'cpu' || ctrl === 'dummy' ? CPU[settings.cpu] || CPU.normal : CPU.normal;
  const T = TP[tac] || TP.setup, P = { ...T, guard: Math.min(0.92, T.guard * lv.def), evade: Math.min(0.6, T.evade * lv.def), punish: Math.min(0.95, T.punish * lv.punish), tech: Math.min(0.95, T.tech * lv.tech),
    proj: Math.min(0.95, 0.2 + 0.6 * lv.def) };     // how often it answers a projectile it sees coming (Easy 50%, Normal 80%, Hard 95%)
  const ih = makeHistory(); ih.face = ih.prevF = u.side === 'A' ? 1 : -1; ih.dirs[0].t = clock - 1;
  return {
    u, side: u.side, ctrl, pl: ctrl === 'p1' ? 1 : ctrl === 'p2' ? 2 : 0, dummy: ctrl === 'dummy', lv,
    dir: u.side === 'A' ? 1 : -1, x, y: 0, vx: 0, vy: 0, mode: 'idle', mt: 0, dur: 0, mv: null,
    C: u.C, mvk, kit: { reach: d.reach || 1.15 }, tac, P,
    hold: { x: 0, up: false, down: false, btn: {} }, pend: [], ih,
    str: new Map(), astr: new Map(), jumps: mvk.jumps - 1, adash: mvk.airdash, sup: false,
    gg: 100, ggT: 0, bs: 0, armor: 0, armorT: 0, inv: 0, ctr: 0, cd: {}, kd: false, st: null, reel: false, wsp: false, gbP: false,
    untech: 0, gs: 1, lowG: false, spd: 1, slowT: 0, frz: 0, powT: 0, trail: 1,
    stance: null, stanceT: 0, aonce: new Set(), res: (d.resource && d.resource.start) || 0, resT: 0, resP: 0, inst: 0, gprot: null, gate: null, tprot: 0, shOk: 0, fd: false, homing: 0, techT: 0,
    root: null, rootT: -1, stunned: false, freeAt: 0,
    aim: d.aim ? aimNew(d.aim) : null, curse: 0, curseMax: 0, instKind: null, spots: null,   // targeting (Caprice), Typecast
    // the trap zoner (NEON_HAVOC): the energy mode, Excitement, stocks coming back; the movement slow (any fighter)
    emode: d.modes ? d.modes.start || 'rapid' : null, xc: d.excite ? d.excite.start || 0 : 0, xcC: xcCfg(d), xcAt: 0, trapRet: [], mslT: 0, mslR: 0, mslK: 0,
    hh: sz.h || 1, hw: HW * (sz.w || 1),
    // the dual-form stance fighter (altForm): which body, the Colossus gauge and its lockout, the armor's eligibility
    // the night gardener (CRIMSON_REVENANT): the Blight on this fighter (anyone can carry it), its owner's settings
    blight: null, blC: blCfg(d), blDash: -9, teleHide: false, anchN: 0,
    alt: false, cg: d.altForm && d.altForm.gauge ? d.altForm.gauge.start ?? 50 : 0, cgLock: 0, cgOut: false, armorOk: true, cantorT: 0, cgNew: 0, armBank: 0, domT: 0, fld: null,
    ai: { t: 0.3 + srnd() * 0.3, walk: 0, blockT: 0, downT: 0, fdT: 0, hold: 0 },
  };
}
function setMode(F, m, dur = 0) {
  const u = F.u; F.mode = m; F.mt = 0; F.dur = dur;
  // a move, a jump, a hit mid-stride: the stride becomes part of the pose it blends from (no pop, no leftover)
  if (u.gw > 0.02 && u.gAdd && !['walk', 'dash', 'idle'].includes(m)) {
    const c = u.poser.cur;
    for (const n in u.gAdd) { if (n === 'drop') c.drop += u.gAdd.drop; else if (c[n]) for (let i = 0; i < 3; i++) c[n][i] += u.gAdd[n][i]; }
    u.gw = 0; u.gAdd = null;
  }
  u.run = m === 'walk' || m === 'dash';
  const shieldy = !!u.d.shield;
  if (m === 'idle' || m === 'walk') u.poser.set(F.stance ? POSE.bash : u.stance, 0.12);
  else if (m === 'crouch' || m === 'pre' || m === 'roll') u.poser.set(pz(u, 'crouch'), 0.06);
  else if (m === 'dash') u.poser.set(pz(u, 'run'), 0.08);
  else if (m === 'air' || m === 'bdash' || m === 'fall') u.poser.set(pz(u, 'leap'), 0.1);
  else if (m === 'adash') u.poser.set(pz(u, 'charge'), 0.06);
  else if (m === 'guard') { F.lowG = F.hold.down && !airborne(F); u.poser.set(F.lowG ? pz(u, 'crouch') : P_((u.forms && u.forms[u.formI].guard) || u.d.guardPose) || (shieldy ? POSE.bash : POSE.charge), 0.05, true); }
  else if (m === 'stun' || m === 'crush' || m === 'splat' || m === 'crumple' || m === 'thrown') u.poser.set(pz(u, 'hurt'), 0.05, true);
  else if (m === 'tumble') u.poser.set(pz(u, 'air'), 0.08);
  else if (m === 'down') u.poser.set(pz(u, 'lie'), 0.12);
  else if (m === 'getup') u.poser.set(pz(u, 'rise'), 0.12);
}

/* --------------------------------------------------------------- reading -- */
// a waiting command: a button event and the moves it could be (best first), a jump, a dash, an assist
// call, or (for the AI) a move asked for by name
// (stamped with the fight's own clock too: a press made during hitstop waits out the freeze)
function addPend(F, p) { p.st = battle && battle.duel ? battle.duel.simT : 0; F.pend.push(p); if (F.pend.length > 24) F.pend.shift(); }
function takeP(F, kind) { const i = F.pend.findIndex(p => p.kind === kind); return i < 0 ? null : F.pend.splice(i, 1)[0]; }
const hasP = (F, kind) => F.pend.some(p => p.kind === kind);
// how well the direction held fits a command's direction: exact, its class (2 for 1/3, 5 for 4/6), or not
const DCLASS = { 2: [1, 2, 3], 5: [4, 5, 6, 7, 8, 9], 6: [6, 9], 4: [4, 7], 8: [7, 8, 9] };
function dirFit(c, num) {
  if (c.dir == null) return 0;
  if (c.dir === num) return 3;
  const cl = DCLASS[c.dir];
  return cl && cl.includes(num) ? (c.dir === 5 ? 0 : 1) : -1;
}
// was this command's motion (a sequence or a spin) typed whole after t0?
function typedIn(h, c, f, t, t0) {
  const mo = c.motion; if (!mo || (mo.type !== 'seq' && mo.type !== 'spin') || t <= t0) return false;
  return motionMatch(h, { ...mo, win: Math.min(mo.win, (t - t0) * 60) }, f, t);
}
// a button event becomes a waiting command: every move whose command it completes, most specific first
function readEvent(F, e) {
  if (F.met && F.met.st === 'aim') { if (!e.up && 'ABCE'.includes(e.b)) F.met.key = e.b; return; }   // Meteor Strike's targeting
  if (e.b === 'S') { if (!e.up) addPend(F, { kind: 'assist', t: e.t }); return; }
  if (F.aim && e.b === 'E') aimEvent(F, e);                 // targeting reads E by its own rules (and commands still may)
  const h = F.ih, f = F.dir, num = numAt(h, e.t, f), cands = [];
  const fol = F.mv && Array.isArray(F.mv.follow) && F.mv.inT != null;
  const airF = airborne(F);
  for (const m of SYS.concat(F.C.list)) {
    let best = -1, cm = null, bestA = -1, cmA = null;
    for (const c of m.cmds) {
      // the dual-form fighter: the 22 that made a 22E is spent; the next button (5B straight after a transformation) isn't a 22B
      if (F.xUsedT != null && c.motion && c.motion.name === '22' && e.t > F.xUsedT && e.t - F.xUsedT <= fr(12)) continue;
      if (!cmdMatch(h, c, e, f)) continue;
      // a motion read only in the facing from before a side switch (cross-up protection) loses ties to one read now
      const fit = dirFit(c, num) - (c.motion && !motionMatch(h, c.motion, f, e.t) ? 0.5 : 0);
      if (fit > best) { best = fit; cm = c; }
      if (!!c.air === airF && fit > bestA) { bestA = fit; cmA = c; }
    }
    // a move with ground and air commands alike (22E and j.22E, 5D and j.D): the best for where they are now, if there is
    // one (the best of all was a ground command in the air, and the air one never came out)
    // (a super out of a rising move is a ground command there: riseSuper)
    if (cm && cmA && !!cm.air !== airF && !riseSuper(F, m, 'cancel')) { best = bestA; cm = cmA; }
    // a motion typed whole during a move with follow-ups (22E or 236236E in the Smite chain) beats the follow-up
    // its button would otherwise be; a motion left over from before the move (the 236 of the 236A that began it) doesn't
    if (cm && fol && m.only !== 'follow' && typedIn(h, cm, f, e.t, F.mv.inT)) best += 150;
    if (cm) cands.push({ m, c: cm, s: m.score + best });
  }
  if (!e.up) addPend(F, { kind: 'tech', t: e.t });          // any press gets up off the floor
  if (!cands.length) return;
  cands.sort((a, b) => b.s - a.s);
  addPend(F, { kind: 'cmd', t: e.t, e, num, cands, chord: chordAt(h, e) });
}
// every frame, before the fight steps: directions and buttons into each fighter's history
function sampleInputs() {
  const D = battle && battle.duel; if (!D || !D.f.A) return;
  for (const s of ['A', 'B']) {
    const F = D.f[s], human = isHuman(F) && !F.dummy, I = human ? (NET ? NET.in[s] : IN[F.pl] || IN[1]) : null;   // (online: the frame's button record)
    if (!D.live || D.paused || D.ending || pauseOn) { if (I) { I.q.length = 0; I.later = []; } continue; }
    if (I) {
      F.hold.x = inX(I); F.hold.up = inUp(I); F.hold.down = inDown(I) && !F.hold.up;
    }
    noteFacing(F.ih, clock, F.dir);
    if (pushDir(F.ih, clock, F.hold.x, F.hold.up ? 1 : F.hold.down ? -1 : 0) && human) {
      const tap = doubleTap(F.ih, clock); if (tap) addPend(F, { kind: 'dash', t: clock, dx: tap });
      const ue = upEdge(F.ih, clock); if (ue) addPend(F, { kind: 'jump', t: clock, sup: ue.sup });
      if (F.mvk.ffall && downTap(F.ih, clock)) addPend(F, { kind: 'ffall', t: clock });   // j.22, no button: a fast fall
    }
    if (I) {
      karaLater(I);
      while (I.q.length) { const q = I.q.shift(); const e = pushBtn(F.ih, clock, q.b, !!q.up); if (e) readEvent(F, e); }
      F.hold.btn = F.ih.held;
    }
  }
}
// a button pressed or let go by the AI or the dummy goes through the same reading
function aiBtn(F, b, up = false) { const e = pushBtn(F.ih, clock, b, up); if (e) readEvent(F, e); if (!up) F.hold.btn[b] = clock; else delete F.hold.btn[b]; }
const held = (F, b) => b in F.hold.btn;

/* ------------------------------------------------------------- stepping -- */
function fighterStep(D, F, O, dt) {
  const u = F.u;
  if (F.slowT > 0) F.slowT -= dt;
  F.spd = (F.slowT > 0 ? 0.5 : 1) * (F.u.buf && F.u.buf.spd || 1);
  const dts = dt * F.spd;
  if (!u.alive || D.ending) {
    // after a knockout: the loser falls where the last hit sent them; the winner finishes what they were doing
    F.mt += dts; F.inv = Math.max(0, F.inv - dts);
    if (u.alive) { F.pend.length = 0; F.hold.x = 0; F.hold.down = F.hold.up = false; act(D, F, O, dts); }
    physics(D, F, O, dts);
    return;
  }
  if (F.frz > 0) { F.frz -= dt; return; }
  if (F.hitT === D.simT) return;                       // hit this very frame (by a fighter who stepped first)
  const bs0 = F.bs;
  F.mt += dts; F.inv = Math.max(0, F.inv - dts); F.bs = Math.max(0, F.bs - dts);
  if (bs0 > 0 && F.bs <= EPS) { F.bs = 0; if (F.mode === 'guard') freed(F); }
  F.tprot = Math.max(0, F.tprot - dts); F.shOk = Math.max(0, F.shOk - dts); F.pShOk = Math.max(0, (F.pShOk || 0) - dts); F.homing = Math.max(0, F.homing - dts);
  if (F.mode === 'tumble') F.untech -= dts;
  if (F.mode === 'thrown') F.techT -= dts;
  F.medK = medNow(F);
  const cdk = cdRate(F); for (const k in F.cd) if (F.cd[k] > 0) F.cd[k] = Math.max(0, F.cd[k] - dts * (k === 'prr' ? 1 : cdk));   // cooldowns (meditation and an install speed them)
  if (F.ctr > 0) F.ctr -= dts;
  if (F.armorT > 0 && (F.armorT -= dts) <= 0) F.armor = 0;
  if (F.curse > 0) F.curse = Math.max(0, F.curse - dts);                  // Typecast wears off (any fighter)
  if (F.blight) blightTick(D, F, dts);                                    // ... and Blight (Elegy's)
  if (F.blC) elegyTick(D, F, O, dts);
  if (F.powT > 0 && (F.powT -= dts) <= 0 && u.buf) u.buf.pow = 1;
  resTick(F, dts, HURT.includes(F.mode) || (F.mode === 'guard' && F.bs > 0));
  if (F.u.d.oh) ohTick(F, dts);
  if (F.u.d.altForm && F.u.d.altForm.gauge) cgTick(D, F, O, dts);       // the Colossus gauge: fills in one form, drains in the other
  if (F.u.d.recov) { recTick(D, F, dts); wardTick(D, F, dts); }          // Palimpsest: recoverable health fades, the Ward wears
  slowTick(F, dts);                                                       // a movement slow wears off (then a resistance)
  if (F.xcC) ruckTick(D, F, O, dts);                                      // Excitement, the stocks coming back
  if (F.u.d.empParts && F.empShown !== !!F.emp) { const E = F.u.d.empParts; F.empShown = !!F.emp; partsShow(F.u.rig, E.on, F.empShown); partsShow(F.u.rig, E.off, !F.empShown); }   // the Tempered gauntlet
  if (F.inst > 0 && !D.cine) (F.instKind === 'form' ? formTick : F.instKind ? aimInstTick : instTick)(D, F, dts);
  if (F.stance && F.mode !== 'atk' && (F.stanceT -= dts) <= 0) { F.stance = null; if (F.mode === 'idle') setMode(F, 'idle'); }
  if (F.mode !== 'guard') { F.ggT -= dts; if (F.ggT <= 0) F.gg = Math.min(100, F.gg + 28 * dts); }
  // leaving hitstun, blockstun or a wake-up: a moment no throw can take
  const stunned = HURT.includes(F.mode) || F.mode === 'getup' || F.mode === 'roll' || (F.mode === 'guard' && F.bs > 0);
  if (F.stunned && !stunned) F.tprot = fr(UNI.throwProt);
  F.stunned = stunned;
  F.pend = F.pend.filter(p => D.simT - p.st <= (p.kind === 'do' ? 0.3 : BUF));
  if (F.dummy) dummyStep(D, F, O, dts); else if (!isHuman(F)) aiStep(D, F, O, dts);
  act(D, F, O, dts);
  if (D.paused) return;
  if (F.aim) aimStep(D, F, O, dts);                        // the targeting system: its own state machine, every frame
  // Faultless Defense drains Tension while it is up; moving in builds it
  if (F.fd && F.mode === 'guard') { battle.tension[F.side] = Math.max(0, battle.tension[F.side] - TENSION.fd * dts); if (battle.tension[F.side] <= 0) F.fd = false; }
  if ((F.mode === 'walk' || F.mode === 'dash') && F.vx * F.dir > 0.5) gain(F.side, TENSION.forward * dts);
  physics(D, F, O, dts);
}
// the moment a fighter can act again (frame advantage in training)
function freed(F) { F.freeAt = battle && battle.duel ? battle.duel.simT : 0; }
function act(D, F, O, dts) {
  if (F.vst) vigilStones(D, F, dts);
  const m = F.mode, hurt = HURT.includes(m);
  if (m === 'thrown') { thrownStep(D, F, O); return; }
  if (sysStep(D, F, O)) return;
  if (!hurt && m !== 'pre') { const p = takeP(F, 'assist'); if (p) { callAssist(D, F.side); if (D.paused) return; } }
  if (m === 'tumble') { if (F.untech <= 0 && takeP(F, 'tech')) airTech(D, F, O); return; }
  if (m === 'down') {
    // a soft knockdown can be quick-risen as you land; a hard one keeps you on the floor
    if (F.kd === 'soft' && F.mt < 0.22 && takeP(F, 'tech')) return techRoll(D, F, O);
    if (F.mt >= F.dur) { F.st = null; F.inv = 0.32; setMode(F, 'getup', 0.26); }
    return;
  }
  if (m === 'atk') {
    moveStep(D, F, O, dts);
    if (F.mode === 'atk') { tryCancel(D, F, O); return; }
    if (F.mode !== 'idle' && F.mode !== 'air') return;     // the move just ended: act this same frame
  }
  if (m === 'pre') {
    // the frames before take-off: a special, Overdrive or command grab still comes out (for [2]8 and 360)
    if (tryCmd(D, F, O, 'pre')) return;
    if (F.mt >= fr(F.mvk.pre || 4)) launchJump(F);
    return;
  }
  if (m === 'stun' || m === 'crush' || m === 'getup' || m === 'roll') { if (F.mt >= F.dur + fr(1) - EPS) recover(D, F, O); if (F.mode !== 'idle' && F.mode !== 'air') return; }
  if (m === 'crumple') { if (F.mt >= F.dur) knockdown(D, F, 'hard', 0); return; }
  if (m === 'splat') { if (F.mt >= F.dur) { setMode(F, 'tumble'); F.vx = -Math.sign(F.x) * 0.8; F.vy = 0; F.y = Math.max(F.y, 0.001); F.kd = 'hard'; F.untech = 9; } return; }
  if (m === 'fall') return;
  if (m === 'bdash' || m === 'adash') {
    if (m === 'bdash' && F.mvk.bd && !airborne(F) && F.mt > F.dur * (F.mvk.bd.move || 0.55)) F.vx *= Math.exp(-16 * dts);   // the slide stops; the rest is recovery
    if (F.mt >= F.dur) { if (F.mvk.bd) F.vx = 0; setMode(F, airborne(F) ? 'air' : 'idle'); }
    return;
  }
  if (m === 'dash') {
    if (F.mvk.dash === 'run' && !F.dashFocus) { if (F.hold.x * F.dir <= 0 && F.mt > 0.14) { F.vx *= 0.3; setMode(F, 'idle'); } else F.vx = F.dir * (F.mvk.runV || 6) * fldK(F, 'gnd'); }
    else if (F.mt >= F.dur) { F.vx *= 0.2; F.dashFocus = false; setMode(F, 'idle'); }
    if (F.mt < 0.06) return;
  }
  if (m === 'guard' && F.bs > 0) {
    // blockstun: switch high and low, Faultless Defense, or a Shield (it costs Tension here)
    F.fd = fdWanted(F, O);
    if (!airborne(F) && F.lowG !== F.hold.down) { F.lowG = F.hold.down; F.u.poser.set(F.lowG ? pz(F.u, 'crouch') : P_((F.u.forms && F.u.forms[F.u.formI].guard) || F.u.d.guardPose) || POSE.charge, 0.04, true); }
    tryCmd(D, F, O, 'guard');
    return;
  }
  if (m === 'wall') { wallStep(D, F, O, dts); return; }
  if (tryStart(D, F, O)) return;
  if (airborne(F)) {
    // (move.ffDelay: the fast fall waits a few frames for the button of a 22 move, an air trap, that would take it)
    if (F.mvk.ffall) { const fp = F.pend.find(p => p.kind === 'ffall'); if (fp && D.simT - fp.st >= fr(F.mvk.ffDelay || 0) - EPS) { takeP(F, 'ffall'); if (!F.ffUsed) fastFall(F); } }
    if (F.mvk.wall && !F.mvk.wall.kick && wallReach(F)) { wallStart(F); return; }
    // air control (move.airDrift, per second: the specs' "air acceleration"; 3, the default, is moderate): held, the
    // drift eases toward a little over walking speed that way (so holding forward reins in a rocket jump's carry too)
    if (F.hold.x) F.vx += (F.hold.x * F.mvk.walk * 1.1 - F.vx) * Math.min(1, (F.mvk.airDrift ?? 3) * fldK(F, 'drift') * dts);   // (a gravity field steers less: fldK)
    if (F.mode !== 'air') setMode(F, 'air');
    F.fd = false;
    return;
  }
  if (F.mode === 'dash') return;
  // up jumps (held up jumps again on landing); back blocks when something is coming (or with D: Faultless
  // Defense); down crouches; left and right walk
  if (F.hold.up) { const p = takeP(F, 'jump'); startJump(F, p && p.sup); return; }
  const away = !!F.hold.x && Math.sign(F.hold.x) === -(Math.sign(O.x - F.x) || F.dir);
  F.fd = away && fdWanted(F, O);
  if (away && !aimNoGuard(F) && (F.fd || threat(D, F, O))) { if (F.mode !== 'guard' || F.lowG !== F.hold.down) { F.vx = 0; setMode(F, 'guard'); } return; }
  if (F.hold.down) { if (F.mode !== 'crouch') { F.vx = 0; setMode(F, 'crouch'); } return; }
  if (F.hold.x) { const back = F.hold.x * F.dir < 0; F.vx = F.hold.x * (back ? F.mvk.back : F.mvk.walk) * aimWalk(F) * fldK(F, 'gnd'); if (F.mode !== 'walk') setMode(F, 'walk'); }
  else if (F.mode !== 'idle') { F.vx = 0; setMode(F, 'idle'); }
}
// D held with back, Tension left: Faultless Defense
function fdWanted(F, O) {
  const away = !!F.hold.x && Math.sign(F.hold.x) === -(Math.sign(O.x - F.x) || F.dir);
  return away && held(F, 'D') && battle.tension[F.side] > 0 && !aimNoGuard(F);
}
// is an attack on its way? (holding back blocks instead of walking away)
function threat(D, F, O) {
  const dist = Math.abs(O.x - F.x);
  if (O.mode === 'atk' && O.mv && O.mv.phase !== 'rc' && O.mv.kind !== 'shield' && dist < (O.mv.reach || 1.2) + (O.mv.lunge || 0) + 1.6) return true;
  if (D.projs.some(p => p.F === O && Math.abs(p.x - F.x) < 3.5 && Math.sign(F.x - p.x) === Math.sign(p.vx))) return true;
  if (D.acts.some(A => A.side === O.side && A.phase !== 'rc' && Math.abs(A.x - F.x) < 3)) return true;
  // a creature striking, aiming, or waiting to (over them, under the floor): a guard goes up for it
  if (D.ents.some(e => e.F === O && (e.act || e.st === 'aim' || e.st === 'wait' || e.st === 'advance' || e.st === 'wind' || e.under) && e.st !== 'gone' && Math.abs(e.x - F.x) < 3.2)) return true;
  // an impact gathering on them (or bursting): the ring is warning enough to guard
  if ((D.imps || []).some(ip => ip && ip.F === O && !ip.done && Math.abs(ip.x - F.x) < ip.r + 1.4)) return true;
  // a gravity field of theirs on the way, or under them (Sinking Mandala, Event Horizon), or the ring of Requiem round them
  if (O.form && O.inst > 0 && O.form.kind === 'req' && Math.abs(O.x - F.x) <= O.form.r + 0.4) return true;
  if ((D.fields || []).some(f => f.F === O && Math.abs((f.st === 'fly' ? f.tx : f.x) - F.x) < (f.k.r || 1) + 0.6)) return true;
  return D.drops.some(d => d.F === O && Math.abs(d.x - F.x) < 1.6);
}
function tryStart(D, F, O) {
  if (tryCmd(D, F, O, 'neutral')) return true;
  let p;
  if ((p = takeP(F, 'jump'))) {
    if (!airborne(F)) return startJump(F, p.sup);
    if (wallKickOk(F)) return wallKick(F);                                   // a wall kick (Ruckus): away from the wall, near it
    if (F.jumps > 0) { airJump(F); return true; }
  }
  if ((p = takeP(F, 'dash')) && dashStart(F, p.dx)) return true;
  return false;
}
function recover(D, F, O) {
  freed(F); F.kd = false; F.reel = false; F.wsp = false; F.st = null; F.gs = 1; F.gbP = false;
  setMode(F, airborne(F) ? 'air' : 'idle');
  endCombo(D, O.side);
}
function knockdown(D, F, kd, vx) {
  setMode(F, 'down', kd === 'hard' ? 0.85 : 0.55); F.kd = kd; F.st = 'down'; F.reel = false; F.wsp = false;
  F.y = 0; F.vy = 0; F.vx = vx || 0;
  fx.dust(V3().set(F.x, 0, DUEL_Z), kd === 'hard' ? 16 : 10); sfx.hit(kd === 'hard'); if (kd === 'hard') shake(0.1);
}
function techRoll(D, F, O) {
  const x = F.hold.x;
  setMode(F, 'roll', 0.3); F.inv = 0.36; F.kd = false; F.st = null; F.gs = 1; F.vx = x * 5;
  floater(F.u, x ? 'Tech roll' : 'Quick rise', 'miss', 0.2); fx.dust(V3().set(F.x, 0, DUEL_Z), 8);
  endCombo(D, O.side);
}
function airTech(D, F, O) {
  setMode(F, 'air'); F.kd = false; F.reel = false; F.wsp = false; F.gbP = false; F.st = null; F.gs = 1; F.inv = 0.3; F.mv = null;
  F.vy = 4; F.vx = (Math.sign(F.x - O.x) || -F.dir) * 2.4;
  F.jumps = 0; F.adash = 0;
  floater(F.u, 'Tech', 'miss', 0.3); fx.ring(chest(F.u), 0xffffff, 0.7, 0.25); sfx.whoosh();
  endCombo(D, O.side);
}

/* -------------------------------------------------------------- movement -- */
function startJump(F, sup) { F.airFrom = null; F.sup = !!sup && F.mvk.superJump !== false; F.jrun = F.mode === 'dash' && F.mvk.dashJump ? F.vx * F.mvk.dashJump : 0; F.vx *= 0.5; setMode(F, 'pre'); return true; }
function launchJump(F) {
  const sj = F.sup;
  F.vy = F.mvk.jump * (sj ? 1.22 : 1); F.vx = Math.sign(F.hold.x) * F.mvk.jumpX * (sj ? 1.1 : 1) * slowK(F); F.y = 0.001;
  // a jump out of a run (move.dashJump): that share of the run's speed, forward or neutral, up to move.vxMax
  if (F.jrun && Math.sign(F.hold.x) !== -Math.sign(F.jrun)) F.vx = Math.sign(F.jrun) * Math.min(F.mvk.vxMax || 12, Math.max(Math.abs(F.vx), Math.abs(F.jrun)));
  F.jrun = 0;
  F.jumps = sj ? 0 : F.mvk.jumps - 1; F.adash = F.mvk.airdash; resetAir(F);
  setMode(F, 'air'); sfx.whoosh(); fx.dust(V3().set(F.x, 0, DUEL_Z), sj ? 10 : 5);
  if (sj) { fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xe8f0ff, 0.9, 0.25); floater(F.u, 'Super jump', 'miss', 0.1); }
}
function airJump(F) {
  F.jumps--; F.vy = F.mvk.jump * 0.9; F.vx = Math.sign(F.hold.x) * F.mvk.jumpX * slowK(F); resetAir(F); F.mv = null;
  setMode(F, 'air'); sfx.whoosh(); fx.ring(V3().set(F.x, F.y + 0.1, DUEL_Z), 0xe8e0ff, 0.7, 0.3);
}
// The wall (data move.wall: { climb, cling, vy, jump: [vx, vy] }; the cyber-ninja, EMERALD_CIRCUIT spec section 8):
// in the air, pushing into the stage's edge, he takes hold and climbs for up to `climb` frames, then clings for up to
// `cling` while still pushing into it; letting go, or down, drops him. Up (any jump) springs him off it, away from
// the wall. One climb and one wall jump a jump (back on landing). From the wall he can do any air move; a move with
// wallOnly (Wall Rebound) only from there
const WALL_DEF = { climb: 30, cling: 24, vy: 4.2, jump: [6.2, 8.4], maxY: 5.2 };
const wallCfg = F => ({ ...WALL_DEF, ...(F.mvk.wall === true ? {} : F.mvk.wall) });
const wallSide = F => (Math.abs(F.x) >= STAGE_X - 0.03 ? Math.sign(F.x) : 0);
function wallReach(F) {
  if (F.mode !== 'air' || F.wallUsed || F.y < 0.6 || F.vy < -9) return false;
  const s = wallSide(F); return !!s && Math.sign(F.hold.x) === s;
}
function wallStart(F) {
  const s = wallSide(F); F.wallUsed = true; F.wallS = s; F.dir = -s; F.vx = 0; F.vy = wallCfg(F).vy; F.mv = null;
  setMode(F, 'wall'); F.u.poser.set(POSE.wallClimb || POSE.air, 0.06); sfx.step();
  if (fxLevel() > 0) fx.burst(V3().set(s * WALL_X, F.y + 1, DUEL_Z), [0x7affc0, 0xe8fff4], 8, 1.6, 0.05, 0.3);
}
function wallStep(D, F, O, dts) {
  const c = wallCfg(F), t = F.mt, s = F.wallS, into = Math.sign(F.hold.x) === s;
  F.x = s * STAGE_X;
  // up off the wall (any jump), once a jump
  const pj = takeP(F, 'jump');
  if (pj && !F.wjUsed) return wallJump(F);
  if (tryCmd(D, F, O, 'neutral')) return;
  if (t < fr(c.climb) && F.y < c.maxY) {
    F.vy = into || t < fr(6) ? c.vy : 0; if (!into && t >= fr(6)) return wallDrop(F);
    const ph = Math.floor(t / fr(8)) & 1;                                         // hand over hand
    if (ph !== F.wallPh && F.u.poser) { F.wallPh = ph; F.u.poser.set((ph ? POSE.wallClimb2 : POSE.wallClimb) || POSE.air, 0.08); }
    return;
  }
  F.vy = 0; if (F.u.poser && t < fr(c.climb) + 0.02) F.u.poser.set(POSE.wallCling || POSE.air, 0.08);
  if (!into || F.hold.down || t >= fr(c.climb + c.cling)) wallDrop(F);
}
function wallJump(F) {
  const c = wallCfg(F), s = F.wallS;
  F.wjUsed = true; F.vx = -s * c.jump[0]; F.vy = c.jump[1]; F.dir = -s; resetAir(F);
  setMode(F, 'air'); sfx.whoosh(); floater(F.u, 'Wall jump', 'miss', 0.1);
  if (fxLevel() > 0) { const at = V3().set(s * WALL_X, F.y + 0.8, DUEL_Z); fx.ring(at, 0x7affc0, 0.8, 0.25); fx.burst(at, [0x7affc0, 0xe8fff4, 0x2ad08a], 12, 2.4, 0.05, 0.3); }
  return true;
}
// (dropping off it starts a short grace: 236 takes the stick off the wall before the button, and Wall Rebound still comes)
function wallDrop(F) { F.vx = -F.wallS * 0.8; F.vy = 0; setMode(F, 'air'); F.wallLeft = battle && battle.duel ? battle.duel.simT : null; }
const WALL_GRACE = 12;                                                          // frames after a drop that still count as on the wall
// a fast fall (j.22 with no button; data move.ffall): straight down, faster; once a jump, not out of a move
function fastFall(F) {
  F.ffUsed = true; F.vy = Math.min(F.vy, -(F.mvk.ffall === true ? 13 : F.mvk.ffall)); F.vx *= 0.6;
  if (fxLevel() > 0) fx.ring(chest(F.u), 0x7affc0, 0.5, 0.2);
}
/* ------------------------------------------- cooldowns, streaks, installs -- */
// Cooldowns (data cool: frames, coolKey: a shared name, coolFree: usable while it runs, and it still starts it): F.cd
// counts down; a press while it runs is used up with "Not ready". Meditation (type 'meditate', medK) and a form install
// (form.cdRate) speed every cooldown and the unique gauge's refill. The perfect-reflect reset's own timer (prr) runs
// at the normal rate.
const medNow = F => (F.mode === 'atk' && F.mv && F.mv.type === 'meditate' && F.mv.phase !== 'rc' ? F.mv.medK || 2 : 1);
const cdRate = F => (F.form && F.inst > 0 ? F.form.cdRate || 1 : 1) * (F.medK || 1);
// the combo this fighter is running right now (the rival still in it), or null
function liveCombo(D, F, O) { const c = D.combo[F.side]; return c && (HURT.includes(O.mode) || O.u.state) ? c : null; }
// Streaks (data streak: true; the cyber-ninja's signature dash, spec section 17): each costs the Dash Charge (the unique
// gauge, res.cost), and a combo allows character data streak.ss of them (streak.formSs in an install that says so);
// each after the first scales the rest of the combo by streak.scale and makes the rival fall faster (streak.grav)
const streakLim = (F, k) => { const S = F.u.d.streak, f = F.form && F.inst > 0 && F.form.streak; return (f && f[k]) || S[k]; };
function streakCapped(D, F) {
  const S = F.u.d.streak; if (!S) return false;
  const O = D.f[foe(F.side)], c = liveCombo(D, F, O);
  return !!c && (c.ss || 0) >= streakLim(F, 'ss');
}
function streakUse(D, F, O, x) {
  const S = F.u.d.streak, c = S && liveCombo(D, F, O); if (!c) return;
  x.ssC = c; c.ss = (c.ss || 0) + 1; streakWeigh(F, c);
}
function streakWeigh(F, c) {
  const S = F.u.d.streak;
  if (c.ss > 1) { c.scale = (c.scale ?? 1) * (S.scale || 0.88); c.ssG = (c.ssG || 0) + (S.grav || 0.1); }
}
// a hit of his: a Streak that started the combo counts now; a counter-hit Streak and the third aerial normal after a
// Streak each earn a reset once a combo; a perfect reflect's shot that lands earns one (its own short cooldown)
function streakHit(D, F, O, m, c, ch, first) {
  const S = F.u.d.streak;
  if (m.streak && first && m.ssC !== c) { m.ssC = c; c.ss = (c.ss || 0) + 1; if (!c.t0 || c.n <= 1) c.scale = c.scale ?? 1; streakWeigh(F, c); }
  if (m.streak && ch && !c.drCH) { c.drCH = true; dashReset(D, F, 'Counter hit', c); }
  if ((c.ss || 0) > 0 && !c.drAir && NORMALS.includes(m.kind) && m.air && first) {
    c.airAfter = (c.airAfter || 0) + 1;
    if (c.airAfter >= (S.airN || 3)) { c.drAir = true; dashReset(D, F, 'Aerial confirm', c); }
  }
  if (m.perfect && m.refl && first && (F.cd.prr || 0) <= 0) { F.cd.prr = fr(S.prrCd || 120); dashReset(D, F, 'Perfect reflect', c); }
}
// a Dash Reset: the charge comes back at once (only what's missing; streak.dr earned a combo, streak.formDr in an
// install that says so). The diamond flashes, an emerald pulse, a chime and a small mark
function dashReset(D, F, why, c) {
  const S = F.u.d.streak, R = F.u.d.resource; if (!S || !R) return false;
  if (c === undefined) c = liveCombo(D, F, D.f[foe(F.side)]);
  if (F.res >= R.max - 1e-9) { if (D.train) D.train.reset = { t: D.simT, why, full: true }; return false; }
  if (c) {
    if ((c.dr || 0) >= streakLim(F, 'dr')) { if (D.train) D.train.reset = { t: D.simT, why, limit: true }; floater(F.u, 'Reset limit', 'miss', 0.1); return false; }
    c.dr = (c.dr || 0) + 1;
  }
  F.res = Math.min(R.max, F.res + 1); F.resT = 0; F.resP = 0; F.resFlash = clock;
  floater(F.u, '◆ Reset', 'state st-launch', 0.15); sfx.ui();
  if (fxLevel() > 0) { fx.ring(chest(F.u), 0x3cffa0, 1.2, 0.3); fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4, 0xffffff], 14, 2.2, 0.05, 0.35); }
  if (D.train) D.train.reset = { t: D.simT, why, n: c ? c.dr : 0 };
  return true;
}
// a refill (data refill: { res, cut: { key: share } }; Overclock): a unit of the gauge back, and each named cooldown
// cut by that share. Refused ("Already full") when there is nothing to give back
function refillHas(F, m) {
  const R = F.u.d.resource, k = m.refill;
  return (k.res && R && F.res < R.max - 1e-9) || Object.keys(k.cut || {}).some(n => (F.cd[n] || 0) > 1e-9);
}
function refillDo(D, F, m) {
  const R = F.u.d.resource, k = m.refill;
  if (k.res && R) { F.res = Math.min(R.max, F.res + k.res); F.resT = 0; F.resFlash = clock; }
  for (const n in k.cut || {}) if (F.cd[n] > 0) F.cd[n] *= 1 - k.cut[n];
  if (fxLevel() > 0) { fx.ring(worldOf(F.u), 0x3cffa0, 1.6, 0.4); fx.rise(worldOf(F.u), [0x3cffa0, 0xffffff], 16, 2.4); }
  sfx.magic(); floater(F.u, m.name, 'state st-launch', 0.2);
  if (D.train) D.train.refill = { t: D.simT, res: F.res, cd: { ...F.cd } };
}
// Form installs (data type 'form', formStart: { kind, name, dur (frames), spd (movement x), cdRate, resRate, off: [ids
// it replaces], noProj (ordinary projectiles refused), noProjWhy, streak: { ss, dr } (the combo limits in it), col,
// reset (the charge back on activation) }): F.inst counts down out of cinematics (the HUD's install bar); moves with
// form: kind belong to it. A move with formEnd spends what is left (formScale: its damage from none left to all).
function formStart(D, F, O, m) {
  const k = m.formStart;
  if (k.refresh && F.form && F.inst > 0 && F.form.kind === k.kind) return rushRefresh(D, F, k);   // Sugar High over Sugar Rush: time back, no stacking
  if (F.form && F.inst > 0 && F.form !== k) formEnd(D, F, false, true);     // (an `over` install replaces the one running: Requiem over the Infinite Void)
  F.inst = F.instMax = fr(k.dur); F.instKind = 'form'; F.form = k;
  if (k.kind === 'req') reqStart(D, F, k);
  if (k.spd) { F.mvk0 = F.mvk0 || { ...F.mvk }; for (const n of ['walk', 'back', 'runV', 'dashV', 'jumpX', 'airV']) if (F.mvk0[n] != null || n === 'airV') F.mvk[n] = (F.mvk0[n] ?? 8.5) * k.spd; }
  if (k.spdBy) { F.mvk0 = F.mvk0 || { ...F.mvk }; for (const n in k.spdBy) F.mvk[n] = (F.mvk0[n] ?? (n === 'airV' ? 8.5 : 0)) * k.spdBy[n]; }   // each its own (Sugar Rush)
  if (k.kind === 'rush') rushStart(D, F, k, m);
  if (k.kind === 'tide') tideStart(D, F, k);                            // Spring Tide (Palimpsest)
  partsShow(F.u.rig, k.parts, true);                                    // wings, talons of light
  if (k.reset) dashReset(D, F, 'Install');
  if (k.emp) empOn(D, F, 'install');                                    // Unbreakable Will: Overcharged at once
  for (const n of k.restore || []) F.cd[n] = 0;                           // ... and the cooldowns it names ready
  floater(F.u, k.name || m.name, 'state big burstf', 0.4); sfx.art();
  if (fxLevel() > 0) { const c = k.col || 0x3cffa0; fx.burst(chest(F.u), [c, 0xffffff, 0x1a6a4a], 40, 4, 0.08, 0.7, 0); fx.ring(worldOf(F.u), c, 2.4, 0.5); }
  if (D.train) D.train.inst = { t: D.simT, kind: k.kind };
}
// look parts that only an install shows (Halcyon's wings and talons of light)
function partsShow(rig, names, on) { for (const n of names || []) if (rig.parts[n]) rig.parts[n].visible = on; }
function partsFold(F) { if (F.fold) { for (const R of rigsOf(F.u)) partsShow(R, F.fold, false); F.fold = null; } }
const rigsOf = u => (u.forms ? u.forms.map(f => f.rig) : [u.rig]);          // (a two-bodied fighter: both bodies)
function formTick(D, F, dts) {
  if (F.form.kind === 'req') return reqTick(D, F, dts);
  F.inst -= dts;
  if (F.form.kind === 'rush') F.rushAge = (F.rushAge || 0) + dts;
  if (fxLevel() > 0 && F.u.alive && rnd() < dts * 14) {
    const w = worldOf(F.u), c = F.form.col || 0x3cffa0;
    fx.spawn(V3().set(w.x + (rnd() - 0.5) * 0.9, 0.3 + rnd() * 1.8, w.z + (rnd() - 0.5) * 0.6), { col: rnd() < 0.7 ? c : 0xffffff, size: 0.05, life: 0.5, g: -1 });
  }
  if (F.inst <= 0) formEnd(D, F);
}
function formEnd(D, F, spent, quiet) {
  const k = F.form; F.inst = 0; F.instKind = null; F.form = null;
  if (k && k.kind === 'req') reqEnd(D, F, k, spent);
  if (k && spent) F.fold = k.parts; else if (k) for (const R of rigsOf(F.u)) partsShow(R, k.parts, false);   // spent by its finisher: they fold when it ends
  if (F.mvk0) { Object.assign(F.mvk, F.mvk0); F.mvk0 = null; }
  if (k && !spent && !quiet) floater(F.u, k.endWord || 'Install over', 'miss', 0.2);
  if (k && k.ohMax && F.u.d.oh) F.u.shield = Math.min(F.u.shield, ohCap(F));   // the raised cap goes with it
  if (k && k.kind === 'tide') tideEnd(D, F, k);
  if (k && k.kind === 'rush') { F.xc = 0; F.xcAt = battle && battle.duel ? battle.duel.simT : 0; F.rushMvKey = null; }   // Sugar Rush over: the gauge is empty
  if (D.train) D.train.instEnd = { t: D.simT, kind: k && k.kind, spent: !!spent };
}

/* ------------------------------------------- the cyber bruiser (IRON_DOMINION) -- */
// Overhealth (character data oh: { max, delay, decay, combo }: shares of max health, frames, a share a second; move
// data ohGain: a share of max health). A qualifying move that hits adds temporary health (u.shield, spent before
// health: dealt) once per activation (not on a block or a whiff); each further award in the same combo is worth
// oh.combo of the one before. After oh.delay frames with no qualifying hit it wears away at oh.decay of max health
// a second. An install (form ohMax, ohDecayK) raises the cap and slows the wear; its end takes back what's over.
const ohCap = F => { const o = F.u.d.oh; return o ? Math.round(F.u.max * ((F.form && F.inst > 0 && F.form.ohMax) || o.max)) : 0; };
function ohGain(D, F, m, share, c) {
  const o = F.u.d.oh; if (!o || !(share > 0) || !F.u.alive) return 0;
  if (c) { const n = c.ohN = (c.ohN || 0) + 1; share *= (o.combo ?? 0.75) ** (n - 1); }
  const add = Math.max(0, Math.min(ohCap(F) - F.u.shield, Math.round(F.u.max * share)));
  F.ohT = fr(o.delay ?? 180);
  if (add > 0) {
    F.u.shield += add; floater(F.u, '+' + add, 'shield oh', 0.25);
    if (fxLevel() > 0) { fx.ring(chest(F.u), 0x7af0ff, 1.1, 0.3); fx.burst(chest(F.u), [0x7af0ff, 0xe0ffff], 10, 1.6, 0.05, 0.35, -1); }
  }
  if (D.train) D.train.oh = { t: D.simT, id: m && m.id, add, now: F.u.shield, n: c ? c.ohN : 0 };
  return add;
}
function ohTick(F, dts) {
  const o = F.u.d.oh, u = F.u; if (!o || u.shield <= 0) return;
  u.shield = Math.min(u.shield, ohCap(F));
  if (F.ohT > 0) { F.ohT -= dts; return; }
  const k = (F.form && F.inst > 0 && F.form.ohDecayK) || 1;
  u.shield = Math.max(0, u.shield - u.max * (o.decay ?? 0.02) * k * dts);
}
// The Gauntlet gauge (character data gauge: { name, max, restore: [cooldown keys], word }): absorbs fill it; full, he
// is Overcharged (F.emp) until he commits a move that spends it (data empower: the id it becomes; that move's
// empUse). Full also restores the cooldowns `restore` names
function gaugeAdd(D, F, n) {
  const G = F.u.d.gauge; if (!G || F.emp || !(n > 0)) return;
  F.gauge = Math.min(G.max || 100, (F.gauge || 0) + n);
  if (F.gauge >= (G.max || 100) - 1e-9) empOn(D, F, 'gauge');
}
function empOn(D, F, why) {
  const G = F.u.d.gauge; if (!G) return;
  const was = F.emp; F.emp = true; F.gauge = G.max || 100;
  for (const k of G.restore || []) F.cd[k] = 0;
  if (!was) {
    floater(F.u, G.word || 'Empowered', 'state big burstf', 0.3); sfx.art(); sfx.magic();
    if (fxLevel() > 0) { const h = palmOf(F.u, 'R') || chest(F.u); fx.burst(h, [0x58c8ff, 0xe0f6ff, 0xffffff], 26, 3.2, 0.06, 0.45, 0); fx.ring(h, 0x58c8ff, 1.4, 0.35); }
  }
  if (D.train) D.train.emp = { t: D.simT, on: true, why };
}
function empUse(D, F, m) {
  F.emp = false; F.gauge = 0;
  if (D.train) D.train.emp = { t: D.simT, on: false, by: m.id };
}
// cooldowns that run from the moment a move commits (data coolAt: 'commit'): its active frame, its leap, or (a part,
// hold.cancel's cool) a cancelled charge. Set once a use
function coolSet(F, m, share = 1) {
  if (!m.cool || m.cdSet) return; m.cdSet = true;
  const k = m.coolKey || m.id; F.cd[k] = fr(m.cool) * share; (F.cdMax = F.cdMax || {})[k] = fr(m.cool);
}
// a press of button b made after the move began, still waiting: taken (it never becomes a Shield or anything else)
function takePress(F, m, b) {
  const t0 = m.ev ? m.ev.t : -1;
  const i = F.pend.findIndex(p => p.kind === 'cmd' && p.e && p.e.b === b && !p.e.up && p.t > t0 + 1e-9);
  return i < 0 ? null : F.pend.splice(i, 1)[0];
}
// a charge cancelled (data hold.cancel: { btn, rc, cool }; Rocket Punch's D): he stops and returns to his stance, no
// hitbox, a part of the cooldown; the gauge is untouched (it is only spent when the punch commits)
function holdCancelDo(D, F, m) {
  const hc = m.hold.cancel;
  m.phase = 'rc'; m.t = m.st + m.ac; m.rc = fr(hc.rc ?? 12); m.melee = false; m.held = 0; m.dropped = true;
  coolSet(F, m, hc.cool ?? 0.5);
  F.u.poser.set(F.u.stance, 0.1); floater(F.u, 'Cancel', 'miss', 0.2); sfx.whoosh();
  if (D.train) D.train.hcancel = { t: D.simT, id: m.id, cd: F.cd[m.coolKey || m.id] };
}
// a leap cancelled in the air (data airCancel: { btn, keep, keepY }; Seismic Slam's D): the descent is called off, part
// of the momentum stays, and he is in the air with a double jump, an air dash and his air normals
function airCancelDo(D, F, O, m) {
  const k = m.airCancel, cap = F.mvk.vxMax || 12;
  coolSet(F, m);
  F.vx = clamp(F.vx * (k.keep ?? 0.5), -cap, cap); F.vy = Math.max(-4, F.vy * (k.keepY ?? 0.5));
  F.mv = null; resetString(F); resetAir(F); F.airFrom = 'acancel';     // (airAfter: the air specials a Slam cancel allows)
  F.jumps = Math.min(Math.max(F.jumps, 0), F.mvk.jumps - 1); if (m.gnd) F.adash = F.mvk.airdash;
  setMode(F, 'air'); floater(F.u, 'Slam cancel', 'state', 0.15); sfx.whoosh();
  if (fxLevel() > 0) fx.ring(chest(F.u), 0xff9a3a, 0.9, 0.25);
  if (D.train) D.train.acancel = { t: D.simT, id: m.id, vx: F.vx, vy: F.vy };
}
// a jump out of a travelling punch (data travelJc: { win: [from, to], keep }; Rocket Jump): once a use, part of its
// speed carried (capped by move.vxMax), the punch's hitbox gone, its cooldown still running
function rocketJump(D, F, O, m) {
  const k = m.travelJc, vx = m.gliding ? F.vx : m.gv ?? F.vx, cap = F.mvk.vxMax || 12;
  m.rj = true; coolSet(F, m);
  jumpCancel(F, O); F.airFrom = 'rj';                                    // (airAfter: its designated aerial super)
  F.vx = clamp(vx * (k.keep ?? 0.75), -cap, cap);
  floater(F.u, 'Rocket jump', 'state st-launch', 0.15);
  if (fxLevel() > 0) { fx.burst(V3().set(F.x, 0.2, DUEL_Z), [0xff9a3a, 0xffd08a, 0xffffff], 12, 2.2, 0.06, 0.3); fx.dust(V3().set(F.x, 0, DUEL_Z), 10); }
  if (D.train) D.train.rjump = { t: D.simT, id: m.id, vx: F.vx };
}
// A leap's landing wave (data wave: the id of its ground hit; Seismic Slam): if the descent didn't connect, the wave
// is the landing (one activation: the same use, Overhealth once); if it did, the wave is only seen
function slamWave(D, F, O, m) {
  const w = F.C.moves[m.wave];
  const at = V3().set(F.x, 0.05, DUEL_Z), r = (w && w.reach) || 1.4, wc = m.waveCols || [0xff9a3a, 0xffd08a];
  if (fxLevel() > 0) { fx.ring(at, wc[0], r * 2, 0.4); fx.ring(at, wc[1], r * 1.2, 0.3); fx.dust(V3().set(F.x, 0, DUEL_Z), 22, 0x7a6a58); for (const s of [-1, 1]) fx.rise(V3().set(F.x + s * r * 0.6, 0, DUEL_Z), [wc[0], wc[1], 0x5a4a3a], 8, 3, 0.25); }
  sfx.boom(); shake(r < 1.25 ? 0.12 : 0.22);
  if (!w || m.hit || m.blk) return false;
  F.vx = 0;
  begin(F, { ...w, uid: m.uid, ev: null, armorW: null, onHit: w.onHit, src: m, rb: false });
  return true;
}
// An absorb stance (data type 'absorb', absorb: { cut, perfect, perfK, gain: { light, medium, heavy, special, ex, super },
// more (a multi-hit's later hits: that share), rcOk, rcPerfect }; Power Block): held (holdAc), from the front it takes
// strikes and shots on the gauntlet: damage × (1 - cut), no hitstun, the attacker's move counts as blocked; each fills
// the gauge by the attack's class; its first `perfect` active frames are a Perfect absorb. Throws, command grabs,
// unblockables, ground waves and anything from behind get through
function absorbable(am, m, F, O) {
  if (m.kind === 'throw' || m.type === 'grab' || m.unblock || m.type === 'quake' || m.burst) return false;
  return ((m.ox ?? F.x) - O.x) * O.dir > -0.15;                                        // from the front only
}
function absorbClass(m) {
  if (m.kind === 'super') return 'super';
  if (m.kind === 'ex') return 'ex';
  if (m.special || m.kind === 'assist' || m.kind === 'cover') return 'special';
  const s = STRENGTH[m.btn] || 2;
  return s <= 1 ? 'light' : s === 2 ? 'medium' : 'heavy';
}
// an absorb's colour: the fighter's own (Crucible orange, blue when Tempered; Exodus violet)
const absCol = F => F.u.d.altForm && F.u.d.altForm.gauge ? EXO_COL : F.emp ? 0x58c8ff : 0xff9a3a;
function absorbHit(D, C, A, m, from) {
  const am = C.mv, k = am.absorb, at = chest(C.u); at.x += C.dir * 0.45;
  const pf = !!k.perfect && am.t - am.st < fr(k.perfect) - EPS;
  const key = m.uid || m.id; am.abs = am.abs || new Map();
  const n = am.abs.get(key) || 0; am.abs.set(key, n + 1);
  const cls = absorbClass(m), G = (k.gain || {})[cls] ?? 25;
  let g = G * (n ? k.more ?? 0.25 : 1) * (pf ? k.perfK ?? 1.5 : 1) * ((C.form && C.inst > 0 && C.form.absorbK) || 1);
  g = Math.min(g, Math.max(0, G * 1.5 - (am.absG ? am.absG.get(key) || 0 : 0)));   // one hitbox can't fill it without end
  (am.absG = am.absG || new Map()).set(key, ((am.absG.get(key)) || 0) + g);
  C.hitT = D.simT;
  if (m.v2) damage(from, C.u, (m.dmg || 0) * (1 - (k.cut ?? 0.7)), null, 'ptsChip'); else damage(from, C.u, (m.dmg || 0) * (1 - (k.cut ?? 0.7)), null, 'chip');
  gaugeAdd(D, C, g);
  am.absorbed = true; am.n = (am.n || 0) + 1; if (pf) am.perfect = true;
  if (k.rcOk != null) am.rc = Math.min(am.rc, fr(pf && k.rcPerfect != null ? k.rcPerfect : k.rcOk));
  stopFor(m, C, fr(Math.max(6, (m.hitstopF || 10) - 2)));
  floater(C.u, pf ? 'Perfect absorb' : 'Absorb', pf ? 'state st-launch' : 'shield', 0.2); sfx.clank();
  if (pf) sfx.art();
  if (fxLevel() > 0) { const col = absCol(C); fx.burst(at, [col, 0xffffff, C.u.d.altForm ? EXO_PALE : 0x58c8ff], pf ? 26 : 14, pf ? 3.6 : 2.6, 0.06, 0.3); fx.ring(at, col, pf ? 1.8 : 1.1, 0.25); }
  if (!m.type || m.type === 'hit') { if (!airborne(A)) A.vx = (Math.sign(A.x - C.x) || -C.dir) * 2.6; }   // a strike is held off
  if (D.train) D.train.absorb = { t: D.simT, cls, gain: g, perfect: pf, gauge: C.gauge || 0, emp: !!C.emp, n: am.n };
  return 'absorbed';
}
// a wall stagger (data onHit.wst: frames; Overcharged Rocket Punch): the wall hit this sets up leaves them reeling
// against it, open, once a combo (the next wall hit in it is an ordinary one); the combo's scaling grows
function wallStagger(D, F, O, c) {
  const n = c.wstNext; c.wstNext = 0; c.wst = true;
  F.reel = false; F.wsp = false; F.st = 'reel';
  // (on the floor a standing stagger against the wall: hitstun, so a hit in it starts its own like any other)
  if (F.y < 0.7) { F.y = 0; F.vy = 0; setMode(F, 'stun', n); F.vx = -Math.sign(F.x) * 0.5; }
  else { setMode(F, 'splat', n); F.vx = 0; F.vy = 0; }
  c.scale *= 0.85;
  const ws = Math.sign(F.x) || 1; D.wallG[ws] = Math.min(100, D.wallG[ws] + 24);
  blow(O.u, F.u, 0.2, c, 'wall', { noArc: true });
  floater(F.u, 'Wall stagger!', 'state st-reel', 0.5); sfx.wall(); sfx.boom(); shake(0.35); hitstop = Math.max(hitstop, 0.14);
  if (fxLevel() > 0) { fx.burst(chest(F.u), [0x58c8ff, 0xe0f6ff, 0xffffff, 0xffd0a0], 30, 4.4, 0.08, 0.6); fx.ring(chest(F.u), 0x58c8ff, 2.2, 0.35); }
  if (D.train) D.train.wst = { t: D.simT, frames: Math.round(n * 60) };
}
// An aimed landing ultimate (data type 'meteor', meteor: { up, aim, speed, lock: { A, B, C }, fall, h, yMax, zones: [{ r,
// dmg, lv, oh, onHit }, ...] (inner first), restore: [cooldown keys], rc }; Meteor Strike, spec section 25). He goes up off
// the top of the stage (out of reach: F.inv) and a ring marks where he'll land. For up to `aim` frames left and right
// move it; A, B or C confirm (each its own lock: the warning before he drops), E sends it back to where he left; time
// up, it confirms by itself. Locked, it can't move; he falls on it. The rival is hit by the strongest zone they stand in
// (one activation, one hit: guardable, not in the air above yMax). Landing gives back every cooldown named, all the
// stocks and the Overcharge, once; a hit adds that zone's Overhealth. Then his landing recovery (rc)
const MET_COL = { ring: 0xff9a3a, lock: 0x58c8ff, warn: 0xffffff };
function meteorRing(k) {
  const g = new THREE.Group();
  k.zones.forEach((z, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: MET_COL.ring, transparent: true, opacity: 0.55 - i * 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const r = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.02, z.r - (i ? 0.07 : 0.1)), z.r, 48), mat); r.rotation.x = -Math.PI / 2; g.add(r);
  });
  const fill = new THREE.Mesh(new THREE.CircleGeometry(k.zones[0].r, 32), new THREE.MeshBasicMaterial({ color: MET_COL.ring, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fill.rotation.x = -Math.PI / 2; g.add(fill);
  g.position.set(0, 0.04, DUEL_Z); scene.add(g);
  return g;
}
function meteorStart(D, F, O, m) {
  const k = m.meteor;
  F.met = { st: 'up', t: 0, x0: F.x, x: F.x, k, key: null, hide: false, ring: null, n: 0 };
  F.inv = 99; m.ac = 99; F.vx = 0; F.y = Math.max(F.y, 0.001);
  const at = V3().set(F.x, 0.05, DUEL_Z);
  if (fxLevel() > 0) { fx.ring(at, 0xff9a3a, 3.2, 0.5); fx.dust(V3().set(F.x, 0, DUEL_Z), 30, 0x7a6a58); fx.rise(at, [0xff9a3a, 0xffd08a, 0x58c8ff], 30, 7, 0.6); }
  sfx.boom(); sfx.whoosh(); shake(0.4);
  if (D.train) D.train.met = { t: D.simT, st: 'up' };
}
function meteorStep(D, F, O, m, dts) {
  const M = F.met; if (!M) { endMove(F); return; }
  const k = M.k; M.t += dts; F.vx = 0; F.inv = Math.max(F.inv, 0.1);
  if (M.st === 'up') {
    F.y += dts * 34;
    if (fxLevel() > 0 && rnd() < 0.8) fx.spawn(V3().set(F.x + (rnd() - 0.5) * 0.4, Math.max(0.2, F.y - 0.2), DUEL_Z), { v: V3().set(0, -3, 0), col: rnd() < 0.6 ? 0xff9a3a : 0xffd08a, size: 0.12, life: 0.4, g: 0, drag: 2 });
    if (M.t >= fr(k.up)) { M.st = 'aim'; M.t = 0; M.hide = true; F.u.g.visible = false; M.ring = meteorRing(k); if (D.train) D.train.met = { t: D.simT, st: 'aim' }; }
  } else if (M.st === 'aim') {
    let dx = 0;
    if (isHuman(F) && !F.dummy) dx = Math.sign(F.hold.x);
    else {
      // the CPU leads the rival a little and confirms once it's on them (or soon after it gives up)
      const want = clamp(O.x + O.vx * 0.3, -STAGE_X, STAGE_X), off = want - M.x, near = Math.abs(off) < 0.35;
      dx = near ? 0 : Math.sign(off);
      if (!M.key && ((near && M.t > (F.lv === CPU.hard ? 0.25 : 0.5)) || M.t > 1.6)) M.key = srnd() < 0.55 ? 'C' : srnd() < 0.6 ? 'A' : 'B';
    }
    M.x = clamp(M.x + dx * k.speed * dts, -STAGE_X, STAGE_X);
    if (M.key === 'E') { M.x = M.x0; M.key = null; floater(O.u, 'Ring back', 'miss', 0.2); sfx.ui(); }
    if (M.key || M.t >= fr(k.aim) - EPS) {
      M.how = M.key || 'auto'; M.lockF = k.lock[M.key || 'C'] ?? 16; M.st = 'lock'; M.t = 0;
      floatAt(V3().set(M.x, 1.6, DUEL_Z), 'Locked', 'state st-reel'); sfx.ui(); sfx.wall();
      if (D.train) D.train.met = { t: D.simT, st: 'lock', how: M.how, x: M.x };
    }
  } else if (M.st === 'lock') {
    if (M.t >= fr(M.lockF) - EPS) {
      M.st = 'fall'; M.t = 0; M.hide = false; F.x = M.x; F.y = k.h; F.u.g.visible = true; F.u.g.position.set(F.x, F.y, DUEL_Z);
      F.dir = Math.sign(O.x - F.x) || F.dir; F.u.yawT = FACE(F.u); F.u.poser.set(P_(m.fallPose) || POSE.leap, 0.05, true);
      sfx.whoosh(); if (D.train) D.train.met = { t: D.simT, st: 'fall', x: M.x };
    }
  } else if (M.st === 'fall') {
    F.x = M.x; F.y = Math.max(0, k.h * (1 - M.t / fr(k.fall)));
    if (fxLevel() > 0) for (let i = 0; i < 3; i++) fx.spawn(V3().set(F.x + (rnd() - 0.5) * 0.6, F.y + 1 + rnd() * 1.5, DUEL_Z), { v: V3().set(0, 6, 0), col: [0xff9a3a, 0x58c8ff, 0xffd08a][i], size: 0.14, life: 0.3, g: 0, drag: 2 });
    if (F.y <= 0) meteorImpact(D, F, O, m);
  }
  if (M.ring) {
    const g = M.ring, lock = M.st !== 'aim', blink = lock && Math.floor(M.t * 16) % 2 === 0;
    g.position.x = M.x; g.rotation.y += dts * (lock ? 3 : 1);
    g.children.forEach((c, i) => c.material.color.setHex(blink ? MET_COL.warn : lock ? MET_COL.lock : MET_COL.ring));
    if (fxLevel() > 0 && rnd() < 0.5) fx.spawn(V3().set(M.x + (rnd() - 0.5) * 2 * k.zones[0].r, 0.1, DUEL_Z), { v: V3().set(0, 2.5, 0), col: lock ? 0x58c8ff : 0xff9a3a, size: 0.07, life: 0.4, g: 0 });
  }
}
function meteorClear(F) { const M = F.met; if (M && M.ring) scene.remove(M.ring); F.met = null; F.u.g.visible = true; }
function meteorImpact(D, F, O, m) {
  const M = F.met, k = M.k, x = M.x;
  F.y = 0; F.vy = 0; F.inv = 0; F.x = x;
  // the strongest zone they stand in (measured from their body's edge): that zone's hit and nothing else
  const d = Math.max(0, Math.abs(O.x - x) - ((O.hw || HW) - HW));
  const zi = O.y <= (k.yMax ?? 1.6) ? k.zones.findIndex(z => d <= z.r) : -1;
  let r = 'miss';
  if (zi >= 0) {
    const z = k.zones[zi], L = LEVELS[z.lv ?? 4];
    r = resolve(D, F, O, { ...m, dmg: z.dmg, lv: z.lv ?? 4, L, hitstunF: z.hitstun ?? L.ht + 10, hitstopF: z.hitstop ?? m.hitstopF, onHit: z.onHit, onCH: null, ox: x, hits: 1, tick: 0, zone: zi, ohGain: 0, wallDmg: z.wallDmg ?? m.wallDmg, push: z.push ?? m.push, chip: z.chip ?? m.chip });
    if (r === 'hit') { m.hit = true; ohGain(D, F, m, z.oh, D.combo[F.side]); } else if (r === 'blocked') m.blk = true;
    if (r === 'hit' && m.finWin && !O.u.alive) D.finisher = { side: F.side, id: m.id };   // won by it: its own victory (finShow)
  }
  for (const n of k.restore || []) F.cd[n] = 0;                          // once a use: every cooldown, the stocks, the Overcharge
  const R = F.u.d.resource; if (R) { F.res = R.max; F.resT = 0; F.resFlash = clock; }
  empOn(D, F, 'meteor');
  const at = V3().set(x, 0.05, DUEL_Z), R0 = k.zones[k.zones.length - 1].r;
  fx.ring(at, 0xff9a3a, R0 * 2.2, 0.6); fx.ring(at, 0x58c8ff, R0 * 1.5, 0.5); fx.ring(at, 0xffffff, k.zones[0].r * 2, 0.35);
  if (fxLevel() > 0) { fx.burst(V3().set(x, 0.6, DUEL_Z), [0xff9a3a, 0x58c8ff, 0xffd08a, 0xffffff, 0x6a5a48], 70, 7, 0.12, 0.9); fx.dust(V3().set(x, 0, DUEL_Z), 40, 0x7a6a58); for (const s of [-1, -0.5, 0.5, 1]) fx.rise(V3().set(x + s * R0, 0, DUEL_Z), [0xff9a3a, 0x58c8ff, 0x5a4a3a], 10, 5, 0.35); }
  sfx.boom(); sfx.wall(); shake(0.7); hitstop = Math.max(hitstop, fr(12));
  if (fxLevel() > 0.5) { document.body.classList.add('wbflash'); setTimeout(() => document.body.classList.remove('wbflash'), 380); }
  meteorClear(F);
  m.ac = Math.max(fr(1), m.t - m.st); m.phase = 'rc'; m.rc = fr(k.rc ?? 40); m.t = m.st + m.ac;
  F.pend.length = 0; F.dir = Math.sign(O.x - F.x) || F.dir; F.u.poser.set(P_(m.landPose) || POSE.crouch, 0.05, true);
  if (D.train) D.train.met = { t: D.simT, st: 'impact', zone: zi, r, x, how: M.how };
}
function jumpCancel(F, O) {
  // a move that allows it cancels into a jump after the rival (MBAACC jump cancel; also the rejump)
  const fwd = F.hold.x ? Math.sign(F.hold.x) : Math.sign(O.x - F.x) || F.dir;
  F.mv = null; resetString(F);
  if (airborne(F)) { if (F.jumps > 0) { airJump(F); F.vx = fwd * F.mvk.jumpX * 0.6; } else setMode(F, 'air'); return; }
  F.vy = F.mvk.jump * 1.06; F.vx = fwd * 1.8; F.y = 0.001;
  F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash; resetAir(F);
  setMode(F, 'air'); sfx.whoosh();
}
// the Dust's homing jump: up after a Dust hit sends you straight after them
function homingJump(F, O) {
  F.mv = null; resetString(F); resetAir(F);
  const t = 0.3;
  F.vy = Math.max(9, (O.y + 0.2 - F.y) / t + 0.5 * F.mvk.grav * t); F.vx = (O.x - F.dir * 0.6 - F.x) / t; F.y = Math.max(F.y, 0.001);
  F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash; F.homing = 0;
  setMode(F, 'air'); sfx.whoosh(); floater(F.u, 'Homing jump', 'state st-launch', 0.2); fx.ring(chest(F.u), 0xffe08a, 0.9, 0.3);
}
function vanish(F, dx) {
  fx.burst(chest(F.u), [0x2a2a3a, 0x5a4a8a, 0xd0c0ff], 14, 2, 0.1, 0.45, -1);
  F.x = clamp(F.x + dx, -STAGE_X, STAGE_X); F.u.g.position.x = F.x;
  fx.burst(V3().set(F.x, F.y + 1.1, DUEL_Z), [0x2a2a3a, 0x5a4a8a, 0xd0c0ff], 14, 2, 0.1, 0.45, -1);
  sfx.magic();
}
function dashStart(F, dx, focus) {
  const rel = dx * F.dir, mv = F.mvk, sk = slowK(F);                       // (a movement slow: slower dashes)
  if (F.aim && F.aim.st === 'prec' && !focus && !airborne(F)) return false;      // precision tracking: no ground dash
  if (focus) { F.vx = dx * 9; F.dashFocus = true; setMode(F, 'dash', 0.18); sfx.whoosh(); fx.dust(V3().set(F.x, 0, DUEL_Z), 6); return true; }
  if (airborne(F)) {
    if (F.adash <= 0 || (rel < 0 && !mv.airBack)) return false;
    F.adash--; F.vx = dx * (mv.airV || 8.5) * sk; F.vy = 0; setMode(F, 'adash', 0.22); sfx.whoosh(); fx.ring(chest(F.u), 0xe8f0ff, 0.6, 0.25);
    return true;
  }
  if (rel > 0) {
    if (mv.dash === 'step') { F.vx = F.dir * (mv.dashV || 13) * sk; setMode(F, 'dash', 0.2); sfx.whoosh(); fx.dust(V3().set(F.x, 0, DUEL_Z), 6); return true; }
    if (mv.dash === 'run') { F.vx = F.dir * (mv.runV || 6) * sk; setMode(F, 'dash'); sfx.whoosh(); return true; }
    if (mv.dash === 'blink') { vanish(F, F.dir * 2.4); F.inv = 0.26; F.vx = 0; setMode(F, 'bdash', 0.22); return true; }
    return false;
  }
  const bd = mv.backdash;
  if (mv.bd) {
    // a character's own backdash: a heavy one slides back on the ground, invulnerable for its first frames
    F.vx = -F.dir * mv.bd.vx * sk; F.vy = mv.bd.vy || 0; if (F.vy > 0) F.y = 0.001; F.inv = fr(mv.bd.inv || 0);
    setMode(F, 'bdash', fr(mv.bd.dur)); sfx.whoosh(); if (mv.heavy) { sfx.step(); fx.dust(V3().set(F.x, 0, DUEL_Z), 8); }
    return true;
  }
  if (bd === 'hop') { F.vx = -F.dir * 5.6 * (mv.bdK || 1) * sk; F.vy = 3.2; F.y = 0.001; F.inv = 0.12; setMode(F, 'bdash', 0.26); sfx.whoosh(); return true; }
  if (bd === 'flip') { F.vx = -F.dir * 6.8 * (mv.bdK || 1) * sk; F.vy = 6.4; F.y = 0.001; F.inv = 0.2; setMode(F, 'bdash', 0.34); sfx.whoosh(); return true; }
  if (bd === 'blink') { vanish(F, -F.dir * 2.6); F.inv = 0.28; F.vx = 0; setMode(F, 'bdash', 0.22); return true; }
  return false;
}
function resetString(F) { F.str.clear(); }
function resetAir(F) { F.astr.clear(); }

/* ------------------------------------- the dual-form stance fighter (VIOLET_SOVEREIGN) -- */
// Exodus (docs/characters/exodus.md). One fighter, two bodies (character data altForm: { look, stance, size, move,
// stretchLook, guardPose, gauge, armor, hideParts }): the Cantor form is his own look, d.move and d.size; the Colossus
// form is a second rig built beside the first when the unit is made. Health, Tension, Burst, the combo, his position and
// speed, the stocks, the cooldowns and what he has placed on the stage are the fighter's, whichever body shows; the move
// table, the movement, the body's size and the look are the form's. A move with altForm: true is the Colossus's, one with
// anyForm: true is both forms', any other is the Cantor's (the universal Shield is both). The Colossus gauge (F.cg,
// altForm.gauge) fills in Cantor and drains in Colossus; 22E changes form (move type 'xform'); entering the Colossus grants
// temporary armor (u.shield: spent before health, gone when the form ends).
const EXO_COL = 0xb27aff, EXO_DARK = 0x2a1446, EXO_PALE = 0xe8d4ff;
function altBuild(u) {
  const A = u.d.altForm, r = buildFighter(A.look);
  r.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  r.mat.emissive = new THREE.Color(0, 0, 0);
  partsShow(r, A.hideParts, false);
  const mv0 = u.d.move || {};
  u.forms = [
    { rig: u.rig, poser: u.poser, stance: u.stance, mv: mv0, stl: u.d.stretchLook, guard: u.d.guardPose },
    { rig: r, poser: new Poser(r), stance: STANCE[A.stance] || u.stance, mv: { ...mv0, ...(A.move || {}) }, stl: A.stretchLook || u.d.stretchLook, guard: A.guardPose || u.d.guardPose, poses: A.poses || null },
  ];
  u.formI = 0; u.mvd = mv0;
}
// the body shown: its rig, poser and stance, the gait's movement and the reach's look swap together. The new body takes up
// the old one's pose where they share joints, so nothing pops; a reach still out is drawn back on the body it was on
function altRig(u, i) {
  if (!u.forms || u.formI === i) return;
  const a = u.forms[u.formI], b = u.forms[i];
  if (u.stretch || u.stretchOn) { u.stretch = null; applyStretch(u); }
  a.fill = u.fill; a.heads = u.heads; u.fill = b.fill || null; u.heads = b.heads || null;
  u.body.remove(a.rig.root); u.body.add(b.rig.root);
  for (const n of b.poser.names) { const c = a.poser.cur[n]; if (c) b.poser.cur[n] = c.slice(); }
  b.poser.cur.drop = a.poser.cur.drop; b.poser.cur.fwd = a.poser.cur.fwd; b.poser.t = 1;
  b.rig.mat.color.copy(a.rig.mat.color); b.rig.mat.emissive.copy(a.rig.mat.emissive);
  u.rig = b.rig; u.poser = b.poser; u.stance = b.stance; u.mvd = b.mv; u.formI = i;
  u.gk = null; u.gAdd = null; u.gw = 0;                                    // (the gait measures the new legs)
}
// change form (why: 'manual', 'tc' a transformation cancel, 'empty' the gauge ran out, 'super', 'req', 'fin', 'round')
function altSet(D, F, on, why) {
  const u = F.u, A = u.d.altForm; if (!A || !!F.alt === !!on) return;
  F.alt = !!on;
  altRig(u, on ? 1 : 0);
  if (F.form && F.inst > 0 && F.form.parts) { partsShow(u.forms[on ? 0 : 1].rig, F.form.parts, false); partsShow(u.rig, F.form.parts, true); }   // (an install's parts go with them: Spring Tide's wings and crown)
  const sz = (on ? A.size : u.d.size) || {};
  F.mvk = { ...MOVE_DEF, ...(u.d.move || {}), ...(on ? A.move || {} : {}) }; F.mvk0 = null;
  F.hh = sz.h || 1; F.hw = HW * (sz.w || 1);                               // (separate() pushes the bodies apart, a little, never past each other)
  F.jumps = Math.min(F.jumps, F.mvk.jumps - 1); F.adash = Math.min(F.adash, F.mvk.airdash || 0);
  const G = A.gauge;
  if (on && !G) { if (F.form && F.inst > 0 && F.form.endOnAlt) formEnd(D, F); }
  else if (!G) F.domT = 0;                                                  // (a form with no gauge: no armour, no lockout: Palimpsest)
  else if (on) {
    // the armor: a full grant once he is eligible again, otherwise only what a voluntary change back left (never refilled)
    const full = Math.round(u.max * (A.armor ?? 0.12));
    u.shield = F.armorOk ? full : Math.min(full, F.armBank || 0);
    if (D.train) D.train.armG = { t: D.simT, full: F.armorOk, got: u.shield };
    F.armorOk = false; F.cantorT = 0; F.cgNew = 0; F.armBank = 0; F.cgOut = false;
    if (F.form && F.inst > 0 && F.form.endOnAlt) formEnd(D, F);            // the Infinite Void ends when the Colossus starts
  } else {
    F.armBank = why === 'manual' || why === 'tc' ? u.shield : 0;          // (what's left of it, for an immediate change back)
    u.shield = 0; F.cgOut = false; F.domT = 0;
    if (why !== 'round') F.cgLock = fr(G.lock ?? 60);
  }
  if (why !== 'round' && !G) psShift(D, F, on, why);                     // the living archive: the body pours into the other
  else if (why !== 'round') {
    const c = chest(u);
    if (fxLevel() > 0) {
      fx.burst(c, on ? [EXO_COL, EXO_DARK, EXO_PALE, 0x000000] : [EXO_COL, EXO_PALE], on ? 48 : 24, on ? 4.6 : 2.6, 0.08, on ? 0.7 : 0.45, 0);
      fx.ring(worldOf(u), EXO_COL, on ? 2.6 : 1.6, on ? 0.5 : 0.35); if (on) fx.rise(worldOf(u), [EXO_COL, EXO_DARK], 24, 3.4, 0.9);
    }
    if (on) { sfx.boom(); sfx.art(); shake(0.2); } else { sfx.whoosh(); sfx.magic(); }
    floater(u, on ? A.name || 'Colossus' : u.d.formName || 'Cantor', on ? 'state big burstf' : 'state', 0.3);
  }
  if (D.train) D.train.form = { t: D.simT, on: F.alt, why, armor: u.shield, cg: F.cg };
}
// the gauge: passive gain in Cantor (and the armor's recovery cycle), the drain in Colossus. The drain waits through a
// cinematic, Requiem and a scene; at zero the Colossus ends as soon as he is free (never in the middle of a move, a hit
// reaction or a scene): no new Colossus special starts meanwhile
function cgTick(D, F, O, dts) {
  const G = F.u.d.altForm.gauge, req = F.form && F.inst > 0 && F.form.kind === 'req';
  if (F.cgLock > 0) F.cgLock = Math.max(0, F.cgLock - dts);
  if (!F.alt) {
    F.cantorT += dts; if (!F.armorOk && F.cantorT >= fr(G.armorAfter ?? 300) - EPS) F.armorOk = true;
    if (!D.cine && !HURT.includes(F.mode) && F.u.alive) cgGain(D, F, (G.passive ?? 3) * dts, 'passive');
    return;
  }
  const hold = D.cine || req || (F.mv && F.mv.sc) || F.mode === 'thrown';
  if (!hold && F.cg > 0) F.cg = Math.max(0, F.cg - (G.drain ?? 10) * dts * (F.domT > 0 ? G.domK ?? 0.5 : 1));
  if (F.domT > 0) F.domT = Math.max(0, F.domT - dts);
  if ((F.cg <= 0 || F.reqOut) && !req) { F.cgOut = true; if (cgFree(F)) cgRevert(D, F); }
}
const cgFree = F => ['idle', 'walk', 'crouch', 'dash', 'air', 'fall'].includes(F.mode) || (F.mode === 'guard' && F.bs <= 0);
function cgRevert(D, F) {
  const G = F.u.d.altForm.gauge, fin = F.reqOut; F.reqOut = false;
  altSet(D, F, false, fin ? 'fin' : 'empty');
  if (!fin) floater(F.u, 'Form spent', 'miss', 0.05);
  if (!airborne(F)) { F.vx = 0; F.mv = { kind: 'land', phase: 'rc', t: 0, st: 0, ac: 0, rc: fr(G.outRc ?? 20), hit: false, blk: false }; setMode(F, 'atk'); F.u.poser.set(POSE.crouch, 0.08); }
}
// gauge earned (in Cantor only): hits by class once a use, the barrier, a Shield, the Mandala's first catch, the passive
// trickle. An install can speed it (form cgRate). New gauge counts toward the next full armor grant
function cgGain(D, F, n, why) {
  const A = F.u.d.altForm, G = A && A.gauge; if (!G || F.alt || !(n > 0)) return 0;
  const k = F.form && F.inst > 0 && F.form.cgRate ? F.form.cgRate : 1, mx = G.max ?? 100, min = G.min ?? 40;
  const before = F.cg; F.cg = Math.min(mx, F.cg + n * k);
  const add = F.cg - before; F.cgNew = (F.cgNew || 0) + add;
  if (!F.armorOk && F.cgNew >= (G.armorGain ?? 30) - 1e-9) F.armorOk = true;
  if (before < min - 1e-9 && F.cg >= min - 1e-9) { F.cgFlash = clock; if (fxLevel() > 0) fx.ring(chest(F.u), EXO_COL, 1.0, 0.3); }
  if (D.train && why !== 'passive') D.train.cg = { t: D.simT, why, add, now: F.cg };
  return add;
}
// a hit's gauge (once a use, landHitV2): move data cg, else by class (light 2, medium 4, heavy 6, special 5)
function cgHit(D, F, m) {
  const G = F.u.d.altForm.gauge, by = G.hit || {};
  const n = m.cg ?? (m.kind === 'super' ? 0 : m.special || m.type === 'grab' ? by.special ?? 5 : m.kind === 'throw' ? by.medium ?? 4
    : (STRENGTH[m.btn] || 1) <= 1 ? by.light ?? 2 : m.btn === 'B' ? by.medium ?? 4 : by.heavy ?? 6);
  cgGain(D, F, n, m.id);
}
// 22E: why it can't change form now (ctx as canDo's). A cancel out of a move needs its tc ('hit': only on a hit; true: on
// contact) past its start-up, and one a combo
function xformWhy(D, F, O, m, ctx) {
  const A = F.u.d.altForm, G = A.gauge;
  if (ctx === 'guard' || ctx === 'pre') return 'Not now';
  if (!G) return psShiftWhy(D, F, O, m, ctx);                              // a form with no gauge (Palimpsest): Essence pays a cancel
  if (F.form && F.inst > 0 && F.form.kind === 'req') return 'Not in Requiem';   // Requiem holds the Colossus
  if (!F.alt) {
    if (F.cgLock > 0) return 'Not ready';
    if (F.cg < (G.min ?? 40) - 1e-9) return 'Gauge ' + (G.min ?? 40);
  }
  if (ctx === 'cancel') {
    const cur = F.mv;
    if (!cur || !cur.v2 || !cur.tc || cur.phase === 'st' || cur.kind === 'land') return '#wait';
    if (cur.tc === 'hit' ? !cur.hit : !(cur.hit || cur.blk)) return '#wait';
    const c = liveCombo(D, F, O); if (c && (c.tcN || 0) >= (G.tcMax ?? 1)) return 'Combo limit';
  }
  return null;
}
// a change of form begins: its frames (data back: the change back's, tcF: a cancel's), and a cancel holds a rival in hitstun
// where they are until the new body is out (spec 27: "can preserve designated opponent hitstun")
function xformBegin(D, F, O, x, ctx) {
  x.toAlt = !F.alt;
  const fd = ctx === 'cancel' ? x.tcF : x.toAlt ? null : x.back;
  if (fd) { x.st = fr(fd[0]); x.ac = fr(fd[1]); x.rc = fr(fd[2]); }
  if (!x.toAlt) { x.wind = x.windBack || x.wind; x.pose = x.poseBack || x.pose; }
  if (ctx !== 'cancel' && F.u.d.altForm.free && F.form && F.inst > 0 && F.form.xformK) { x.st *= F.form.xformK; x.rc *= F.form.xformK; }   // Spring Tide: quicker ordinary shifts
  if (ctx === 'cancel') {
    x.tcUse = true;
    const c = liveCombo(D, F, O); if (c) c.tcN = (c.tcN || 0) + 1;
    const T = F.u.d.altForm.tc; if (T && !(F.form && F.inst > 0 && F.form.tcFree)) { spendRes(F, T.cost || 0); x.tcPaid = T.cost || 0; }   // (Palimpsest: Essence)
    if (HURT.includes(O.mode)) O.frz = Math.max(O.frz || 0, x.st + x.ac);
    floater(F.u, 'Transform cancel', 'state st-launch', 0.15);
    if (D.train) D.train.tc = { t: D.simT, from: F.mv && F.mv.id, toAlt: x.toAlt, n: c ? c.tcN : 0, paid: x.tcPaid || 0 };
  }
}
function xformDo(D, F, O, m) {
  const G = F.u.d.altForm.gauge;
  if (m.toAlt) { if (F.alt) return; if (G) F.cg = Math.max(0, F.cg - (G.cost ?? 5)); altSet(D, F, true, m.tcUse ? 'tc' : 'manual'); }
  else altSet(D, F, false, m.tcUse ? 'tc' : 'manual');
  F.u.poser.set(P_(m.toAlt ? m.poseIn : m.poseOut) || F.u.stance, 0.1, true);
}
// Perpetual Dominion (data type 'dom', dom: { cantor, colossus: { add, domT } }): in Cantor the gauge fills and he
// transforms (the armor if he's eligible); in Colossus more gauge and a slower drain for a while, the Smite stronger
const domWhy = (D, F) => (F.domT > 0 || (F.form && F.inst > 0 && F.form.kind === 'req') ? 'Not now' : null);
function domDo(D, F, O, m, ctx) {
  const G = F.u.d.altForm.gauge, k = m.dom || {};
  if (!F.alt) { F.cg = G.max ?? 100; altSet(D, F, true, 'super'); }
  else { F.cg = Math.min(G.max ?? 100, F.cg + (k.add ?? 45)); F.domT = fr(k.domT ?? 300); floater(F.u, 'Dominion', 'state big burstf', 0.3); }
  if (fxLevel() > 0) { fx.burst(chest(F.u), [EXO_COL, EXO_PALE, 0xffffff], 40, 4, 0.08, 0.6, 0); fx.ring(worldOf(F.u), EXO_PALE, 3, 0.5); }
  F.u.poser.set(F.u.stance, 0.12);
  if (D.train) D.train.dom = { t: D.simT, alt: F.alt, cg: F.cg, domT: F.domT };
}
// a held volley (data stream: { gap: frames between shots, max: shots }; held with holdAc): it keeps firing while the
// button stays down, a stock a shot, until it's let go, the stocks run out or max shots. The same move: one volley
function streamStep(D, F, m) {
  const S = m.stream, n = Math.min(S.max, Math.floor((m.held + EPS) / fr(S.gap)));
  while ((m.sN || 0) < n) {
    if (!S.free && F.res < 1 - 1e-9) { m.holdLet = true; gateNote(D, F, 'No ' + ((F.u.d.resource || {}).name || 'stock').toLowerCase()); break; }
    if (!S.free) spendRes(F, 1);
    m.sN = (m.sN || 0) + 1; fireOne(D, F, m, (m.n || 1) + m.sN);
  }
  if ((m.sN || 0) >= S.max) m.holdLet = true;
  if (D.train) D.train.stream = { t: D.simT, id: m.id, n: m.sN || 0 };
}

/* ============================================================ the living archive (Palimpsest) --
   docs/characters/palimpsest.md, spec SHAPESHIFTER. The two forms are Exodus's altForm with no gauge (altForm.free: 22E
   costs nothing; altForm.tc: { cost, max }: a transform cancel costs that much Essence, `max` a combo). Essence is the
   resource (resource.gain: a hit's share by its class, once a use; resource.comboCap: at most that much from hits in one
   combo). Analysis (F.ana; character analysis: { max }) fills from the assimilation stances (move.assim) and the command
   grabs (move ess / ana / anaFull); full, it opens the rival's replication profile (each fighter's `replica`, built into
   moves rep_<key> / repx_<key> by palimpsest.js addReplicas; repOf names whose). The Meniscus Ward (type 'ward': F.ward)
   takes projectile hits. Recoverable health (character recov: u.rec, a pale band on the health bar) fades a while after
   the last hit; Reconstruction (type 'recon') gives it back. A move with instCost spends that much of the install.
   The Marginalia (psNote) are short margin notes that say what just happened (Settings: Margin notes) */
const PS = { vio: 0xb48aff, deep: 0x6a2ad0, ink: 0x2a0e52, turq: 0x2ad8c8, silver: 0xd8dce8, mag: 0xe03aa0, gold: 0xe8c878, white: 0xf6f2ff };
const MARG = {
  ana: 'reading them', proj: 'their light, in the margin now', strike: 'the shape of that blow, noted', greater: 'all of it, taken in',
  full: 'the tide is full', low: 'too little ink', ward: 'the ward broke', wardUp: 'a ward of still water', recon: 'mended',
  rep: 'rewritten: ', tide: 'the highest tide', ebb: 'the tide goes out', grab: 'held, and read', all: 'read to the last page',
};
function psNote(D, F, k, extra) {
  if (!F.u.d.analysis) return;
  const txt = '§ ' + (MARG[k] || k) + (extra || '');
  if (settings.marg !== false) F.marg = { txt, at: clock };
  if (D.train) { const L = D.train.marg = D.train.marg || []; L.push({ t: D.simT, k, txt }); if (L.length > 24) L.shift(); }
}
// particles drawn in to a point (an absorption: black and violet)
function fxIn(at, cols, n = 18, r = 1.1, life = 0.35) {
  if (fxLevel() <= 0) return;
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, b = (rnd() - 0.5) * 1.6, rr = r * (0.7 + rnd() * 0.5), d = V3().set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b) * 0.4);
    fx.spawn(at.clone().addScaledVector(d, rr), { v: d.clone().multiplyScalar(-rr / life), col: cols[i % cols.length], size: 0.05 + rnd() * 0.04, life, g: 0, drag: 0 });
  }
}

/* ---- the two forms: a free shift, a cancel paid in Essence -- */
// (a gauge-less altForm: xformWhy's branch) 22E from neutral is free; out of an eligible attack (tc) past its start-up it
// is a transform cancel: tc.cost Essence (none in Spring Tide), tc.max a combo (the install's tcMax). Never in hit- or
// blockstun (ctx), never into a super's flash
function psShiftWhy(D, F, O, m, ctx) {
  if (ctx !== 'cancel') return null;
  const cur = F.mv, T = F.u.d.altForm.tc || {};
  if (!cur || !cur.v2 || !cur.tc || cur.phase === 'st' || cur.kind === 'land') return '#wait';
  if (cur.tc === 'hit' ? !cur.hit : !(cur.hit || cur.blk)) return '#wait';
  const tide = F.form && F.inst > 0, c = liveCombo(D, F, O);
  if (c && (c.tcN || 0) >= ((tide && F.form.tcMax) || T.max || 2)) return 'Combo limit';
  if (!(tide && F.form.tcFree) && F.res < (T.cost || 0) - 1e-9) return lowWhy(F);
  return null;
}
const onceUsed = (D, F, O, m) => { const c = liveCombo(D, F, O); return !!(c && c.once && c.once.has(m.oncePerCombo === true ? m.id : m.oncePerCombo)); };
const lowWhy = F => { const R = F.u.d.resource || {}; return R.lowWhy || 'No ' + (R.name || 'gauge').toLowerCase(); };
// the body pours from one shape into the other: droplets out of the old shape, the core's ring, a splash
function psShift(D, F, on, why) {
  const u = F.u, A = u.d.altForm, c = chest(u);
  if (fxLevel() > 0) {
    fx.burst(c, [PS.vio, PS.ink, PS.turq, PS.silver], on ? 30 : 22, on ? 3.2 : 2.6, 0.07, 0.45, 4);
    fx.ring(worldOf(u), PS.vio, on ? 1.8 : 1.4, 0.3); fxIn(c, [PS.ink, PS.vio], 12, 0.9, 0.25);
  }
  sfx.whoosh(); sfx.magic();
  floater(u, on ? A.name : u.d.formName || 'Base', 'state', 0.3);
}

/* ---- Essence -- */
// Essence earned: a hit's share by its class (once a use: landHit's `first`); light 1, medium 2, heavy 4, a special 5, a
// throw 2, a Shield Counter 8 (spec 29); at most comboCap from hits in one combo (the spec's per-combo limit, [P] 30).
// What an assimilation or a command grab gives is its own (not capped). Spring Tide's gains are halved (form essK)
function essGain(D, F, n, why, c) {
  const R = F.u.d.resource; if (!R || !(n > 0)) return 0;
  if (F.form && F.inst > 0 && F.form.essK != null && why !== 'test') n *= F.form.essK;
  if (c && R.comboCap != null) { n = Math.min(n, Math.max(0, R.comboCap - (c.ess || 0))); c.ess = (c.ess || 0) + n; }
  const b = F.res; F.res = Math.min(R.max, F.res + n); const add = F.res - b;
  if (b < R.max - 1e-9 && F.res >= R.max - 1e-9) { F.resFlash = clock; psNote(D, F, 'full'); if (fxLevel() > 0) fx.ring(chest(F.u), PS.vio, 1.3, 0.35); }
  if (D.train && add > 0) D.train.ess = { t: D.simT, why, add, now: F.res };
  return add;
}
function essHit(D, F, O, m, c) {
  const G = F.u.d.resource.gain;
  if (m.kind === 'super' || m.ultimate || m.noEss || m.repOf || m.beast) return;     // (supers, copies and creatures earn nothing)
  if (m.ess != null) return;                                                          // (a command grab's own reward: grabReward)
  const n = m.id === 'shieldCounter' ? 8 : m.special || m.kind === 'ex' ? G.special : m.kind === 'throw' ? G.medium
    : (STRENGTH[m.btn] || 1) <= 1 ? G.light : m.btn === 'B' ? G.medium : G.heavy;
  essGain(D, F, n, m.id, c);
}

/* ---- Analysis and replication -- */
// Analysis: three segments (spec 21). Full, it opens the replication of this rival's technique for the rest of the round
function anaAdd(D, F, O, n, why) {
  const A = F.u.d.analysis; if (!A || !(n > 0)) return 0;
  const mx = A.max || 3, b = F.ana || 0; F.ana = Math.min(mx, b + n);
  if (F.ana <= b) return 0;
  F.anaFlash = clock;
  if (fxLevel() > 0) fx.ring(chest(F.u), PS.silver, 0.9, 0.25);
  if (F.ana >= mx) {
    const r = F.C.moves[repId(F, O)];
    psNote(D, F, 'rep', r ? r.name : '');
    floater(F.u, r ? r.name : 'Formula', 'state big burstf', 0.35); sfx.art();
    if (fxLevel() > 0) { fx.burst(chest(F.u), [PS.vio, PS.silver, PS.white, PS.gold], 32, 3.4, 0.07, 0.6, 0); fx.ring(chest(F.u), PS.gold, 1.9, 0.45); }
  } else if (b === 0) psNote(D, F, 'ana');
  if (D.train) D.train.ana = { t: D.simT, why, now: F.ana };
  return F.ana - b;
}
// the replicated technique against this rival: their own profile's, or the generic one (a fighter with no profile)
const repId = (F, O, ex) => { const k = ex ? 'repx_' : 'rep_'; return O && F.C.moves[k + O.u.key] ? k + O.u.key : k + 'any'; };
// 236E (and the EX): only this rival's copy, only with full Analysis; its Essence (none for the first in Spring Tide)
function repWhy(D, F, O, m) {
  if (m.id !== repId(F, O, !!m.repEx)) return '#skip';
  if ((F.ana || 0) < ((F.u.d.analysis || {}).max || 3)) return 'Not read yet';
  if (!(F.repFree > 0) && F.res < (m.repCost || 0) - 1e-9) return lowWhy(F);
  return null;
}
function repPay(D, F, m) {
  if (F.repFree > 0) { F.repFree--; floater(F.u, 'Free', 'state', 0.1); }
  else spendRes(F, m.repCost || 0);
  F.repLast = m.repOf;                                                      // (for the victory: a technique newly learned)
  if (D.train) D.train.rep = { t: D.simT, id: m.id, of: m.repOf, ess: F.res };
}

// a command grab that catches: its Essence and Analysis at once (Total Envelopment: 15 and one; Absolute Assimilation 30 and
// all of it: anaFull)
function grabReward(D, F, O, m) {
  if (m.ess) essGain(D, F, m.ess, m.id, null);
  if (m.anaFull) anaAdd(D, F, O, ((F.u.d.analysis || {}).max || 3) - (F.ana || 0), m.id);
  else if (m.ana) anaAdd(D, F, O, m.ana, m.id);
  psNote(D, F, m.anaFull ? 'all' : 'grab');
  fxIn(chest(O.u), [PS.ink, PS.vio, PS.silver], 16, 1.0, 0.3);
}
/* ---- the assimilation stances -- */
// move.assim: { proj: 'ordinary' | 'any', strike, lows, essence, essMax, ana, anaMax, multi, rcOk, ctrReach }. On its active
// frames an attack it can take is taken in. 'ordinary': a shot (not a creature, a beam, a field, a ground wave); 'any':
// every projectile and placed thing; strike: a close attack (lows only with `lows`). Never a throw, a command grab, a super,
// an ultimate, an unblockable, a Burst, an assist's. A projectile is gone (a creature with it, a field ends); a strike is
// answered with the stance's own hit (its dmg, lv, onHit) when the striker is in reach. Each gives Essence (up to essMax
// an activation) and Analysis (up to anaMax an activation, only the rival's own). Without `multi` the stance ends then:
// recovery rcOk
const RANGED = m => m.type === 'shot' || m.type === 'drop' || m.type === 'quake' || m.type === 'impact' || m.type === 'field' || !!m.beast;
const ordinaryShot = m => m.type === 'shot' && !m.beast && !m.beam && !m.ground;
function assimOk(am, m, F, O) {
  const K = am.assim;
  if (m.kind === 'throw' || m.type === 'grab' || m.unblock || m.burst || m.kind === 'super' || m.ultimate || m.art || m.noAssim) return false;
  if (m.kind === 'cover' || m.kind === 'assist') return false;
  if (RANGED(m)) return K.proj === 'any' || (K.proj === 'ordinary' && ordinaryShot(m));
  return !!K.strike && (!m.low || !!K.lows);
}
function assimHit(D, C, A, m) {
  const am = C.mv, K = am.assim, ranged = RANGED(m), key = m.uid || m.id, at = chest(C.u);
  am.took = am.took || new Set();
  if (!am.took.has(key)) {
    am.took.add(key);
    const e = Math.max(0, Math.min(K.essence || 0, (K.essMax ?? K.essence ?? 0) - (am.essGot || 0)));
    am.essGot = (am.essGot || 0) + essGain(D, C, e, 'assim', null);
    const na = Math.max(0, Math.min(K.ana || 0, (K.anaMax ?? K.ana ?? 0) - (am.anaGot || 0)));
    if (na > 0) am.anaGot = (am.anaGot || 0) + (anaAdd(D, C, A, na, am.id) || 0) + 1e-9;
    psNote(D, C, K.greater ? 'greater' : ranged ? 'proj' : 'strike');
  }
  am.absorbed = true; am.n = (am.n || 0) + 1; am.hit = true;
  C.hitT = D.simT;
  floater(C.u, 'Assimilated', 'state st-launch', 0.25); sfx.magic(); sfx.whoosh();
  fxIn(at, [PS.ink, PS.vio, 0x000000, PS.deep], ranged ? 20 : 26, 1.2, 0.3);
  if (fxLevel() > 0) { fx.ring(at, PS.vio, 1.4, 0.3); fx.ring(at, PS.silver, 0.7, 0.2); }
  if (D.train) D.train.assim = { t: D.simT, id: am.id, what: m.id, ranged, ess: C.res, ana: C.ana || 0, n: am.n };
  const counter = !ranged || (K.ctrReach != null && Math.abs(A.x - C.x) <= K.ctrReach);
  if (counter && am.dmg > 0 && K.strike) {
    // the answer: the stance's own hit, at once (a strike is stopped where it is: the striker in a moment's stun)
    am.phase = 'rc'; am.t = am.st + am.ac; if (K.rcOk != null) am.rc = fr(K.rcOk);
    if (!ranged) { A.mv = null; resetString(A); if (!airborne(A)) setMode(A, 'stun', 0.3); }
    C.dir = Math.sign(A.x - C.x) || C.dir;
    C.u.poser.set(P_(am.ctrPose || am.pose) || C.u.stance, 0.05, true);
    hitstop = Math.max(hitstop, 0.12);
    landHit(D, C, A, { ...am, uid: ++useN, phase: 'ac', ox: C.x, type: 'hit', assim: null }, C.u, false);
    return 'assimilated';
  }
  if (!K.multi) { am.phase = 'rc'; am.t = am.st + am.ac; if (K.rcOk != null) am.rc = fr(K.rcOk); }
  if (!ranged && !airborne(A)) A.vx = (Math.sign(A.x - C.x) || -C.dir) * 2.6;    // (a strike it took in, held off)
  return 'assimilated';
}
// what a taken-in projectile was: gone (callers: 'assimilated' and 'warded' end a shot, a beam, a creature, a field)
const eaten = r => r === 'assimilated' || r === 'warded';

/* ---- the Meniscus Ward -- */
// type 'ward', ward: { dur, n }: a skin of still water round them for dur frames; each ordinary projectile hit it meets is
// taken (n of them; then it breaks); chip damage through a block while it stands is halved. No strike armour, no throw
// protection, nothing against supers or ultimates, no Analysis. One at a time
function wardOn(D, F, m) {
  const k = m.ward; F.ward = { t: fr(k.dur), n: k.n || 1, max: k.n || 1, chip: k.chip ?? 0.5 };
  psNote(D, F, 'wardUp'); sfx.magic();
  if (fxLevel() > 0) { fx.ring(chest(F.u), PS.turq, 1.6, 0.35); fx.burst(chest(F.u), [PS.turq, PS.white, PS.vio], 16, 2, 0.05, 0.4, 0); }
  if (D.train) D.train.ward = { t: D.simT, n: F.ward.n, dur: F.ward.t };
}
const wardTakes = (O, m) => O.ward && O.ward.t > 0 && ordinaryShot(m) && m.kind !== 'super' && !m.ultimate && !m.art && !m.unblock;
function wardHit(D, C, A, m) {
  const W = C.ward; W.n--;
  const at = chest(C.u); at.x += (Math.sign((m.ox ?? A.x) - C.x) || C.dir) * 0.5;
  if (fxLevel() > 0) { fx.ring(at, PS.turq, 0.9, 0.22); fx.burst(at, [PS.turq, PS.white], 10, 2, 0.05, 0.3, 2); }
  sfx.block();
  if (W.n <= 0) { C.ward = null; floater(C.u, 'Ward broken', 'miss', 0.2); psNote(D, C, 'ward'); sfx.clank(); }
  else floater(C.u, 'Ward', 'shield', 0.2);
  if (D.train) D.train.wardHit = { t: D.simT, left: W.n, what: m.id };
  return 'warded';
}
function wardTick(D, F, dts) {
  const W = F.ward, u = F.u;
  if (W) { W.t -= dts; if (W.t <= 0 || !u.alive) { F.ward = null; if (u.alive) floater(u, 'Ward gone', 'miss', 0.1); } }
  // the look: a sphere of still water, a ring a layer left; it shivers as it ends
  let o = u.wardMesh;
  if (!o && F.ward) {
    o = u.wardMesh = new THREE.Group();
    const g = new THREE.SphereGeometry(1, 20, 14);
    o.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: PS.turq, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.018, 6, 40), new THREE.MeshBasicMaterial({ color: i ? PS.vio : PS.white, transparent: true, opacity: 0.55, toneMapped: false })); r.rotation.set(i * 1.1, i * 0.7, 0); o.add(r); }
    scene.add(o);
  }
  if (!o) return;
  o.visible = !!F.ward;
  if (!F.ward) return;
  const w = chest(u), h = F.hh || 1; o.position.copy(w); o.scale.set(0.75, 0.95 * h, 0.6);
  const end = F.ward.t < 0.5 ? 0.5 + 0.5 * Math.sin(clock * 40) : 1;
  o.children.forEach((c, i) => { if (i === 0) c.material.opacity = 0.12 * end; else { c.visible = i <= F.ward.n; c.rotation.y += 0.02 * i; c.material.opacity = 0.55 * end; } });
}

/* ---- recoverable health and Reconstruction -- */
// character recov: { share, delay, fade }: share of every point of damage taken stays recoverable (u.rec, never more than
// the health missing); delay frames after the last hit it starts to fade, fade HP a second (spec 30: "health that has
// already expired"). Reconstruction (type 'recon', recon: { max, n }) pays its Essence when it starts; through its active
// frames the recoverable part comes back (max HP an activation, never past what is recoverable); a hit ends it. n a round
function recAdd(t, left) {
  const R = t.d.recov; if (!R || !t.alive || !(left > 0)) return;
  t.rec = Math.min(t.max - t.hp, (t.rec || 0) + left * (R.share ?? 0.5)); t.recT = 0;
}
function recTick(D, F, dts) {
  const u = F.u, R = u.d.recov; if (!R || !(u.rec > 0)) return;
  u.recT = (u.recT || 0) + dts;
  if (u.recT >= fr(R.delay ?? 180) - EPS && !(F.mv && F.mv.type === 'recon' && F.mv.phase === 'ac')) u.rec = Math.max(0, u.rec - (R.fade ?? 15) * dts);
  u.rec = Math.min(u.rec, u.max - u.hp);
}
const reconWhy = (F, m) => (F.reconN || 0) >= ((m.recon && m.recon.n) || 2) ? 'Twice a round' : !(F.u.rec >= 1) ? 'Nothing to mend' : null;
function reconStart(D, F, m) {
  F.reconN = (F.reconN || 0) + 1; m.recGot = 0; m.recAcc = 0;
  sfx.magic();
  if (D.train) D.train.recon = { t: D.simT, n: F.reconN, rec: F.u.rec, got: 0 };
}
function reconStep(D, F, m, dts) {
  const u = F.u, K = m.recon || {}, per = (K.max || 60) / Math.max(m.ac, fr(1));
  const amt = Math.min(per * dts, (K.max || 60) - m.recGot, u.rec || 0, u.max - u.hp);
  if (amt > 0) {
    m.recGot += amt; m.recAcc += amt; u.rec -= amt;
    const w = Math.floor(m.recAcc + 1e-9); if (w >= 1) { u.hp = Math.min(u.max, u.hp + w); m.recAcc -= w; }
  }
  // droplets coming back to them from all round
  if (fxLevel() > 0 && rnd() < dts * 30) fxIn(chest(u), [PS.turq, PS.vio, PS.white], 3, 1.4, 0.4);
  if (D.train) D.train.recon = { ...(D.train.recon || {}), got: m.recGot, rec: u.rec, hp: u.hp };
}
function reconEnd(D, F, m) {
  if (m.recDone) return; m.recDone = true;
  const g = Math.round(m.recGot || 0);
  if (g > 0) { floater(F.u, '+' + g, 'heal'); psNote(D, F, 'recon'); }
}

/* ---- Spring Tide and the moves that spend it -- */
// a move with instCost spends that many frames of the install running (Abyssal Well 3 s, Reality Revision 4 s); what is left
// can't fall below a frame till the move is out (then the install ends as usual)
function instSpend(D, F, m) {
  if (!(F.form && F.inst > 0)) return;
  F.inst = Math.max(fr(1), F.inst - fr(m.instCost));
  if (D.train) D.train.instCost = { t: D.simT, id: m.id, left: F.inst };
}
// a move that needs a full gauge and takes all of it (resNeed, resAll: Spring Tide, 100 Essence)
const resNeedWhy = (F, m) => F.res < m.resNeed - 1e-9 ? (F.u.d.resource && F.u.d.resource.needWhy) || `${(F.u.d.resource || {}).name || 'Gauge'} ${m.resNeed}` : null;
// Spring Tide begins (formStart with tide keys): the first replication free, the stage dark, the Marginalia's note
function tideStart(D, F, k) {
  if (k.repFree) F.repFree = k.repFree;
  if (k.dark) document.body.classList.add('tidedim');
  psNote(D, F, 'tide');
}
function tideEnd(D, F, k) {
  F.repFree = 0;
  if (k.dark && !Object.values(D.f).some(G => G !== F && G.form && G.inst > 0 && G.form.dark)) document.body.classList.remove('tidedim');
  psNote(D, F, 'ebb');
}
// Genesis Rewritten's aftermath (move genesis): the install over, the Essence gone, the familiar, the copies, the fields and
// the Ward with it, the Humanoid Form; the replication stays (spec 39)
function genesisAfter(D, F) {
  if (F.form && F.inst > 0) formEnd(D, F, true);
  F.res = 0; F.ward = null;
  for (const e of D.ents.slice()) if (e.F === F && beastLive(e)) beastGo(e, 'cleared');
  for (const f of D.fields.slice()) if (f.F === F) fieldGo(D, f, 'cleared');
  if (F.alt) altSet(D, F, false, 'super');
  if (D.train) D.train.genesis = { t: D.simT };
}

// a teleport's way out, shown through its start-up (22C: a portal of fractured glass behind them first: never unreactable)
function blinkMark(D, F, O, m) {
  const near = m.to === 'behind' && (m.near == null || Math.abs(O.x - F.x) <= m.near + 1e-6);
  const x = clamp(near ? O.x + F.dir * 0.95 : F.x + F.dir * (m.near || m.dist || 2), -STAGE_X, STAGE_X);
  if (D.train) D.train.portal = { t: D.simT, x, behind: near };
  if (fxLevel() <= 0) return;
  const g = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 6), new THREE.MeshBasicMaterial({ color: PS.silver, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.position.set(x, 1.0, DUEL_Z + 0.2); g.scale.set(0.8, 1.7, 1);
  fx.mesh(g, Math.max(0.15, m.st), (o, u) => { o.rotation.z = u * 3; o.material.opacity = 0.85 * Math.min(1, u * 6) * (1 - u * 0.4); });
}
// a strike whose hitbox destroys the rival's ordinary shots it meets (data breakShots: true, or 'single': single-hit ones only;
// 5[C], 6E): through its active frames
function shotBreak(D, F, m) {
  const dr = m.back ? -F.dir : F.dir, bh = m.rear ?? 0.2;
  const a = m.both ? F.x - m.reach : F.x + (dr > 0 ? -bh : -m.reach), b = m.both ? F.x + m.reach : F.x + (dr > 0 ? m.reach : bh);
  const y0 = F.y + (m.yLo ?? 0.15), y1 = F.y + (m.yHi ?? 1.85);
  for (const p of D.projs.slice()) {
    if (p.F === F || p.done || !ordinaryShot(p.m) || p.m.kind === 'super' || (m.breakShots === 'single' && p.multi && p.multi.hits > 1)) continue;
    if (p.x < a - 0.2 || p.x > b + 0.2 || p.y < y0 - 0.3 || p.y > y1 + 0.3) continue;
    if (fxLevel() > 0) fx.burst(V3().set(p.x, p.y, DUEL_Z), [PS.vio, PS.white, PS.turq], 14, 2.6, 0.06, 0.3); sfx.clank();
    projGo(D, p); if (D.train) D.train.shotBreak = { t: D.simT, id: m.id, what: p.m.id };
  }
}
// a field that swallows the rival's ordinary shots that reach it (data field eatShots: the Abyssal Well)
function fieldEat(D, f) {
  const r = (f.k.r || 1) * 1.15;
  for (const p of D.projs.slice()) {
    if (p.F === f.F || p.done || !ordinaryShot(p.m) || p.m.kind === 'super' || Math.hypot(p.x - f.x, p.y - f.y) > r) continue;
    fxIn(V3().set(f.x, f.y, DUEL_Z), [PS.ink, PS.vio], 10, 0.6, 0.25); projGo(D, p);
    if (D.train) D.train.shotBreak = { t: D.simT, id: f.m.id, what: p.m.id };
  }
}
/* ---- the Liquid Familiar (beast path 'familiar') and the liquid budget -- */
// It hovers by their shoulder (def.at: [behind, up]) for life frames and is never a projectile while it waits. 41236E
// (a command with famDo 'atk') sends it at them: it strikes (def.hit) and comes back, atkMax times, then it is spent;
// 41236[E] (famDo 'erupt') makes it swell in front of them and burst (def.erupt: { at frames, r metres, front, y }, the hit of beast def.eruptBy),
// and it's gone. It can be struck down (hp), isn't scattered when they are hit (keep), and is a projectile only while it
// attacks. Beasts with the same `budget` (the familiar and the Liquid Division's copies) are one at a time
const famOf = (D, F) => D.ents.find(e => e.F === F && e.path === 'familiar' && beastLive(e));
const famBusy = e => e.st === 'atk' || e.st === 'erupt';
function famCmd(D, F, O, m) {
  const e = famOf(D, F); if (!e || famBusy(e) || e.st === 'emerge') return;
  e.t = 0; beastCommit(e);
  if (m.famDo === 'erupt') { e.st = 'erupt'; e.act = false; floater(F.u, 'Eruption', 'state', 0.1); }
  else { e.st = 'atk'; e.hitN = 0; e.act = true; e.atkN = (e.atkN || 0) + 1; }
  sfx.whoosh();
  if (D.train) D.train.fam = { t: D.simT, do: m.famDo, n: e.atkN || 0 };
}
function famMove(D, e, dt, O) {
  const d = e.def, F = e.F, at = d.at || [-0.6, 1.9];
  const hx = clamp(F.x + F.dir * at[0], -WALL_X, WALL_X), hy = F.y + at[1] + Math.sin(e.age * 3 + e.id) * 0.08;
  e.dir = Math.sign(O.x - e.x) || e.dir; e.mdir = e.dir;
  if (e.st === 'emerge') { e.x += (hx - e.x) * Math.min(1, dt * 8); e.y += (hy - e.y) * Math.min(1, dt * 8); if (e.t >= fr(d.emerge || 10) - EPS) { e.st = 'wait'; e.t = 0; } return; }
  if (e.st === 'wait') { e.x += (hx - e.x) * Math.min(1, dt * 6); e.y += (hy - e.y) * Math.min(1, dt * 6); return; }
  if (e.st === 'atk') {
    // at their chest; a hit (beastTouch) sends it back; so does going past them or running out of time
    const tx = O.x, ty = O.y + 1.0, dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1, sp = d.speed || 9;
    e.vx = dx / L * sp; e.vy = dy / L * sp; e.x += e.vx * dt; e.y += e.vy * dt; e.mdir = Math.sign(e.vx) || e.mdir;
    if (L < 0.25 || e.t >= fr(d.atkT || 45) - EPS) { e.act = false; e.st = 'recover'; e.t = 0; }
    if (fxLevel() > 0 && rnd() < 0.5) fx.spawn(V3().set(e.x, e.y, DUEL_Z + BZ), { col: rnd() < 0.5 ? PS.ink : PS.vio, size: 0.05, life: 0.3, g: 0, drag: 2 });
    return;
  }
  if (e.st === 'recover') {
    e.act = false;
    e.x += (hx - e.x) * Math.min(1, dt * 7); e.y += (hy - e.y) * Math.min(1, dt * 7);
    if (Math.hypot(hx - e.x, hy - e.y) < 0.2 || e.t >= 0.5) { if ((e.atkN || 0) >= (d.atkMax || 2)) beastGo(e, 'spent'); else { e.st = 'wait'; e.t = 0; } }
    return;
  }
  if (e.st === 'erupt') {
    // (it swells as it slips round in front of them, at chest height (erupt.front metres), and bursts there: from their
    // shoulder the burst would never reach a rival in front)
    const E = d.erupt || {}, k = Math.min(1, e.t / fr(E.at || 14));
    if (e.vis && e.vis.obj) e.vis.obj.scale.setScalar(1 + k * 1.6);
    const fx0 = clamp(F.x + F.dir * (E.front ?? 0.8), -WALL_X, WALL_X), fy0 = F.y + (E.y ?? 1.1);
    e.x += (fx0 - e.x) * Math.min(1, dt * 14); e.y += (fy0 - e.y) * Math.min(1, dt * 14);
    if (k < 1) return;
    const bm = d.em ? { m: d.em } : F.C.beasts[d.eruptBy], hw = (O.hw || HW) * 0.9, r = E.r || 1.1;
    if (fxLevel() > 0) { const p = V3().set(e.x, e.y, DUEL_Z); fx.burst(p, [PS.ink, PS.vio, PS.turq, PS.white], 34, 4, 0.08, 0.5, 0); fx.ring(p, PS.vio, r * 2, 0.35); }
    sfx.boom(); shake(0.12);
    if (bm && O.u.alive && circBox(e.x, e.y, r, O.x - hw, O.x + hw, O.y, O.y + hurtTop(O)))
      resolve(D, F, O, { ...bm.m, type: 'shot', proj: 'beast', beast: e, uid: e.uid, ox: e.x, tick: 0, hits: 1, from: F.u });
    beastGo(e, 'erupted');
  }
}
// a summon refused because one of its budget is out (the familiar and the copies: one liquid object at a time)
function budgetWhy(D, F, m) {
  const b = m.type === 'summon' && F.C.beasts && F.C.beasts[m.beast] && F.C.beasts[m.beast].budget;
  return b && D.ents.some(e => e.F === F && beastLive(e) && e.def.budget === b) ? m.budgetWhy || 'One at a time' : null;
}

/* the Sanctum Wall (data type 'bar', bar: { at: [near, mid, far] metres by A/B/C, hp, dur, h, w, ex }): a translucent wall
   that stands where it was raised: one a fighter. The rival's shots that reach it are stopped (each wears it down by its
   damage); his own pass through, and so does anything that isn't a shot (bodies, strikes, throws). It lasts dur frames or
   until it is worn through. Each shot it stops gives him gauge in Cantor */
const BAR_HW = 0.23;                                                         // the panel's half-width
function barMesh(k) {
  // (a panel facing the camera, a little wider than it blocks: from the side a wall across the stage would be a line)
  const g = new THREE.Group(), w = BAR_HW * 2, h = k.h || 2.6, d = 0.3;
  const mat = new THREE.MeshBasicMaterial({ color: EXO_COL, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const face = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); face.position.y = h / 2; g.add(face);
  const lm = new THREE.LineBasicMaterial({ color: EXO_PALE, transparent: true, opacity: 0.85, toneMapped: false });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(face.geometry), lm); edges.position.y = h / 2; g.add(edges);
  // the panels: a lattice of thin bars across its face, and a diamond in each panel
  const pm = new THREE.MeshBasicMaterial({ color: EXO_PALE, transparent: true, opacity: 0.5, toneMapped: false });
  for (let i = 1; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.025, d * 1.04), pm); b.position.y = h * i / 5; g.add(b); }
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.025, h, d * 1.04), pm); v.position.y = h / 2; g.add(v);
  for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, w * 0.32, d * 1.06), pm); q.rotation.z = Math.PI / 4; q.position.y = h * (i + 0.5) / 5; q.scale.set(1, 1, 1); g.add(q); q.material = mat; }
  g.userData = { mat, lm, pm };
  return g;
}
function barPlace(D, F, m) {
  const k = m.bar, i = { A: 0, B: 1, C: 2 }[m.btn] ?? 1, dist = Array.isArray(k.at) ? k.at[i] ?? k.at[0] : k.at ?? 1.6;
  for (const b of D.bars.filter(b => b.F === F)) barGo(D, b, 'replaced');                  // one a fighter (the EX replaces)
  const x = clamp(F.x + F.dir * dist, -STAGE_X, STAGE_X), obj = barMesh(k);
  obj.position.set(x, 0, DUEL_Z); scene.add(obj);
  const b = { F, x, hp: k.hp, hpMax: k.hp, life: fr(k.dur), lifeMax: fr(k.dur), h: k.h || 2.6, obj, ex: !!k.ex, t: 0 };
  D.bars.push(b);
  if (fxLevel() > 0) { for (let y = 0.2; y < b.h; y += 0.35) fx.spawn(V3().set(x, y, DUEL_Z), { col: rnd() < 0.5 ? EXO_COL : EXO_PALE, size: 0.07, life: 0.4, g: 0 }); fx.ring(V3().set(x, 0.05, DUEL_Z), EXO_COL, 1.4, 0.35); }
  sfx.magic(); sfx.clank();
  if (D.train) D.train.bar = { t: D.simT, x, hp: b.hp, ex: b.ex };
  return b;
}
function barGo(D, b, why) {
  if (b.gone) return; b.gone = why; scene.remove(b.obj);
  if (fxLevel() > 0 && why !== 'cleared') fx.burst(V3().set(b.x, b.h / 2, DUEL_Z), [EXO_COL, EXO_PALE, 0xffffff], why === 'broken' ? 30 : 14, why === 'broken' ? 3.6 : 1.8, 0.07, 0.45, 2);
  if (why === 'broken') { floater(b.F.u, 'Wall broken', 'miss', 0.2); sfx.wall(); }
  const j = D.bars.indexOf(b); if (j >= 0) D.bars.splice(j, 1);
  if (D.train) D.train.barEnd = { t: D.simT, why };
}
function barStep(D, dt) {
  for (const b of D.bars.slice()) {
    b.life -= dt; b.t += dt;
    const U = b.obj.userData, k = clamp(b.hp / b.hpMax, 0, 1), fade = Math.min(1, b.life / 0.25, b.t / 0.1);
    U.mat.opacity = (0.12 + 0.18 * k + Math.sin(clock * 9) * 0.03) * fade; U.lm.opacity = 0.85 * fade; U.pm.opacity = (0.25 + 0.35 * k) * fade;
    if (fxLevel() > 0 && rnd() < dt * 10) fx.spawn(V3().set(b.x + (rnd() - 0.5) * BAR_HW * 2, rnd() * b.h, DUEL_Z + (rnd() - 0.5) * 0.3), { v: V3().set(0, 0.6, 0), col: EXO_COL, size: 0.04, life: 0.4, g: 0, drag: 1 });
    if (b.life <= 0) barGo(D, b, 'expired');
  }
}
// a rival's shot that reaches a Sanctum Wall stops there (projStep): the wall wears down by its damage
function barStops(D, p, x0) {
  for (const b of D.bars) {
    if (b.F.side === p.F.side || p.ground || p.y > b.h || p.y < -0.2) continue;
    if (Math.max(x0, p.x) < b.x - BAR_HW || Math.min(x0, p.x) > b.x + BAR_HW) continue;     // (it reached the panel this frame, or is in it)
    const left = p.multi ? Math.max(1, p.multi.hits - p.n) : 1, wear = Math.max(10, (p.m.dmg || 0) * left * (p.kind === 'barrier' ? 3 : 1));
    b.hp -= wear;
    const at = V3().set(b.x + (x0 < b.x ? -BAR_HW : BAR_HW), p.y, DUEL_Z);
    if (fxLevel() > 0) { fx.burst(at, [EXO_COL, EXO_PALE, 0xffffff], 14, 2.4, 0.05, 0.3); fx.ring(at, EXO_PALE, 0.8, 0.2); }
    sfx.clank();
    if (b.F.u.d.altForm && b.F.u.d.altForm.gauge && !b.F.alt) cgGain(D, b.F, b.F.u.d.altForm.gauge.barrier ?? 3, 'barrier');
    if (D.train) D.train.barHit = { t: D.simT, hp: Math.max(0, b.hp), wear };
    if (b.hp <= 0) barGo(D, b, 'broken');
    return true;
  }
  return false;
}

/* gravity fields (data type 'field', field: { kind: 'mandala' | 'horizon', at: [near, mid, far] metres by A/B/C ('rival':
   where the rival stood when it went active), fly (frames to get there), dur (frames), r (metres), tick (frames between its
   hits), gnd (the rival's ground speed in it, a share), air (their gravity in it, a share), drift (their air control),
   noAir (no double jump or air dash once caught in the air), pull (metres a second toward its middle), erupt: { at, n, gap }
   (a horizon's eruption: n hits gap frames apart, `at` frames after it forms; the last one's onHit) }). A projectile under
   the rule from the moment it leaves his hand until it runs out (or a horizon has erupted). One a fighter.
   Sinking Mandala: a sphere flies to the spot and sinks into the floor as a slow-turning field: inside, the rival walks
   slower, falls faster, steers less in the air and can't take another air action; a small hit every tick while they're in
   it (blockable; each scales). Its first catch gives him gauge in Cantor. Event Horizon: a sphere over where the rival was
   that draws them in and erupts */
function fieldOut(D, F, O, m) {
  const k = m.field, i = { A: 0, B: 1, C: 2 }[m.btn] ?? 1;
  for (const f of D.fields.filter(f => f.F === F)) fieldGo(D, f, 'replaced');
  const tx = k.at === 'rival' ? clamp(O.x, -STAGE_X + 0.4, STAGE_X - 0.4) : clamp(F.x + F.dir * (Array.isArray(k.at) ? k.at[i] ?? k.at[0] : k.at ?? 2), -STAGE_X + 0.3, STAGE_X - 0.3);
  const f = { F, m, k, kind: k.kind || 'mandala', st: k.fly ? 'fly' : 'on', t: 0, x: k.fly ? F.x + F.dir * 0.6 : tx, x0: F.x + F.dir * 0.6, tx, y: k.fly ? F.y + 1.4 * (F.hh || 1) : 0,
    life: fr(k.dur), n: 0, tickT: 0, caught: false, obj: null, disc: null, erN: 0 };
  if (f.kind === 'horizon') { f.y = k.y ?? 1.5; f.st = 'on'; f.x = tx; }
  fieldVis(f); D.fields.push(f);
  if (f.st === 'on') fieldOn(D, f);
  sfx.magic(); if (f.kind === 'horizon') { sfx.art(); shake(0.15); }
  if (D.train) D.train.field = { t: D.simT, kind: f.kind, x: tx };
  return f;
}
function fieldVis(f) {
  const g = new THREE.Group(), k = f.k, r = k.r || 1;
  const orb = ORB(k.col || EXO_COL); orb.scale.multiplyScalar((f.kind === 'horizon' ? 3.2 : 1.1) * (k.orbK || 1)); g.add(orb);   // (k.col, k.col2: a field's own colours)
  const ringM = new THREE.MeshBasicMaterial({ color: k.col || EXO_COL, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 40), ringM); ring.rotation.x = -Math.PI / 2;
  const coreM = new THREE.MeshBasicMaterial({ color: 0x120820, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 40), coreM); core.rotation.x = -Math.PI / 2; core.position.y = -0.005;
  const spokeM = new THREE.MeshBasicMaterial({ color: k.col2 || EXO_PALE, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const spokes = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.7, 0.04), spokeM); s.rotation.set(-Math.PI / 2, 0, i * Math.PI / 6); spokes.add(s); }
  const disc = new THREE.Group(); disc.add(core); disc.add(ring); disc.add(spokes); disc.visible = false;
  if (f.kind === 'horizon') { disc.position.y = 0; }
  scene.add(g); scene.add(disc);
  f.obj = g; f.orb = orb; f.disc = disc; f.mats = { ringM, coreM, spokeM }; f.spokes = spokes;
  g.position.set(f.x, f.y, DUEL_Z); disc.position.set(f.tx, 0.04, DUEL_Z);
}
function fieldOn(D, f) {
  f.st = 'on'; f.t = 0; f.x = f.tx; f.disc.visible = true;
  if (f.kind === 'mandala') { f.orb.visible = false; f.y = 0; }
  if (fxLevel() > 0) { fx.ring(V3().set(f.x, 0.05, DUEL_Z), EXO_COL, (f.k.r || 1) * 2, 0.4); fx.burst(V3().set(f.x, 0.3, DUEL_Z), [EXO_COL, EXO_DARK, 0x000000], 22, 2.4, 0.07, 0.5, -1); }
  sfx.boom(); shake(0.08);
  // the activation hit: whoever is in it as it forms
  if (f.kind === 'mandala') fieldTick(D, f, true);
}
function fieldGo(D, f, why) {
  if (f.gone) return; f.gone = why;
  scene.remove(f.obj); scene.remove(f.disc);
  const j = D.fields.indexOf(f); if (j >= 0) D.fields.splice(j, 1);
  const O = D.f[foe(f.F.side)]; if (O && O.fld === f) O.fld = null;
  if (fxLevel() > 0 && why === 'expired') fx.burst(V3().set(f.x, 0.3, DUEL_Z), [EXO_COL, EXO_DARK], 12, 1.6, 0.06, 0.4, -1);
  if (D.train) D.train.fieldEnd = { t: D.simT, kind: f.kind, why, n: f.n };
}
// is the rival in it (a column over the disc; a horizon is a sphere)
function fieldHas(f, O) {
  const r = (f.k.r || 1) + ((O.hw || HW) - HW) * 0.5;
  if (f.kind === 'horizon') return Math.abs(O.x - f.x) < r + 0.3 && O.y + 0.9 * (O.hh || 1) > f.y - r - 0.6 && O.y < f.y + r;
  return Math.abs(O.x - f.x) < r && O.y < (f.k.top ?? 3.2) && O.u.alive && !['thrown'].includes(O.mode);
}
function fieldTick(D, f, first) {
  const O = D.f[foe(f.F.side)];
  if (!O.u.alive || !fieldHas(f, O)) return 'miss';
  const k = f.k, r = resolve(D, f.F, O, { ...f.m, ox: f.x - (Math.sign(O.x - f.x) || f.F.dir), tick: 0, hits: 1, uid: f.m.uid, cg: first ? f.m.cg : 0 });
  if (eaten(r)) { fieldGo(D, f, 'absorbed'); return r; }                  // taken in by a greater assimilation (Palimpsest)
  if (r !== 'miss') {
    f.n++;
    if (!f.caught && (r === 'hit' || r === 'blocked')) { f.caught = true; if (r === 'hit' && !f.F.alt && k.catchCg) cgGain(D, f.F, k.catchCg, 'mandala'); }
    if (fxLevel() > 0) fx.burst(V3().set(O.x, O.y + 0.9, DUEL_Z), [EXO_COL, EXO_DARK, EXO_PALE], 10, 1.8, 0.05, 0.3, 0);
  }
  return r;
}
function fieldStep(D, dt) {
  for (const s of ['A', 'B']) if (D.f[s]) D.f[s].fld = null;
  for (const f of D.fields.slice()) {
    f.t += dt; const k = f.k, O = D.f[foe(f.F.side)];
    if (f.st === 'fly') {
      const T = fr(k.fly), u = clamp(f.t / T, 0, 1);
      f.x = lerp(f.x0, f.tx, u); f.y = lerp(f.y, 0.25, Math.min(1, dt * 6)) + Math.sin(u * Math.PI) * 0.04;
      f.obj.position.set(f.x, f.y, DUEL_Z);
      if (fxLevel() > 0 && rnd() < 0.7) fx.spawn(f.obj.position, { col: rnd() < 0.5 ? EXO_COL : EXO_DARK, size: 0.06, life: 0.3, g: 0, drag: 2 });
      if (u >= 1) fieldOn(D, f);
      continue;
    }
    f.life -= dt;
    if (k.eatShots) fieldEat(D, f);                                         // the Abyssal Well swallows ordinary shots
    const spin = f.t * (f.kind === 'horizon' ? 3 : 0.8), fade = Math.min(1, f.t / 0.15, Math.max(0, f.life) / 0.2);
    f.spokes.rotation.y = spin; f.mats.ringM.opacity = 0.7 * fade; f.mats.coreM.opacity = 0.55 * fade; f.mats.spokeM.opacity = 0.35 * fade;
    if (f.kind === 'mandala') {
      if (fxLevel() > 0 && rnd() < dt * 26) { const a = rnd() * TAU, rr = (k.r || 1) * (0.3 + rnd() * 0.7); fx.spawn(V3().set(f.x + Math.cos(a) * rr, 0.05, DUEL_Z + Math.sin(a) * rr * 0.6), { v: V3().set(-Math.cos(a) * 0.8, 0.2 + rnd() * 0.5, 0), col: rnd() < 0.6 ? EXO_COL : 0x000000, size: 0.05, life: 0.5, g: 0.6, drag: 1 }); }
      if (O.u.alive && fieldHas(f, O)) {
        O.fld = f;
        if (k.noAir && airborne(O)) { O.jumps = 0; O.adash = 0; }
        f.tickT += dt;
        if (f.tickT >= fr(k.tick || 30) - EPS) { f.tickT = 0; fieldTick(D, f, false); }
      } else f.tickT = Math.min(f.tickT, fr(k.tick || 30) * 0.5);
      if (f.life <= 0 || (k.ticks && f.n >= k.ticks)) fieldGo(D, f, 'expired');
      continue;
    }
    // Event Horizon: it draws them in, then erupts
    f.obj.rotation.y = spin; f.orb.scale.setScalar(3.2 * (1 + 0.08 * Math.sin(f.t * 14)) * (f.erN ? Math.max(0.2, 1 - f.erN / (k.erupt.n + 1)) : 1));
    if (fxLevel() > 0 && rnd() < dt * 40) { const a = rnd() * TAU, rr = 1.6 + rnd(); fx.spawn(V3().set(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, DUEL_Z), { v: V3().set(-Math.cos(a) * rr * 2.2, -Math.sin(a) * rr * 2.2, 0), col: rnd() < 0.5 ? EXO_COL : EXO_PALE, size: 0.06, life: 0.4, g: 0 }); }
    const E = k.erupt;
    if (!f.erN && O.u.alive && fieldHas(f, O) && k.pull && !['down', 'getup', 'thrown'].includes(O.mode) && O.inv <= 0) {
      const dx = f.x - O.x; if (Math.abs(dx) > 0.1) O.x = clamp(O.x + Math.sign(dx) * Math.min(Math.abs(dx), k.pull * dt), -STAGE_X, STAGE_X);
      if (airborne(O)) O.vy = (f.y - O.y) * 3;                        // (in the air it holds them at its heart: it catches a falling rival)
    }
    const due = fr(E.at) + f.erN * fr(E.gap);
    if (f.erN < E.n && f.t >= due - EPS) {
      const last = f.erN === E.n - 1;
      if (f.erN === 0 || f.hitAny) {
        const r = O.u.alive && fieldHas(f, O) ? resolve(D, f.F, O, { ...f.m, ox: f.x - (Math.sign(O.x - f.x) || f.F.dir), tick: f.erN, hits: E.n, uid: f.m.uid, onHit: last ? f.m.lastHit || f.m.onHit : f.m.onHit }) : 'miss';
        if (r === 'hit' || r === 'blocked') { f.hitAny = true; if (r === 'hit' && f.F.mv === f.m) f.m.hit = true; }
        if (eaten(r)) { fieldGo(D, f, 'absorbed'); continue; }
      }
      f.erN++;
      if (fxLevel() > 0) { fx.burst(V3().set(f.x, f.y, DUEL_Z), [EXO_COL, EXO_PALE, 0xffffff, EXO_DARK], last ? 60 : 18, last ? 6 : 3, 0.09, 0.6, 0); fx.ring(V3().set(f.x, f.y, DUEL_Z), EXO_PALE, last ? 4 : 1.8, 0.35); }
      sfx.boom(); shake(last ? 0.4 : 0.12);
      if (last) { fieldGo(D, f, 'erupted'); continue; }
    }
    if (f.life <= 0) fieldGo(D, f, 'expired');
  }
}
// a fighter in a rival's field: the share of their ground speed, their gravity and their air control
// (a movement slow, onHit.slow, cuts the ground speed and the air control too)
const fldK = (F, k) => (F.fld && F.fld.k[k] != null ? F.fld.k[k] : 1) * (k !== 'air' && F.mslT > 0 ? 1 - (F.mslK || 0) : 1);

/* Requiem (an install of kind 'req'; formStart { kind: 'req', dur, max, r, tick, dmg, blk, fd, inK, pen, toAlt, restore }):
   he is the Colossus for it (transforming if he wasn't); the gauge doesn't drain. A ring of radius r moves with him; while
   the rival is in it (and not invulnerable) the time left drains at inK a frame instead of one, a tether joins them, and
   every `tick` frames they lose dmg (a share when blocking, less under Faultless Defense): no hitstun, no blockstun, no
   combo, no meter, no gauge. The time it can last is capped at max frames from the start. It ends at zero or at the cap;
   the armor goes, the gauge pays pen, and an empty gauge ends the Colossus */
function reqStart(D, F, k) {
  F.reqAge = 0; F.reqT = 0; F.reqIn = false; F.reqTicks = 0;
  if (k.toAlt && !F.alt) altSet(D, F, true, 'req');
  if (k.armor) F.u.shield = Math.max(F.u.shield, Math.round(F.u.max * k.armor));   // the ultimate's own (limited) armour
  if (!F.u.reqVis) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: EXO_COL, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(k.r - 0.08, k.r, 56), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const inner = new THREE.Mesh(new THREE.RingGeometry(k.r * 0.55, k.r * 0.58, 56), mat); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.04; g.add(inner);
    // the reach of it: a faint column of violet as wide as the aura, so its edge reads from the side
    const wm = new THREE.MeshBasicMaterial({ color: EXO_COL, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(k.r, k.r, 2.6, 48, 1, true), wm); wall.position.y = 1.3; g.add(wall);
    const tm = new THREE.MeshBasicMaterial({ color: EXO_PALE, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const teth = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), tm); teth.visible = false;
    scene.add(g); scene.add(teth);
    F.u.reqVis = { g, teth, mat, tm, wm };
  }
  F.u.reqVis.g.visible = true;
}
function reqTick(D, F, dts) {
  const k = F.form, O = D.f[foe(F.side)];
  const open = O.u.alive && O.inv <= 0 && !['getup', 'roll', 'thrown'].includes(O.mode) && !invNow(O, 'strike');
  const inside = O.u.alive && !D.ending && Math.abs(O.x - F.x) <= k.r + ((O.hw || HW) - HW) && O.y < k.r + 1;
  F.inst -= dts * (inside ? k.inK : 1); F.reqAge += dts;
  if (inside && open) {
    F.reqT += dts;
    if (F.reqT >= fr(k.tick) - EPS) { F.reqT = 0; reqHit(D, F, O, k); }
  } else if (!inside) F.reqT = 0;                                          // (leaving it breaks the tether: the count starts again)
  F.reqIn = inside;
  const V = F.u.reqVis;
  if (V) {
    V.g.position.set(F.x, 0, DUEL_Z); V.g.rotation.y += dts * 0.6; V.mat.opacity = 0.4 + 0.2 * Math.sin(clock * 6) + (F.inst < 1 ? 0.3 * Math.sin(clock * 30) : 0); if (V.wm) V.wm.opacity = (inside ? 0.16 : 0.08) + 0.04 * Math.sin(clock * 4);
    V.teth.visible = inside && open;
    if (V.teth.visible) { const a = chest(F.u), b = chest(O.u), mid = a.clone().add(b).multiplyScalar(0.5), d = a.distanceTo(b); V.teth.position.copy(mid); V.teth.scale.set(1, d, 1); V.teth.quaternion.setFromUnitVectors(Y_UP, b.sub(a).normalize()); V.tm.opacity = 0.5 + 0.4 * Math.sin(clock * 20); }
    if (fxLevel() > 0 && rnd() < dts * 20) { const a = rnd() * TAU; fx.spawn(V3().set(F.x + Math.cos(a) * k.r, 0.1, DUEL_Z + Math.sin(a) * k.r * 0.5), { v: V3().set(0, 1.2, 0), col: rnd() < 0.6 ? EXO_COL : 0x000000, size: 0.05, life: 0.5, g: 0, drag: 0.5 }); }
  }
  if (F.inst <= 0 || F.reqAge >= fr(k.max) - EPS) formEnd(D, F);
}
function reqHit(D, F, O, k) {
  const g = O.mode === 'guard' || (O.mode === 'atk' && O.mv && O.mv.kind === 'shield');
  const n = k.dmg * (g ? (O.fd ? k.fd : k.blk) : 1);
  const d = damage(F.u, O.u, n, null, 'ptsChip'); F.reqTicks++;
  if (fxLevel() > 0) fx.burst(chest(O.u), [EXO_COL, 0x000000], 8, 1.4, 0.05, 0.3, 0);
  if (D.train) D.train.req = { t: D.simT, dmg: d, guard: g, fd: !!O.fd, n: F.reqTicks, left: F.inst };
}
function reqEnd(D, F, k, spent) {
  if (F.u.reqVis) { F.u.reqVis.g.visible = false; F.u.reqVis.teth.visible = false; }
  F.u.shield = 0;                                                          // the ultimate's armor goes with it
  F.cg = Math.max(0, F.cg - (k.pen ?? 30));
  if (spent && k.finOut) F.reqOut = true;                                  // the finisher ends the Colossus as its scene ends
  if (F.alt && (F.cg <= 0 || F.reqOut)) F.cgOut = true;                     // (an empty gauge ends the Colossus once he's free)
}

/* ---------------------------------------------------- the trap zoner (NEON_HAVOC) -- */
// Ruckus (spec NEON_HAVOC; docs/characters/ruckus.md). Her systems, each a data key any fighter can use:
//   modes: { start, list, names, cols, parts }  two energy modes (F.emode): a move with `mode` exists only in that mode;
//     a move's modeSet: { rapid: {...}, heavy: {...} } is laid over it in that mode. Type 'emode' (4E, Remix) switches: a
//     move like any other, with its own frames (no invulnerability; it erases no recovery and frees no projectile)
//   excite: {...}  the Excitement gauge (F.xc, XC_DEF): a hit scores by its class once a use (light, medium, heavy,
//     special, trap, throw, super; a counter hit, an overhead, a wall bounce or break add more); her last few scoring
//     moves score less when repeated; a combo's gain is capped; a third class in one combo adds a bonus. With no gain for
//     `idle` frames it decays. xcNeed on a move (22E) needs that much and spends it
//   the install kind 'rush' (Sugar Rush): the gauge shows the time left; gains extend it (to `ext` frames more, `absMax`
//     in all); a move's `rush: {...}` is laid over it while it runs; form.mvCancel: one more movement cancel a combo (a
//     dash, an air dash, a jump or a Remix out of a move that made contact); form.armK, retK: faster traps and stocks;
//     form.refresh (Sugar High): over a running one it adds that many frames (to absMax), never stacking the speed
//   beasts path 'trap': thrown (it hops, or falls from the air, to its spot), armed after `arm` frames, then it waits
//     `wait` frames for a grounded rival within `trig` m (or one falling onto it in a juggle: in hitstun, coming down, under
//     0.6 m; never one who jumps over), or a command (22D, only to an armed trap); its bite holds them (onHit.snare frames,
//     standing, pulled down to the floor). Each later trap in one combo does 0.7× the damage and holds 0.75× as long. A trap
//     `stock` creature gives its stock back `ret` frames after it is gone. A trap is a projectile (the rule) while it is
//     thrown, travelling and arming; once it waits it no longer holds back her other projectiles
//   places: [m, ...] on a summon: a formation, one trap a place while stocks last (grp: a formation group: a new one
//     replaces the old; with no res cost it uses none)
//   blast: { r, hits, gap, hold, col }: a shot that bursts (on contact with the rival or a creature, at `range` m, on the
//     floor or a wall, or when it runs out): the burst, a still circle of radius r, is its only hit
//   bounce: { n, k, vy, hit, up, back }: a shot that bounces off the floor (n times; each at k of its speed, or vy) and the
//     walls, then bursts; with hit, touching the rival is a hit of its own (once) and a bounce off them (up: how high; back:
//     the share of its speed it keeps, turned round)
//   beam: { ang, len, w, t, ox, oy, col, tele }: a line of energy from her hand, there at once for t frames: anything on it
//     is hit (multi for more hits), stopped by a Sanctum Wall or a decoy, it wears down rival shots and creatures in it;
//     tele: frames of a thin line before it
//   onHit.slow: { t, k }: their movement only (walk, run, dashes, jumps, air control) at 1-k for t frames; never stacks; a
//     resistance after it (SLOW_RES). onHit.snare: frames held standing (a trap's bite)
//   hopOut: { v: [vx, vy], landRc, tag }: a leap at the end of the active frames into an airtime tagged 'hop' (its
//     follow-ups: airAfter 'hop', airOnce 'hopFU'); landing without one costs landRc frames
//   last: {...}: a volley's last shot (Double Trouble's heavy construct). recoil: m/s an air shot pushes her back
//   stream.free: a held volley that spends no stock
//   sceneClear: 'traps' (her traps go as the scene starts), sceneAfter: { stocks, rush, xc } (after it, the round going on)
//   type 'party': Everybody Get Down (party: [{ at, off, tele }]: a drop at the rival's place plus off m, at `at` frames)
//   move.wall.kick: a wall kick (away from the wall + up, near it), once a jump; move.ffDelay: frames a fast fall waits for
//   a 22 + button (an air trap)
const XC_DEF = { max: 100, start: 0, idle: 300, decay: 3, rep: [1, 0.6, 0.35, 0.2], recent: 6, cap: 40, vary: 3, ext: 120, absMax: 600, extK: 1.5,
  gain: { light: 1, medium: 2, heavy: 4, special: 5, trap: 8, ch: 5, oh: 5, throw: 6, wb: 5, wbreak: 15, super: 10, vary: 5 } };
const SLOW_RES = 60;                                                     // frames a slowed fighter can't be slowed again [P]
const MODE_COL = { rapid: 0x4af0ff, heavy: 0xff4ad8 };
const xcCfg = d => (d.excite ? { ...XC_DEF, ...d.excite, gain: { ...XC_DEF.gain, ...(d.excite.gain || {}) } } : null);
const rushOn = F => !!(F.form && F.inst > 0 && F.form.kind === 'rush');
const slowK = F => (F.mslT > 0 ? 1 - (F.mslK || 0) : 1);
function emodeSet(D, F, to, why) {
  const M = F.u.d.modes; if (!M) return;
  const L = M.list || ['rapid', 'heavy'];
  F.emode = to || L[(L.indexOf(F.emode) + 1) % L.length];
  const col = (M.cols && M.cols[F.emode]) || MODE_COL[F.emode] || 0xffffff;
  modeLook(F);
  if (why !== 'round') {
    floater(F.u, ((M.names && M.names[F.emode]) || F.emode) + '!', 'state', 0.12); sfx.ui();
    if (fxLevel() > 0) { fx.ring(chest(F.u), col, 0.9, 0.25); fx.burst(chest(F.u), [col, 0xffffff], 12, 1.8, 0.05, 0.3, 0); }
  }
  if (D && D.train) D.train.mode = { t: D.simT, to: F.emode, why: why || 'switch' };
}
// her devices show the mode (data modes.parts: { rapid: [names], heavy: [names] })
function modeLook(F) {
  const P = F.u.d.modes && F.u.d.modes.parts; if (!P) return;
  for (const k in P) partsShow(F.u.rig, P[k], k === F.emode);
}
// the class a hit scores as
function xcClass(m) {
  if (m.beast && m.beast.def.trap) return 'trap';
  if (m.kind === 'throw' || m.type === 'grab') return 'throw';
  if (m.kind === 'super' || m.ultimate) return 'super';
  if (m.special || m.kind === 'ex' || projMove(m)) return 'special';
  return m.btn === 'A' ? 'light' : m.btn === 'B' ? 'medium' : 'heavy';
}
// a hit of hers (first of a use): what it scores
function xcHit(D, F, O, m, ch, c) {
  const X = F.xcC; if (!X) return;
  const cls = xcClass(m), G = X.gain, R = F.xcLast || (F.xcLast = []), id = m.id || '?', n = R.filter(k => k === id).length;
  R.push(id); if (R.length > X.recent) R.shift();
  let pts = (G[cls] || 0) * X.rep[Math.min(n, X.rep.length - 1)];
  if (ch) pts += G.ch;
  if (m.oh && !m.air) pts += G.oh;
  if (m.xcBonus) pts += m.xcBonus;                                         // (a charged Live Wire, Rapid Popcorn, Double Trouble)
  const cat = NORMALS.includes(m.kind) && m.air ? 'air' : cls;
  (c.xcCats || (c.xcCats = new Set())).add(cat);
  if (!c.xcVary && c.xcCats.size >= X.vary) { c.xcVary = true; pts += G.vary; floater(F.u, 'Variety!', 'state', 0.15); }
  xcAdd(D, F, pts, cls, c);
}
function xcAdd(D, F, pts, why, c) {
  const X = F.xcC; if (!X || !(pts > 0)) return 0;
  if (c) { pts = Math.min(pts, Math.max(0, X.cap - (c.xc || 0))); c.xc = (c.xc || 0) + pts; if (pts <= 0) { if (D.train) D.train.xcCap = D.simT; return 0; } }
  F.xcAt = D.simT;
  if (rushOn(F)) { rushExtend(D, F, pts); if (D.train) D.train.xc = { t: D.simT, pts, why, xc: F.xc, ext: F.rushExt }; return pts; }
  const was = F.xc; F.xc = Math.min(X.max, F.xc + pts);
  if (was < X.max && F.xc >= X.max - 1e-6) {
    floater(F.u, 'Excitement max!', 'state st-launch', 0.3); sfx.art();
    if (fxLevel() > 0) fx.burst(chest(F.u), [0xff4ad8, 0x4af0ff, 0xffffff, 0xffb040], 22, 3, 0.06, 0.4, 0);
  }
  if (D.train) D.train.xc = { t: D.simT, pts, why, xc: F.xc };
  return pts;
}
// gains in Sugar Rush stretch it, to ext frames more and absMax in all
function rushExtend(D, F, pts) {
  const X = F.xcC, add = Math.min(fr(pts * X.extK), fr(X.ext) - (F.rushExt || 0), fr(X.absMax) - ((F.rushAge || 0) + F.inst));
  if (add > 1e-6) { F.inst += add; F.rushExt = (F.rushExt || 0) + add; }
}
function rushStart(D, F, k, m) {
  if (m && m.xcNeed) F.xc = Math.max(0, F.xc - m.xcNeed);
  F.rushAge = 0; F.rushExt = 0; F.rushMvKey = null;
  if (k.stock) trapStock(F, k.stock);
  if (fxLevel() > 0) { for (const c of [0xff4ad8, 0x4af0ff, 0xffb040]) fx.ring(worldOf(F.u), c, 2.0 + rnd(), 0.5); }
}
// Sugar High over a running Sugar Rush: some of the time it has used back (refresh frames at most), so its whole length
// (used + left) never passes the absolute maximum and gains can still stretch it; the speed doesn't stack
function rushRefresh(D, F, k) {
  const X = F.xcC || XC_DEF, add = Math.max(0, Math.min(fr(k.refresh), F.rushAge || 0, fr(X.absMax) - F.inst));
  F.inst += add; F.rushAge = Math.max(0, (F.rushAge || 0) - add); if (k.stock) trapStock(F, k.stock);
  floater(F.u, (k.name || 'Install') + ' +' + Math.round(add * 60) + 'f', 'state big burstf', 0.4); sfx.art();
  if (fxLevel() > 0) fx.burst(chest(F.u), [0xff4ad8, 0x4af0ff, 0xffffff], 30, 3.6, 0.08, 0.6, 0);
  if (D.train) D.train.inst = { t: D.simT, kind: k.kind, refresh: add };
}
// her own every frame: the gauge's decay, the stocks coming back, the rush's movement cancel freed between strings
function ruckTick(D, F, O, dts) {
  const X = F.xcC;
  if (rushOn(F)) F.xc = X.max * clamp(F.inst / F.instMax, 0, 1);
  else if (F.xc > 0 && !D.cine && D.simT - (F.xcAt ?? 0) > fr(X.idle)) F.xc = Math.max(0, F.xc - X.decay * dts);
  if (F.trapRet && F.trapRet.length) {
    const k = rushOn(F) ? F.form.retK || 1 : 1, R = F.u.d.resource;
    for (let i = F.trapRet.length - 1; i >= 0; i--) {
      if ((F.trapRet[i] -= dts / k) > EPS) continue;
      F.trapRet.splice(i, 1);
      if (R && F.res < R.max) { F.res = Math.min(R.max, F.res + 1); if (D.train) D.train.stockBack = { t: D.simT, res: F.res }; }
    }
  }
  if (F.rushMvKey && !liveCombo(D, F, O) && !(O.mode === 'guard' && O.bs > 0)) F.rushMvKey = null;
}
function trapStock(F, n) { const R = F.u.d.resource; if (R) F.res = Math.min(R.max, F.res + n); }
// Sugar Rush: one more movement cancel a combo (or a blockstring), out of a move that made contact
function rushMvOk(D, F, O, cur) {
  if (!rushOn(F) || !F.form.mvCancel || !cur || !cur.v2 || (cur.phase === 'st' && !cur.conIn) || !(cur.hit || cur.blk || cur.conIn)) return false;
  if (cur.kind === 'super' || cur.ultimate || cur.sc || cur.grabbed || cur.kind === 'throw') return false;
  return !F.rushMvKey;
}
function rushMvUse(D, F, O, what) {
  F.rushMvKey = liveCombo(D, F, O) || 'blk';
  if (airborne(F)) resetAir(F);                       // (an air dash out of an air normal: they are fresh again, spec 34's j.C > air dash > j.A > j.B)
  floater(F.u, what + ' cancel', 'state st-launch', 0.1);
  if (fxLevel() > 0) fx.ring(chest(F.u), 0xff4ad8, 0.8, 0.2);
  if (D.train) D.train.rushMv = { t: D.simT, what };
}
// the movement slow (onHit.slow): never stacks, a resistance after it
function slowApply(D, F, O, s) {
  if (O.mslT > 0 || O.mslR > 0) { if (D.train) D.train.slow = { t: D.simT, refused: O.mslT > 0 ? 'stack' : 'resist' }; return false; }
  O.mslT = O.mslMax = fr(s.t || 90); O.mslK = s.k ?? 0.15;
  floater(O.u, 'Slowed', 'state st-reel', 0.3);
  if (fxLevel() > 0) fx.burst(chest(O.u), [0x4af0ff, 0xff4ad8, 0xffffff], 14, 2.2, 0.05, 0.3, 0);
  if (D.train) D.train.slow = { t: D.simT, k: O.mslK, dur: O.mslT };
  return true;
}
function slowTick(F, dts) {
  if (F.mslT > 0) {
    if ((F.mslT -= dts) <= 0) { F.mslT = 0; F.mslR = fr(SLOW_RES); }
    else if (fxLevel() > 0 && rnd() < dts * 12) { const c = chest(F.u); c.x += (rnd() - 0.5) * 0.5; c.y += (rnd() - 0.5) * 0.9; fx.spawn(c, { col: rnd() < 0.5 ? 0x4af0ff : 0xffffff, size: 0.04, life: 0.15, g: 0 }); }
  } else if (F.mslR > 0) F.mslR = Math.max(0, F.mslR - dts);
}
// a trap's bite: each later one in the same combo does less and holds less
function trapScale(D, e, mm) {
  const c = liveCombo(D, e.F, D.f[foe(e.side)]), n = c ? c.trapN || 0 : 0;
  mm.trapN = n;
  if (n) { mm.dmg = (mm.dmg || 0) * 0.7 ** n; const oh = mm.onHit || {}; mm.onHit = { ...oh, snare: Math.round((oh.snare || 40) * 0.75 ** n) }; }
}
// a thrown trap's arc to its spot: it lands (y = 0) at tx
function trapThrow(e) {
  const d = e.def, g = e.g = d.g || 26, dx = e.tx - e.x, T = Math.max(fr(d.fly || 12), Math.abs(dx) / (d.speed || 8));
  e.vx = dx / T; e.vy = (0.5 * g * T * T - e.y) / T; if (e.vx) e.mdir = Math.sign(e.vx);
}
function trapMove(D, e, dt, O) {
  const d = e.def, T = n => e.t >= fr(n) - EPS;
  if (e.st === 'emerge') { if (T(d.emerge || 4)) { e.st = 'move'; e.t = 0; trapThrow(e); } return; }
  if (e.st === 'move') {
    e.vy -= e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(e.x) > STAGE_X) { e.x = clamp(e.x, -STAGE_X, STAGE_X); e.vx = 0; }
    if (e.y <= 0 && e.vy < 0) {
      e.y = 0; e.vx = e.vy = 0; e.st = 'arm'; e.t = 0; e.open = 0.4;
      if (fxLevel() > 0) fx.dust(V3().set(e.x, 0, DUEL_Z + BZ), 5, 0x8a7a9a);
      sfx.step();
    }
    return;
  }
  if (e.st === 'arm') {
    if (e.t >= e.armT - EPS) {
      e.st = 'wait'; e.t = 0; e.open = 1;
      if (fxLevel() > 0) fx.ring(V3().set(e.x, 0.04, DUEL_Z + BZ), d.col || 0xff4ad8, 0.6, 0.3);
      sfx.ui();
      if (D.train) D.train.trapArm = { t: D.simT, id: e.id, x: e.x };
    }
    return;
  }
  if (e.st === 'wait') {
    e.dir = Math.sign(O.x - e.x) || e.dir;
    if (e.t >= fr(d.wait || 300) - EPS) return beastGo(e, 'expired');
    const fall = O.mode === 'tumble' && O.vy <= 0 && O.y < 0.6;     // (a juggled rival coming down onto it)
    const near = O.u.alive && (!airborne(O) || fall) && !['down', 'getup', 'roll', 'thrown'].includes(O.mode) && Math.abs(O.x - e.x) <= (d.trig || 0.5) + ((O.hw || HW) - HW) + 0.25;
    if (e.go || near) {
      beastCommit(e); e.st = 'attack'; e.t = 0; e.act = true; e.lunge = 1; e.byCmd = !!e.go;
      if (fxLevel() > 0) fx.burst(V3().set(e.x, 0.3, DUEL_Z + BZ), [d.col || 0xff4ad8, 0x4af0ff, 0xffffff], 10, 2.2, 0.05, 0.3);
      sfx.whoosh();
      if (D.train) D.train.trapGo = { t: D.simT, id: e.id, how: e.byCmd ? 'command' : 'contact' };
    }
    return;
  }
  if (e.st === 'attack') {
    if (T(d.act || 8) || e.hitN >= d.m.hits) {
      e.st = 'recover'; e.t = 0; e.act = false; e.lunge = 0;
      if (!e.hitN && fxLevel() > 0) fx.burst(V3().set(e.x, 0.3, DUEL_Z + BZ), [0xffffff, d.col || 0xff4ad8], 8, 1.6, 0.05, 0.3);
    }
  }
}
// a formation (data places): one trap a place while stocks last; a grouped formation replaces its group's last one
function trapsOut(D, F, O, m) {
  if (m.grp) for (const e of D.ents) if (e.F === F && e.grp === m.grp && beastLive(e)) beastGo(e, 'replaced');
  const per = (m.res && m.res.cost) || 0, n = per ? Math.min(m.places.length, Math.floor(F.res / per + 1e-9)) : m.places.length;
  let first = null;
  for (let i = 0; i < n; i++) { spendRes(F, per); const e = spawnEnt(D, F, O, { ...m, place: m.places[i] }); e.cost = per; first = first || e; }
  if (fxLevel() > 0) fx.burst(chest(F.u), [0xff4ad8, 0x4af0ff, 0xffffff], 12, 2.2, 0.06, 0.4, 0);
  sfx.whoosh();
  if (D.train) D.train.traps = { t: D.simT, n, grp: m.grp || null };
  return first;
}
// a burst (data burst): a still circle that is the shot's only hit
const BLAST_GEO = new THREE.SphereGeometry(1, 18, 12), BLAST_RING = new THREE.RingGeometry(0.88, 1, 40);
function blastMesh(col) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(BLAST_GEO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const b = new THREE.Mesh(BLAST_RING, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.add(a); g.add(b); g.userData.mats = [a.material, b.material];
  return g;
}
function blastOut(D, p, why) {
  const b = p.m.blast, r = b.r || 0.8, col = b.col ?? 0xff4ad8, x = clamp(p.x, -WALL_X, WALL_X), y = Math.max(p.y, r * 0.55);
  const m = { ...p.m, ...b, id: p.m.id, uid: p.m.uid, blast: null, bounce: null, noReflect: true, from: p.m.from };
  const life = fr(((b.hits || 1) - 1) * (b.gap || 6) + (b.hold || 8));
  const obj = blastMesh(col); obj.position.set(x, y, DUEL_Z); obj.scale.setScalar(r * 0.4); scene.add(obj);
  D.projs.push({ F: p.F, m, obj, kind: 'blast', blast: true, dirX: Math.sign(p.vx) || p.F.dir, x, y, vx: 0, vy: 0, g: 0, life, life0: life, r, still: true, ground: false,
    multi: (b.hits || 1) > 1 ? { hits: b.hits, gap: b.gap || 6 } : null, n: 0, cd: 0, x0: p.x0 });
  if (fxLevel() > 0) {
    const at = V3().set(x, y, DUEL_Z);
    fx.burst(at, [col, 0x4af0ff, 0xffffff, 0xffb040], 18 + Math.round(r * 16), 3 + r * 2, 0.08, 0.5); fx.ring(at, col, r * 2.2, 0.3);
    if (b.confetti !== false) for (let i = 0; i < 10; i++) fx.spawn(at, { v: V3().set((rnd() - 0.5) * 6, 2 + rnd() * 4, (rnd() - 0.5) * 2), col: [0xff4ad8, 0x4af0ff, 0xffe04a, 0x8aff6a][i & 3], size: 0.06, life: 0.8, g: 8 });
  }
  sfx.boom(); shake(0.06 + r * 0.08);
  if (D.train) D.train.blast = { t: D.simT, id: m.id, x, y, r, why };
}
// a beam (data beam): a line from her hand, at once
const BEAM_GEO = new THREE.BoxGeometry(1, 1, 1);
function beamMesh(col, w) {
  const g = new THREE.Group(), core = new THREE.Mesh(BEAM_GEO, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const glow = new THREE.Mesh(BEAM_GEO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  core.scale.set(1, w * 0.45, w * 0.45); glow.scale.set(1, w * 1.6, w * 1.6); core.position.x = glow.position.x = 0.5;
  g.add(glow); g.add(core); g.userData.mats = [core.material, glow.material]; g.userData.parts = [core, glow];
  return g;
}
const beamAt = (F, b) => [F.x + F.dir * (b.ox ?? 0.6) * (F.hw / HW || 1), F.y + (b.oy ?? 1.25) * (F.hh || 1)];
function beamOut(D, F, m) {
  const b = m.beam, a = (b.ang || 0) * Math.PI / 180, [x, y] = beamAt(F, b), ux = F.dir * Math.cos(a), uy = Math.sin(a), col = b.col ?? 0x4af0ff, w = b.w || 0.25;
  const obj = beamMesh(col, w); obj.position.set(x, y, DUEL_Z); obj.rotation.z = Math.atan2(uy, ux); scene.add(obj);
  const life = fr(b.t || 8);
  D.projs.push({ F, m, obj, kind: 'beam', beam: true, x, y, ux, uy, len: b.len || 12, len0: b.len || 12, w, vx: 0, vy: 0, g: 0, life, life0: life, still: true,
    multi: m.multi || null, n: 0, cd: 0, x0: x, dur: (m.dur || 3) });
  if (fxLevel() > 0) { const at = V3().set(x, y, DUEL_Z); fx.burst(at, [col, 0xffffff, 0xff4ad8], 16, 3, 0.05, 0.3); fx.ring(at, col, 0.7, 0.2); }
  sfx.magic(); sfx.hit(true); shake(0.08);
}
// the first time along the line that it meets the box [a, b] x [c, d], or -1
function segBox(x0, y0, ux, uy, len, a, b, c, d) {
  let t0 = 0, t1 = len;
  for (const [p, u, lo, hi] of [[x0, ux, a, b], [y0, uy, c, d]]) {
    if (Math.abs(u) < 1e-9) { if (p < lo || p > hi) return -1; continue; }
    let ta = (lo - p) / u, tb = (hi - p) / u; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return -1;
  }
  return t0;
}
// one step of a beam: what stops it, what it wears down, whether it touches them
function beamStep(D, p, O) {
  const w = p.w, side = p.F.side;
  let len = p.len0;
  for (const b of D.bars) {
    if (b.F.side === side) continue;
    const t = segBox(p.x, p.y, p.ux, p.uy, len, b.x - BAR_HW, b.x + BAR_HW, -0.2, b.h);
    if (t >= 0 && t < len) { len = t; if (!p.barHit) { p.barHit = true; b.hp -= Math.max(10, (p.m.dmg || 0) * ((p.multi && p.multi.hits) || 1)); sfx.clank(); if (b.hp <= 0) barGo(D, b, 'broken'); } }
  }
  for (const d of D.decoys) {
    if (d.side === side || d.hp <= 0) continue;
    const t = segBox(p.x, p.y, p.ux, p.uy, len, d.x - DECOY_W, d.x + DECOY_W, 0, 1.9);
    if (t >= 0 && t < len) { len = t; if (!(p.hitD || (p.hitD = new Set())).has(d)) { p.hitD.add(d); decoyStruck(D, d, p.x); } }
  }
  p.len = len;
  // rival shots on the line: each wears it down by its durability
  for (const q of D.projs) {
    if (q === p || q.F.side === side || q.ground || q.blast || q.beam || q.life <= 0) continue;
    if (segBox(p.x, p.y, p.ux, p.uy, len, q.x - w - 0.15, q.x + w + 0.15, q.y - w - 0.15, q.y + w + 0.15) < 0) continue;
    const a = p.dur || 1, k = q.dur || 1;
    if (a >= k) { p.dur = a - k; scene.remove(q.obj); q.life = -1; fx.burst(q.obj.position, [0xffffff, 0x4af0ff], 10, 2); }
    else { q.dur = k - a; p.life = 0; }
  }
  for (const e of D.ents) {
    if (e.side === side || !beastHittable(e)) continue;
    const [a, b, y0, y1] = beastBox(e);
    if (segBox(p.x, p.y, p.ux, p.uy, len, a - w, b + w, y0 - w, y1 + w) >= 0) beastStruck(D, e, p.m.kind === 'super' ? 2 : 1, 'b' + p.m.uid);
  }
  const hw = (O.hw || HW) * 0.9;
  return O.u.alive && segBox(p.x, p.y, p.ux, p.uy, len, O.x - hw - w, O.x + hw + w, O.y - w, O.y + hurtTop(O) + w) >= 0;
}
function beamTele(F, m) {
  const b = m.beam; if (fxLevel() === 0) return;
  const a = (b.ang || 0) * Math.PI / 180, [x, y] = beamAt(F, b), obj = beamMesh(b.col ?? 0x4af0ff, 0.035);
  obj.position.set(x, y, DUEL_Z); obj.rotation.z = Math.atan2(Math.sin(a), F.dir * Math.cos(a)); obj.scale.x = b.len || 12;
  for (const mt of obj.userData.mats) mt.opacity *= 0.6;
  scene.add(obj); later(Math.max(0.05, fr(b.tele)), () => scene.remove(obj));
}
// a movement special's leap (data hopOut): out of the active frames into the air, its follow-ups or an empty landing
function hopOut(D, F, O, m) {
  const h = m.hopOut, [vx, vy] = h.v;
  F.vx = F.dir * vx * slowK(F); F.vy = vy; F.y = Math.max(F.y, 0.001);
  F.mv = null; freed(F); resetString(F); resetAir(F);
  F.airFrom = h.tag || 'hop'; F.hopLand = h.landRc ?? 8; F.jumps = h.jumps ?? 0; F.adash = h.adash ?? 0;
  setMode(F, 'air'); F.u.poser.set(P_(h.pose) || POSE.leap, 0.08);
  sfx.whoosh(); if (fxLevel() > 0) { fx.dust(V3().set(F.x, 0, DUEL_Z), 8); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xff4ad8, 1.1, 0.3); }
  if (D.train) D.train.hop = { t: D.simT, id: m.id };
}
// a wall kick (data move.wall.kick): away from the wall and up, near it; once a jump; the air normals are fresh, the jumps and
// air dashes are not given back
function wallKickOk(F) {
  const W = F.mvk.wall; if (!W || !W.kick || F.wjUsed || !airborne(F)) return false;
  return Math.abs(F.x) >= STAGE_X - (W.near ?? 0.5) && !!F.hold.x && Math.sign(F.hold.x) === -Math.sign(F.x);
}
function wallKick(F) {
  const W = F.mvk.wall, s = Math.sign(F.x) || 1, [vx, vy] = W.jump || [6, 8];
  F.wjUsed = true; F.vx = -s * vx * slowK(F); F.vy = vy; F.dir = -s; resetAir(F); F.mv = null;
  setMode(F, 'air'); sfx.whoosh(); floater(F.u, 'Wall jump', 'miss', 0.1);
  if (fxLevel() > 0) { const at = V3().set(s * WALL_X, F.y + 0.8, DUEL_Z); fx.ring(at, 0xff4ad8, 0.8, 0.25); fx.burst(at, [0xff4ad8, 0x4af0ff, 0xffffff], 12, 2.4, 0.05, 0.3); }
  if (battle && battle.duel && battle.duel.train) battle.duel.train.wallKick = battle.duel.simT;
  return true;
}
// Everybody Get Down (type 'party'): a scripted run of drops, each at the rival's place then (plus its offset)
function partyOut(D, F, O, m) {
  for (const s of m.party) D.drops.push({ F, m, x: O.x, party: s, pre: fr(s.at), t: fr(s.tele ?? 16) });
  if (fxLevel() > 0) for (const c of [0xff4ad8, 0x4af0ff, 0xffe04a]) fx.ring(worldOf(F.u), c, 2.6 + rnd(), 0.5);
  sfx.art();
  if (D.train) D.train.party = { t: D.simT, n: m.party.length };
}
// the ultimate's after: stocks, Excitement, Sugar Rush (the round going on)
function sceneAfterDo(D, F, O, m) {
  const A = m.sceneAfter, R = F.u.d.resource;
  if (A.stocks && R) { F.res = R.max; F.trapRet = []; }
  if (A.xc) xcAdd(D, F, A.xc, 'super', null);
  const r = A.rush && F.C.moves[A.rush];
  if (r && O.u.alive) {
    if (rushOn(F)) rushRefresh(D, F, { ...r.formStart, refresh: r.formStart.dur });
    else formStart(D, F, O, { ...r, xcNeed: 0 });                            // (a gift: the gauge isn't spent)
  }
  if (D.train) D.train.after = { t: D.simT, id: m.id };
}

/* ------------------------------------------- the night gardener (CRIMSON_REVENANT) -- */
// Elegy (spec CRIMSON_REVENANT; docs/characters/elegy.md). Their systems, each a data key any fighter can use:
//   blight: { dur, burst, delay: { light, medium, heavy, special } }  the Blight status (spec "Stain State"): a move with
//     blightApply (true, or { dur }) that hits or is conventionally blocked puts it on the rival (O.blight: id, owner, time
//     left) or refreshes it; Shield, invulnerability and armour stop it (they never reach the hook). blightLast: only a
//     multi-hit move's last hit applies it. The owner's next eligible hit or block (dmg > 0; not a throw, an applying move,
//     the burst itself, an assist's, or a move with blight: false) consumes it: D.blEv schedules the Blight Burst (the move
//     named by burst, a mid) delay frames later (by the trigger's class), resolved like any hit at the rival's place: combo
//     scaling, hitstun decay, guard. One burst a use of a move (a multi-hit move triggers once). On hit, the move its owner is in
//     (or the next) may dash- or jump-cancel (F.blDash). Each event (applied, refreshed, triggered, consumed, expired,
//     resolved) goes to D.train.blLog. Not a projectile: the rule doesn't count it
//   anchors: { beast, max, life, exLife, yMin, yMax, airY, body }  the lantern moths (spec "familiar anchors"): a shot with
//     `anchor` (true or { ex }) leaves one where it ends (its travel run out, the floor, a wall, a hit or a block; not a
//     clash, a creature, a decoy or a reflect). max at once (form.anchors in an install), a new one replaces the oldest.
//     A moth (path 'anchor') hovers, never hits, is never hit, never shaken, and isn't a projectile; it lasts life frames
//     (exLife from an Overdrive shot; form.anchorK longer in the install) and flickers near the end
//   beasts path 'owl' (Silent Wing): at commitment it takes its destination: the newest free moth (reserved, consumed when
//     its flight is over; a destroyed owl lets it go), or straight ahead (move owlStraight: 214[A], or no moth); its own
//     hit applies Blight. pair: { gap }: a second owl after the first (the Overdrive: straight, then to the moth)
//   tapHold: { at, set }: at that start-up frame, the button that started it still held: set (compiled like any variant, frames to seconds) is laid over it
//   type 'tele' (Moth Passage): to the newest moth (consumed), or a feint in place (feint: true, held, or no moth). Elegy is
//     gone (hidden, untouchable) for the active frames and appears at the end of them; a moth higher than airY puts them in
//     the air (body m under it; from the ground, no jumps or air dashes; one teleport a jump). In an install with two
//     moths: a fresh forward after the button picks the farther, neutral then back the nearer
//   impacts at: 'anchor' (the newest free moth's place; anchorUse: 'consume' or { age }: frames of its life spent) and at:
//     'sigil' (sigil: { min, max, y }: where the rival stood at activation, kept within min..max m of the caster); impFx: a look
//   field: a creature that is a projectile only while it grows (a garden: pending in 'wait'); grp: one of a group at a time
//   twi: {...} a move's version in the install kind 'twilight' (Eternal Twilight; form.anchors, anchorK, blightK)
//   blightScene: the scene's damage when it starts on a Blighted rival (the Blight is consumed; no burst)
//   sceneClear: 'ents' (all the caster's creatures go as the scene starts)
const BL_DEF = { dur: 360, burst: 'blBurst', delay: { light: 8, medium: 10, heavy: 12, special: 10 } };
const BL_COL = [0xc0204a, 0x8a3ad0, 0x1a0a14, 0xff6a8a];
const blCfg = d => (d.blight ? { ...BL_DEF, ...d.blight, delay: { ...BL_DEF.delay, ...(d.blight.delay || {}) } } : null);
const twiOn = F => !!(F.form && F.inst > 0 && F.form.kind === 'twilight');
let blN = 0;
function blLog(D, ev, o) {
  if (!D.train) return;
  const L = D.train.blLog || (D.train.blLog = []); L.push({ t: D.simT, ev, ...o }); if (L.length > 40) L.shift();
  D.train.bl = L[L.length - 1];
}
// the hook in resolve(): what a hit or a conventional block of hers does to the status
function blightHook(D, F, O, m, r) {
  if (!F.blC || m.asst || m.kind === 'assist') return;
  if (m.blightApply) { if (!m.blightLast || (m.tick || 0) >= (m.hits || 1) - 1) blightApply(D, F, O, m, r); return; }
  blightTrigger(D, F, O, m, r);
}
function blightApply(D, F, O, m, r) {
  const C = F.blC, A = m.blightApply, base = (typeof A === 'object' && A.dur) || C.dur, t = fr(base * (twiOn(F) ? F.form.blightK || 1 : 1));
  const B = O.blight;
  if (B && B.F === F) {
    B.t = Math.max(B.t, t); B.max = Math.max(B.max, B.t); B.by = m.id;
    floater(O.u, 'Blight', 'state st-down', 0.25);
    blLog(D, 'refreshed', { id: B.id, by: m.id, how: r, len: B.t });
  } else {
    O.blight = { id: ++blN, F, t, max: t, by: m.id };
    floater(O.u, 'Blighted', 'state st-down', 0.3);
    blLog(D, 'applied', { id: blN, by: m.id, how: r, len: t });
  }
  sfx.magic();
  if (fxLevel() > 0) { const c = chest(O.u); fx.burst(c, BL_COL, 22, 2.2, 0.07, 0.6, -0.4); fx.ring(c, BL_COL[0], 1.6, 0.4); }
}
// which class of trigger it is: its delay
function blCat(m) {
  if (NORMALS.includes(m.kind) && m.kind !== 'dust') return m.btn === 'A' ? 'light' : m.btn === 'B' ? 'medium' : 'heavy';
  return m.kind === 'dust' ? 'heavy' : 'special';
}
const blightOk = m => m.blight !== false && !m.blightApply && !m.blBurst && m.kind !== 'throw' && m.type !== 'grab' && !m.status && (m.dmg || 0) > 0;
function blightTrigger(D, F, O, m, r) {
  const B = O.blight; if (!B || B.F !== F || !blightOk(m)) return;
  const U = D.blUsed || (D.blUsed = new Set()); if (U.has(m.uid)) return;
  U.add(m.uid); O.blight = null;
  const C = F.blC, d = C.delay[blCat(m)] ?? 10;
  D.blEv.push({ id: B.id, F, O, at: D.simT + fr(d), src: m.id, uid: ++useN, how: r, fxT: 0, pop: m.blPop || null });   // (blPop: this trigger's own launch)
  blLog(D, 'triggered', { id: B.id, by: m.id, how: r, delay: d });
  blLog(D, 'consumed', { id: B.id });
}
// the scheduled bursts: each resolves once, at the rival's place, when its frame comes
function blightStep(D, dt) {
  for (let i = D.blEv.length - 1; i >= 0; i--) {
    const e = D.blEv[i], { F, O } = e;
    if (D.simT < e.at - EPS) {
      // the petals gather on them
      if (fxLevel() > 0 && (e.fxT -= dt) <= 0) {
        e.fxT = 0.03; const c = chest(O.u), a = rnd() * TAU, from = c.clone().add(V3().set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.2));
        fx.spawn(from, { v: c.clone().sub(from).multiplyScalar(5), col: BL_COL[(rnd() * 2) | 0], size: 0.07, life: 0.18, g: 0, drag: 0 });
      }
      continue;
    }
    D.blEv.splice(i, 1);
    const bm = F.C.moves[F.blC.burst];
    if (!bm || !O.u.alive || D.ending) { blLog(D, 'resolved', { id: e.id, r: 'none' }); continue; }
    const c = chest(O.u);
    if (fxLevel() > 0) { fx.burst(c, BL_COL.concat(0xffffff), 34, 4, 0.09, 0.5, 0); fx.ring(c, BL_COL[0], 2.0, 0.3); fx.ring(c, BL_COL[1], 1.2, 0.25); }
    sfx.boom(); shake(0.12);
    const r = resolve(D, F, O, { ...bm, ...(e.pop ? { onHit: e.pop, onAir: e.pop } : {}), uid: e.uid, ox: F.x, blBurst: true, from: F.u, tick: 0, hits: 1 });
    if (r === 'hit') { F.blDash = D.simT; if (F.mode === 'atk' && F.mv) F.mv.blDash = true; }
    blLog(D, 'resolved', { id: e.id, r });
  }
}
function blightTick(D, F, dts) {
  const B = F.blight; if (!B || D.cine) return;
  if ((B.t -= dts) <= 0) { F.blight = null; floater(F.u, 'Blight faded', 'miss', 0.2); blLog(D, 'expired', { id: B.id }); }
}
// the status on them: a crimson and violet ring at their feet, dark motes circling, a petal over the head
const BL_GEO = new THREE.RingGeometry(0.4, 0.5, 30);
function blightDraw(F, dt) {
  const u = F.u, B = F.blight, on = !!B && u.alive && u.g.visible;
  if (!on) { if (u.blVis) u.blVis.visible = false; return; }
  if (!u.blVis) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: BL_COL[0], transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(BL_GEO, mat); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xff3a6a, toneMapped: false })); mark.scale.set(1, 1.5, 0.5); g.add(mark);
    g.userData = { ring, mark }; scene.add(g); u.blVis = g;
  }
  const g = u.blVis, k = clamp(B.t / Math.max(B.max, 1e-3), 0, 1), low = B.t < fr(60);
  g.visible = !low || Math.sin(clock * 30) > -0.3;
  g.position.set(F.x, 0.04, DUEL_Z); g.userData.ring.rotation.z -= dt * 2.5; g.userData.ring.scale.setScalar(0.85 + 0.45 * k);
  g.userData.ring.material.color.setHex(Math.sin(clock * 4) > 0 ? BL_COL[0] : BL_COL[1]);
  g.userData.mark.position.y = F.y + 1.95 * (F.hh || 1) + 0.32; g.userData.mark.rotation.y += dt * 3;
  if (fxLevel() > 0 && rnd() < dt * 16) {
    const a = clock * 3 + rnd() * TAU, r = 0.45 + rnd() * 0.2;
    fx.spawn(V3().set(F.x + Math.cos(a) * r, F.y + 0.3 + rnd() * 1.6 * (F.hh || 1), DUEL_Z + Math.sin(a) * r), { v: V3().set(-Math.sin(a), 0.3, Math.cos(a)), col: rnd() < 0.5 ? BL_COL[2] : BL_COL[(rnd() * 2) | 0], size: 0.045, life: 0.5, g: -0.2, drag: 2 });
  }
}
// the lantern moths: hers, live, free (not reserved by an owl)
const anchorsOf = (D, F) => D.ents.filter(e => e.F === F && e.path === 'anchor' && beastLive(e));
function anchorPick(D, F, sel) {
  const L = anchorsOf(D, F).filter(e => !e.busy); if (!L.length) return null;
  if (sel === 'far' || sel === 'near') {
    const d = e => Math.hypot(e.x - F.x, e.y - (F.y + 1));
    return L.reduce((a, b) => ((sel === 'far' ? d(b) > d(a) : d(b) < d(a)) ? b : a));
  }
  return L.reduce((a, b) => (b.id > a.id ? b : a));                      // the newest
}
function anchorAdd(D, F, x, y, opt = {}) {
  const A = F.u.d.anchors; if (!A || !(F.C.beasts && F.C.beasts[A.beast])) return null;
  const O = D.f[foe(F.side)], max = twiOn(F) ? F.form.anchors || 2 : A.max || 1;
  const L = anchorsOf(D, F).sort((a, b) => a.id - b.id);
  while (L.length >= max) beastGo(L.shift(), 'replaced');
  F.anchN = (F.anchN || 0) + 1;
  const e = spawnEnt(D, F, O, { beast: A.beast, id: opt.by || 'anchor', anchorXY: [x, y], model: F.anchN % 2 ? null : A.model2 });
  e.lifeT = fr((opt.ex ? A.exLife || A.life : A.life || 420) * (twiOn(F) ? F.form.anchorK || 1 : 1)); e.ex = !!opt.ex;
  if (fxLevel() > 0) { const at = V3().set(e.x, e.y, DUEL_Z + BZ); fx.burst(at, [BL_COL[0], BL_COL[1], 0xffd0a0], 14, 1.8, 0.05, 0.4, 0); fx.ring(at, BL_COL[0], 0.8, 0.3); }
  sfx.ui();
  if (D.train) D.train.anchor = { t: D.simT, id: e.id, x: e.x, y: e.y, n: L.length + 1, ex: e.ex, by: opt.by };
  return e;
}
// where a shot of hers ended: a moth there
function anchorFromShot(D, p, why) {
  const A = p.F.u.d.anchors; if (!A) return;
  const x = clamp(p.x, -STAGE_X + 0.2, STAGE_X - 0.2), y = clamp(p.y, A.yMin ?? 0.6, A.yMax ?? 3.6);
  anchorAdd(D, p.F, x, y, { ex: !!(p.m.anchor && p.m.anchor.ex), by: p.m.id, why });
}
function anchorMove(D, e, dt, O) {
  e.dir = Math.sign(O.x - e.x) || e.dir;
  e.bobY = Math.sin(e.age * 4 + e.id) * 0.06;
  if (fxLevel() > 0 && rnd() < dt * 6) fx.spawn(V3().set(e.x + (rnd() - 0.5) * 0.2, e.y + e.bobY - 0.1, DUEL_Z + BZ), { v: V3().set(0, -0.4, 0), col: rnd() < 0.6 ? BL_COL[0] : 0xffd0a0, size: 0.035, life: 0.5, g: 0.3, drag: 1 });
}
// a moth used up (by an owl, a passage, a bloom) or spent: it flares
function anchorTouch(D, e, how, n) {
  if (how === 'consume') { if (fxLevel() > 0) fx.burst(V3().set(e.x, e.y, DUEL_Z + BZ), [BL_COL[0], 0xffd0a0, 0xffffff], 16, 2.4, 0.05, 0.35, 0); beastGo(e, 'used'); return; }
  if (how === 'age') e.age += fr(n || 60);
  e.open = 1; if (fxLevel() > 0) fx.ring(V3().set(e.x, e.y, DUEL_Z + BZ), 0xffd0a0, 0.7, 0.2);
}
// Silent Wing: the owl takes its destination as it commits (a moth, reserved now, or straight ahead)
function owlOut(D, F, O, m) {
  const e = spawnEnt(D, F, O, m);
  e.straight = !!m.owlStraight || !!m.pair; e.waitT = 0; e.grpBl = m.uid;
  if (m.pair) { const e2 = spawnEnt(D, F, O, m); e2.straight = false; e2.waitT = fr(m.pair.gap || 12); e2.grpBl = m.uid; }
  return e;
}
function owlMove(D, e, dt, O) {
  const d = e.def, F = e.F;
  if (e.st === 'emerge') {
    if (e.t < fr(d.emerge || 6) + (e.waitT || 0) - EPS) return;
    beastCommit(e); e.st = 'move'; e.t = 0; e.act = true;
    const a = !e.straight && anchorPick(D, F);
    if (a) { e.anchor = a; a.busy = e.id; e.tx = a.x; e.ty = a.y; a.open = 1; if (fxLevel() > 0) fx.ring(V3().set(a.x, a.y, DUEL_Z + BZ), 0xffd0a0, 0.9, 0.25); }
    else { e.tx = clamp(e.x + e.dir * (d.range || 7), -WALL_X - 0.5, WALL_X + 0.5); e.ty = e.y; }
    const dx = e.tx - e.x, dy = e.ty - e.y, L = Math.hypot(dx, dy) || 1, s = d.speed || 9;
    e.vx = dx / L * s; e.vy = dy / L * s; e.mdir = Math.sign(e.vx) || e.dir;
    if (D.train) D.train.owl = { t: D.simT, id: e.id, to: a ? 'moth' : 'straight', tx: e.tx, ty: e.ty };
    sfx.whoosh();
    return;
  }
  if (e.st === 'move') {
    const step = Math.hypot(e.vx, e.vy) * dt, rem = Math.hypot(e.tx - e.x, e.ty - e.y);
    if (rem <= step + 1e-6) {
      e.x = e.tx; e.y = e.ty; e.act = false; e.st = 'recover'; e.t = 0;
      if (e.anchor) { const a = e.anchor; e.anchor = null; if (beastLive(a)) anchorTouch(D, a, 'consume'); }
      if (D.train) D.train.owlEnd = { t: D.simT, id: e.id, why: 'arrived' };
      return;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (fxLevel() > 0 && rnd() < 0.5) fx.spawn(V3().set(e.x - e.mdir * 0.3, e.y, DUEL_Z + BZ), { col: rnd() < 0.5 ? 0x14101a : BL_COL[1], size: 0.06, life: 0.4, g: 1, drag: 2 });
  }
}
// Moth Passage: gone at activation (to the chosen moth, or a feint), back at the end of the active frames
function teleSel(F, m) {
  const rel = Math.sign((F.hold.x || 0) * F.dir);
  if (m.selPrev === undefined) { m.selPrev = rel; return; }
  if (rel === m.selPrev) return;
  if (rel > 0) m.sel = 'far'; else if (rel < 0 && m.selPrev === 0) m.sel = 'near';
  m.selPrev = rel;
}
function teleGo(D, F, O, m) {
  const A = F.u.d.anchors || {}, a = !m.feint && anchorPick(D, F, twiOn(F) ? m.sel : null);
  m.teleFrom = { x: F.x, y: F.y };
  if (fxLevel() > 0) { const c = chest(F.u); fx.burst(c, [0x14101a, 0x2a1a2a, BL_COL[0], BL_COL[1]], 26, 2.6, 0.08, 0.5, -0.5); fx.ring(c, BL_COL[0], 1.2, 0.3); }
  sfx.whoosh(); sfx.magic();
  F.u.g.visible = false; F.teleHide = true; F.inv = Math.max(F.inv, m.ac + fr(1)); F.vx = 0;
  if (a) {
    const air = a.y > (A.airY ?? 1.4) + 1e-6, wasAir = airborne(F);
    F.x = clamp(a.x, -STAGE_X, STAGE_X); F.y = air ? Math.max(0.001, a.y - (A.body ?? 1.0)) : 0; F.vy = 0;
    if (air) { if (!wasAir) { F.jumps = 0; F.adash = 0; } F.aonce.add('tele'); }
    m.teleY = F.y; m.teleTo = { x: F.x, y: F.y, air };
    anchorTouch(D, a, 'consume');
  } else { m.teleY = F.y; m.feint = true; }
  if (D.train) D.train.tele = { t: D.simT, to: a ? 'moth' : 'feint', sel: m.sel || null, x: F.x, y: F.y };
}
function teleHold(F, m) { F.vx = 0; F.vy = 0; if (m.teleY > 0) F.y = m.teleY; }
function teleArrive(D, F, O, m) {
  F.u.g.visible = true; F.teleHide = false;
  if (Math.abs(O.x - F.x) > 0.05) F.dir = Math.sign(O.x - F.x);
  F.u.g.position.set(F.x, F.y, DUEL_Z);
  if (fxLevel() > 0) { const c = V3().set(F.x, F.y + 1.1, DUEL_Z); fx.burst(c, [0x14101a, BL_COL[0], BL_COL[1], 0xffd0a0], 24, 2.4, 0.08, 0.45, 0.5); fx.ring(c, BL_COL[1], 1.3, 0.3); }
  sfx.magic();
}
function blDashUse(D, F, how) { floater(F.u, 'Blight ' + how, 'state st-launch', 0.1); if (D.train) D.train.blDash = { t: D.simT, how }; }
function teleShow(F) { if (F.teleHide && !(F.mode === 'atk' && F.mv && F.mv.type === 'tele' && F.mv.phase === 'ac')) { F.teleHide = false; F.u.g.visible = true; } }
// its own every frame
function elegyTick(D, F, O, dts) { teleShow(F); }
// the scene that starts on a Blighted rival: the status is consumed for more damage (no burst)
function blightScene(D, F, O, m) {
  const B = O.blight;
  if (!m.blightScene || !B || B.F !== F) return;
  O.blight = null; m.sceneDmg = m.blightScene; m.blScene = true;
  floater(O.u, 'Blight consumed', 'state st-launch', 0.4);
  blLog(D, 'consumed', { id: B.id, by: m.id, scene: true });
}
// her impact looks (data impFx): a root bursting up through a sigil, a crown of claws coming down, a moth's pulse, a bloom
const IMPFX = {
  rootUp(D, ip) {
    if (fxLevel() === 0) return;
    for (let i = 0; i < 7; i++) { const x = ip.x + (i - 3) * ip.r * 0.3; fx.rise(V3().set(x, 0, DUEL_Z), [0x2a0a14, BL_COL[0], 0x5a1a2a], 4, 3 + rnd() * 2, 0.25); }
    fx.ring(V3().set(ip.x, 0.05, DUEL_Z), BL_COL[0], ip.r * 2.6, 0.3); fx.dust(V3().set(ip.x, 0, DUEL_Z), 10, 0x3a1a2a); sfx.boom(); shake(0.1);
  },
  crownDown(D, ip) {
    if (fxLevel() === 0) return;
    for (let i = 0; i < 6; i++) { const x = ip.x + (i - 2.5) * ip.r * 0.32; fx.spawn(V3().set(x, ip.y + ip.r + 0.4, DUEL_Z), { v: V3().set(0, -9, 0), col: i & 1 ? BL_COL[0] : 0x2a0a14, size: 0.14, life: 0.18, g: 0 }); }
    fx.ring(V3().set(ip.x, ip.y + ip.r, DUEL_Z), BL_COL[1], ip.r * 2.2, 0.3); sfx.boom(); shake(0.1);
  },
  mothPulse(D, ip) { if (fxLevel() > 0) { const at = V3().set(ip.x, ip.y, DUEL_Z + 0.3); fx.ring(at, 0xffd0a0, ip.r * 2.4, 0.25); fx.burst(at, [BL_COL[0], 0xffd0a0, 0xffffff], 14, 2.4, 0.05, 0.3, 0); } sfx.magic(); },
  bloom(D, ip) {
    if (fxLevel() > 0) { const at = V3().set(ip.x, ip.y, DUEL_Z + 0.3); for (let a = 0; a < 10; a++) { const t = a / 10 * TAU; fx.spawn(at, { v: V3().set(Math.cos(t) * 4, Math.sin(t) * 4, 0), col: a & 1 ? BL_COL[0] : 0xff6a8a, size: 0.12, life: 0.35, g: 0, drag: 3 }); } fx.ring(at, BL_COL[0], ip.r * 2.4, 0.35); }
    sfx.boom(); shake(0.1);
  },
};
// where an impact of hers goes (impMove): a moth's place, or the sigil's (the rival's, recorded now, kept in range)
function impWhere(D, F, O, m) {
  if (m.at === 'phantom') {                                                 // Dissolve: the homunculus bursts where it stands
    const e = phantomPick(D, F); if (!e) return null;
    const p = [e.x, e.y + 1.0]; e.under = true; beastGo(e, 'dissolved');
    if (D.train) D.train.dissolve = { t: D.simT, k: e.k, x: e.x };
    return p;
  }
  if (m.at === 'anchor') {
    const a = anchorPick(D, F); if (!a) return null;
    const p = [a.x, a.y];
    anchorTouch(D, a, m.anchorUse === 'consume' ? 'consume' : 'age', m.anchorUse && m.anchorUse.age);
    return p;
  }
  if (m.at === 'zone') {
    // a place by the direction held as it comes out (Celestial Lightning): back close, nothing mid, forward far (data zones)
    const Z = m.zones || [1.5, 3, 4.5], rel = Math.sign((F.hold.x || 0) * F.dir), dx = Z[rel < 0 ? 0 : rel > 0 ? 2 : 1];
    const x = clamp(F.x + F.dir * dx, -STAGE_X, STAGE_X);
    if (D.train) D.train.zone = { t: D.simT, id: m.id, x, z: rel < 0 ? 'close' : rel > 0 ? 'far' : 'mid', ox: O.x };
    return [x, m.zoneY ?? 0.5];
  }
  if (m.at === 'sigil') {
    const S = m.sigil || {}, dx = clamp((O.x - F.x) * F.dir, S.min ?? 1, S.max ?? 6);
    const x = clamp(F.x + F.dir * dx, -STAGE_X, STAGE_X);
    if (D.train) D.train.sigil = { t: D.simT, id: m.id, x, ox: O.x };
    return [x, S.y ?? 0.5];
  }
  return undefined;
}
// a teleport or a sigil's mark on the floor before it bursts (and the bloom's flower): drawn while it gathers
function impMark(ip) {
  const m = ip.m; if (!m.sigil && m.at !== 'anchor' && m.at !== 'zone') return;
  const g = new THREE.Mesh(IMP_RING_GEO, new THREE.MeshBasicMaterial({ color: (m.impCol || [BL_COL[0]])[0], transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  if (m.sigil || m.at === 'zone') { g.rotation.x = -Math.PI / 2; g.position.set(ip.x, m.sigil && m.sigil.top ? ip.y + ip.r + 0.6 : 0.04, DUEL_Z); }
  else g.position.set(ip.x, ip.y, DUEL_Z + 0.3);
  g.scale.setScalar(ip.r * 1.2); scene.add(g); ip.mark = g;
}

/* ------------------------------------------------------------- commands -- */
// can this move be done right now? ctx: 'neutral', 'cancel' (out of the move under way), 'pre' (before a
// jump leaves the ground) or 'guard' (in blockstun)
// a super cancelled out of a rising special begun on the floor, early in the rise (the genre's uppercut into a super):
// it is read as on the ground, and doMove puts him back on the floor for it
const riseSuper = (F, m, ctx) => ctx === 'cancel' && m.kind === 'super' && F.mode === 'atk' && F.mv && F.mv.rise && !F.mv.air && airborne(F) && F.y < UNI.riseSuperY;
function canDo(D, F, O, m, c, ctx, p) {
  const air = airborne(F) && ctx !== 'pre' && !riseSuper(F, m, ctx);
  if (m.only === 'follow' && !(ctx === 'cancel' && followOk(F, m))) return false;
  if (m.only === 'shield' && !(F.shOk > 0)) return false;
  if (m.only === 'pshield' && !(F.pShOk > 0)) return false;                       // after a Perfect Shield (Q.E.D.)
  if (m.only !== 'follow' && m.only !== 'shield' && m.only !== 'pshield' && m.only) return false;
  if (m.fromDash && !dashWin(F, m.fromDash)) return false;                      // only in those frames of a forward dash
  if (m.stance && m.stance !== F.stance) return false;
  if (m.mode && m.mode !== F.emode) return false;                                // a move of the other energy mode (Ruckus)
  if (F.u.d.altForm && !m.uni && !m.anyForm && !!m.altForm !== !!F.alt) return false;   // the dual-form fighter: the body's own table
  if (F.cgOut && m.altForm && m.special) return false;                        // the Colossus gauge ran out: no new Colossus special
  if (!!c.air !== air) return false;
  if (m.airOnce && air && F.aonce.has(m.airOnce === true ? m.id : m.airOnce)) return false;   // once a jump (till they land)
  if (m.airMax && air && ((F.airN || {})[m.airKey || m.id] || 0) >= m.airMax) return false;   // n times a jump
  if (m.minY && air && F.y < m.minY) return false;                              // an air move that needs some height
  if (m.airAfter && !(air && F.airFrom && [].concat(m.airAfter).includes(F.airFrom))) return false;   // only in an airtime begun that way
  if (m.lowHp && F.u.hp > F.u.max * m.lowHp + 1e-6) return false;               // only at low health (an ultimate's unlock)
  if (m.awake && !F.awake) return false;                                        // only once awakened (a hidden state)
  if (m.type === 'vigil' && (!settings.secrets || F.awake || F.vigil)) return false;   // the hidden ritual: once a round, when secrets are on
  if (c.prox) { const near = isNear(F, O); if ((c.prox === 'c') !== near && !(c.prox === 'f' && near && closeUsed(F, m))) return false; }
  if (m.kind === 'shield' && p && [1, 4, 7].includes(p.num)) return false;        // back + D is Faultless Defense
  if (m.cost > battle.tension[F.side] + 1e-6) return false;
  if (m.inst && F.inst > 0) return false;                                       // an install does not stack with itself
  if (m.aimInst && F.inst > 0) return false;                                    // Caprice's two installs: neither stacks
  if (m.type === 'form' && F.inst > 0 && !(m.formStart.refresh && F.form && F.form.kind === m.formStart.kind) && !(m.formStart.over && F.form && F.form.kind !== m.formStart.kind && F.form.kind !== 'req')) return false;   // nor do the cyber-ninja's (or any install; an `over` one replaces another)
  if (m.form && !(F.form && F.inst > 0 && F.form.kind === m.form)) { if (m.swallow) F.gate = m.formWhy || 'Not now'; return false; }   // a move of an install's own table (swallow: its press is used up, formWhy says why)
  if (F.form && F.inst > 0 && F.form.off && F.form.off.includes(m.id)) return false;   // ... and the move it replaces
  if (m.wallOnly && F.mode !== 'wall' && !(F.mode === 'air' && F.wallLeft != null && D.simT - F.wallLeft < fr(WALL_GRACE) + EPS)) return false;   // only from the wall (Wall Rebound)
  if (m.res && m.res.cost && F.res < m.res.cost && !swallows(m)) return false;
  // Palimpsest: another rival's copy is never this one; 41236E with no familiar waiting is the summon; an air teleport needs
  // an air action left
  if (m.repOf && repWhy(D, F, O, m) === '#skip') return false;
  if (m.needFam) { const e = famOf(D, F); if (!e || famBusy(e) || e.st === 'emerge') return false; }
  if (m.airAct && air && F.adash <= 0 && F.jumps <= 0) return false;
  // (a 22E that can't cancel the move under way waits for him to be free: '#wait'; it is never read as 2E)
  if (m.type === 'xform') { const w = xformWhy(D, F, O, m, ctx); if (w) { if (w !== 'Not now') F.gate = w; return false; } if (ctx === 'cancel') return true; }
  if (m.type === 'dom') { const w = domWhy(D, F); if (w) { F.gate = w; return false; } }
  const ok = ctx === 'neutral' ? true : ctx === 'pre' ? m.special || m.type === 'grab'
    : ctx === 'guard' ? m.kind === 'shield' && battle.tension[F.side] >= TENSION.shieldBs : cancelOk(D, F, O, F.mv, m, p);
  if (!ok) return false;
  // the living archive's own refusals (each move swallows its press): Analysis not full, too little Essence, the Ward
  // already up, Reconstruction twice already (or nothing to mend), the Abyssal Well once a combo
  const pw = m.repOf ? repWhy(D, F, O, m) : m.resNeed ? resNeedWhy(F, m) : m.type === 'recon' ? reconWhy(F, m) : m.type === 'ward' && F.ward ? 'Ward up'
    : m.oncePerCombo && onceUsed(D, F, O, m) ? 'Once a combo' : m.spaceCost && ctx === 'cancel' && F.res < m.spaceCost - 1e-9 ? lowWhy(F) : null;
  if (pw) { F.gate = pw; return false; }
  // what would come out but has a projectile still out, no stock or nothing to act on: F.gate says why, and the press
  // is used up with that word (a refused super never comes out as the special its motion also spells)
  const why = (m.res && m.res.cost) || projMove(m) || m.need || m.hpCost || m.aimCost || m.toAim || m.type === 'recharge' || m.cool || m.streak || m.refill || m.xcNeed || m.at === 'anchor' || m.at === 'phantom' ? gateWhy(D, F, m) : null;
  if (why) { F.gate = why; return false; }
  return true;
}
// a cancel out of the move under way: an upgrade to a chord or more specific command in its first frames
// (plink / kara), its own kara window, a follow-up, an Overdrive, a special, or the next normal in a chain
function cancelOk(D, F, O, cur, m, p) {
  if (!cur || !cur.v2 || cur.sysMove) return false;
  if (cur.shielded) return false;
  if (m.noSelf && cur.id === m.id) return false;                                   // not into itself
  const cn = cur.cancel || {}, con = cn.hitOnly ? !!cur.hit : (cur.hit || cur.blk);   // hitOnly: a Streak cancels only once it hit
  if (Array.isArray(cn.free) && cn.free.includes(m.id) && cur.phase !== 'st') return true;   // a summon's recovery into a command
  if (m.type === 'emode' && rushMvOk(D, F, O, cur)) return true;                 // Sugar Rush: a Remix out of a move that made contact (once)
  if (p && cur.ev && cur.phase === 'st' && cur.t <= fr(UNI.upgrade) && p.t >= cur.ev.t - 1e-9 && p.t - cur.ev.t <= SIM + 1e-6 && m.score > cur.score && m.id !== cur.id) return true;
  if (karaWin(cur) && cur.karaInto.includes(m.id)) return true;
  // Wind the Watch: each cue it restores opens a short window into a special, an Overdrive or a grab (not the EX's)
  if (cur.type === 'recharge' && !cur.all && cur.bnd > 0 && (m.special || m.type === 'grab') && m.type !== 'recharge') return true;
  if (m.only === 'follow') return followOk(F, m);
  // a move that isn't only a follow-up but is listed as one (the vault's air shots): in the follow-up window
  if (Array.isArray(cur.follow) && cur.follow.includes(m.id)) return followOk(F, m);
  // a sequence command (A>4A>6>B>C) cancels the normals it was typed through, start-up or recovery, hit or not
  if (m.seqCancel && NORMALS.includes(cur.kind) && m.cmds.some(c => c.motion && c.motion.type === 'btnseq')) return true;
  const listed = v => !Array.isArray(v) || v.includes(m.id);            // a cancel table: only the moves it names
  if (m.kind === 'super') return !!cn.su && listed(cn.su) && (con || cn.su === 'always');
  if (Array.isArray(cn.spHit) && cn.spHit.includes(m.id) && !cur.hit) return false;   // these specials only on hit (lights into a Streak)
  if (m.special || m.type === 'grab') return !!cn.sp && listed(cn.sp) && (con || cn.sp === 'always');
  if (NORMALS.includes(m.kind)) return con && chainOk(F, cur, m);
  // a throw that ends combos (data `comboGrab`, e.g. Myriad's air throw): straight out of a normal that hit
  if (m.kind === 'throw' && m.comboGrab) return !!cur.hit && NORMALS.includes(cur.kind) && airborne(F) === !!m.airThrow;
  return false;
}
function followOk(F, m) {
  const cur = F.mv; if (!cur || !Array.isArray(cur.follow) || !cur.follow.includes(m.id)) return false;   // (follow: true is a rising launcher's)
  if (cur.fcon && !(cur.hit || cur.blk)) return false;                       // a target combo: only on contact
  if (('fneedSelf' in m ? m.fneedSelf : cur.fneed) === 'refl' && !cur.refl) return false;   // only after a reflect or parry worked
  const need = 'fneedSelf' in m ? m.fneedSelf : cur.fneed;                  // (a follow-up can set its own: Brace's Advance needs no absorb)
  if (need === 'absorb' && !cur.absorbed) return false;                      // only after an absorb (Retaliation)
  if (m.followMax && cur.id === m.id && (cur.advN || 1) >= m.followMax) return false;   // a follow-up into itself, so many times
  if (cur.fwin) return frameIn(cur, cur.fwin);
  return cur.phase !== 'st';
}
// gatlings: any normal not yet used in this string (Reverse Beat included), unless the data says otherwise
function chainOk(F, cur, m) {
  const cn = cur.cancel; if (!cn.chain || m.chainIn === false) return false;
  if (Array.isArray(m.chainIn) && !m.chainIn.includes(cur.id)) return false;   // (only from the normals it names: Elegy's 3B > 4C)
  if (Array.isArray(cn.chain) && !cn.chain.includes(m.id)) return false;
  const S = airborne(F) ? F.astr : F.str, n = S.get(m.id) || 0;
  return n < (m.rapid || 1);
}
// close (c.) or far (f.) normals: the gap between the bodies decides, so big bodies count from their edges
const isNear = (F, O) => Math.abs(O.x - F.x) <= UNI.prox + ((O.hw || HW) - HW) + ((F.hw || HW) - HW);
// ... except that once the close one has been used in a string, the button gives the far one up close too (c.5B > 5B is
// c.5B > f.5B, as in Strive: the close version can't chain into itself)
const closeUsed = (F, m) => { const S = airborne(F) ? F.astr : F.str; for (const [id] of S) { const c = F.C.moves[id]; if (c && c.btn === m.btn && c.kind === m.kind && c.cmds.some(x => x.prox === 'c' && !x.air)) return true; } return false; };
// the kara move's cancel window: its first start-up frames
const karaWin = m => !!(m && m.kara && m.karaInto && m.phase === 'st' && m.t <= fr(m.kara) + EPS);
// a dash the character can do: a fighter with no forward dash only has the backdash on A+B
function dashOk(F, p) {
  if (F.mvk.dash !== 'none') return true;
  const back = p && p.num ? [1, 4, 7].includes(p.num) : F.hold.x * F.dir < 0;
  return back;
}
// the waiting commands, oldest first: of a group pressed together, the most specific that can be done now
function tryCmd(D, F, O, ctx) {
  const P = F.pend.filter(p => p.kind === 'cmd' || p.kind === 'do');
  if (!P.length) return false;
  const kr = karaRead(D, F, O, P, ctx);
  if (kr === 'wait') return false;
  if (kr) return true;
  const t0 = P[0].t, group = P.filter(p => p.t <= t0 + SIM + 1e-9);
  // an EX pressed without the Tension does its fallback, and never what its chord spells otherwise (a throw)
  const broke = k => k.m.fallback && k.m.kind === 'ex' && k.m.cost > battle.tension[F.side] + 1e-6;
  const noThrow = group.some(p => p.kind === 'cmd' && p.cands.some(broke));
  let best = null;
  for (const p of group) {
    const list = p.kind === 'do' ? (p.ctx && p.ctx !== ctx ? [] : doCand(F, p.id, ctx)) : p.cands;
    for (const k of list) {
      if (!k.m || k.m.sys === 'burst' || k.m.sys === 'rc') continue;
      if (noThrow && k.m.kind === 'throw') continue;
      if (best && best.sc >= k.m.score) break;
      F.gate = null;
      const ok = k.m.sys === 'dash' ? dashOk(F, p) && (ctx === 'neutral' || (ctx === 'cancel' && cancelOk(D, F, O, F.mv, k.m, p))) : canDo(D, F, O, k.m, k.c, ctx, p);
      if (ok) { best = { p, k, sc: k.m.score }; break; }
      if (F.gate === '#wait') { F.gate = null; break; }                // (kept for later: nothing else reads this press now)
      // a summon with no stock or no room is used up with a word why, never read as something else
      if (F.gate && swallows(k.m)) { best = { p, k, sc: k.m.score, why: F.gate }; break; }
      if (p.kind === 'cmd' && broke(k)) {
        const fb = F.C.moves[k.m.fallback], air = airborne(F) && ctx !== 'pre', fc = fb && fb.cmds.find(c => !!c.air === air);
        if (fc && canDo(D, F, O, fb, fc, ctx, p)) { best = { p, k: { m: fb, c: k.c }, sc: k.m.score }; break; }
      }
    }
  }
  if (!best) return false;
  // the press and the presses that made its chord are used up
  const used = best.k.c && best.k.c.btns ? best.k.c.btns : [];
  F.pend = F.pend.filter(p => p !== best.p && !(p.kind === 'cmd' && p.t >= best.p.t - SIM - 1e-9 && p.t <= best.p.t + 1e-9 && used.includes(p.e.b)));
  // a command made with E (236236E, 236B+E, 214B+E, their fallbacks) takes the press from targeting: no impact
  if (F.aim && best.p.e && best.k.c && best.k.c.btns && best.k.c.btns.includes('E')) aimTake(F, best.p);
  if (best.k.m.type === 'xform') F.xUsedT = best.p.t;                     // (its 22 is spent: see readEvent)
  if (best.why) { gateNote(D, F, best.why); return true; }
  if (best.k.m.sys === 'dash') {
    const back = best.p.num ? [1, 4, 7].includes(best.p.num) : F.hold.x * F.dir < 0;
    if (ctx === 'cancel') noteRoot(F);
    F.mv = null;
    if (!dashStart(F, back ? -F.dir : F.dir)) setMode(F, airborne(F) ? 'air' : 'idle');
    return true;
  }
  doMove(D, F, O, best.k.m, best.p, ctx);
  return true;
}
// Kara: the kara move's command (6B) pressed with a kara target's motion done, then the target's button within
// the kara window (6B~A after 632146): the target comes out with the kara move's forward momentum. While that
// window is open, a press that would otherwise be something other than the kara move itself (an Overdrive, a
// special) waits, so a kara is never read as the Overdrive and no Tension is spent until it is settled.
function karaRead(D, F, O, P, ctx) {
  const K = F.C.kara; if (!K || ctx === 'guard' || ctx === 'pre') return null;
  const win = fr(K.kara) + 1e-6, f = F.dir, h = F.ih;
  const targets = K.karaInto.map(id => F.C.moves[id]).filter(Boolean);
  const tcmd = (T, b, ts) => T.cmds.find(c => !c.air && c.btns.length === 1 && (b == null || c.btns[0] === b) && ts.some(t => motionMatch(h, c.motion, f, t)));
  for (const p of P) {
    if (p.kind !== 'cmd' || p.e.up) continue;
    const kc = p.cands.find(k => k.m === K);
    if (!kc || !canDo(D, F, O, K, kc.c, ctx, p)) continue;
    for (const q of P) {
      if (q.kind !== 'cmd' || q.e.up || q.t - p.t < fr(1) - 1e-6 || q.t - p.t > win) continue;
      let pick = null;
      for (const T of targets) {
        const c = tcmd(T, q.e.b, [p.t, q.t]);
        if (c && canDo(D, F, O, T, c, 'neutral', q) && (!pick || T.score > pick.T.score)) pick = { T, c };
      }
      if (!pick) continue;
      F.pend = F.pend.filter(r => r !== p && r !== q && !(r.kind === 'cmd' && r.t >= p.t - SIM - 1e-9 && r.t <= q.t + 1e-9));
      if (ctx === 'cancel') noteRoot(F);
      doMove(D, F, O, pick.T, { ...q, kara: true }, ctx);
      return true;
    }
    // no target button yet: wait the window out if the press could still become one and would otherwise be
    // something other than the kara move
    if (D.simT - p.st < win && targets.some(T => tcmd(T, null, [p.t]))) {
      const top = p.cands.find(k => !k.m.sys && canDo(D, F, O, k.m, k.c, ctx, p));
      if (top && top.m !== K) return 'wait';
    }
  }
  return null;
}
// what the AI asks for by name: the move, and the command of it that fits the air or the ground
function doCand(F, id, ctx) {
  const m = SYSID[id] || F.C.moves[id]; if (!m || !m.cmds.length) return [];   // (a move with no command of its own: only its parent reaches it)
  const air = airborne(F) && ctx !== 'pre';
  return [{ m, c: m.cmds.find(c => !!c.air === air) || m.cmds[0] }];
}
// the move a cancel started from, for a Roman Cancel pressed as part of the same chord
function noteRoot(F) { if (F.mode === 'atk' && F.mv && (clock - F.rootT > SIM + fr(1))) { F.root = F.mv; F.rootT = clock; } }
let useN = 0;                            // each use of a move, for the repeat penalty
function doMove(D, F, O, m, p, ctx) {
  const prev = F.mode === 'atk' ? F.mv : null;
  if (riseSuper(F, m, ctx) && !(m.cmds || []).some(c => c.air)) { F.y = 0; F.vy = 0; F.vx = 0; fx.dust(V3().set(F.x, 0, DUEL_Z), 6); }
  if (F.emp && m.empower && F.C.moves[m.empower]) m = F.C.moves[m.empower];   // Overcharged: the move becomes its empowered one
  if (ctx === 'cancel') noteRoot(F);
  // cancelled out of a glide (a Streak): it ends here as it would have at its last frame, not carrying its speed on
  // (a glide's own follow-up keeps its speed: Ordeal's Hollow Grasp out of Hollow Drift is carried into them)
  if (prev && prev.gliding && !(Array.isArray(prev.follow) && prev.follow.includes(m.id))) endGlide(F, prev);
  if (m.cost) { battle.tension[F.side] -= m.cost; }
  if (m.res && m.res.cost && m.type !== 'summon') spendRes(F, m.res.cost);   // a summon pays when its creature appears
  if (m.aimCost) aimPay(F, m);                                            // Composure (Caprice)
  if (m.cool && m.coolAt !== 'commit') { const k = m.coolKey || m.id; F.cd[k] = m.st + m.ac + m.rc + fr(m.cool); (F.cdMax = F.cdMax || {})[k] = F.cd[k]; }   // its cooldown runs from the move's end (or from its commit: coolSet)
  const S = airborne(F) ? F.astr : F.str;
  let rb = false;
  if (NORMALS.includes(m.kind)) {
    if (prev && prev.v2 && NORMALS.includes(prev.kind) && (STRENGTH[m.btn] || 1) < (STRENGTH[prev.btn] || 1)) rb = true;
    S.set(m.id, (S.get(m.id) || 0) + 1);
  } else if (m.only !== 'follow') resetString(F);
  if (m.freshAir) resetAir(F);                                            // an air Streak: the air normals are fresh after it (spec Mechanic 02)
  if (m.stance !== F.stance && m.toStance === undefined) F.stance = null;
  const x = { ...m, uid: ++useN, ev: p && p.e ? p.e : null, rb, invW: m.invW, armorW: m.armorW ? { ...m.armorW } : null, onHit: m.onHit };
  if (x.modeSet && x.modeSet[F.emode]) Object.assign(x, x.modeSet[F.emode]);   // the energy mode's version of it (Ruckus)
  if (x.rush && rushOn(F)) Object.assign(x, x.rush);                          // ... and Sugar Rush's
  if (x.twi && twiOn(F)) Object.assign(x, x.twi);                             // ... and Eternal Twilight's (Elegy)
  if (m.type === 'emode' && ctx === 'cancel' && prev && !remixFree(prev, m)) rushMvUse(D, F, O, 'Remix');   // (the rush's extra cancel)
  if (m.type === 'emode' && ctx === 'cancel' && prev) x.conIn = !!(prev.hit || prev.blk || prev.conIn);   // (a Remix keeps the contact it came out of: 236A > Remix > dash)
  if (F.mvk.ffDelay && airborne(F) && m.cmds.some(c => c.motion && c.motion.name === '22')) F.pend = F.pend.filter(q => q.kind !== 'ffall');   // an air trap, not a fast fall
  if (prev && prev.perfect && m.perfSt != null) x.st = fr(m.perfSt);       // out of a Perfect absorb: the follow-up is quicker
  if (m.leap && !airborne(F)) x.gnd = true;
  // a kara cancel: the special carries the kara move's push through its start-up
  const K = F.C.kara;
  if (K && K.karaInto.includes(m.id) && ((p && p.kara) || (ctx === 'cancel' && prev && prev.id === K.id && karaWin(prev)))) {
    x.karaV = K.karaPush || 4; x.kara = 0; x.karaInto = null;
    floater(F.u, 'Kara', 'state', 0.15); if (D.train) D.train.kara = (D.train.kara || 0) + 1;
  }
  if (m.streak) streakUse(D, F, O, x);                                    // a Streak: counted in the combo
  if (m.formEnd && F.form && F.inst > 0) { x.formLeft = F.inst / F.instMax; formEnd(D, F, true); }   // the install's finisher spends what's left
  if (m.type === 'xform') xformBegin(D, F, O, x, ctx);                    // a change of form (a cancel holds the rival's hitstun)
  if (m.cgCost) F.cg = Math.max(0, F.cg - m.cgCost);                        // a move that spends Colossus gauge (Brace's Advance)
  if (m.repOf) repPay(D, F, x);                                             // a replicated technique's Essence (Palimpsest)
  if (m.instCost) instSpend(D, F, x);                                       // install time spent (the Abyssal Well, Reality Revision)
  if (m.resAll) F.res = 0;                                                  // the whole gauge (Spring Tide)
  if (m.spaceCost && ctx === 'cancel') { spendRes(F, m.spaceCost); if (D.train) D.train.spaceCost = { t: D.simT, id: m.id, paid: m.spaceCost }; }   // a teleport out of a move: Essence
  if (m.airAct && airborne(F)) { if (F.adash > 0) F.adash--; else F.jumps = Math.max(0, F.jumps - 1); }   // an air teleport uses an air action
  if (m.useAirDash && airborne(F)) F.adash = 0;                             // a strike that spends what's left of the air dash (Astral Rush)
  if (m.oncePerCombo) { const c = liveCombo(D, F, O); if (c) (c.once = c.once || new Set()).add(m.oncePerCombo === true ? m.id : m.oncePerCombo); }
  if (m.genesis) genesisAfter(D, F);                                        // Genesis Rewritten: the install, the Essence, the objects, all spent
  if (m.mark && m.type === 'blink') blinkMark(D, F, O, x);                  // where a teleport will come out, shown first
  if (m.followMax) x.advN = prev && prev.id === m.id ? (prev.advN || 1) + 1 : 1;
  if (F.inst > 0 && !F.instKind) {                                        // an install (Open Collection): faster summons and commands
    if (m.type === 'summon') x.rc = m.rc * INST.summonRc;
    if (m.need === 'command') x.st = Math.max(fr(2), m.st * INST.commandSt);
  }
  if (F.form && F.inst > 0 && F.form.rcK && (m.kind === 'special' || m.kind === 'ex')) x.rc = x.rc * F.form.rcK;   // Boiling Point: specials recover sooner
  if (m.halt && airborne(F)) { F.vx = 0; F.vy = 0; x.float = 0; }          // she stops dead in the air for it (Sublimation)
  if (m.drift && airborne(F)) { F.vx = F.dir * m.drift[0]; F.vy = m.drift[1]; }   // ... or drifts that way through it
  if (m.cue) cnCue(F);                                                    // a warning at its start (the dive grab: spec 30)
  if (m.air && airborne(F)) x.air = true; else if (m.kind === 'shield') x.air = airborne(F);
  if (m.airOnce && airborne(F)) F.aonce.add(m.airOnce === true ? m.id : m.airOnce);
  if (m.airMax && airborne(F)) { F.airN = F.airN || {}; const k = m.airKey || m.id; F.airN[k] = (F.airN[k] || 0) + 1; }
  if (m.kind === 'shield') { x.crouch = F.hold.down && !airborne(F); x.wind = x.crouch ? 'crouch' : (F.u.forms && F.u.forms[F.u.formI].guard) || F.u.d.guardPose || 'bash'; x.pose = x.wind; }
  if (ctx === 'guard' && m.kind === 'shield') battle.tension[F.side] -= TENSION.shieldBs;
  if (m.only === 'shield') F.shOk = 0;
  if (m.only === 'pshield') { F.pShOk = 0; F.shOk = 0; }
  if (F.mode === 'walk' && !airborne(F)) F.vx = 0;                      // a walk stops dead; a dash's momentum carries
  x.fromRun = !airborne(F) && (F.mode === 'dash' || (F.mode === 'idle' && Math.abs(F.vx) > 0.5));   // (all of it, into a move started from the run or its skid)
  if (F.aim) aimMoveStart(D, F, O, x);                                   // a move that ends targeting, or a Shield out of it
  begin(F, x);
  if (x.fall && airborne(F)) fallStart(F, O, x);
  if (m.flash) superFlash(D, F, m);
}
// a Remix the move under way allows anyway (its free list, or a special cancel): not the rush's extra cancel
function remixFree(cur, m) {
  const cn = cur.cancel || {}, con = cur.hit || cur.blk;
  if (Array.isArray(cn.free) && cn.free.includes(m.id) && cur.phase !== 'st') return true;
  return !!cn.sp && (!Array.isArray(cn.sp) || cn.sp.includes(m.id)) && (con || cn.sp === 'always');
}
// a move that drops out of the air (data fall: [vx, vy]; fallTo: 'behind' lands it just behind the rival)
function fallStart(F, O, m) {
  const [vx, vy] = m.fall, g = F.mvk.grav || 22;
  F.vy = vy; F.y = Math.max(F.y, 0.001);
  if (m.fallTo === 'behind') {
    const t = (vy + Math.sqrt(vy * vy + 2 * g * F.y)) / g, x = clamp(O.x + (Math.sign(O.x - F.x) || F.dir) * 0.95, -STAGE_X, STAGE_X);
    F.vx = (x - F.x) / Math.max(0.05, t);
  } else F.vx = F.dir * vx;
}
// the cancels out of the move under way
function tryCancel(D, F, O) {
  const m = F.mv; if (!m || m.kind === 'land' || m.sysMove || !m.v2) return;
  if (m.grabbed) return;
  if (tryCmd(D, F, O, 'cancel')) return;
  if (m.travelJc && !m.rj && m.phase !== 'st' && frameIn(m, m.travelJc.win) && (hasP(F, 'jump') || F.hold.up)) { takeP(F, 'jump'); rocketJump(D, F, O, m); return; }
  const cn = m.cancel || {}, con = m.hit || m.blk;
  // a Dust that hit: up for the homing jump
  if (m.homing && m.hit && F.homing > 0 && (hasP(F, 'jump') || F.hold.up)) { takeP(F, 'jump'); homingJump(F, O); return; }
  if (cn.jc && !m.shielded && (cn.jc === 'contact' ? con : m.hit) && m.phase !== 'st') {
    const p = takeP(F, 'jump'); if (p || F.hold.up) { jumpCancel(F, O); return; }
  }
  // (a dash it can't make, no air dash left, leaves the move as it was)
  if (cn.dc && con && hasP(F, 'dash')) { const p = takeP(F, 'dash'), m0 = F.mv; F.mv = null; if (!dashStart(F, p.dx)) F.mv = m0; else return; }
  // a Blight Burst that hit: the move its owner is in (in its recovery) can dash or jump out (Elegy, spec Mechanic 01)
  if (m.blDash && m.phase === 'rc') {
    if (hasP(F, 'dash')) { const p = takeP(F, 'dash'), m0 = F.mv; F.mv = null; if (dashStart(F, p.dx)) { blDashUse(D, F, 'dash'); return; } F.mv = m0; }
    if (hasP(F, 'jump') && (!airborne(F) || F.jumps > 0)) { takeP(F, 'jump'); jumpCancel(F, O); blDashUse(D, F, 'jump'); return; }
  }
  // Sugar Rush: one more movement cancel a combo, a dash, an air dash or a jump out of a move that made contact
  if (rushMvOk(D, F, O, m)) {
    if (hasP(F, 'dash')) { const p = takeP(F, 'dash'), m0 = F.mv; F.mv = null; if (dashStart(F, p.dx)) { rushMvUse(D, F, O, 'Dash'); return; } F.mv = m0; }
    if (hasP(F, 'jump') && (!airborne(F) || F.jumps > 0)) { takeP(F, 'jump'); jumpCancel(F, O); rushMvUse(D, F, O, 'Jump'); return; }
  }
}
// the system: Psych Burst and Roman Cancel, before anything else
function sysStep(D, F, O) {
  for (const p of F.pend) {
    if (p.kind !== 'cmd' && !(p.kind === 'do' && SYSID[p.id])) continue;
    const k = p.kind === 'do' ? { m: SYSID[p.id] } : p.cands.find(k => k.m.sys === 'burst' || k.m.sys === 'rc');
    if (!k || (k.m.sys !== 'burst' && k.m.sys !== 'rc')) continue;
    const ok = k.m.sys === 'burst' ? doBurst(D, F, O) : doRC(D, F, O);
    if (!ok) continue;
    F.pend = F.pend.filter(q => q === p ? false : !(q.kind === 'cmd' && Math.abs(q.t - p.t) <= SIM + 1e-9));
    return true;
  }
  return false;
}

/* --------------------------------------------------------------- moves -- */
function begin(F, m) {
  m.t = 0; m.phase = 'st'; m.hit = false; m.blk = false; m.tick = 0; m.got = -1; m.inT = clock;
  F.mv = m; setMode(F, 'atk');
  if (m.inv && !m.v2) F.inv = Math.max(F.inv, m.inv);
  if (m.v2 && m.toStance !== undefined && m.type !== 'buff') { F.stance = m.toStance; F.stanceT = 3; }
  F.u.poser.set(P_(m.wind) || F.u.stance, Math.max(0.04, Math.min(0.14, m.st * 0.8)));
  setFace(F.u, 'stern', 'flat');
}
function moveStep(D, F, O, dts) {
  const m = F.mv, u = F.u; m.t += dts;
  const lunge = m.lunge && !m.diving && !(m.stopOnHit && (m.hit || m.blk));
  // a run's momentum carries into the move started from it; a move cancelled out of that one lets what's left fade as on
  // the floor (rather than sliding on through a whole string). A move's own movement (a lunge, a glide, a leap, a kara
  // cancel's) is its own
  if (F.vx && !m.fromRun && !airborne(F) && m.phase !== 'rc' && !lunge && !m.karaV && !m.glide && !m.leap && !m.grabbed && !m.sc) { F.vx *= Math.exp(-10 * dts); if (Math.abs(F.vx) < 0.05) F.vx = 0; }
  if (m.burst && m.phase !== 'rc') { F.vy = Math.max(0, F.vy); if (airborne(F)) F.vy = 0.2; F.vx *= 0.8; }
  if (m.type === 'brake') F.vx *= Math.exp(-(m.brake || 11) * dts);
  if (m.stopOnHit && (m.hit || m.blk) && m.lunge && !airborne(F)) F.vx *= Math.exp(-18 * dts);
  // (a held charge waits where it is: no glide until it's let go)
  if (m.glide && !m.grabbed && !m.sc && !(m.hold && !m.charged && held(F, m.hold.btn) && (m.chg || 0) < fr(m.hold.max))) glideStep(F, m, O);
  // a Streak turns round once it is through them, so a cancel from there (c.C, another Streak) goes back at them
  if (m.turnRc && m.gdir && (O.x - F.x) * m.gdir < -0.3 && F.dir === m.gdir) F.dir = -m.gdir;
  if (m.airCancel && airborne(F) && (m.leapt || !m.leap) && m.phase !== 'rc' && takePress(F, m, m.airCancel.btn || 'D')) { airCancelDo(D, F, O, m); return; }
  if (m.type === 'meteor' && m.phase === 'ac') { meteorStep(D, F, O, m, dts); return; }
  if (m.phase === 'st') {
    if (m.onLand && airborne(F)) m.t = Math.min(m.t, m.st - fr(1));              // a landing attack waits for the floor
    if (m.type === 'vigil' && !(held(F, 'D') && held(F, 'E') && F.hold.down)) { floater(u, 'Ritual abandoned', 'miss', 0.2); endMove(F); setMode(F, 'crouch'); return; }
    if (lunge) F.vx = F.dir * m.lunge / (m.st + m.ac);
    else if (m.karaV && !m.leap && !airborne(F)) F.vx = F.dir * m.karaV;          // a kara cancel's momentum, through the start-up
    if (m.leap && !m.leapt && m.t >= fr(m.leap.at) - EPS) {
      // a jump during the start-up: the move comes down on them and lands
      m.leapt = true; F.vx = F.dir * (m.leap.vx + (m.karaV || 0) * 0.5); F.vy = m.leap.vy + (airborne(F) && F.mvk.upCarry ? Math.max(0, F.vy) * F.mvk.upCarry : 0); F.y = Math.max(F.y, 0.001);
      if (m.coolAt === 'commit') coolSet(F, m);                                // the leap commits it
      sfx.whoosh(); if (F.mvk.heavy) { fx.dust(V3().set(F.x, 0, DUEL_Z), 10); sfx.steam(); }
    }
    if (m.hold && !m.charged && m.t >= m.st - fr(1) - 1e-9) {
      // a hold move charges at the end of its start-up while the button stays down (hold.cancel's button calls it off)
      if (m.hold.cancel && takePress(F, m, m.hold.cancel.btn || 'D')) { holdCancelDo(D, F, m); return; }
      if (held(F, m.hold.btn) && (m.chg || 0) < fr(m.hold.max)) {
        m.chg = (m.chg || 0) + dts; m.t = m.st - fr(1); if (!airborne(F)) F.vx *= Math.exp(-14 * dts);   // (planted while it charges)
        if (!m.glow && m.chg >= fr(m.hold.lv2 || m.hold.max)) { m.glow = true; fx.burst(chest(u), [0xfff0b0, 0xffffff], 10, 1.5, 0.05, 0.3, -1); fx.ring(chest(u), 0xfff0b0, 1.1, 0.3); }
        if (m.hold.lv) { const n = holdLvAt(F, m); if (n > (m.lvShown || 1)) { m.lvShown = n; const c = m.hold.col || 0xc070ff; fx.burst(chest(u), [c, 0xff3040, 0xffffff], 10 + 6 * n, 1.6, 0.05, 0.3, -1); fx.ring(chest(u), c, 0.8 + 0.3 * n, 0.3); sfx.magic(); } }
        return;
      }
      if ((m.chg || 0) >= fr(m.hold.lv2 || m.hold.max) && m.onCharged) { Object.assign(m, m.onCharged); m.charged = true; floater(u, 'Charged', 'state st-launch', 0.2); }
      if (m.hold.lv) holdLevel(F, m);
      m.charged = true;
    }
    if (m.beam && m.beam.tele && !m.teled && m.t >= m.st - fr(m.beam.tele) - EPS) { m.teled = true; beamTele(F, m); }   // a beam's thin line first
    // a tap or a hold (data tapHold): the button still down at that frame gives the held version (214[A], 214[B])
    if (m.tapHold && !m.tapDone && m.t >= fr(m.tapHold.at) - EPS) {
      m.tapDone = true;
      if (m.ev && m.ev.b && F.hold.btn[m.ev.b] === m.ev.t) { Object.assign(m, m.tapHold.set); m.tapHeld = true; if (m.tapHold.name) floater(u, m.tapHold.name, 'state', 0.15); if (D.train) D.train.tapHold = { t: D.simT, id: m.id }; }
    }
    if (m.type === 'tele' && twiOn(F)) teleSel(F, m);                         // the install's choice of moth (Elegy)
    if (m.t >= m.st - EPS) activate(D, F, O, m);
  }
  if (m.phase === 'ac') {
    if (lunge) F.vx = F.dir * m.lunge / (m.st + m.ac);
    if (m.grabbed) { throwStep(D, F, O, m, dts); return; }
    if (m.type === 'tele') teleHold(F, m);                                   // gone: she waits where she'll appear
    if (m.type === 'vigil' && vigilStep(D, F, O, m)) return;
    if (m.throwing && !m.grabbed && !m.missed) { if (throwTry(D, F, O, m)) return; }
    if (m.type === 'recon') reconStep(D, F, m, dts);                          // Reconstruction: the recoverable part comes back
    if (m.type === 'recharge') rechargeStep(D, F, O, m, dts);                  // Wind the Watch: cues while held
    else if (m.type === 'focus') focusStep(D, F, O, m, dts);                   // Between Acts: Composure while held
    if (m.melee) {
      const n = m.hits || 1, k = Math.max(0, Math.min(n - 1, Math.floor((m.t - m.st + EPS) / (m.ac / n))));
      if (k !== m.tick) { m.tick = k; if (m.alt && n > 1) u.poser.set(P_(k & 1 ? m.alt : m.pose), 0.04, true); }
      if (m.got !== m.tick) tryHit(D, F, O, m);
      if (m.breakShots) shotBreak(D, F, m);
    }
    if (m.diving && !airborne(F)) m.t = m.st + m.ac;
    if (m.holdAc && m.t >= m.st + m.ac - fr(1) - EPS && m.ac < fr(m.holdAc.max) - EPS && m.ev && held(F, m.holdAc.btn || m.ev.b) && !m.holdLet) {
      // a held stance stays up (to holdAc.max active frames); each frame held adds recovery, and its cooldown waits
      const k = Math.min(dts, fr(m.holdAc.max) - m.ac); m.ac += k; m.held = (m.held || 0) + k;
      const kr = m.refl ? 0 : k * (m.holdAc.rcK ?? 0.5); m.rc += kr;
      if (m.cool && m.coolAt !== 'commit') { const ck = m.coolKey || m.id; F.cd[ck] = (F.cd[ck] || 0) + k + kr; if (F.cdMax) F.cdMax[ck] = (F.cdMax[ck] || 0) + k + kr; }
    } else if (m.holdAc && m.ev && !held(F, m.holdAc.btn || m.ev.b)) m.holdLet = true;
    if (m.stream && m.held > 0 && !m.holdLet) streamStep(D, F, m);              // a held volley: a shot a stock while held
    // a stance he can walk in (data absorb.walk: a share of his walk; Brace)
    if (m.absorbing && m.absorb && m.absorb.walk && !airborne(F)) { F.vx = (F.hold.x || 0) * F.mvk.walk * m.absorb.walk; u.run = Math.abs(F.vx) > 0.05; }
    if (F.mode === 'atk' && F.mv === m && m.t >= m.st + m.ac - EPS && !(m.diving && airborne(F))) {
      if (m.hopOut) { hopOut(D, F, O, m); return; }                              // a movement special: off she goes
      m.phase = 'rc'; if (!airborne(F)) F.vx = 0;
      if (m.type === 'tele') teleArrive(D, F, O, m);                           // ... and there she is
      if (m.type === 'recon') reconEnd(D, F, m);
      if (m.turnRc && Math.abs(O.x - F.x) > 0.08) F.dir = Math.sign(O.x - F.x);   // a Streak that went through them turns round
      if (m.type === 'vigil') vigilDone(D, F, O, m);
      if (m.throwing && !m.grabbed) { m.missed = true; floater(u, 'Whiff', 'miss', 0.2); }
      later(0.25, () => u.alive && setFace(u, 'open', 'flat'));
    }
  } else if (m.phase === 'rc') {
    if (!airborne(F)) F.vx *= Math.exp(-12 * dts);
    if (m.t >= m.st + m.ac + m.rc - EPS) endMove(F);
  }
  // a rising launcher takes you up after them (a multi-hit one once its last hit has landed)
  if (F.mv === m && m.follow === true && m.hit && !m.followed && m.t >= m.hitT + 0.05 && (m.tick || 0) >= (m.hits || 1) - 1 && m.got === m.tick) {
    m.followed = true;
    // "launched into the air alongside him": up at their speed, or faster when they were already above him (a juggle), so
    // that the top of his rise is just under the top of theirs
    const gO = (O.mvk.grav || 22) * 0.92 * (O.gs || 1), gF = F.mvk.grav || 22, topO = O.y + Math.max(0, O.vy) ** 2 / (2 * gO);
    F.vy = Math.max(7, O.vy * 0.97, Math.sqrt(Math.max(0, 2 * gF * (topO - 0.4 - F.y)))); F.y = Math.max(F.y, 0.001); F.vx = O.vx + (Math.sign(O.x - F.x) || F.dir) * clamp((Math.abs(O.x - F.x) - 0.8) * 3, 0.4, 3);
    if (Math.abs(O.x - F.x) > 0.05) F.dir = Math.sign(O.x - F.x);       // (he goes up facing them, even off a hit just behind him)
    F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash; resetAir(F); F.mv = null; resetString(F);
    F.airFrom = m.airTag || (m.rise ? 'rise' : 'follow');            // (airAfter: a confirm from the rising hit)
    setMode(F, 'air');
  }
}
// a held move with charge levels (data hold.lv: [{ at: frames, set: {...}, name }], highest reached wins; the
// awakened reach them sooner by hold.awakeK, and add a level's awake: {...})
function holdLvAt(F, m) {
  const k = F.awake && m.hold.awakeK ? m.hold.awakeK : 1, c = m.chg || 0;
  let n = 1; m.hold.lv.forEach((L, i) => { if (c >= fr(L.at * k) - 1e-9) n = i + 2; });
  return n;
}
function holdLevel(F, m) {
  const n = holdLvAt(F, m); m.chgLv = n;
  if (n < 2) return;
  const L = m.hold.lv[n - 2];
  lvSet(m, L.set); if (F.awake && L.awake) lvSet(m, L.awake);
  floater(F.u, L.name || 'Level ' + n, 'state st-launch', 0.2);
}
// a charge level's settings, read as the move's own data is (engine.js compiles those): its frames are frames, and
// blockstun, hitstun, hitstop and the attack level take the places the engine reads them from
function lvSet(m, S) {
  if (!S) return;
  Object.assign(m, S);
  if (S.rc != null) m.rc = fr(S.rc);
  if (S.blockstun != null) m.blockstunF = S.blockstun;
  if (S.hitstun != null) m.hitstunF = S.hitstun;
  if (S.hitstop != null) m.hitstopF = S.hitstop;
  if (S.lv != null) m.L = LEVELS[Math.max(0, Math.min(4, S.lv))];
}
// a glide (data glide: { dx, from, to }: metres forward over those frames; a negative dx goes back): the body slides
// across the floor, through the rival while ghostW frames last, and stops at the wall
function glideStep(F, m, O) {
  const g = m.glide, f = frameOf(m), n = fr(g.to - g.from + 1);
  const d = m.turnRc ? (m.gdir ??= F.dir) : F.dir;                    // a Streak keeps its line when he turns round in it
  // (glide.drag: a hit carries them on in front of him to the end of the travel, to the wall if it's in reach; there the
  // move is over and glide.wallRc, if given, is its recovery)
  const drag = g.drag && m.hit && !m.blk && O && HURT.concat('tumble').includes(O.mode) && !m.rj;
  if (g.stop && (m.hit || m.blk) && !drag) { if (m.gliding) { m.gliding = false; m.gv = F.vx; F.vx = 0; } return; }   // (glide.stop: it stops on contact; a rocket jump still has its speed)
  if (drag && f >= g.from && f <= g.to) {
    m.dragGap ??= clamp(Math.abs(O.x - F.x), 0.6, 1.1);
    const wall = Math.abs(O.x) >= STAGE_X - 0.02 && Math.sign(O.x) === d;
    // at the wall the punch is over: his recovery starts from there
    if (wall) { F.x = O.x - d * m.dragGap; F.vx = 0; m.gliding = false; m.gv = d * g.dx / n; if (m.phase === 'ac') { m.t = Math.max(m.t, m.st + m.ac - EPS); if (g.wallRc != null) m.rc = Math.min(m.rc, fr(g.wallRc)); } return; }
    if ((O.x - F.x) * d < m.dragGap) O.x = clamp(F.x + d * m.dragGap, -STAGE_X, STAGE_X);   // (their own speed is kept for after)
  }
  if (f >= g.from && f <= g.to) {
    F.vx = d * g.dx / n; m.gliding = true; if (rnd() < 0.8) glideTrail(F, m);
    // a glide with dy goes up or down too (a rising or diving Streak): no gravity on the way, and a downward one
    // that meets the floor stops there
    if (g.dy) { F.vy = g.dy / n; if (g.dy > 0) F.y = Math.max(F.y, 0.001); }
  }
  else if (m.gliding && f > g.to) { m.gliding = false; F.vx = (g.carry || 0) * d; if (g.dy) F.vy = g.vyEnd ?? 0; }
}
function glideTrail(F, m) {
  const c = m.trailCol || [0x1a1020, 0x4a1a5a, 0x8a2a3a];
  fx.spawn(V3().set(F.x + (rnd() - 0.5) * 0.3, F.y + 0.3 + rnd() * 1.5, DUEL_Z), { v: V3().set(-F.dir * 1.5, 0.4, 0), col: c[(rnd() * c.length) | 0], size: 0.09, life: 0.35, g: -0.5, drag: 2 });
}
const ghosting = F => F.mode === 'atk' && F.mv && F.mv.ghostW && frameIn(F.mv, F.mv.ghostW);
// A hidden ritual (data type 'vigil'; the ascetic's Vigil of Seven Stones, spec section 21): hold 2+D+E through the
// start-up (let go and it's abandoned), then he sits for the active frames, open to anything: a hit ends it, and so
// does pressing D again. If it runs its course he is awakened for the rest of the round (F.awake: moves with
// awake: true, faster charges, the awakened stance and aura). Once a round; Options can turn hidden techniques off
function vigilBegin(D, F, O, m) {
  m.dUp = false; F.vst = { t: 0, on: true };
  const ch = F.u.rig.parts.chain; if (ch) ch.visible = false;
  fx.ring(worldOf(F.u), 0x6a2a8a, 1.4, 0.5); sfx.magic();
  floater(F.u, 'Vigil of Seven Stones', 'state st-launch', 0.4);
  if (D.train) D.train.vigil = { t: D.simT, state: 'begun' };
}
function vigilStep(D, F, O, m) {
  if (!held(F, 'D')) m.dUp = true;
  else if (m.dUp) {                                                       // D again: he stands, the ritual broken
    floater(F.u, 'Ritual broken', 'miss', 0.2); if (D.train) D.train.vigil = { t: D.simT, state: 'broken' };
    m.t = m.st + m.ac; m.phase = 'rc'; m.rc = fr(20); return true;
  }
  return false;
}
function vigilDone(D, F, O, m) {
  F.awake = true; F.vigil = true; const u = F.u; u.awake = true;
  if (u.d.awakeStance && STANCE[u.d.awakeStance]) { u.stance0 = u.stance0 || u.stance; u.stance = STANCE[u.d.awakeStance]; }
  if (u.rig.parts.emblem) u.rig.parts.emblem.visible = true;
  if (F.vst) F.vst.snap = 0;
  const c = chest(u);
  fx.burst(c, [0x7a2ad0, 0xff3040, 0x1a0c22, 0xffffff], 70, 6, 0.12, 1.0); fx.ring(worldOf(u), 0xb050ff, 4, 0.6); fx.ring(worldOf(u), 0xff3040, 2.6, 0.45);
  fx.rise(worldOf(u), [0x7a2ad0, 0xff3040, 0x1a0c22], 40, 4.5, 1.6);
  sfx.boom(); sfx.art(); shake(0.5); hitstop = Math.max(hitstop, fr(14));
  floater(u, 'Awakened', 'state big burstf', 0.7);
  if (D.train) D.train.vigil = { t: D.simT, state: 'awakened' };
}
// the seven stones of his chain rise and circle him while he sits, and snap back when it ends, however it ends
const STONE_GEO = new THREE.BoxGeometry(0.16, 0.16, 0.06), STONE_MAT = new THREE.MeshLambertMaterial({ color: 0x6e675c });
function vigilStones(D, F, dts) {
  const V = F.vst, m = F.mv, on = F.mode === 'atk' && m && m.type === 'vigil' && m.phase === 'ac';
  if (!V.mesh) { V.mesh = []; for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(STONE_GEO, STONE_MAT); o.scale.setScalar(i === 3 ? 1.35 : 1); scene.add(o); V.mesh.push(o); } }
  V.t += dts;
  if (!on && V.snap == null) V.snap = 0;
  const neck = worldOf(F.u, 'torso'); neck.y += 0.55;
  if (V.snap != null) V.snap += dts;
  const lift = Math.min(1, V.t / 1.2), back = V.snap != null ? Math.min(1, V.snap / 0.18) : 0;
  V.mesh.forEach((o, i) => {
    const a = i / 7 * TAU + V.t * 0.9, r = 0.95 + Math.sin(V.t * 1.3 + i) * 0.08, y = 0.4 + lift * (1.1 + Math.sin(V.t * 2 + i * 0.9) * 0.15);
    const x = F.x + Math.cos(a) * r * lift, z = DUEL_Z + Math.sin(a) * r * lift;
    o.position.set(lerp(x, neck.x, back), lerp(y, neck.y, back), lerp(z, neck.z, back)); o.rotation.set(V.t * 1.7 + i, V.t * 2.3, 0);
    if (fxLevel() > 0 && rnd() < 0.08) fx.spawn(o.position, { col: rnd() < 0.5 ? 0x7a2ad0 : 0x3a2a40, size: 0.05, life: 0.4, g: -0.4, drag: 2 });
  });
  if (back >= 1) { for (const o of V.mesh) scene.remove(o); F.vst = null; const ch = F.u.rig.parts.chain; if (ch) ch.visible = true; sfx.clank(); }
}
function endMove(F) {
  const m = F.mv; F.mv = null; freed(F); partsFold(F);
  // a held turn ends with the move, unless the move just won the round with its own victory to come (finWin)
  const fin = battle && battle.duel && battle.duel.finisher;
  if (F.yawHold != null && !(fin && fin.side === F.side)) { F.yawHold = null; const e = F.u.rig.parts.emblem; if (e && !F.awake) e.visible = false; }
  if (!airborne(F)) resetString(F);
  // rising and diving specials leave you falling until you land
  if (airborne(F)) setMode(F, m && (m.rise || m.diving || m.hop || m.special || m.burst) && !(m.endAir && (m.hit || m.endAir === 'always')) ? 'fall' : 'air');
  else setMode(F, 'idle');
}
// a move's own effect as it goes active (data fx): Ordeal's embers, kiln bursts, eruptions and pillar
// the striking hand where the strike puts it (the pose has only just been set: snap to it, as a contact does)
const strikeHand = (F, m, fitted) => { if (!fitted) F.u.poser.finish(); return palmOf(F.u, m.by === 'armL' ? 'L' : 'R') || chest(F.u); };
const MFX = {
  emberHit(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0xff3040, 0x7a2ad0, 0x1a0c22], 10, 1.6, 0.05, 0.3, 0); },
  kiln(D, F, O, m) {
    const at = V3().set(F.x + F.dir * (m.reach || 1.2) * 0.85, F.y + 1.25 * (F.hh || 1), DUEL_Z);
    fx.burst(at, [0x7a2ad0, 0xff3040, 0x1a0c22, 0xffb0a0], 22, 3.4, 0.08, 0.45); fx.ring(at, 0x9a2ad0, 1.6, 0.3); sfx.magic();
  },
  kilnBig(D, F, O, m) {
    const at = V3().set(F.x + F.dir * (m.reach || 1.2) * 0.85, F.y + 1.25 * (F.hh || 1), DUEL_Z);
    fx.burst(at, [0x7a2ad0, 0xff3040, 0x1a0c22, 0xffd0c0], 36, 4.6, 0.1, 0.55); fx.ring(at, 0xff3040, 2.4, 0.35); fx.ring(at, 0x9a2ad0, 1.4, 0.25); sfx.boom(); shake(0.25);
  },
  eruption(D, F, O, m, fitted) {
    const h = strikeHand(F, m, fitted);
    fx.burst(h, [0xff3040, 0x7a2ad0, 0x1a0c22, 0xffd0c0, 0xffffff], 44, 5.2, 0.1, 0.6, 0); fx.ring(h, 0xff3040, 2.6, 0.4); sfx.boom(); shake(0.3);
  },
  // Caprice: False Exit leaves him standing where he was, for a moment; Falling Star bursts under him (the area drawn is
  // the hitbox: reach either side, yLo..yHi round him)
  capEcho(D, F, O, m) { echoShow(F, m, { x: F.x, pose: F.u.stance, t: 0.5 }); fx.burst(chest(F.u), [0xfff6d8, 0xffd870], 8, 1.2, 0.04, 0.3, 0); sfx.whoosh(); },
  fallingStar(D, F, O, m) {
    const r = m.reach || 0.75, y0 = F.y + (m.yLo ?? -1.3), y1 = F.y + (m.yHi ?? 0.2), cy = (y0 + y1) / 2, at = V3().set(F.x, Math.max(0.1, cy), DUEL_Z);
    fx.burst(at, [0xfff6d8, 0xffd870, 0x8ad8ff, 0xffffff], 34, 3.0, 0.07, 0.35, 0); fx.ring(at, 0xffd870, r * 2.2, 0.3); fx.ring(at, 0xffffff, r * 1.2, 0.2);
    for (const k of [-1, -0.5, 0, 0.5, 1]) fx.spawn(V3().set(F.x + k * r, Math.max(0.05, lerp(y0, y1, 0.5 + 0.4 * Math.cos(k * 2))), DUEL_Z), { col: 0xffffff, size: 0.12, life: 0.25, g: 0 });
    sfx.magic(); shake(0.08);
  },
  // Exodus (violet and black): the Cantor's energy strikes are drawn over their hitboxes (area: an arc up through the
  // box, a line out to its reach, a column in front of him); the Colossus's fists hit with heavy violet shockwaves, and a
  // Smite's wave runs on from the fist to the end of its reach
  exArc(D, F, O, m) { exArcFx(F, m, 1, 18); sfx.whoosh(); },
  exArcBig(D, F, O, m) { exArcFx(F, m, 1, 26); sfx.whoosh(); sfx.magic(); },
  exArcDown(D, F, O, m) { exArcFx(F, m, -1, 18); sfx.whoosh(); },
  exLine(D, F, O, m) { exLineFx(F, m, 1); sfx.magic(); },
  exLineBig(D, F, O, m) { exLineFx(F, m, 1.6); sfx.magic(); sfx.whoosh(); },
  exColumn(D, F, O, m) { exColFx(F, m, 1); sfx.magic(); },
  exColumnBig(D, F, O, m) { exColFx(F, m, 1.5); sfx.magic(); sfx.boom(); shake(0.12); },
  exColumnFwd(D, F, O, m) { exColFx(F, m, 1.3, true); sfx.magic(); sfx.boom(); shake(0.15); },
  exSlam(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [EXO_COL, EXO_PALE, 0x1a0c22], 14, 2.2, 0.06, 0.35, 0); fx.ring(h, EXO_COL, 1.1, 0.25); },
  exSlamBig(D, F, O, m) {
    const h = strikeHand(F, m), x = V3().set(F.x + F.dir * (m.reach || 1.4) * 0.8, 0.05, DUEL_Z);
    if (fxLevel() > 0) { fx.burst(h, [EXO_COL, EXO_PALE, 0x000000, 0xffffff], 26, 3.6, 0.09, 0.5, 0); fx.ring(x, EXO_COL, 2.4, 0.4); fx.dust(x, 14, 0x3a2a4a); }
    sfx.boom(); shake(0.22);
  },
  exHeavy(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [EXO_COL, EXO_PALE, 0x000000], 18, 3, 0.08, 0.4, 0); fx.ring(h, EXO_COL, 1.5, 0.3); sfx.thud(); },
  exSmite(D, F, O, m) { exSmiteFx(F, m, 1); sfx.whoosh(); sfx.magic(); },
  exSmiteBig(D, F, O, m) { exSmiteFx(F, m, 1.6); sfx.boom(); shake(0.2); },
  exShatter(D, F, O, m) {
    const x0 = F.x + F.dir * 0.8;
    if (fxLevel() > 0) for (let i = 0; i < 9; i++) { const x = V3().set(x0 + F.dir * i * 0.22, 0.05, DUEL_Z); fx.burst(x, [EXO_COL, 0x3a2a4a, EXO_PALE], 4, 2.2, 0.08, 0.4, 8); }
    fx.ring(V3().set(x0, 0.05, DUEL_Z), EXO_COL, 3, 0.45); fx.dust(V3().set(x0, 0, DUEL_Z), 24, 0x3a2a4a); sfx.boom(); sfx.thud(); shake(0.4);
  },
  exDrift(D, F, O, m) { echoShow(F, m, { x: F.x, pose: F.u.stance, t: 0.4, col: 'lilac' }); if (fxLevel() > 0) fx.ring(chest(F.u), EXO_COL, 1.0, 0.25); sfx.whoosh(); },
  exPhase(D, F, O, m) { echoShow(F, m, { x: F.x, pose: F.u.stance, t: 0.5, col: 'lilac' }); if (fxLevel() > 0) { fx.burst(chest(F.u), [EXO_COL, 0x000000, EXO_PALE], 22, 3, 0.07, 0.4, 0); fx.ring(chest(F.u), EXO_COL, 1.6, 0.3); } sfx.magic(); sfx.whoosh(); },
  exGrey(D, F, O, m) { document.body.classList.add('mono'); later(1.4, () => document.body.classList.remove('mono')); if (fxLevel() > 0) fx.ring(chest(F.u), EXO_COL, 2.4, 0.5); sfx.art(); },
  exVoid(D, F, O, m) { if (fxLevel() > 0) { for (const r of [1.4, 2.0, 2.6]) fx.ring(V3().set(F.x - F.dir * 0.3, F.y + 1.6, DUEL_Z), EXO_COL, r, 0.6); fx.rise(worldOf(F.u), [EXO_COL, EXO_PALE], 20, 3, 0.6); } sfx.magic(); },
  exDom(D, F, O, m) { if (fxLevel() > 0) { fx.rise(worldOf(F.u), [EXO_COL, EXO_PALE, 0xffffff], 26, 3.4, 0.6); fx.ring(chest(F.u), EXO_PALE, 2, 0.4); } sfx.art(); },
  exRequiem(D, F, O, m) { flashBody('housedim', 0.9); if (fxLevel() > 0) { fx.burst(chest(F.u), [EXO_COL, 0x000000, EXO_DARK], 50, 5, 0.1, 0.8, 0); fx.ring(V3().set(F.x, 0.05, DUEL_Z), EXO_COL, 3.6, 0.6); } sfx.boom(); sfx.art(); shake(0.3); },
  exWave(D, F, O, m) { exColFx(F, { ...m, reach: m.reach || 2 }, 1.2); if (fxLevel() > 0) fx.ring(V3().set(F.x, 0.05, DUEL_Z), EXO_PALE, (m.reach || 2) * 2, 0.4); sfx.boom(); shake(0.25); },
  // Halcyon (jade light): a Streak leaves an afterimage where it began; his hits spark jade; Still Water is a ripple
  // round him; the crescents are a wheel of light round him (area: the wheel is the hitbox, reach either side); Jade
  // Wings' normals are arcs of light out to their reach (area: the arcs fill the hitbox in front)
  streak(D, F, O, m) {
    echoShow(F, m, { x: F.x, pose: F.u.stance, t: 0.35, col: 'jade' }); sfx.whoosh();
    if (fxLevel() > 0) { fx.ring(chest(F.u), 0x3cffa0, 0.7, 0.2); fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4], 8, 1.4, 0.04, 0.25, 0); }
  },
  phantomStreak(D, F, O, m) {
    MFX.streak(D, F, O, m);
    if (fxLevel() > 0) for (const k of [0.4, 0.8, 1.2]) fx.spawn(V3().set(F.x - F.dir * k, F.y + 1.1, DUEL_Z), { col: 0xc8ffe4, size: 0.5 - k * 0.2, life: 0.3, g: 0, drag: 3 });
  },
  jadeHit(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0x3cffa0, 0xc8ffe4, 0x1a6a4a], 10, 1.6, 0.05, 0.3, 0); },
  jadeBurst(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0x3cffa0, 0xc8ffe4, 0xffffff], 20, 2.6, 0.07, 0.4, 0); fx.ring(h, 0x3cffa0, 1.2, 0.25); },
  stillWater(D, F, O, m) {
    if (fxLevel() > 0) { fx.ring(chest(F.u), 0x3cffa0, 1.1, 0.35); fx.ring(V3().set(F.x, 0.04, DUEL_Z), 0xc8ffe4, 1.4, 0.5); fx.burst(strikeHand(F, { ...m, by: 'armL' }), [0xc8ffe4, 0x3cffa0], 8, 0.8, 0.04, 0.3, 0); }
    sfx.magic();
  },
  halEcho(D, F, O, m) { echoShow(F, m, { x: F.x, pose: F.u.stance, t: 0.45, col: 'jade' }); if (fxLevel() > 0) fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4], 8, 1.2, 0.04, 0.3, 0); sfx.whoosh(); },
  crescentRing(D, F, O, m) {
    const r = m.reach || 1.3, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.6), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    if (fxLevel() > 0) for (let a = 0; a < 28; a++) {
      const t = a / 28 * TAU;
      for (const k of [0.6, 1]) fx.spawn(V3().set(F.x + Math.cos(t) * r * k, Math.max(0.05, cy + Math.sin(t) * hh * k), DUEL_Z), { v: V3().set(-Math.sin(t) * 3, Math.cos(t) * 3, 0), col: k < 1 ? 0xc8ffe4 : 0x3cffa0, size: 0.1, life: 0.3, g: 0, drag: 2 });
    }
    fx.ring(V3().set(F.x, cy, DUEL_Z), 0x3cffa0, r * 2, 0.3); sfx.magic(); sfx.whoosh();
  },
  starRing(D, F, O, m) {
    const at = V3().set(F.x - F.dir * 0.4, F.y + 1.4, DUEL_Z);
    if (fxLevel() > 0) { fx.ring(at, 0x3cffa0, 2.2, 0.6); fx.ring(at, 0xc8ffe4, 1.4, 0.5); for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; fx.spawn(V3().set(at.x + Math.cos(t) * 1.1, at.y + Math.sin(t) * 1.1, DUEL_Z), { col: 0xe0fff0, size: 0.16, life: 0.6, g: 0 }); } }
    sfx.magic();
  },
  wingsOpen(D, F, O, m) { if (fxLevel() > 0) { fx.rise(worldOf(F.u), [0x3cffa0, 0xc8ffe4, 0xff9a3a], 30, 4, 0.5); fx.ring(chest(F.u), 0x3cffa0, 3, 0.6); } sfx.boom(); shake(0.2); },
  wingArc(D, F, O, m) {
    const r = m.reach || 1.4, y0 = F.y + (m.yLo ?? 0.3), y1 = F.y + (m.yHi ?? 1.9), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    if (fxLevel() > 0) for (let a = 0; a <= 16; a++) {
      const t = (a / 16 - 0.5) * Math.PI;                                      // from below to above, out in front
      for (const k of [0.45, 0.75, 1]) fx.spawn(V3().set(F.x + F.dir * Math.cos(t) * r * k, Math.max(0.05, cy + Math.sin(t) * hh * k), DUEL_Z), { v: V3().set(F.dir * 1.2, 0, 0), col: k === 1 ? 0x3cffa0 : k > 0.5 ? 0xc8ffe4 : 0xffffff, size: 0.11, life: 0.22, g: 0, drag: 3 });
    }
    sfx.whoosh();
  },
  plungeArc(D, F, O, m) { if (fxLevel() > 0) { fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4, 0xff9a3a], 24, 3, 0.08, 0.45, 0); fx.ring(chest(F.u), 0x3cffa0, 1.8, 0.35); } sfx.magic(); },
  // Crucible: orange energy off the gauntlet (blue-white when Tempered or an EX/super), a punch into the floor, the guard
  forgeHit(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m), b = F.emp; fx.burst(h, b ? [0x58c8ff, 0xe0f6ff, 0xffffff] : [0xff9a3a, 0xffd08a, 0x6a4a2a], 12, 1.8, 0.05, 0.3, 0); },
  forgeHitE(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0x58c8ff, 0xe0f6ff, 0xff9a3a, 0xffffff], 22, 2.8, 0.07, 0.4, 0); fx.ring(h, 0x58c8ff, 1.3, 0.25); sfx.magic(); },
  forgeHitBig(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0xff9a3a, 0xffd08a, 0xffffff, 0x6a4a2a], 30, 3.8, 0.09, 0.5, 0); fx.ring(h, 0xff9a3a, 2.0, 0.3); sfx.boom(); },
  anvilHit(D, F, O, m) { if (fxLevel() === 0) return; const h = strikeHand(F, m); fx.burst(h, [0xff9a3a, 0xffd08a, 0x7a6a58], 16, 2.4, 0.07, 0.35, 0); },
  quench(D, F, O, m) {
    if (fxLevel() > 0) { const h = strikeHand(F, { ...m, by: 'armR' }); fx.ring(h, F.emp ? 0x58c8ff : 0xff9a3a, 1.2, 0.3); fx.burst(h, [0xff9a3a, 0x58c8ff, 0xffffff], 10, 1.2, 0.04, 0.3, 0); }
    sfx.clank();
  },
  quenchEX(D, F, O, m) { MFX.quench(D, F, O, m); if (fxLevel() > 0) { fx.ring(chest(F.u), 0x58c8ff, 2.0, 0.4); fx.rise(worldOf(F.u), [0x58c8ff, 0xe0f6ff], 14, 3, 0.5); } sfx.art(); },
  groundZero(D, F, O, m) {
    const r = m.reach || 1.6, at = V3().set(F.x, 0.05, DUEL_Z);
    fx.ring(at, 0xff9a3a, r * 2, 0.4); fx.ring(at, 0xffd08a, r * 1.3, 0.3); fx.dust(V3().set(F.x, 0, DUEL_Z), 22, 0x7a6a58);
    if (fxLevel() > 0) for (const k of [-0.9, -0.5, 0.5, 0.9]) fx.rise(V3().set(F.x + k * r, 0, DUEL_Z), [0xff9a3a, 0xffd08a, 0x5a4a3a], 10, 4, 0.3);
    sfx.boom(); shake(0.2);
  },
  shatter(D, F, O, m) {
    const r = m.reach || 2.2, at = V3().set(F.x, 0.05, DUEL_Z);
    fx.ring(at, 0x58c8ff, r * 2, 0.5); fx.ring(at, 0xff9a3a, r * 1.6, 0.45); fx.ring(at, 0xffffff, r, 0.3); fx.dust(V3().set(F.x, 0, DUEL_Z), 30, 0x7a6a58);
    if (fxLevel() > 0) for (const k of [-0.95, -0.6, -0.25, 0.25, 0.6, 0.95]) fx.rise(V3().set(F.x + k * r, 0, DUEL_Z), [0xff9a3a, 0x58c8ff, 0xffd08a, 0x5a4a3a], 12, 6, 0.3);
    sfx.boom(); sfx.wall(); shake(0.3);
  },
  willAura(D, F, O, m) { if (fxLevel() > 0) { fx.rise(worldOf(F.u), [0x58c8ff, 0xe0f6ff, 0xff9a3a], 34, 4.5, 0.55); fx.ring(chest(F.u), 0x58c8ff, 3, 0.6); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0x58c8ff, 2.6, 0.5); } sfx.art(); sfx.boom(); shake(0.25); },
  pillar(D, F, O, m) {
    // the columns stand out to the move's reach on both sides (it is an area hit: the drawn pillar is what touches them)
    const r = m.reach || 1.6;
    for (const k of [-0.95, -0.6, -0.2, 0.2, 0.6, 0.95]) fx.rise(V3().set(F.x + k * r, 0, DUEL_Z), [0xff3040, 0x7a2ad0, 0x1a0c22, 0xffd0c0], 14, 7, 0.35);
    fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xff3040, 2.6, 0.5); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0x7a2ad0, 1.6, 0.4); fx.dust(V3().set(F.x, 0, DUEL_Z), 24, 0x6c6864); sfx.boom();
  },
};
// Palimpsest's move effects (docs/characters/palimpsest.md): water turquoise, fire violet with a white heart, lightning
// silver, wind pale rings, gravity dark ripples, absorption drawn inward, space fractured glass, the copies gold geometry.
// A table: where (hand: the striking hand; chest; feet; reach: where the blow lands; foe: on the rival; above: over the
// rival), what (burst, ring, rise, in: drawn inward), the colours, how many, a ring's size, a sound
const PSC = { W: 0x2ad8c8, V: 0x8a5ae8, I: 0x2a0e52, S: 0xd8dce8, M: 0xe03aa0, G: 0xe8c878, H: 0xffffff, D: 0x6a2ad0 };
const PSFX = {
  psSpark: ['hand', 'burst', 'VSH', 8], psPalmBurst: ['hand', 'burst ring', 'VHS', 14, 1.0], psAppendageUp: ['reach', 'rise', 'IVW', 20], psCrescentArc: ['hand', 'burst ring', 'WVH', 14, 1.1],
  psFist: ['hand', 'burst ring', 'IVH', 16, 1.2], psFistBig: ['hand', 'burst ring', 'IVHS', 32, 2.0, 'boom'], psFistDown: ['hand', 'burst', 'IVH', 16], psRune: ['above', 'ring burst', 'SVG', 14, 1.2, 'magic'],
  psFormation: ['above', 'ring burst', 'GSV', 20, 1.6, 'magic'], psHandRise: ['hand', 'rise', 'VS', 14], psPillar: ['reach', 'rise ring', 'SVH', 22, 1.0], psGeyser: ['reach', 'rise', 'WHV', 26],
  psBlinkStep: ['feet', 'burst ring', 'VS', 12, 0.9, 'whoosh'], psStarFall: ['reach', 'burst ring', 'VHG', 22, 1.6], psOrbit: ['chest', 'ring burst', 'VSW', 18, 2.0], psSlideTrail: ['feet', 'burst', 'VI', 14],
  psPulse: ['reach', 'ring burst', 'SW', 16, 2.0, 'magic'], psShockwave: ['reach', 'ring burst', 'SWH', 18, 2.2, 'magic'], psDissolve: ['chest', 'burst', 'IVM', 22], psStreak: ['chest', 'burst', 'VW', 12],
  psGravityDrop: ['feet', 'ring burst', 'IV', 20, 1.6, 'thud'], psUndertow: ['reach', 'rise', 'WH', 18], psTideLow: ['reach', 'rise', 'WHV', 18], psTideBack: ['hand', 'burst', 'WH', 12],
  psWaterCast: ['hand', 'burst ring', 'WH', 14, 0.8, 'magic'], psTideCast: ['reach', 'rise ring', 'WHV', 20, 1.2, 'magic'], psFireCast: ['hand', 'burst ring', 'VHM', 16, 0.9, 'magic'],
  psBolt: ['hand', 'burst', 'SH', 12, 0, 'magic'], psWindSmall: ['feet', 'ring rise', 'SHW', 12, 1.4, 'whoosh'], psWindColumn: ['feet', 'ring rise', 'SHW', 20, 1.8, 'whoosh'],
  psVortex: ['chest', 'ring burst', 'SHW', 24, 2.2, 'whoosh'], psVortexIn: ['chest', 'in', 'IVS', 22, 1.6, 'magic'], psRecon: ['chest', 'in', 'WVS', 26, 1.4, 'heal'], psWard: ['chest', 'ring', 'SW', 0, 1.6, 'magic'],
  psFamCall: ['hand', 'burst ring', 'VW', 14, 0.7, 'magic'], psPortal: ['chest', 'ring burst', 'SVH', 14, 1.4, 'whoosh'], psPortalStrike: ['hand', 'ring burst', 'SVH', 22, 1.6, 'slash'],
  psPortalThrow: ['foe', 'ring burst', 'SVH', 18, 1.4, 'whoosh'], psGravCast: ['hand', 'ring in', 'IV', 14, 1.4, 'magic'], psWell: ['reach', 'ring in', 'IVS', 30, 2.6, 'boom'],
  psRevision: ['reach', 'ring burst', 'SGV', 28, 2.6, 'art'], psRepCast: ['hand', 'ring burst', 'GVS', 18, 1.2, 'art'], psCapture: ['hand', 'burst', 'IV', 14], psConvCast: ['chest', 'ring burst', 'WVSH', 34, 2.4, 'art'],
  psArchiveStrike: ['hand', 'burst ring', 'GVS', 24, 1.6, 'slash'], psAbyssStrike: ['hand', 'burst ring', 'IVW', 28, 2.0, 'boom'], psGenesisStrike: ['hand', 'burst ring', 'GHV', 32, 2.2, 'boom'],
  psTide: ['chest', 'ring burst rise', 'VSGW', 46, 2.8, 'art'],
  pmArc: ['hand', 'burst', 'IVW', 12], pmBubble: ['chest', 'burst ring', 'VW', 16, 1.2], pmCompress: ['feet', 'ring', 'VI', 0, 1.4], pmCore: ['chest', 'burst ring', 'GHV', 18, 1.0], pmCrawl: ['feet', 'burst', 'IV', 10],
  pmEruption: ['feet', 'ring rise', 'IVW', 30, 2.6, 'boom'], pmLunge: ['hand', 'burst', 'IVW', 14], pmMass: ['chest', 'burst', 'IVW', 22], pmPierce: ['hand', 'burst ring', 'IVW', 16, 0.9, 'slash'],
  pmRing: ['chest', 'ring burst', 'VW', 18, 2.0], pmRipple: ['feet', 'ring', 'VW', 0, 1.8], pmSlam: ['reach', 'burst ring', 'IVW', 24, 1.6, 'thud'], pmSplit: ['chest', 'burst', 'IVW', 18, 0, 'magic'],
  pmSpring: ['feet', 'ring burst', 'VWS', 16, 1.4, 'whoosh'], pmSurge: ['reach', 'rise ring', 'IVW', 30, 2.0, 'boom'], pmTendril: ['hand', 'burst', 'IVW', 10], pmTendrilUp: ['hand', 'rise', 'IVW', 14],
  pmWaveDown: ['feet', 'ring burst', 'IVW', 18, 1.6, 'thud'], pmWaveRun: ['feet', 'burst', 'IVW', 22, 0, 'whoosh'],
};
for (const [k, [at, how, cols, n, r, snd]] of Object.entries(PSFX)) MFX[k] = (D, F, O, m) => {
  if (fxLevel() === 0 && !snd) return;
  const C = [...cols].map(c => PSC[c]), hh = F.hh || 1;
  const p = at === 'hand' ? strikeHand(F, m) : at === 'chest' ? chest(F.u) : at === 'feet' ? V3().set(F.x, F.y + 0.05, DUEL_Z)
    : at === 'foe' ? chest(O.u) : at === 'above' ? V3().set(O.x, O.y + 2.4, DUEL_Z) : V3().set(F.x + F.dir * (m.reach || 1.2) * 0.85, F.y + 1.0 * hh, DUEL_Z);
  if (fxLevel() > 0) {
    if (how.includes('burst') && n) fx.burst(p, C, n, 2 + n * 0.08, 0.06, 0.35, 0);
    if (how.includes('ring') && r) fx.ring(p, C[0], r, 0.3);
    if (how.includes('rise') && n) fx.rise(at === 'reach' ? V3().set(p.x, 0, DUEL_Z) : p, C, n, 2.6, 0.4);
    if (how.includes('in') && n) fxIn(p, C, n, r || 1.2, 0.35);
  }
  if (snd && sfx[snd]) sfx[snd]();
};
function activate(D, F, O, m) {
  m.phase = 'ac'; const u = F.u, t = m.type || 'hit';
  if (m.hold6 && (F.hold.x || 0) * F.dir > 0) Object.assign(m, m.hold6);    // a version with 6 held through the start-up (j.236A level)
  if (m.coolAt === 'commit') coolSet(F, m);                              // committed: its cooldown starts
  if (m.empUse && F.emp) empUse(D, F, m);                                // the Overcharge is spent now, not before
  if (m.onLand) { m.air = false; F.vx = 0; fx.dust(V3().set(F.x, 0, DUEL_Z), 10); }   // it landed: a ground attack now (a low is a low)
  u.poser.set(P_(m.pose) || u.stance, 0.05, true); setFace(u, 'stern', 'shout');
  if ((m.diving || (m.leap && airborne(F))) && m.dive) { F.vx = F.dir * m.dive[0]; F.vy = m.dive[1]; m.ac = 2; }   // (a leap's dive: down from the top of it)
  if (m.leap) m.diving = true;                            // active until it lands
  if (m.airHop && airborne(F)) F.vy = Math.max(F.vy, m.airHop);
  if (m.recoil && airborne(F)) F.vx = clamp(F.vx - F.dir * m.recoil, -7, 7);   // an air shot pushes her back (capped)
  if (m.karaV && !airborne(F) && m.type === 'grab') F.vx = 0;
  if (m.rise) { F.vy = m.rise; F.vx = F.dir * (m.vx || 0.6); F.y = Math.max(F.y, 0.001); F.airFrom = m.airTag || 'rise'; }
  if (m.hop) { F.vx = -F.dir * m.hop[0]; F.vy = m.hop[1]; F.y = Math.max(F.y, 0.001); }
  if (m.fx === 'gust') { fx.ring(worldOf(u), 0xd8f4ff, 1.6, 0.4); fx.rise(worldOf(u), [0xd8f4ff, 0xffffff], 22, 3); sfx.magic(); }
  if (m.fx === 'flame') { fx.ring(worldOf(u), 0xff7a2a, 1.8, 0.4); fx.burst(chest(u), [0xff7a2a, 0xffc04a, 0xfff0b0], 26, 3.4); sfx.magic(); }
  if (m.fx === 'blast') { const at = V3().set(F.x + F.dir * (m.reach || 1.3) * 0.85, F.y + 1.3 * (F.hh || 1), DUEL_Z); fx.burst(at, [0xff7a2a, 0xffc04a, 0xfff0b0, 0x6a6a6a], 34, 5, 0.1, 0.6); fx.ring(at, 0xffa040, 2.6, 0.35); sfx.boom(); shake(0.35); steamAt(u, 10); }
  if (m.fx === 'vent') { steamAt(u, 12); sfx.steam(); }
  if (MFX[m.fx]) MFX[m.fx](D, F, O, m);
  if (m.fin === 'pillar') { fx.rise(V3().set(F.x + F.dir * 1.1, 0, DUEL_Z), [0xd8b4ff, 0xffffff, 0x9a5cf0], 26, 4); sfx.magic(); }
  if (m.fin === 'pound') { fx.ring(V3().set(F.x + F.dir * 0.9, 0.05, DUEL_Z), 0xd8c8a8, 1.8, 0.35); fx.dust(V3().set(F.x + F.dir * 0.9, 0, DUEL_Z), 16); shake(0.15); }
  if (m.shake) shake(m.shake);
  if (m.quake) quakeOut(D, F, m);
  if (m.toAim && F.aim) aimEnter(D, F, O, m.toAim);                        // Places, Please / Limelight
  if (m.aimInst) aimInstStart(D, F, O, m);                                 // Method Acting / The World Is a Stage
  if (F.instKind === 'stage' && F.inst > 0 && NORMALS.includes(m.kind)) echoShow(F, m);   // the stage's afterimages
  if (F.form && F.inst > 0 && F.form.echo && NORMALS.includes(m.kind) && !m.fx) echoShow(F, m, { col: 'jade' });   // Transcendence's
  m.melee = false;
  if (m.burst) { burstWave(D, F, O, m); return; }
  if (m.kind === 'shield') { fx.ring(chest(u), 0x9ad8ff, 0.9, m.ac); sfx.block(); return; }
  if (m.kind === 'throw' || (m.v2 && t === 'grab')) { m.throwing = true; sfx.whoosh(); throwTry(D, F, O, m); return; }
  if (m.remote && m.scene && SCENE[m.scene]) { remoteStrike(D, F, O, m); return; }   // Q.E.D.: it reaches them wherever they are
  if (t === 'shot') { if (m.beam) beamOut(D, F, m); else shoot(D, F, m); }
  else if (t === 'drop') dropAt(D, F, O, m);
  else if (t === 'emode') emodeSet(D, F, null, 'switch');                    // Remix: the other energy mode
  else if (t === 'party') partyOut(D, F, O, m);                              // Everybody Get Down
  else if (t === 'trap') placeTrap(D, F, m);
  else if (t === 'buff') { applyBuff(F, m); if (m.v2 && m.toStance !== undefined) { F.stance = m.toStance; F.stanceT = m.stanceTime ? fr(m.stanceTime) : 3; } }
  else if (t === 'counter') { F.ctr = m.window || m.ac; m.ac = m.window || m.ac; fx.ring(chest(u), 0xfff3c8, 0.9, 0.3); sfx.ui(); }
  else if (t === 'form') formStart(D, F, O, m);
  else if (t === 'refill') refillDo(D, F, m);
  else if (t === 'meditate') { fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0x3cffa0, 1.4, 0.6); sfx.magic(); }
  else if (t === 'absorb') { m.absorbing = true; sfx.clank(); if (fxLevel() > 0) fx.ring(chest(u), absCol(F), 1.0, 0.3); }
  else if (t === 'meteor') meteorStart(D, F, O, m);
  else if (t === 'brake') { steamAt(u, 14); sfx.steam(); fx.dust(V3().set(F.x + F.dir * 0.4, 0, DUEL_Z), 12); }
  else if (t === 'reflect') { m.melee = !!m.dmg && !m.parry; m.reflecting = true; m.ac0 = m.ac; sfx.whoosh(); if (m.reflFx) m.reflFx(D, F, m); }
  else if (t === 'grab') tryGrab(D, F, O, m);
  else if (t === 'summon') summonOut(D, F, O, m);
  else if (t === 'command') { if (m.famDo) famCmd(D, F, O, m); else beastCommand(D, F); }
  else if (t === 'ward') wardOn(D, F, m);                                 // the Meniscus Ward (Palimpsest)
  else if (t === 'recon') reconStart(D, F, m);                            // Reconstruction begins
  else if (t === 'assim') { sfx.magic(); if (fxLevel() > 0) fx.ring(chest(u), PS.vio, m.assim && m.assim.greater ? 2.2 : 1.2, 0.3); }   // a stance: it takes, it doesn't strike
  else if (t === 'recall') beastRecall(D, F);
  else if (t === 'blink') { blinkStrike(F, O, m); m.melee = !!m.dmg; if (m.dmg) sfx.slash(); }
  else if (t === 'move') { if (m.onAct) m.onAct(D, F, O, m); }           // movement only (a vault, a glide): no hitbox
  else if (t === 'vigil') vigilBegin(D, F, O, m);
  else if (t === 'impact') { impMove(D, F, O, m); m.melee = !!m.melee0; }   // it hits where they are, on its own
  else if (t === 'mark') markPlace(D, F, m);
  else if (t === 'decoy') decoySpawn(D, F, O, m);
  else if (t === 'recharge') rechargeOne(D, F, m);
  else if (t === 'focus') focusGain(D, F, m);
  else if (t === 'xform') xformDo(D, F, O, m);                            // the dual-form fighter changes body
  else if (t === 'dom') domDo(D, F, O, m);
  else if (t === 'bar') barPlace(D, F, m);
  else if (t === 'field') fieldOut(D, F, O, m);
  else if (t === 'tele') teleGo(D, F, O, m);                              // Moth Passage (Elegy)
  else { m.melee = true; sfx.slash(); }
}
function blinkStrike(F, O, m) {
  const gap = (O.x - F.x) * F.dir;
  if (m.to === 'behind' && (m.near == null || Math.abs(O.x - F.x) <= m.near + 1e-6)) {
    let x = O.x + F.dir * 0.95; if (Math.abs(x) > STAGE_X) x = O.x - F.dir * 0.95;
    vanish(F, x - F.x); F.dir = Math.sign(O.x - F.x) || F.dir;
  } else if (m.to === 'front' || m.to === 'behind') {
    // forward, stopping in front of them if they are within reach (22B; a 22C from too far goes only that far: data near)
    const d = m.to === 'behind' ? m.near : m.dist || 2.4;
    vanish(F, F.dir * (gap > 0 && gap - 0.95 < d ? Math.max(0, gap - 0.95) : d));
  } else if (m.to === 'down') {
    // down at an angle through the air (j.22C): forward and down (data dist, drop)
    vanish(F, F.dir * (m.dist || 1.2)); F.y = Math.max(0.001, F.y - (m.drop || 1.4)); F.u.g.position.y = F.y; F.vy = Math.min(F.vy, -3);
  } else vanish(F, (m.to === 'back' ? -1 : 1) * F.dir * (m.dist || 2.4));
  if (airborne(F) && m.to !== 'down') F.vy = Math.max(F.vy, 0);          // (an air teleport: a moment's hang where it arrives)
  F.vx = 0; F.inv = Math.max(F.inv, m.blinkInv ?? 0.12);
}
// an Overdrive's flash: the fight freezes on the one who called it
function superFlash(D, F, m) {
  hitstop = Math.max(hitstop, fr(UNI.superFlash)); sfx.art(); shake(0.12);
  const col = parseInt(F.u.d.hue.slice(1), 16);
  fx.burst(chest(F.u), [col, 0xfff0b0, 0xffffff], 34, 3.4); fx.ring(worldOf(F.u), col, 2.2, 0.5);
  floater(F.u, m.name, 'state big burstf', 0.65);
  if (fxLevel() > 0.5) document.body.classList.add('sflash'); clearTimeout(superFlash.t); superFlash.t = setTimeout(() => document.body.classList.remove('sflash'), fr(UNI.superFlash) * 1000 + 80);
}

/* ------------------------------------------------------ Roman Cancel, Burst -- */
const RC_COL = { red: 0xff4a4a, purple: 0xc060ff, blue: 0x4aa8ff, yellow: 0xffd84a };
// a glide (a Streak) cut short by a cancel or a Roman Cancel: it ends where it is, as at its last frame, without its speed
function endGlide(F, m) { const g = m.glide; m.gliding = false; F.vx = (g.carry || 0) * (m.gdir ?? F.dir); if (g.dy) F.vy = g.vyEnd ?? 0; }
function doRC(D, F, O) {
  if (battle.tension[F.side] < TENSION.rc || HURT.includes(F.mode) || F.mode === 'getup' || F.mode === 'roll' || !F.u.alive) return false;
  const root = clock - F.rootT <= SIM + fr(1) && F.root ? F.root : F.mode === 'atk' ? F.mv : null;
  if (root && (root.sysMove || root.burst || (root.kind === 'super' && root.phase !== 'rc'))) return false;
  if (root && (root.noRC === true || (root.noRC && root.noRC !== 'fail' && (root.grabbed || root.done)))) return false;
  if (root && root.noRC === 'fail' && !root.hit) return false;          // a reversal or grab that failed has no way out
  let type = 'blue';
  if (F.mode === 'guard' && F.bs > 0) type = 'yellow';
  else if (root && root.kind !== 'land') type = root.hit || root.blk || root.viaHit ? 'red' : 'purple';
  else if (root && root.src) type = root.hit || root.blk ? 'red' : 'purple';      // landing out of a leap
  battle.tension[F.side] -= TENSION.rc;
  const col = RC_COL[type];
  hitstop = Math.max(hitstop, fr(UNI.rcFreeze));
  if (F.mv && F.mv.gliding) endGlide(F, F.mv);
  F.mv = null; F.bs = 0; F.fd = false; F.root = null; resetString(F);
  fx.ring(chest(F.u), col, 2.8, 0.45); fx.ring(chest(F.u), 0xffffff, 1.6, 0.3); fx.burst(chest(F.u), [col, 0xffffff], 26, 3.6, 0.06, 0.5);
  floater(F.u, { red: 'Red', purple: 'Purple', blue: 'Blue', yellow: 'Yellow' }[type] + ' Roman Cancel', 'state big rc-' + type, 0.55); sfx.art(); shake(0.15);
  // the shockwave slows the rival if it reaches them
  const near = Math.hypot(O.x - F.x, O.y - F.y) <= UNI.rcRadius, slow = fr(UNI.rcSlow[type]);
  if (slow && near) O.slowT = Math.max(O.slowT, slow);
  if (type === 'yellow') { F.inv = Math.max(F.inv, 0.25); if (near) { O.vx = (Math.sign(O.x - F.x) || -F.dir) * 7; if (O.mode === 'atk' && O.mv) O.mv.blk = O.mv.blk || false; } }
  const air = airborne(F), dx = Math.sign(F.hold.x);
  if (type === 'blue') { F.vx = 0; if (air) F.vy = Math.max(F.vy, 1.2); }
  if (dx) { if (air) { F.vx = dx * 8.5; F.vy = Math.max(F.vy, 0.6); setMode(F, 'adash', 0.2); } else dashStart(F, dx, true); }
  else setMode(F, air ? 'air' : 'idle');
  const c = D.combo[F.side]; if (c && !c.rcd) { c.rcd = true; c.scale *= SCALE.rc; }
  return true;
}
// Psych Burst: blue out of hitstun or blockstun (it breaks the combo), gold otherwise (a gold Burst that hits
// fills Tension). Invincible start-up; the shockwave can be blocked, and then it's punishable
function doBurst(D, F, O) {
  if (battle.burst[F.side] < 100 || F.mode === 'thrown' || !F.u.alive || F.mode === 'down' || F.mode === 'getup') { if (isHuman(F) && battle.burst[F.side] < 100) floater(F.u, 'Burst not ready', 'miss'); return false; }
  const blue = HURT.includes(F.mode) || (F.mode === 'guard' && F.bs > 0);
  battle.burst[F.side] = 0;
  if (blue) { const c = D.combo[O.side]; if (c) { c.broken = true; c.chain.push({ who: nameOf(F.u), name: 'Burst', to: null }); comboUI(c); } endCombo(D, O.side); }
  F.kd = false; F.reel = false; F.wsp = false; F.gbP = false; F.st = null; F.gs = 1; F.bs = 0; F.fd = false;
  F.u.body.position.set(0, 0, 0); F.u.body.rotation.set(0, 0, 0);
  const m = { v2: true, id: '#burst', kind: 'burst', burst: true, gold: !blue, sysMove: true, name: blue ? 'Psych Burst' : 'Gold Burst', special: true,
    st: fr(UNI.burstSt), ac: fr(UNI.burstAc), rc: fr(UNI.burstRc), stF: UNI.burstSt, acF: UNI.burstAc, rcF: UNI.burstRc,
    dmg: 0, both: true, reach: UNI.burstRange, yLo: -1.4, yHi: 2.8, lv: 4, L: LEVELS[4], hitstunF: 30, blockstunF: 18, hitstopF: 15,
    push: 0.6, chip: 0, airOK: true, noCH: true, cancel: {}, invW: { strike: [1, UNI.burstSt + UNI.burstAc], throw: [1, 99] },
    onHit: { launch: [7, 6], kd: 'hard', untech: 40 }, wind: 'charge', pose: 'charge' };
  F.mv = null; begin(F, m);
  if (F.u.d.steam) { steamAt(F.u, 24); sfx.steam(); }      // a steam fighter's gauntlets vent with it
  if (airborne(F)) { F.vy = 0; F.vx = 0; }
  const col = blue ? 0x58aaff : 0xffd84a;
  hitstop = Math.max(hitstop, fr(12)); sfx.art(); sfx.wall(); shake(0.3);
  floater(F.u, m.name + '!', 'state big burstf', 0.5);
  fx.ring(chest(F.u), 0xfff0b0, 1.4, 0.3); fx.ring(chest(F.u), col, 1, 0.3);
  return true;
}
function burstWave(D, F, O, m) {
  const col = m.gold ? 0xffd84a : 0x58aaff;
  fx.ring(chest(F.u), 0xfff0b0, 3, 0.6); fx.ring(chest(F.u), col, 2.2, 0.5); fx.burst(chest(F.u), [0xfff0b0, 0xffffff, col], 40, 5, 0.09, 0.8);
  sfx.boom(); shake(0.3);
  m.melee = true;
}

/* -------------------------------------------------------------- throws -- */
// a throw reaches for them on its active frames: it can't take anyone airborne (or grounded, for an air
// throw), in hitstun or blockstun or just out of it, or invulnerable to throws. Two throws at once tech.
function throwTry(D, F, O, m) {
  const grab = m.type === 'grab', airT = !!m.airThrow || !!m.grabAir;
  // the reach runs to the rival's body: a wider body (theirs or the thrower's) is reached sooner
  const wide = ((O.hw || HW) - HW) + ((F.hw || HW) - HW);
  const dx = (O.x - F.x) * F.dir, reach = (grab ? (m.reach || UNI.throwRange) : (m.range || UNI.throwRange)) + wide, dy = O.y - F.y;
  const caught = (m.comboGrab && (O.mode === 'tumble' || O.mode === 'stun')) || (m.grabStates && m.grabStates.includes(O.mode));  // a grab that takes them out of a combo (grabStates: only the states it names)
  const win = (caught && m.comboY) || m.grabY;                                // comboY: its reach up and down in a combo
  const yOk = win ? dy >= win[0] && dy <= win[1] : Math.abs(dy) < (airT ? 1.2 : 0.3);
  if (!(dx >= -0.3 && dx <= reach + 0.15 && yOk && (airT ? airborne(O) : !airborne(O)))) return false;
  if (!O.u.alive || O.inv > 0 || invNow(O, 'throw') || O.tprot > 0) return false;
  if (O.mode === 'pre') return false;                                       // a jump's start-up can't be thrown
  if (['getup', 'roll', 'thrown', 'down'].includes(O.mode) || (HURT.includes(O.mode) && !caught) || (O.mode === 'guard' && O.bs > 0)) return false;
  if (m.kind === 'throw' && O.mode === 'atk' && O.mv && O.mv.throwing && !O.mv.grabbed && O.mv.phase !== 'rc') { throwTech(D, F, O); return true; }
  m.grabbed = true; m.hit = true; m.hitT = m.t; m.gt = 0; D.quiet = 0;
  if (m.ess != null || m.anaFull) grabReward(D, F, O, m);                 // a command grab that reads them (Palimpsest)
  if (D.ents.length) beastsShaken(D, O);
  O.mv = null; O.fd = false; setMode(O, 'thrown'); O.vx = O.vy = 0; O.thrower = F;
  O.techT = m.type === 'grab' || m.noTech ? -1 : fr(UNI.techWin);
  m.holdT = Math.max(0, O.techT) + fr(3);
  F.vx = 0; if (m.scene) F.vy = 0;
  // caught well above the hands' hold (move data draw: frames): the hands seize them up there (the catch
  // pose) and pull them down into the hold over those frames; holdPass keeps them on the hands all the way
  if (m.draw && Math.abs(dy) > 0.6 && !m.sc) {
    const hx = clamp(F.x + F.dir * (0.72 + ((F.hw || HW) - HW) + ((O.hw || HW) - HW)), -STAGE_X, STAGE_X), t = fr(m.draw);
    m.dr = { t, x: O.x - hx, y: dy }; m.holdT = Math.max(m.holdT, t + fr(m.catchLimb ? 5 : 2));
    if (m.catchLimb) { m.stretch = { ...m.catchLimb, len: 0 }; m.stretchCap = 0; }   // a limb that reaches them (drawReach)
    F.u.poser.set(P_(m.catchPose) || POSE.raise, 0.0001, true);                  // the hands are on them at once
    later(fr(2), () => F.u.alive && F.mv === m && m.grabbed && F.u.poser.set(P_(m.grabPose) || POSE.collar, t - fr(2), true));
  } else F.u.poser.set(P_(m.grabPose) || POSE.collar, 0.05, true);
  floater(O.u, m.type === 'grab' ? 'Grabbed!' : 'Throw', 'miss', 0.3); sfx.hit(false); if (grab) sfx.grip();
  if (D.train && grab) D.train.grab = { t: D.simT, id: m.id };
  return true;
}
// held: the tech window runs, then the throw lands
function throwStep(D, F, O, m, dts) {
  m.gt += dts; F.vx = 0;
  if (m.sc) { m.t = Math.min(m.t, m.st + m.ac - fr(1)); sceneStep(D, F, O, m, dts); return; }
  if (O.mode !== 'thrown') { m.grabbed = false; m.t = m.st + m.ac; return; }
  O.x = clamp(F.x + F.dir * (0.72 + ((F.hw || HW) - HW) + ((O.hw || HW) - HW)), -STAGE_X, STAGE_X); O.y = F.y; O.dir = -F.dir;
  if (m.dr) {                                                       // drawn in from where they were caught
    const k = Math.min(1, m.gt / m.dr.t), e = 1 - k * k * (3 - 2 * k);
    O.x = clamp(O.x + m.dr.x * e, -STAGE_X, STAGE_X); O.y = F.y + m.dr.y * e;
  }
  m.t = Math.min(m.t, m.st + m.ac - fr(1));
  if (m.gt < m.holdT) return;
  if (m.scene && SCENE[m.scene]) { sceneStart(D, F, O, m); return; }
  if (m.behind) {
    const x = clamp(F.x - F.dir * 0.8, -STAGE_X, STAGE_X); O.x = x; F.dir = -F.dir;
    F.u.yawT = F.dir > 0 ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28; F.u.g.rotation.y = F.u.yawT;   // turned to them at once, so the blow lands on them
  }
  F.u.poser.set(P_(m.airThrow ? 'chop' : 'raise') || POSE.raise, 0.06, true);
  later(0.08, () => F.u.alive && F.u.poser.set(POSE.chop, 0.05, true));
  setMode(O, 'stun', 0.3); O.thrower = null;
  landHit(D, F, O, { ...m, phase: 'ac', ox: F.x - F.dir }, F.u, false);
  m.grabbed = false; m.done = true; m.t = m.st + m.ac; m.phase = 'rc';
  fx.dust(V3().set(O.x, 0, DUEL_Z), 18); shake(0.25);
}
// A grab's cinematic, played in the fight itself (the round clock waits): both bodies follow the keys, the
// damage lands on its beats, and the fight picks up from where the scene leaves them. Keys: t (seconds from the
// capture), y (the grabber's height; null: where it caught them), dx (the grabber's travel forward), ox, oy (where
// the victim is held, from the grabber: a first guess; holdPass puts them on the hands), rot (the victim's tilt),
// pose, at (what the hands hold: 'waist', the default, or 'chest'), one (one hand), fx, cam (the close shot),
// hit (a share of the damage; the last share is the slam that ends the hold)
const SCENE = {
  buster: [
    { t: 0, y: 0, dx: 0, ox: 0.95, oy: 0, rot: 0, pose: 'hug', fx: 'grip', cam: { w: 7.5, y0: 1.4, yk: 1 } },
    { t: 0.18, y: 0, dx: 0, ox: 0.75, oy: 0.55, rot: -0.4, pose: 'hugLow', fx: 'steam', cam: { w: 8.6, y0: 2.4, yk: 1 } },
    { t: 0.5, y: 3.1, dx: 0.5, ox: 0.25, oy: 2.0, rot: -2.7, pose: 'hoist', fx: 'launch' },
    { t: 0.62, y: 3.35, dx: 0.6, ox: 0.2, oy: 2.05, rot: -2.95, pose: 'hoist', cam: { w: 8, y0: 1.5, yk: 1 } },
    { t: 0.8, y: 0, dx: 0.9, ox: 1.05, oy: 0, rot: -1.6, pose: 'slam', hit: 1, fx: 'slam' },
    { t: 1.1, end: true },
  ],
  busterEX: [
    { t: 0, y: 0, dx: 0, ox: 0.95, oy: 0, rot: 0, pose: 'hug', fx: 'grip', cam: { w: 8, y0: 1.4, yk: 1 } },
    { t: 0.16, y: 0, dx: 0, ox: 0.75, oy: 0.55, rot: -0.4, pose: 'hugLow', fx: 'steam', cam: { w: 9, y0: 2.4, yk: 1 } },
    { t: 0.5, y: 3.8, dx: 1.1, ox: 0.25, oy: 2.0, rot: -2.7, pose: 'hoist', fx: 'launch' },
    { t: 0.64, y: 4.0, dx: 1.4, ox: 0.2, oy: 2.05, rot: -2.95, pose: 'hoist', fx: 'flare', cam: { w: 8.5, y0: 1.5, yk: 1 } },
    { t: 0.82, y: 0, dx: 2.0, ox: 1.05, oy: 0, rot: -1.6, pose: 'slam', hit: 1, fx: 'crater' },
    { t: 1.08, end: true },
  ],
  skyfall: [
    { t: 0, y: null, dx: 0, ox: 0.8, oy: 0.25, rot: -0.3, pose: 'hug', fx: 'grip', cam: { w: 8.5, y0: 1.8, yk: 1 } },
    { t: 0.5, y: 7.2, dx: 0.4, ox: 0.25, oy: 1.9, rot: -2.8, pose: 'hoist', fx: 'launch', cam: { w: 9.8, y0: 2.4, yk: 1 } },
    { t: 0.74, y: 7.7, dx: 0.5, ox: 0.2, oy: 2.0, rot: -3.0, pose: 'hoist', fx: 'flare', cam: { w: 10, y0: 1.6, yk: 1, pitch: 0.24 } },
    { t: 0.98, y: 0, dx: 0.9, ox: 1.05, oy: 0, rot: -1.6, pose: 'slam', hit: 1, fx: 'crater', cam: { w: 9, y0: 1.3, yk: 1 } },
    { t: 1.4, end: true },
  ],
  // (the spec: "the camera rotates around the fighters": the shot swings round them (yaw) from the first slam
  // to the sky and back for the crater)
  apocalypse: [
    { t: 0, y: 0, dx: 0, ox: 0.95, oy: 0, rot: 0, pose: 'hug', fx: 'grip', cam: { w: 7.5, y0: 1.6, yk: 1 } },
    { t: 0.34, y: 0, dx: 0, ox: 0.2, oy: 2.05, rot: -2.9, pose: 'hoist', fx: 'steam', cam: { w: 8, y0: 2.1, yk: 1, yaw: 0.3 } },
    { t: 0.56, y: 0, dx: 0.2, ox: 1.05, oy: 0, rot: -1.6, pose: 'slam', hit: 0.35, fx: 'slam', cam: { w: 7.5, y0: 1.4, yk: 1, yaw: 0.55 } },
    { t: 0.86, y: 0, dx: 0.2, ox: 0.85, oy: 0.35, rot: -1.2, pose: 'hug', fx: 'steam', cam: { w: 7.5, y0: 1.5, yk: 1, pitch: 0.4, yaw: 0.6 } },
    { t: 1.36, y: 8.6, dx: 0.5, ox: 0.4, oy: 1.1, rot: -2.4, pose: 'hoist', fx: 'launch', cam: { w: 9, y0: 2.0, yk: 1, pitch: 0.05, yaw: 0.05 } },
    { t: 1.7, y: 9.2, dx: 0.6, ox: 0.3, oy: 1.4, rot: -2.9, pose: 'hoist', fx: 'flare', cam: { w: 15, y0: 2.0, yk: 1, pitch: 0.3, yaw: -0.5 } },
    { t: 2.08, y: 0, dx: 1.0, ox: 1.05, oy: 0, rot: -1.6, pose: 'slam', hit: 0.65, fx: 'crater', cam: { w: 10, y0: 1.3, yk: 1, pitch: 0.17 } },
    { t: 2.75, end: true },
  ],
};
// a strike that turns into a scene on a clean hit: they're held where it hit them and the scene starts at once
function sceneCatch(D, F, O, m) {
  if (m.absorb) beastsAbsorb(D, F);
  O.mv = null; O.fd = false; setMode(O, 'thrown'); O.vx = O.vy = 0; O.thrower = F; O.techT = -1;
  m.grabbed = true; m.hit = true; m.hitT = m.t; m.gt = 0; m.holdT = 0; m.throwing = true; D.quiet = 0;
  if (m.ess != null || m.anaFull) grabReward(D, F, O, m);
}
// Myriad (BLACK_MENAGERIE). Primordial Devourer: his hand on them, his body breaks into creatures, eyes all round,
// beasts close in, a great mouth rises under them, swallows them and spits them across the stage; he reforms.
SCENE.devour = [
  { t: 0, y: 0, dx: 0, ox: 0.85, oy: 0, rot: 0, pose: 'reachOut', at: 'chest', one: true, fx: 'clutch', cam: { w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.32, ox: 0.85, oy: 0, rot: 0, pose: 'coatOpen', hide: true, free: true, fx: 'scatter', cam: { w: 8.5, y0: 1.6, yk: 1, dx: 0.9 } },
  { t: 0.62, ox: 0.85, oy: 0.1, rot: 0, free: true, fx: 'eyes' },
  { t: 0.9, ox: 0.85, oy: 0.2, rot: -0.2, free: true, fx: 'closeIn' },
  { t: 1.25, ox: 0.85, oy: 0.9, rot: -0.5, free: true, fx: 'jaws', hit: 0.3, cam: { w: 9.5, y0: 2.0, yk: 1, dx: 0.9, pitch: 0.2 } },
  { t: 1.6, ox: 0.85, oy: 1.2, rot: -0.7, free: true, fx: 'bite', hit: 0.3 },
  { t: 2.0, ox: 0.85, oy: 0.6, rot: -1.2, free: true, fx: 'spit', hit: 0.4, cam: { w: 9, y0: 1.5, yk: 1 } },
  { t: 2.15, pose: 'adjust', hide: false, fx: 'reform' },
  { t: 2.45, end: true },
];
// Every Living Thing (the ultimate): darkness; his body comes apart into a stampede, a sky of birds, serpents,
// jaws on every side; they rise into one towering beast that closes on them; his calm face; it all falls in.
SCENE.everyLiving = [
  { t: 0, y: 0, dx: 0, ox: 1.7, oy: 0, rot: 0, pose: 'coatOpen', free: true, fx: 'dark', cam: { w: 8, y0: 1.5, yk: 1, dx: 0.9 } },
  { t: 0.3, ox: 1.7, oy: 0, rot: 0, hide: true, free: true, fx: 'scatter', cam: { w: 12, y0: 2.0, yk: 1, dx: 1.2, pitch: 0.16 } },
  { t: 0.6, ox: 1.7, oy: 0, free: true, fx: 'stampede', hit: 0.12 },
  { t: 1.05, ox: 1.7, oy: 0.2, rot: -0.2, free: true, fx: 'ravens', hit: 0.1 },
  { t: 1.4, ox: 1.7, oy: 0.3, free: true, fx: 'serpents' },
  { t: 1.7, ox: 1.7, oy: 0.4, rot: -0.3, free: true, fx: 'surround', hit: 0.13, cam: { w: 10, y0: 1.8, yk: 1, dx: 1.2 } },
  { t: 2.2, ox: 1.7, oy: 0.9, rot: -0.5, free: true, fx: 'colossus', cam: { w: 15, y0: 3.4, yk: 1, dx: 1.4, pitch: 0.3 } },
  { t: 2.75, ox: 1.7, oy: 1.1, rot: -0.6, free: true, fx: 'bite', hit: 0.15 },
  { t: 2.95, ox: 1.7, oy: 1.1, rot: -0.6, pose: 'still', hide: false, free: true, fx: 'face', cam: { w: 2.6, y0: 2.15, yk: 1, dx: 0.25, pitch: 0.02 } },
  { t: 3.4, ox: 1.7, oy: 0, rot: -1.3, free: true, fx: 'collapse', hit: 0.5, cam: { w: 11, y0: 1.6, yk: 1, dx: 1.0 } },
  { t: 3.75, pose: 'adjust' },
  { t: 4.1, end: true },
];
// Ordeal (WRATHFUL_ASCETIC). Hollow Grasp: out of the glide his hand closes on their head, lifts them, and drives them
// into the floor in a burst of ash and violet
SCENE.grasp = [
  { t: 0, y: 0, dx: 0, ox: 0.8, oy: 0.1, rot: 0, pose: 'reachOut', at: 'head', one: true, fx: 'seize', cam: { w: 7, y0: 1.5, yk: 1 } },
  { t: 0.24, y: 0.3, dx: 0.15, ox: 0.7, oy: 0.45, rot: -0.25, pose: 'ascPalm', at: 'head', one: true, fx: 'gather' },
  { t: 0.44, y: 0, dx: 0.45, ox: 0.95, oy: 0, rot: -1.5, pose: 'pillarFist', at: 'head', one: true, hit: 1, fx: 'ashBurst', cam: { w: 8, y0: 1.1, yk: 1 } },
  { t: 0.8, end: true },
];
// (each share is rounded on its own: the shares below are chosen so the rounded blows add up to the data's sceneDmg)
// Thousand Penances (strike-started): blow after blow, each with a burst; up they go, he goes after them and brings
// them down with everything; smoke rises off him as he settles
const PENANCE_BLOWS = [
  { t: 0, y: 0, dx: 0, ox: 0.95, oy: 0, rot: 0, pose: 'kilnPalm', free: true, fx: 'penStrike', cam: { w: 7, y0: 1.4, yk: 1 } },
  { t: 0.16, ox: 0.95, pose: 'swiftFist', free: true, hit: 0.07, fx: 'penStrike' },
  { t: 0.3, ox: 1.0, pose: 'crushPalm', free: true, hit: 0.07, fx: 'penStrike' },
  { t: 0.44, ox: 1.0, rot: -0.15, pose: 'bodyBlow', free: true, hit: 0.07, fx: 'penStrike', cam: { w: 6.5, y0: 1.2, yk: 1, dx: 0.5 } },
  { t: 0.56, ox: 1.05, pose: 'roundhouse', free: true, hit: 0.07, fx: 'penStrike' },
  { t: 0.68, ox: 1.05, pose: 'destroyer', free: true, hit: 0.07, fx: 'penStrike' },
  { t: 0.86, ox: 0.7, oy: 0.6, rot: -0.4, pose: 'summit', free: true, hit: 0.1, fx: 'penLaunch', cam: { w: 9, y0: 2.4, yk: 1, pitch: 0.12 } },
  { t: 1.12, y: 0, ox: 0.8, oy: 3.4, rot: -1.4, pose: 'crouch', free: true, fx: 'gather' },
  { t: 1.32, y: 3.0, dx: 0.5, ox: 0.6, oy: 0.6, rot: -1.9, pose: 'vaultTuck', free: true, fx: 'penRush', cam: { w: 9, y0: 3.0, yk: 1 } },
  { t: 1.48, y: 3.4, dx: 0.7, ox: 0.75, oy: 0.2, rot: -2.2, pose: 'airStraight', free: true, hit: 0.1, fx: 'penStrike' },
];
SCENE.penances = [...PENANCE_BLOWS,
  { t: 1.7, y: 0, dx: 1.0, ox: 1.1, oy: 0, rot: -1.6, pose: 'avalanche', free: true, hit: 166 / 370, fx: 'penCrash', cam: { w: 8, y0: 1.2, yk: 1 } },
  { t: 2.15, pose: 'ascetic', fx: 'penSmoke' },
  { t: 2.5, end: true },
];
// at a quarter health or less: one more blow in the air, the camera swings round, and the last one splits the floor
SCENE.penancesLow = [...PENANCE_BLOWS,
  { t: 1.6, y: 3.6, dx: 0.85, ox: 0.8, oy: 0.3, rot: -2.4, pose: 'crescent2', free: true, fx: 'penStrike', cam: { w: 8, y0: 3.4, yk: 1, dx: -0.8, pitch: 0.28 } },
  { t: 1.82, y: 4.2, dx: 0.95, ox: 0.7, oy: -0.4, rot: -2.6, pose: 'axeUp', free: true, fx: 'gather', cam: { w: 10, y0: 3.0, yk: 1, dx: 0.6, pitch: 0.36 } },
  { t: 2.06, y: 0, dx: 1.2, ox: 1.1, oy: 0, rot: -1.6, pose: 'pillarFist', free: true, hit: 166 / 370, fx: 'penCrashLow', cam: { w: 11, y0: 1.4, yk: 1, pitch: 0.22 } },
  { t: 2.6, pose: 'ascetic', fx: 'penSmoke' },
  { t: 3.0, end: true },
];
// Last Ordeal (the ultimate): his hand on their head, and the world drains to ash; blow after blow lands, each one a
// crimson flash that shows them for an instant, faster and faster; a red-white burst; the ash lifts: they are down and
// he stands with his back to us, the broken ring burning on his back
SCENE.lastOrdeal = [
  { t: 0, y: 0, dx: 0, ox: 0.8, oy: 0, rot: 0, pose: 'reachOut', at: 'head', one: true, fx: 'lastSeize', cam: { w: 6.5, y0: 1.6, yk: 1 } },
  { t: 0.3, ox: 0.8, oy: 0, rot: 0, pose: 'reachOut', free: true, fx: 'ashVeil', cam: { w: 7.5, y0: 1.4, yk: 1, dx: 0.4 } },
  ...[['destroyer', 0.62, -0.1, 0], ['crescent2', 0.84, 0.1, 0], ['risingFist', 1.02, -0.3, 0.3], ['bodyBlow', 1.17, 0.15, 0.1], ['kilnPalm', 1.3, -0.2, 0],
    ['roundhouse', 1.41, 0.2, 0], ['crushPalm', 1.5, -0.25, 0], ['axeDown', 1.58, 0.1, 0.2], ['swiftFist', 1.65, -0.3, 0], ['secondFiring', 1.71, 0.2, 0],
    ['destroyer', 1.76, -0.3, 0], ['kilnPalm', 1.8, 0.2, 0]]
    .map(([pose, t, rot, oy], i) => ({ t, ox: 0.9 + (i % 3) * 0.05, oy, rot, pose, free: true, hit: 20 / 515, fx: 'ashHit' })),
  { t: 2.05, ox: 1.3, oy: 0, rot: -1.55, pose: 'breakerFist', free: true, hit: 275 / 515, fx: 'ashFinal', cam: { w: 9, y0: 1.4, yk: 1, dx: 0.6 } },
  { t: 2.45, pose: 'emblemBack', yaw: 'back', fx: 'ashLift', cam: { w: 5.5, y0: 1.5, yk: 1, dx: -0.2, pitch: 0.06 } },
  { t: 3.1, end: true },
];
// Caprice (AZURE_HERETIC). His supers catch them where they stand (an impact, then a scene at a distance: the arrays'
// remote flag; ox/oy are offsets from where they were caught; near: he stands that far from them, wherever they were).
// Thunderous Applause: the house lights dim; spotlights ring them; he conducts and each beat of the baton is an impact
// on them, faster and faster, then the finale; the lights come back up on him, adjusting his monocle
const APPLAUSE_BEATS = [0.5, 0.68, 0.84, 0.98, 1.1, 1.2].map((t, i) => ({ t, ox: (i % 2 ? 0.08 : -0.06), oy: 0.1 + i * 0.05, rot: (i % 2 ? -0.18 : 0.12),
  pose: i % 2 ? 'conduct2' : 'conduct', free: true, hit: 25 / 290, fx: 'applauseBeat' }));
SCENE.applause = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'conduct', free: true, fx: 'houseDim', cam: { on: 'O', w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.24, ox: 0, oy: 0.1, rot: 0, pose: 'finaleUp', free: true, fx: 'spotRing' },
  ...APPLAUSE_BEATS,
  { t: 1.42, ox: 0.1, oy: 0.45, rot: -0.3, pose: 'finaleUp', free: true, fx: 'batonGlow', cam: { on: 'O', w: 8.5, y0: 1.7, yk: 1, pitch: 0.1 } },
  { t: 1.62, ox: 0.7, oy: 0.3, rot: -1.2, pose: 'finaleDown', free: true, hit: 140 / 290, fx: 'applauseFinale' },
  { t: 2.0, pose: 'monocle', free: true, fx: 'houseUp', cam: { w: 6, y0: 1.6, yk: 1, dx: 0.2 } },
  { t: 2.45, end: true },
], { remote: true });
// The Perfect Punchline (the ultimate): the colour drains out of the world and everything stops; he strolls over to
// them and looks them over, raises one finger: gold panels open all round them, each a frame of another ending, and
// impact after impact lands through them as the camera cuts between them; he is in front of them, snaps his
// fingers, every panel folds into one point of gold and cyan light and it erupts; colour comes back; they are down
// and he is laughing
const PUNCH_HITS = [[1.72, 0.9, 0.1, 0.4], [1.86, -0.7, 0.18, 0.25], [1.98, 0.6, -0.08, 0.5], [2.08, -0.5, 0.12, 0.3], [2.17, 0.3, -0.12, 0.45], [2.25, -0.2, 0.06, 0.35]]
  .map(([t, cdx, pitch, rot], i) => ({ t, near: 1.7, ox: 0, oy: 0.7, rot: -rot, pose: i % 2 ? 'conduct2' : 'conduct', free: true, hit: 30 / 435, fx: 'panelHit',
    cam: { on: 'O', w: 6.5 + (i % 3) * 0.8, y0: 1.7, yk: 1, dx: cdx, pitch } }));
SCENE.punchline = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'conduct', free: true, fx: 'worldStill', cam: { on: 'O', w: 7, y0: 1.5, yk: 1 } },
  { t: 0.3, dx: 0, ox: 0, oy: 0.15, rot: 0, pose: 'stroll', free: true, cam: { w: 9, y0: 1.5, yk: 1, dx: 1.2 } },
  { t: 0.95, near: 1.7, ox: 0, oy: 0.3, rot: 0, pose: 'stroll', free: true, cam: { w: 6, y0: 1.6, yk: 1, dx: 0.6, pitch: 0.12 } },
  { t: 1.2, near: 1.7, ox: 0, oy: 0.5, rot: 0, pose: 'monocle', free: true, fx: 'lookOver' },
  { t: 1.45, near: 1.7, ox: 0, oy: 0.7, rot: 0, pose: 'oneFinger', free: true, fx: 'panelsOpen', cam: { w: 9.5, y0: 1.9, yk: 1, dx: 0.8, pitch: 0.16 } },
  ...PUNCH_HITS,
  { t: 2.45, near: 0.95, ox: 0, oy: 0.7, rot: -0.2, pose: 'snapUp', free: true, fx: 'punchSnap', cam: { w: 6.5, y0: 1.7, yk: 1, dx: 0.4 } },
  { t: 2.7, near: 0.95, ox: 0.9, oy: 0.2, rot: -1.4, pose: 'snapUp', free: true, hit: 255 / 435, fx: 'punchErupt', cam: { w: 10.5, y0: 1.7, yk: 1, dx: 0.4 } },
  { t: 3.15, near: 0.95, pose: 'laugh', free: true, fx: 'punchLaugh', cam: { w: 6.5, y0: 1.6, yk: 1 } },
  { t: 3.75, end: true },
], { remote: true });
// Halcyon (EMERALD_CIRCUIT). Phantom Execution: the Streak lands; he is gone, and jade afterimage cuts come at them
// from every side, faster and faster; he is above them, and one blow brings them down
const PHANTOM_CUTS = [0.3, 0.44, 0.56, 0.67, 0.77, 0.86, 0.94, 1.01].map((t, i) => ({ t, ox: 0.9, oy: (i % 3) * 0.08, rot: (i % 2 ? -0.22 : 0.18), free: true, hit: 20 / 280, fx: 'phantomCut',
  cam: i === 4 ? { w: 6.5, y0: 1.5, yk: 1, dx: 0.6, pitch: 0.14 } : undefined }));
SCENE.execution = [
  { t: 0, y: 0, dx: 0, ox: 0.9, oy: 0, rot: 0, pose: 'streakDash', free: true, fx: 'phantomVanish', cam: { w: 7.5, y0: 1.5, yk: 1, dx: 0.5 } },
  { t: 0.16, ox: 0.9, oy: 0, rot: 0, hide: true, free: true },
  ...PHANTOM_CUTS,
  { t: 1.2, y: 3.4, dx: 0.9, ox: 0, oy: -3.1, rot: -0.3, pose: 'hammerUp', hide: false, free: true, fx: 'phantomAbove', cam: { w: 9, y0: 2.4, yk: 0.3, dx: 0.6, pitch: 0.16 } },
  { t: 1.45, y: 0, dx: 0.9, ox: 0.75, oy: 0, rot: -1.5, pose: 'hammerDown', free: true, hit: 120 / 280, fx: 'phantomCrash', cam: { w: 8, y0: 1.3, yk: 1 } },
  { t: 1.85, pose: 'halcyon' },
  { t: 2.15, end: true },
];
// The Last Plunge (Jade Wings' finisher): he rises behind them with his wings open; a kingfisher of light passes
// through them again and again, the camera cutting with it; it folds into him above them and he comes down with it
const KF_PASSES = [0.55, 0.74, 0.9, 1.04, 1.16, 1.27].map((t, i) => ({ t, y: 2.4, dx: -0.6, ox: 1.5, oy: -2.0 + (i % 2) * 0.1, rot: (i % 2 ? -0.3 : 0.2), pose: 'jadeRise', free: true,
  hit: 25 / 280, fx: 'kfPass', cam: { on: 'O', w: 7 + (i % 3) * 0.7, y0: 1.6, yk: 1, dx: i % 2 ? 0.7 : -0.7, pitch: 0.1 + (i % 2) * 0.08 } }));
SCENE.lastPlunge = [
  { t: 0, y: 0, dx: 0, ox: 0.9, oy: 0, rot: 0, pose: 'streakDash', free: true, fx: 'plungeRise', cam: { w: 8, y0: 1.6, yk: 1 } },
  { t: 0.3, y: 2.4, dx: -0.6, ox: 1.5, oy: -2.0, rot: -0.15, pose: 'jadeRise', free: true, fx: 'kfCall', cam: { w: 10, y0: 2.2, yk: 0.4, pitch: 0.12 } },
  ...KF_PASSES,
  { t: 1.5, y: 3.8, dx: 0.6, ox: 0.3, oy: -3.5, rot: -0.4, pose: 'hammerUp', free: true, fx: 'kfGather', cam: { w: 10, y0: 2.8, yk: 0.3, pitch: 0.18 } },
  { t: 1.75, y: 0, dx: 0.9, ox: 0.8, oy: 0, rot: -1.55, pose: 'hammerDown', free: true, hit: 130 / 280, fx: 'kfCrash', cam: { w: 9, y0: 1.3, yk: 1 } },
  { t: 2.2, pose: 'halcyon', fx: 'wingsFold' },
  { t: 2.6, end: true },
];
// Crucible (IRON_DOMINION). Gravitational Crush: the gauntlet closes on their chest, lifts them overhead one-handed and
// drives them into the floor
SCENE.crush = [
  { t: 0, y: 0, dx: 0, ox: 0.9, oy: 0, rot: 0, pose: 'gauntletGrip', at: 'chest', one: true, fx: 'crushGrip', cam: { w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.26, y: 0, dx: 0.1, ox: 0.55, oy: 1.4, rot: -0.2, pose: 'willRaise', at: 'chest', one: true, fx: 'crushLift', cam: { w: 8.5, y0: 2.3, yk: 1 } },
  { t: 0.5, y: 0, dx: 0.15, ox: 0.6, oy: 1.6, rot: -0.35, pose: 'willRaise', at: 'chest', one: true },
  { t: 0.72, y: 0, dx: 0.3, ox: 1.0, oy: 0, rot: -1.5, pose: 'earthPunch', at: 'chest', one: true, hit: 1, fx: 'crushSlam', cam: { w: 8, y0: 1.2, yk: 1 } },
  { t: 1.02, end: true },
];
// Fist of Dominion (strike-started): they hang in the air on the first blow; the camera swings round as every panel of
// the gauntlet lights; he draws back and drives it into them again, an orange and blue blast; they fly across the stage
// into a barrier of light that cracks; he settles. (each share is n / sceneDmg: the rounded blows add up)
SCENE.dominion = [
  { t: 0, y: 0, dx: 0, ox: 1.0, oy: 0.25, rot: 0, pose: 'forgeDrive', free: true, fx: 'domImpact', cam: { w: 6.5, y0: 1.4, yk: 1, dx: 0.4 } },
  { t: 0.3, ox: 1.0, oy: 0.35, rot: -0.1, pose: 'forgeDraw', free: true, hit: 45 / 300, fx: 'domCharge', cam: { w: 7, y0: 1.5, yk: 1, dx: -0.6, pitch: 0.12 } },
  { t: 0.62, ox: 1.0, oy: 0.35, rot: -0.15, pose: 'forgeDrive', free: true, hit: 75 / 300, fx: 'domBlast', cam: { w: 8, y0: 1.5, yk: 1, dx: 0.8 } },
  { t: 0.95, ox: 6.0, oy: 0.9, rot: -0.5, pose: 'forgeDrive', free: true, cam: { on: 'O', w: 9, y0: 1.6, yk: 1, pitch: 0.08 } },
  { t: 1.1, ox: 7.0, oy: 0.9, rot: -0.6, free: true, hit: 180 / 300, fx: 'domBarrier' },
  { t: 1.45, pose: 'crucible', fx: 'domSettle', cam: { w: 9, y0: 1.5, yk: 1 } },
  { t: 1.75, end: true },
];
// in the air (the rocket jump's designated aerial super, a confirm off a Bellows Rise hit): the same from where it caught
// them, both coming down to the floor as he drives them into the barrier
SCENE.dominionAir = SCENE.dominion.map(k => { const { y, ...r } = k; return k.t === 1.1 ? { ...r, y: 0 } : r; });
// Rising Catastrophe (strike-started): up through them in a column of orange light, high above the stage; blow after
// blow there (the gauntlet, the left palm's burst, an uppercut); he is over them, then down with them into the ground
SCENE.catastrophe = [
  { t: 0, y: 0.4, dx: 0, ox: 0.8, oy: 0.4, rot: 0, pose: 'summit', free: true, fx: 'catRise', cam: { w: 8, y0: 1.8, yk: 1 } },
  { t: 0.28, y: 4.5, dx: 0.1, ox: 0.8, oy: 0.6, rot: -0.2, pose: 'summit', free: true, hit: 27 / 270, fx: 'catBlast', cam: { w: 9, y0: 4.6, yk: 0.2, pitch: 0.1 } },
  { t: 0.46, y: 5.0, dx: 0.15, ox: 0.95, oy: 0.2, rot: -0.3, pose: 'forgeDrive', free: true, hit: 33 / 270, fx: 'catBlast' },
  { t: 0.62, y: 5.0, dx: 0.15, ox: 0.95, oy: 0.25, rot: -0.35, pose: 'burstPalm', free: true, hit: 33 / 270, fx: 'catBurst' },
  { t: 0.78, y: 5.1, dx: 0.15, ox: 0.9, oy: 0.5, rot: -0.5, pose: 'uppercut', free: true, hit: 33 / 270, fx: 'catBlast' },
  { t: 0.98, y: 6.0, dx: 0.4, ox: 0.4, oy: -0.7, rot: -1.0, pose: 'hammerUp', free: true, fx: 'catGather', cam: { w: 9.5, y0: 4.8, yk: 0.2, pitch: 0.16 } },
  { t: 1.22, y: 0, dx: 0.7, ox: 0.8, oy: 0, rot: -1.5, pose: 'hammerDown', free: true, hit: 144 / 270, fx: 'catCrash', cam: { w: 9, y0: 1.3, yk: 1 } },
  { t: 1.58, pose: 'crucible' },
  { t: 1.88, end: true },
];
// Exodus. Suffering Grasp: one giant hand closes on them, lifts them in violet light, and drives them into the floor
SCENE.exGrasp = [
  { t: 0, y: 0, dx: 0, ox: 1.15, oy: 0.1, rot: 0, pose: 'gauntletGrip', at: 'chest', one: true, fx: 'exGrip', cam: { w: 8, y0: 1.7, yk: 1 } },
  { t: 0.28, y: 0, dx: 0.1, ox: 0.8, oy: 1.9, rot: -0.2, pose: 'willRaise', at: 'chest', one: true, fx: 'exLift', cam: { w: 9, y0: 2.6, yk: 1 } },
  { t: 0.56, y: 0, dx: 0.15, ox: 0.85, oy: 2.1, rot: -0.35, pose: 'willRaise', at: 'chest', one: true },
  { t: 0.8, y: 0, dx: 0.3, ox: 1.2, oy: 0, rot: -1.5, pose: 'earthPunch', at: 'chest', one: true, hit: 1, fx: 'exDrive', cam: { w: 8.5, y0: 1.3, yk: 1 } },
  { t: 1.1, end: true },
];
SCENE.exGraspEX = [
  { t: 0, y: 0, dx: 0, ox: 1.15, oy: 0.1, rot: 0, pose: 'gauntletGrip', at: 'chest', one: true, fx: 'exGrip', cam: { w: 8, y0: 1.7, yk: 1 } },
  { t: 0.3, y: 0, dx: 0.1, ox: 0.8, oy: 2.3, rot: -0.2, pose: 'willRaise', at: 'chest', one: true, fx: 'exLift', cam: { w: 9.5, y0: 2.8, yk: 1 } },
  { t: 0.62, y: 0, dx: 0.15, ox: 0.85, oy: 2.6, rot: -0.4, pose: 'willRaise', at: 'chest', one: true, fx: 'exLift' },
  { t: 0.88, y: 0, dx: 0.35, ox: 1.25, oy: 0, rot: -1.5, pose: 'earthPunch', at: 'chest', one: true, hit: 1, fx: 'exUnCrash', cam: { w: 9, y0: 1.3, yk: 1 } },
  { t: 1.2, end: true },
];
// Colossus Unbound (strike-started): up they go, fist after fist, held in violet waves; both fists overhead, then down
// into the floor and the eruption (each share is n / sceneDmg)
SCENE.exUnbound = [
  { t: 0, y: 0, dx: 0, ox: 1.3, oy: 0.4, rot: 0, pose: 'exSmiteBig', free: true, fx: 'exUnCharge', cam: { w: 8, y0: 1.8, yk: 1 } },
  { t: 0.24, ox: 1.2, oy: 2.6, rot: -0.2, pose: 'risingFist', free: true, hit: 45 / 375, fx: 'exUnHit', cam: { w: 9.5, y0: 2.8, yk: 1, pitch: 0.1 } },
  { t: 0.42, ox: 1.3, oy: 2.9, rot: -0.3, pose: 'exSmiteL', free: true, hit: 45 / 375, fx: 'exUnHit' },
  { t: 0.58, ox: 1.3, oy: 3.0, rot: -0.35, pose: 'exSmiteR', free: true, hit: 45 / 375, fx: 'exUnHit' },
  { t: 0.74, ox: 1.3, oy: 3.1, rot: -0.4, pose: 'exSmiteL', free: true, hit: 45 / 375, fx: 'exUnHit' },
  { t: 0.92, ox: 1.0, oy: 3.3, rot: -0.6, pose: 'hammerUp', free: true, fx: 'exUnHold', cam: { w: 10, y0: 3.0, yk: 0.5, pitch: 0.16, dx: -0.8 } },
  { t: 1.2, ox: 1.4, oy: 0, rot: -1.5, pose: 'hammerDown', free: true, hit: 195 / 375, fx: 'exUnCrash', cam: { w: 9, y0: 1.3, yk: 1 } },
  { t: 1.55, pose: 'colossus' },
  { t: 1.85, end: true },
];
// End of All Suffering (strike-started): they hang in a vast geometric field above him; it pulses and collapses to a point,
// then the violet and white explosion
SCENE.exSuffering = [
  { t: 0, y: 0, dx: 0, ox: 1.6, oy: 1.2, rot: 0, pose: 'exHorizon', free: true, fx: 'exSufCatch', cam: { w: 9, y0: 2.2, yk: 1 } },
  { t: 0.4, ox: 1.5, oy: 2.6, rot: -0.3, pose: 'exHorizon', free: true, fx: 'exSufField', cam: { w: 11, y0: 3.0, yk: 0.6, pitch: 0.18 } },
  { t: 0.9, ox: 1.5, oy: 2.8, rot: -0.4, pose: 'exSmiteBig', free: true, hit: 90 / 350, fx: 'exSufPulse' },
  { t: 1.35, ox: 1.5, oy: 2.9, rot: -0.5, pose: 'exSmiteBig', free: true, hit: 90 / 350, fx: 'exSufCollapse' },
  { t: 1.85, ox: 1.6, oy: 0, rot: -1.5, pose: 'exChange', free: true, hit: 170 / 350, fx: 'exSufBlast', cam: { w: 9.5, y0: 1.6, yk: 1 } },
  { t: 2.3, pose: 'colossus' },
  { t: 2.6, end: true },
];
function sceneStart(D, F, O, m) {
  // a scene with a low-health version (data sceneLow, lowAt: the health share, 0.25 by default; lowMul: its damage)
  const low = !!(m.sceneLow && SCENE[m.sceneLow] && F.u.hp <= F.u.max * (m.lowAt || 0.25) + 1e-6), K = SCENE[low ? m.sceneLow : m.scene];
  // a scene at a distance (the array's remote flag: Caprice's supers, whose first strike was an impact): they stay
  // where they were caught and the keys' ox/oy are offsets from there; a key's cam.on 'O' puts the camera on them
  m.sc = { t: 0, k: -1, x0: F.x, y0: F.y, held: true, K, low, remote: !!K.remote, ox0: O.x, oy0: O.y };
  if (m.sceneClear === 'traps') for (const e of D.ents) if (e.F === F && e.def.trap && beastLive(e)) beastGo(e, 'cleared');   // the ultimate clears her traps
  if (m.sceneClear === 'ents') { for (const e of D.ents) if (e.F === F && beastLive(e)) beastGo(e, 'cleared'); D.drops = D.drops.filter(d => d.F !== F); }   // ... or all the caster's creatures (Elegy)
  if (m.blightScene) blightScene(D, F, O, m);                              // a Blighted rival: the status spent on the scene
  if (low && D.train) D.train.sceneLow = { t: D.simT, id: m.id };
  D.cine = true; F.inv = 99; O.vx = O.vy = 0;
  cam.cine = K[0].cam && K[0].cam.on === 'O' ? O.u : F.u; cam.cineO = K[0].cam || null; cam.k = 6;
  if (m.kind === 'super' || m.kind === 'ultimate') document.body.classList.add('cine');
  sceneStep(D, F, O, m, 0);
}
function sceneEnd(D, F, O, m) {
  D.cine = false; F.inv = 0; O.rotT = null;
  F.u.body.visible = true; propsClear(D);
  if (cam.cine === F.u || cam.cine === O.u) { cam.cine = null; cam.cineO = null; cam.k = 4; }
  document.body.classList.remove('cine', 'ashen', 'ashhit', 'ashwhite', 'housedim', 'mono', 'gcflash');
  m.sc = null; m.grabbed = false; m.done = true;
}
function sceneStep(D, F, O, m, dts) {
  const S = m.sc, K = S.K;
  if (S.held && O.mode !== 'thrown') { sceneEnd(D, F, O, m); m.t = m.st + m.ac; return; }      // let go (a knockout)
  S.t += dts;
  if (D.props && D.props.length) propStep(D, dts);
  // the beats passed this frame
  while (S.k + 1 < K.length && S.t >= K[S.k + 1].t - EPS) {
    const k = K[++S.k];
    if (k.end) {
      sceneEnd(D, F, O, m);
      F.y = 0; F.vy = 0; F.vx = 0; m.phase = 'rc'; m.t = m.st + m.ac; m.rc = fr(m.sceneRc ?? 16);
      F.u.poser.set(P_(m.sceneEndPose) || POSE.rise, 0.12); if (F.u.d.steam) { steamAt(F.u, 16); sfx.steam(); }
      if (m.landSide && O.u.alive) landSide(D, F, O, m);                     // EX Distillation: held 6 across them, 4 on her side
      if (m.sceneAfter && O.u.alive) sceneAfterDo(D, F, O, m);                // stocks, Sugar Rush (Ruckus's ultimate)
      return;
    }
    if (k.pose) F.u.poser.set(P_(k.pose) || POSE.raise, k.t ? 0.1 : 0.05, true);
    if (k.cam) { cam.cineO = k.cam; cam.cine = k.cam.on === 'O' ? O.u : F.u; }
    if (k.hide != null) F.u.body.visible = !k.hide;
    if (k.yaw != null) F.yawHold = k.yaw === 'back' ? Math.PI - F.dir * 0.3 : k.yaw;      // 'back': his back to the camera
    sceneFx(D, F, O, k.fx);
    if (k.hit && S.held) sceneHit(D, F, O, m, k);
  }
  const k0 = K[Math.max(0, S.k)], k1 = K[Math.min(K.length - 1, S.k + 1)];
  if (!k0 || k1.end) return;
  const u = clamp((S.t - k0.t) / Math.max(1e-3, k1.t - k0.t), 0, 1), e = (k1.y ?? S.y0) < (k0.y ?? S.y0) ? easeIn(u) : easeOut(u);
  const L = (a, b) => lerp(a ?? 0, b ?? a ?? 0, e);
  F.y = Math.max(0, L(k0.y ?? S.y0, k1.y ?? S.y0)); F.vy = 0; F.vx = 0;
  // near: he stands that far in front of where they were caught (the remote scenes)
  const DX = k => (k.near != null ? Math.max(0, F.dir * (S.ox0 - S.x0) - k.near) : k.dx);
  F.x = clamp(S.x0 + F.dir * L(DX(k0), DX(k1)), -STAGE_X, STAGE_X);
  if (S.held && S.remote) {
    O.x = clamp(S.ox0 + F.dir * L(k0.ox, k1.ox), -STAGE_X, STAGE_X);
    O.y = Math.max(0, S.oy0 + L(k0.oy, k1.oy)); O.vx = O.vy = 0; O.dir = -F.dir;
    O.rotT = L(k0.rot, k1.rot);
  } else if (S.held) {
    O.x = clamp(F.x + F.dir * (L(k0.ox, k1.ox) + ((F.hw || HW) - HW)), -STAGE_X, STAGE_X);
    O.y = Math.max(0, F.y + L(k0.oy, k1.oy) * (F.hh || 1)); O.vx = O.vy = 0; O.dir = -F.dir;
    O.rotT = L(k0.rot, k1.rot);
  }
}
function sceneHit(D, F, O, m, k) {
  const S = m.sc, last = !K_REST(S);
  if (last) { S.held = false; O.y = 0; O.rotT = null; O.u.body.rotation.x = -1.5; }
  // the scene's own damage (sceneDmg: a strike that started it did its own); what it restores comes once, at the end
  const x = { ...m, dmg: (m.sceneDmg ?? m.dmg) * k.hit * (S.low ? m.lowMul || 1 : 1), phase: 'ac', ox: F.x, hits: 1, tick: 0, kind: 'special', cine: null, res: last ? (m.sceneRes || m.res) : null,
    onHit: last ? (m.sceneOnHit || m.onHit || { kd: 'hard', state: 'down' }) : {} };
  // a scene plays out whole: only its last blow can knock them out
  O.u.keep1 = !last; landHitV2(D, F, O, x, F.u, false); O.u.keep1 = false;
  if (last && m.finWin && !O.u.alive) D.finisher = { side: F.side, id: m.id };   // a finishing scene: its own victory (data finShow)
  if (last && m.heal) healCapped(D, F, m.heal, m.id);                        // her healing: once, on the last blow (capped a round)
  if (!last && O.u.alive) { setMode(O, 'thrown'); O.vx = O.vy = 0; }
  if (last && O.u.alive && Math.abs(O.x) > STAGE_X - 1.2) {
    // in the corner the slam leaves a gap: they don't wake up in his arms
    const gap = Math.abs(O.x - F.x);
    if (gap < 1.6) F.x = clamp(O.x - F.dir * 1.6, -STAGE_X, STAGE_X);
  }
}
// any damage share left after this beat?
const K_REST = S => S.K.slice(S.k + 1).some(k => k.hit);
function sceneFx(D, F, O, f) {
  if (!f) return;
  if (PFX[f]) return PFX[f](D, F, O);
  const u = F.u, at = V3().set(F.x, 0, DUEL_Z);
  if (f === 'grip') { sfx.grip(); steamAt(u, 10); }
  else if (f === 'steam') { steamAt(u, 18); sfx.steam(); }
  else if (f === 'launch') { fx.dust(at, 26); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xffb04a, 2.4, 0.4); fx.burst(at, [0xffb04a, 0xffe08a, 0x9a9a9a], 26, 4); sfx.boom(); shake(0.3); }
  else if (f === 'flare') { fx.burst(chest(u), [0xffb04a, 0xfff0b0, 0xffffff], 34, 4.5); fx.ring(chest(u), 0xffb04a, 2.6, 0.45); sfx.art(); }
  else if (f === 'slam' || f === 'crater') {
    const big = f === 'crater', x = V3().set(O.x, 0.05, DUEL_Z);
    fx.dust(x, big ? 40 : 26); fx.ring(x, 0xffd08a, big ? 4.2 : 2.6, big ? 0.6 : 0.45); fx.ring(x, 0xffffff, big ? 2.4 : 1.6, 0.3);
    fx.burst(x, [0x8a7a66, 0x6a5a48, 0xffb04a, 0xfff0b0], big ? 46 : 28, big ? 7 : 5, 0.1, 0.9, 9);
    if (big) fx.rise(x, [0xb4b8bc, 0xd8dadc], 30, 3, 1.4);
    sfx.thud(); sfx.boom(); shake(big ? 0.75 : 0.5);
  }
}
function thrownStep(D, F, O) {
  // B+C (any chord holding both) in the window: a throw tech
  if (F.techT > 0) {
    const p = F.pend.find(p => (p.kind === 'cmd' && p.chord.has('B') && p.chord.has('C')) || (p.kind === 'do' && p.id === '#tech'));
    if (p && O.mv && O.mv.grabbed) { F.pend.length = 0; throwTech(D, O, F); }
  }
}
function throwTech(D, A, B) {
  for (const [F, O] of [[A, B], [B, A]]) {
    F.mv = null; setMode(F, 'idle'); F.vx = (Math.sign(F.x - O.x) || -F.dir) * 6; F.inv = 0.1; F.y = 0; F.vy = 0;
  }
  floater(B.u, 'Throw tech!', 'state st-lift', 0.35); sfx.block(); hitstop = Math.max(hitstop, fr(10));
  fx.ring(V3().set((A.x + B.x) / 2, 1.2, DUEL_Z), 0xffffff, 1.3, 0.3);
}

/* -------------------------------------------------------------- shield -- */
// an overhead, or an attack from the air (both source games make jump-ins standing-block only)
const hitsHigh = (F, m) => !!(m.oh || (m.air && !m.mid && F && airborne(F) && m.type !== 'shot'));   // (mid: an air attack that hits mid, j.2B)
// what a shield covers: standing, highs and mids; crouching, lows and mids; in the air, everything
function shieldCovers(O, m, F) {
  const sh = O.mv;
  if (m.kind === 'throw' || m.type === 'grab' || m.unblock) return false;
  if (sh.air) return true;
  return sh.crouch ? !hitsHigh(F, m) : !m.low;
}
function shieldHit(D, F, O, m) {
  const sh = O.mv, perf = !!sh && !sh.air && sh.t - sh.st < fr(UNI.pShield ?? 4) - EPS && O.C.list.some(x => x.only === 'pshield');   // a Perfect Shield (Cinnabar)
  O.mv = null; setMode(O, airborne(O) ? 'air' : O.hold.down ? 'crouch' : 'idle'); O.shOk = fr(UNI.shieldWin);
  if (F.mv === m || (m.id && F.mv && F.mv.id === m.id)) { (F.mv || m).shielded = true; F.frz = Math.max(F.frz, fr(8)); }
  hitstop = Math.max(hitstop, fr(12));
  fx.ring(chest(O.u), 0x9ad8ff, 1.5, 0.35); fx.burst(chest(O.u), [0x9ad8ff, 0xffffff], 18, 3);
  floater(O.u, perf ? 'Perfect Shield!' : 'Shield!', perf ? 'state st-launch' : 'state st-lift', 0.35); sfx.block(); sfx.magic();
  if (perf) { O.pShOk = fr(UNI.shieldWin); fx.ring(chest(O.u), 0xffffff, 2.1, 0.3); if (D.train) D.train.pShield = { t: D.simT }; }
  gain(O.side, 4);
  if (O.u.d.altForm && O.u.d.altForm.gauge) cgGain(D, O, O.u.d.altForm.gauge.shield ?? 8, 'shield');   // a Shield fills the Colossus gauge
}

/* ------------------------------------------------------------------ hits -- */
function hurtTop(O) {
  const k = O.hh || 1;
  if (O.mode === 'atk' && O.mv && O.mv.lowProfile && frameIn(O.mv, O.mv.lowProfile)) return 1.0 * k;
  return (O.mode === 'crouch' || (O.mode === 'guard' && O.lowG) ? 1.3 : O.mode === 'down' ? 0.55 : O.mode === 'tumble' ? 1.5 : 1.9) * k;
}
// the hurtbox's span along the floor: the body's width, and an arm or leg still out on its frames
function hurtSpan(O) {
  let a = O.x - (O.hw || HW), b = O.x + (O.hw || HW);
  const m = O.mode === 'atk' && O.mv;
  if (m && m.ext && frameIn(m, [m.ext.from, m.ext.to])) { if (O.dir > 0) b += m.ext.len; else a -= m.ext.len; }
  return [a, b];
}
/* -------------------------------------------------------------- contact -- */
// Every hit, grab and throw shows the bodies touching (a standing rule: CLAUDE.md). The bodies are measured
// as the eye sees them: each part of a rig is a capsule around its voxels (long way along its longest side),
// in world space this frame.
// - A strike that connects (hit, block, armour, Shield) snaps the attacker to the end of the attack pose
//   (the hit-stop freezes on the full swing, not the wind-up), then closes any gap left between the bodies
//   by leaning the two together for the hit-stop; the lean eases off over the next few frames. Gameplay
//   positions don't change. CONTACT.max caps the lean: a gap past it is a data problem (reach longer than
//   the pose), and the contact audit (session test contact.js) lists those.
// - A held fighter is put on the holder's hands every frame (holdPass): between both hands when they wrap
//   round them, against the leading hand when one hand holds; so whatever the pose does, the hands are on
//   them. A hit-grab's catch does the same for its freeze frame.
const CONTACT = { max: 0.5, touch: 0.02, decay: 0.82 };
// the limb a strike lands with (move data `by`), when it is not simply the part nearest the victim
const BY = { legR: /^(thigh|shin|foot)R$/, legL: /^(thigh|shin|foot)L$/, armR: /^(uArm|fArm|hand)R$|^stretch(Head|Jaw)?R$/, armL: /^(uArm|fArm|hand)L$|^stretch(Head|Jaw)?L$/, head: /^head$/, body: /^(torso|hips)$/,
  baton: /^(uArm|fArm|hand|wpn)R$/ };                                  // Caprice's baton strikes: the stick is what touches
const SOFT = /^(cape|scarf|tails|bandTail|crest|skirt|skirtF|skirtB|satchel|eyes|mouth|tuft[LR]|hat|lute|frets|nimbus|fins|halo|robeF|robeB|prayer)$/;
const capCache = new WeakMap();
function partCap(j) {
  let c = capCache.get(j); if (c !== undefined) return c;
  j.updateWorldMatrix(true, false);
  const inv = j.matrixWorld.clone().invert(), box = new THREE.Box3(), tb = new THREE.Box3(), M = new THREE.Matrix4();
  const walk = o => {
    for (const ch of o.children) {
      if (!ch.visible || (ch.name && (ch.name.endsWith(':frame') || ch.name.startsWith('stretch')))) continue;     // hidden variants; child joints; a limb's extension
      if (ch.isMesh) { if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox(); ch.updateWorldMatrix(true, false); M.multiplyMatrices(inv, ch.matrixWorld); tb.copy(ch.geometry.boundingBox).applyMatrix4(M); box.union(tb); }
      walk(ch);
    }
  };
  walk(j);
  c = null;
  if (!box.isEmpty()) {
    const sz = box.getSize(V3()), m = box.getCenter(V3());
    const ax = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z';
    const r = (sz.x + sz.y + sz.z - sz[ax]) / 4, h = Math.max(0, sz[ax] / 2 - r);
    const a = m.clone(), b = m.clone(); a[ax] -= h; b[ax] += h;
    c = { a, b, r };
  }
  capCache.set(j, c); return c;
}
function capsOf(u, body = false) {
  const out = [];
  for (const n in u.rig.parts) {
    if (SOFT.test(n) || (body && /^(wpn|swarm)/.test(n))) continue;    // what's hit is the body (a shield counts)
    const j = u.rig.parts[n], c = partCap(j); if (!c) continue;
    let o = j, shown = true; while (o && o !== u.g) { if (!o.visible) { shown = false; break; } o = o.parent; }
    if (!shown) continue;
    j.updateWorldMatrix(true, false);
    out.push({ n, a: c.a.clone().applyMatrix4(j.matrixWorld), b: c.b.clone().applyMatrix4(j.matrixWorld), r: c.r * j.matrixWorld.getMaxScaleOnAxis() });
  }
  return out;
}
// the closest points of two segments (p1-q1, p2-q2)
function segClosest(p1, q1, p2, q2) {
  const d1 = V3().subVectors(q1, p1), d2 = V3().subVectors(q2, p2), r = V3().subVectors(p1, p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let sN, tN;
  if (a <= 1e-9 && e <= 1e-9) { sN = 0; tN = 0; }
  else if (a <= 1e-9) { sN = 0; tN = clamp(f / e, 0, 1); }
  else {
    const c = d1.dot(r);
    if (e <= 1e-9) { tN = 0; sN = clamp(-c / a, 0, 1); }
    else {
      const b = d1.dot(d2), den = a * e - b * b;
      sN = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      tN = (b * sN + f) / e;
      if (tN < 0) { tN = 0; sN = clamp(-c / a, 0, 1); } else if (tN > 1) { tN = 1; sN = clamp((b - c) / a, 0, 1); }
    }
  }
  return [p1.clone().addScaledVector(d1, sN), p2.clone().addScaledVector(d2, tN)];
}
// how far apart two fighters' bodies are as the camera sees them (on the screen plane; negative: overlapping),
// and where. A punch passing in front of a body is on it, as far as the eye can tell.
// (only: a pattern of the attacker's parts to measure from, e.g. the kicking leg; see BY)
function bodyGap(uA, uB, only) {
  camera.updateMatrixWorld();
  const M = camera.matrixWorldInverse, flat = L => L.map(c => ({ ...c, a: c.a.applyMatrix4(M).setZ(0), b: c.b.applyMatrix4(M).setZ(0) }));
  let capA = capsOf(uA); if (only) { const f = capA.filter(c => only.test(c.n)); if (f.length) capA = f; }
  const A = flat(capA), B = flat(capsOf(uB, true));
  let best = { gap: Infinity };
  for (const x of A) for (const y of B) {
    const [pa, pb] = segClosest(x.a, x.b, y.a, y.b), g = pa.distanceTo(pb) - x.r - y.r;
    if (g < best.gap) {
      const n = V3().subVectors(pb, pa); if (n.lengthSq() < 1e-9) n.set(Math.sign(uB.g.position.x - uA.g.position.x) || 1, 0, 0);   // screen axes
      best = { gap: g, pa: pa.addScaledVector(n.normalize(), x.r), pb: pb.addScaledVector(n, -y.r), n, partA: x.n, partB: y.n };
    }
  }
  return best;
}
// a fighter's visual root: the fight's position plus any lean still easing off
function placeVis(F) {
  const v = F.u.vis;
  F.u.g.position.set(F.x + (v ? v.x : 0), Math.max(0, F.y + (v ? v.y : 0)), DUEL_Z);
}
// A limb that extends (move data `stretch: { len, max, limb }`): a telescoping gauntlet, a serpent neck. The
// hand slides out along its forearm over the last 3 frames of start-up, stays out through the active frames
// and any extended-hurtbox window (ext), and draws back over 8 frames; something fills the gap (the
// character's `stretchLook`: a piston by default). A whiff shows `len`; on contact it is cut, or let out up to
// `max`, to the length that just reaches the body. Purely visual: hitboxes and hurtboxes are the move's own.
function stretchOf(F) {
  const m = F.mode === 'atk' && F.mv; if (!m || !m.stretch) return 0;
  const f = frameOf(m), st = m.stF, end = Math.max(st + m.acF - 1, m.ext ? m.ext.to : 0);
  const len = m.stretchCap ?? m.stretch.len;
  if (f < st - 2) return 0;
  if (f < st) return len * (f - (st - 3)) / 3;
  if (f <= end) return len;
  return len * Math.max(0, 1 - (f - end) / 8);
}
const Y_UP = new THREE.Vector3(0, 1, 0), Z_FWD = new THREE.Vector3(0, 0, 1);
// a creature's head on the end of a stretched limb (beasts.js buildHead): one model per limb and kind, made on
// first use. Its skull and jaw are rig parts while it shows (stretchHeadL/R, stretchJawL/R), so the contact
// rule measures the head that bites (each part on its own: the jaw opens).
function limbHead(u, limb, kind, j, at, dir, open = 0.5) {
  const hs = u.heads || (u.heads = {}), hand = u.rig.parts['hand' + limb], name = 'stretchHead' + limb, jaw = 'stretchJaw' + limb;
  for (const k in hs) if (k[0] === limb && k.slice(1) !== kind) hs[k].root.visible = false;
  if (!kind) { if (hand) hand.visible = true; delete u.rig.parts[name]; delete u.rig.parts[jaw]; return; }
  let h = hs[limb + kind];
  if (!h) { h = hs[limb + kind] = buildHead(kind); h.root.name = name; j.add(h.root); }
  h.root.visible = true; h.root.position.copy(at); h.root.quaternion.setFromUnitVectors(Z_FWD, dir);
  if (h.root.parent !== j) j.add(h.root);
  animHead(h, open);
  u.rig.parts[name] = h.parts.head; if (h.parts.jaw) u.rig.parts[jaw] = h.parts.jaw;
  if (hand) hand.visible = false;
}
function applyStretch(u) {
  const s = u.stretch, on = u.stretchOn || {};
  for (const limb of ['L', 'R']) {
    const want = s && s.len > 0 && s.limb.includes(limb) ? s.len : 0;
    if (!want && !on[limb]) continue;
    const n = 'hand' + limb, fr = u.rig.frames[n], j = u.rig.parts['fArm' + limb], r = u.rig.rest[n];
    if (!fr || !j || !r) continue;
    const f0 = u.fill && u.fill[limb];
    if (!want) { fr.position.set(r.x, r.y, r.z); if (f0) f0.visible = false; on[limb] = 0; limbHead(u, limb, null); continue; }
    const dir = V3().set(r.x, r.y, r.z); if (dir.lengthSq() < 1e-9) dir.set(0, -1, 0); dir.normalize();
    j.updateWorldMatrix(true, false);
    const k = want / (j.matrixWorld.getMaxScaleOnAxis() || 1);           // metres in the forearm's own units
    fr.position.set(r.x + dir.x * k, r.y + dir.y * k, r.z + dir.z * k);
    u.fill = u.fill || {};
    let f = f0;
    if (!f) {
      const L = (u.forms ? u.forms[u.formI].stl : u.d.stretchLook) || {}, g = new THREE.Group(); g.name = 'stretch' + limb;   // (the dual-form fighter: the body's own)
      const mat = new THREE.MeshStandardMaterial({ color: L.col ?? 0x9aa0a8, metalness: L.metal ?? 0.7, roughness: L.rough ?? 0.35 });
      const c = partCap(j), w = c ? c.r * (L.thick ?? 0.9) : 0.05;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), mat); rod.name = 'stretch:rod'; rod.castShadow = true; g.add(rod);
      g.userData = { w, rod, bands: [] };
      for (let i = 0; i < (L.bands ?? 2); i++) {
        const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), new THREE.MeshStandardMaterial({ color: L.band ?? 0x2a2c30, metalness: 0.5, roughness: 0.5 }));
        bd.name = 'stretch:band'; g.add(bd); g.userData.bands.push(bd);
      }
      if (L.glow) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), new THREE.MeshBasicMaterial({ color: L.glow, toneMapped: false })); gl.name = 'stretch:glow'; g.add(gl); g.userData.glow = gl; }
      j.add(g); u.fill[limb] = f = g;
    }
    const w = f.userData.w;
    f.visible = true;
    f.position.set(r.x + dir.x * k / 2, r.y + dir.y * k / 2, r.z + dir.z * k / 2);
    f.quaternion.setFromUnitVectors(Y_UP, dir);
    f.userData.rod.scale.set(w, k + w * 0.6, w);
    f.userData.bands.forEach((bd, i) => { bd.scale.set(w * 1.35, w * 0.35, w * 1.35); bd.position.y = (i + 1) / (f.userData.bands.length + 1) * k - k / 2; });
    if (f.userData.glow) f.userData.glow.scale.set(w * 0.45, k + w * 0.6, w * 1.08);
    on[limb] = want;
    // a limb that becomes a creature (move data stretch.head): its head where the hand was, the hand gone
    limbHead(u, limb, s && s.head, j, V3().set(r.x + dir.x * k, r.y + dir.y * k, r.z + dir.z * k), dir, s && s.open);
  }
  u.stretchOn = on.L || on.R ? on : null;
}
// a strike connected: show it touching. Measured once the frame's poses are set (the victim's flinch
// included), so what's measured is exactly the frame the hit-stop holds.
const contacts = [];
function contact(D, F, O, m) {
  // an area hit (move data area: true) is carried by its drawn field, which covers the hitbox: no limb to put on them
  if (!F.u || !O.u || F.u === O.u || m.type === 'shot' || m.type === 'drop' || m.type === 'quake' || m.type === 'grab' || m.area) return;
  F.u.poser.finish();
  contacts.push({ D, F, O, m });
}
function contactPass() {
  while (contacts.length) { const c = contacts.shift(); touch(c.D, c.F, c.O, c.m); }
  while (beastContacts.length) { const c = beastContacts.shift(); beastLean(c.D, c.e, c.O); }
}
// A creature's hit is shown touching too: measured the same way (its models against the body, on screen), and
// any gap closed by leaning the creature in (at most CONTACT.max); the lean eases off as it moves on.
const beastContacts = [];
function beastUnit(e) {
  const v = e.vis;
  if (!v.unit) { const parts = {}; v.cs.forEach((c, i) => { for (const n in c.parts) parts['c' + i + n] = c.parts[n]; }); v.unit = { rig: { parts }, g: v.obj }; }
  return v.unit;
}
function beastLean(D, e, O) {
  if (!e.vis || !e.vis.obj.visible || e.st === 'gone' || !O.u.g.visible) return;
  placeVis(O);
  const g = bodyGap(beastUnit(e), O.u);
  if (window.__onContact) window.__onContact({ id: 'beast:' + e.k, who: 'beast', gap: g.gap, partA: g.partA, partB: g.partB, t: D.simT });
  if (!(g.gap > CONTACT.touch) || !g.n) return;
  const w = g.n.clone().applyQuaternion(camera.quaternion); w.z = 0; if (w.lengthSq() < 1e-9) return; w.normalize();
  const k = Math.min(g.gap, CONTACT.max) - CONTACT.touch * 0.5, L = e.lean || (e.lean = { x: 0, y: 0 });
  L.x += w.x * k; L.y += w.y * k;
  e.vis.obj.position.x += w.x * k; e.vis.obj.position.y += w.y * k;
}
function touch(D, F, O, m) {
  if (!O.u.alive && !O.u.g.visible) return;
  placeVis(F); placeVis(O);
  const only = BY[m.by], gapOf = () => bodyGap(F.u, O.u, only);
  let c = gapOf();
  // the body leans into a long strike (move data `hipsIn`: the hips slide forward up to that many metres, or
  // back to none when the pair are already close), so a kick or shoulder lands at any range it can hit from
  if (m.hipsIn != null) c = fitHips(F, O, m, c, only);
  // an extending limb is cut, or let out (up to its max), to just reach the body
  if (m.stretch) {
    const lim = m.stretch.limb || 'R', base = F.u.stretch ? F.u.stretch.len : 0, mx = m.stretch.max ?? m.stretch.len;
    const arm = g => /^(hand|fArm|stretchHead|stretchJaw)[LR]$/.test(g.partA || '') && lim.includes(g.partA.slice(-1));
    const at = L => { F.u.stretch = L > 0 ? { limb: lim, len: L, head: m.stretch.head, open: 0.05 } : null; applyStretch(F.u); return gapOf(); };
    const fit = c => {
      let L = base;
      if (arm(c) && c.gap < -0.02) { L = Math.max(0, base + c.gap); c = at(L); }
      else if (c.gap > 0.02 && mx > base + 0.01) {
        const c2 = at(mx);
        if (arm(c2) && c2.gap < 0) { L = Math.max(base, mx + c2.gap); c = at(L); if (arm(c) && c.gap < -0.02) { L = Math.max(base, L + c.gap); c = at(L); } }
        else if (c2.gap < c.gap) { L = mx; c = c2; }
        else c = at(base);
      }
      // point-blank: the hand has gone past them (the limb between isn't measured), so a shorter limb lands on the body
      if (c.gap > 0.02 && base > 0.05) {
        let b = { c, L };
        for (const k of [0.75, 0.5, 0.25]) { const c3 = at(base * k); if (c3.gap < b.c.gap - 0.005) b = { c: c3, L: base * k }; }
        c = at(b.L); L = b.L;
      }
      return { c, L };
    };
    let r = fit(c);
    // a limb that can turn (stretch.aim, degrees): the shoulder swings it toward the body, the least it must
    if (m.stretch.aim && r.c.gap > 0.02) r = aimStretch(F, lim, m.stretch.aim, () => { at(base); return fit(gapOf()); }, r);
    c = r.c; m.stretchCap = r.L;
  }
  // a swarm round the body (move data `swarm`): the ring turns so a creature is on the line to them, and is let
  // out or drawn in to just reach the body
  if (m.swarm) c = fitSwarm(F, O, m, c);
  if (window.__onContact) window.__onContact({ id: m.id, who: F.u.key, gap: c.gap, partA: c.partA, partB: c.partB, t: D.simT });
  let left = Math.min(c.gap, CONTACT.max) - CONTACT.touch * 0.5, g = c;
  // lean them together along the screen direction between the nearest points (twice: the nearest pair can change)
  for (let i = 0; i < 2 && left > 0.005 && g.gap > CONTACT.touch && g.n; i++) {   // no n: nothing of the body is drawn
    const w = g.n.clone().applyQuaternion(camera.quaternion); w.z = 0;
    if (w.lengthSq() < 1e-9) break;
    w.normalize();
    const need = Math.min(left, g.gap);
    const lean = (G, k) => {
      const v = G.u.vis || (G.u.vis = { x: 0, y: 0 });
      v.x = clamp(v.x + w.x * need * k, -CONTACT.max, CONTACT.max);
      if (airborne(G) || w.y * k > 0) v.y = clamp(v.y + w.y * need * k, -CONTACT.max, CONTACT.max);   // never into the floor
      placeVis(G);
    };
    lean(O, -0.6); lean(F, 0.4);
    left -= need; g = gapOf();
  }
  // a move's effect on contact (data fxHit), once: at the limb as it is drawn touching them
  if (m.fxHit && MFX[m.fxHit] && !m.fxHitDone) { m.fxHitDone = true; MFX[m.fxHit](D, F, O, m, true); }
}
// Fit the hips' forward offset (the pose's `fwd`) so the strike just reaches: between none and the move's
// `hipsIn` (or the pose's own fwd, if larger). Visual only: the fight's positions and boxes don't move.
// turn the stretched limb(s) at the shoulder by up to `deg` (either way, the smallest turn first) until the end
// reaches the body; the turn is the pose's own (the poser keeps it), so it holds through the hit-stop and eases
// out with the recovery. try() re-fits the stretch at the new angle.
function aimStretch(F, lim, deg, tryAt, best) {
  const ps = F.u.poser, js = [...lim].map(l => 'uArm' + l).filter(n => ps.cur[n] && F.u.rig.parts[n]);
  if (!js.length) return best;
  const c0 = js.map(n => ps.cur[n][0]), r0 = js.map(n => F.u.rig.parts[n].rotation.x);
  const turn = d => js.forEach((n, i) => { ps.cur[n][0] = c0[i] + d; F.u.rig.parts[n].rotation.x = r0[i] + d; });
  const A = deg * Math.PI / 180, N = 8;
  let bd = 0;
  for (let i = 1; i <= N && best.c.gap > 0.02; i++) for (const sg of [-1, 1]) {
    const d = sg * A * i / N; turn(d);
    const r = tryAt();
    if (r.c.gap < best.c.gap - 0.005) { best = r; bd = d; }
    if (best.c.gap <= 0.02) break;
  }
  turn(bd);
  return tryAt();
}
// A swarm (move data `swarm: { kind, n, r, max, scale, spin }`): creatures burst out of the body over the last
// 4 frames of start-up, wheel round it at radius r (metres from the chest) through the active frames, and go
// back in over 8 frames. Purely visual (the hitbox is the move's own); on contact the ring turns and is let
// out (up to max) or drawn in to touch the body. Its creatures are rig parts while they show (swarm<i><part>),
// so the contact rule measures them; they never count as the swarm owner's body.
function swarmOf(F) {
  const m = F.mode === 'atk' && F.mv; if (!m || !m.swarm) return null;
  const f = frameOf(m), st = m.stF, end = st + m.acF - 1, r = m.swarmCap ?? m.swarm.r;
  let R;
  if (f < st - 3) return null;
  if (f < st) R = 0.25 + (r - 0.25) * (f - (st - 4)) / 4;
  else if (f <= end) R = r;
  else { const k = 1 - (f - end) / 8; if (k <= 0) return null; R = 0.25 + (r - 0.25) * k; }
  return { kind: m.swarm.kind || 'crow', n: m.swarm.n || 6, r: R, t: (f - st + 4) / 60, scale: m.swarm.scale ?? 0.85, spin: m.swarm.spin ?? 7 };
}
function applySwarm(u) {
  const s = u.swarmS; let w = u.swarmV;
  if (!s) {
    if (w && w.g.visible) { w.g.visible = false; w.birds.forEach((b, i) => { for (const n in b.parts) delete u.rig.parts['swarm' + i + n]; }); }
    return;
  }
  if (!w || w.kind !== s.kind || w.birds.length !== s.n) {
    if (w) { w.g.parent && w.g.parent.remove(w.g); w.birds.forEach((b, i) => { for (const n in b.parts) delete u.rig.parts['swarm' + i + n]; }); }
    const g = new THREE.Group(); g.name = 'swarm'; g.matrixAutoUpdate = false; u.g.add(g);
    w = u.swarmV = { g, kind: s.kind, birds: [] };
    for (let i = 0; i < s.n; i++) { const b = buildCreature(s.kind); g.add(b.root); w.birds.push(b); }
  }
  if (!w.g.visible) { w.g.visible = true; }
  w.birds.forEach((b, i) => { for (const n in b.parts) u.rig.parts['swarm' + i + n] = b.parts[n]; });
  placeSwarm(u);
}
// lay the ring out in world space (its group undoes the fighter's own transform), round the chest, in the
// screen plane, a little flattened, never into the floor
function placeSwarm(u) {
  const s = u.swarmS, w = u.swarmV; if (!s || !w) return;
  u.g.updateWorldMatrix(true, false);
  w.g.matrix.copy(u.g.matrixWorld).invert(); w.g.matrixWorldNeedsUpdate = true;
  const T = worldOf(u, 'torso'), n = w.birds.length;
  w.cx = T.x; w.cy = T.y + 0.1; w.cz = T.z + 0.2;
  w.th0 = (u.swarmPh || 0) + s.spin * s.t;
  w.birds.forEach((b, i) => {
    const th = w.th0 + i * 2 * Math.PI / n, R = s.r * (1 + 0.06 * Math.sin(i * 2.3));
    b.root.position.set(w.cx + R * Math.cos(th), Math.max(0.2, w.cy + 0.8 * R * Math.sin(th)), w.cz + 0.12 * Math.sin(th * 2 + i));
    const dir = V3().set(-Math.sin(th), 0.8 * Math.cos(th), 0.15).normalize();
    b.root.quaternion.setFromUnitVectors(Z_FWD, dir);
    b.root.scale.setScalar(s.scale);
    animCreature(b, { t: s.t + i * 0.13, flap: 1 });
  });
}
function fitSwarm(F, O, m, c) {
  const u = F.u, w = u.swarmV, s = u.swarmS; if (!w || !s || !w.g.visible) return c;
  const only = /^swarm/, mx = Math.max(m.swarm.max ?? m.swarm.r, s.r), n = w.birds.length, step = 2 * Math.PI / n;
  placeSwarm(u);
  const T = worldOf(O.u, 'torso'), a = Math.atan2((T.y - w.cy) / 0.8, T.x - w.cx);
  let d = ((a - w.th0) % step + step) % step; if (d > step / 2) d -= step;
  u.swarmPh = (u.swarmPh || 0) + d; placeSwarm(u);
  let g = bodyGap(u, O.u, only);
  for (let i = 0; i < 5 && Math.abs(g.gap) > 0.02; i++) {
    const R = clamp(s.r + g.gap * 0.9, 0.35, mx); if (Math.abs(R - s.r) < 1e-3) break;
    s.r = R; placeSwarm(u); g = bodyGap(u, O.u, only);
  }
  m.swarmCap = s.r;
  return bodyGap(u, O.u);
}
function fitHips(F, O, m, c, only) {
  const ps = F.u.poser, hips = F.u.rig.frames.hips, r = ps.rest.hips; if (!hips || !r) return c;
  const mx = Math.max(ps.cur.fwd || 0, m.hipsIn);
  const at = v => { ps.cur.fwd = v; hips.position.z = r.z + v; return bodyGap(F.u, O.u, only); };
  for (let i = 0; i < 4 && Math.abs(c.gap) > 0.02; i++) {
    const v0 = ps.cur.fwd || 0;
    if (c.gap < 0 && v0 <= 0) break;
    if (c.gap > 0 && v0 >= mx - 1e-4) break;
    // how far the gap closes per unit of hip offset, measured (the rig's scale and the screen angle fold in)
    const dv = c.gap > 0 ? Math.min(0.05, mx - v0) : -Math.min(0.05, v0), probe = at(v0 + dv);
    const k = Math.max(0.2, (c.gap - probe.gap) / dv);
    c = at(clamp(v0 + c.gap / k, 0, mx));
  }
  // the gap need not close evenly with the offset (a kick sliding under a raised hand, then into the body), so
  // the estimate can overshoot back and forth: then halve the range instead (the gap closes as the hips go in)
  if (Math.abs(c.gap) > 0.02) {
    let lo = 0, hi = mx; const cl = at(lo);
    if (cl.gap <= 0.02) return cl;
    const ch = at(hi); if (ch.gap >= -0.02) return ch;
    for (let i = 0; i < 12 && hi - lo > 0.002; i++) { const v = (lo + hi) / 2, cv = at(v); if (cv.gap > 0) lo = v; else hi = v; c = cv; if (Math.abs(cv.gap) <= 0.02) break; }
    if (Math.abs(c.gap) > 0.02) c = at(lo);
  }
  return c;
}
// the middle of a hand (or the end of a forearm, for a rig without hands), in its joint's frame
function palmOf(u, n) {
  const hand = u.rig.parts['hand' + n], j = hand || u.rig.parts['fArm' + n]; if (!j) return null;
  const c = partCap(j); if (!c) return null;
  const p = hand ? c.a.clone().add(c.b).multiplyScalar(0.5) : (c.a.y < c.b.y ? c.a : c.b).clone();
  j.updateWorldMatrix(true, false);
  return p.applyMatrix4(j.matrixWorld);
}
// where a held body is held: the waist, or the chest
function gripOf(u, at) {
  const t = worldOf(u, 'torso');
  if (at === 'head' && u.rig.parts.head) return worldOf(u, 'head');
  return at === 'chest' && u.rig.parts.head ? t.lerp(worldOf(u, 'head'), 0.5) : t;
}
// put O on F's hands. Both hands, when they're close enough to wrap round a body; else the nearer hand, on
// the front of them. Returns how far the pair are drawn shifted to keep the held body inside the walls.
function holdTo(F, O, at = 'waist', one = false) {
  if (F.u.vis) { F.u.vis = null; placeVis(F); }                     // the holder is drawn where they are
  const hL = palmOf(F.u, 'L'), hR = palmOf(F.u, 'R'); if (!hL || !hR) return 0;
  const g = gripOf(O.u, at), scale = (F.hh || 1);
  let a;
  if (!one && hL.distanceTo(hR) < 1.1 * scale) a = hL.add(hR).multiplyScalar(0.5);
  else { a = hL.distanceTo(g) <= hR.distanceTo(g) ? hL : hR; a.x += F.dir * 0.16 * (O.hh || 1); }
  const p = O.u.g.position, upright = O.rotT == null || Math.abs(O.rotT) < 1;
  let nx = p.x + a.x - g.x, ny = p.y + a.y - g.y;
  const nz = p.z + a.z - g.z;
  if (upright && ny < 0) ny = 0;
  const lim = STAGE_X + 0.25, over = Math.abs(nx) > lim ? nx - Math.sign(nx) * lim : 0;
  nx -= over;
  // drawn only: the fight's positions stay the scene's (or the catch's), so where a throw ends is unchanged; the
  // offset eases off (u.vis) once they are let go. At a wall both bodies are drawn shifted back together.
  p.set(nx, ny, nz); O.u.vis = { x: nx - O.x, y: ny - O.y };
  if (over) { F.u.vis = { x: -over, y: 0 }; F.u.g.position.x -= over; }
  return over;
}
// after the poses are set each frame: everyone held goes on the hands holding them
function holdPass() {
  const D = battle && battle.duel; if (!D || !D.f.A) return;
  for (const s of ['A', 'B']) {
    const F = D.f[s], O = D.f[s === 'A' ? 'B' : 'A'], m = F.mv;
    if (O.grip && O.grip.by === F) { holdTo(F, O, O.grip.at, O.grip.one); O.grip = null; continue; }
    if (!m || !m.grabbed || O.mode !== 'thrown') continue;
    const S = m.sc;
    if (S && !S.held) continue;
    const k = S ? S.K[Math.max(0, S.k)] : null;
    if (k && k.free) continue;
    if (m.dr && m.catchLimb && !S) drawReach(F, O, m);
    holdTo(F, O, (k && k.at) || (S ? 'waist' : 'chest'), !!(k && k.one));
  }
}
// a throw that caught them high (move data draw, catchLimb): the limbs stretch out to where they are in the fight
// (the catch spot, drawn in to the hold), so the hands are on them from the catch and pull them in
function drawReach(F, O, m) {
  const s = m.stretch, k = m.dr; if (!s) return;
  const set = L => { m.stretchCap = L; F.u.stretch = L > 0 ? { limb: s.limb, len: L, head: s.head, open: 0.05 } : null; applyStretch(F.u); };
  // after the pull the limbs and the aim ease back over 4 frames, onto the hold's own hands
  const w = m.gt < k.t ? 1 : Math.max(0, 1 - (m.gt - k.t) / fr(4));
  if (w <= 0) { set(0); m.stretch = null; m.dr = null; return; }
  const v = O.u.vis || { x: 0, y: 0 }, g = gripOf(O.u, 'chest'); g.x -= v.x; g.y -= v.y;
  // the shoulders turn the arms toward them (the pose's own angles, as aimStretch does), the limbs reach them
  const ps = F.u.poser, js = ['uArmL', 'uArmR'].filter(n => ps.cur[n] && F.u.rig.parts[n]);
  const c0 = js.map(n => ps.cur[n][0]), r0 = js.map(n => F.u.rig.parts[n].rotation.x);
  const turn = d => js.forEach((n, i) => { ps.cur[n][0] = c0[i] + d; F.u.rig.parts[n].rotation.x = r0[i] + d; });
  const reach = d => {
    turn(d); set(0);
    const sh = worldOf(F.u, 'uArmL').add(worldOf(F.u, 'uArmR')).multiplyScalar(0.5);
    const hL = palmOf(F.u, 'L'), hR = palmOf(F.u, 'R'); if (!hL || !hR) return null;
    const L = clamp(g.distanceTo(sh) - hL.add(hR).multiplyScalar(0.5).distanceTo(sh), 0, s.max ?? 1.5) * w; set(L);
    const a = palmOf(F.u, 'L').add(palmOf(F.u, 'R')).multiplyScalar(0.5);
    return a.distanceTo(g);
  };
  if (m.gt < k.t || k.d == null) {
    let best = 0, be = reach(0) ?? 1e9;
    for (let span = 0.6; span > 0.02; span /= 2) for (const d of [best - span, best + span]) { const e = reach(d); if (e != null && e < be) { be = e; best = d; } }
    k.d = best;
  }
  reach(k.d * w);
}
// a hit-grab: the hand closes on them where it caught them, and the gauntlet goes off
function captureAt(D, F, O, m) {
  if (!O.u.alive) return;
  O.x = clamp(F.x + F.dir * (0.8 + ((F.hw || HW) - HW)), -STAGE_X, STAGE_X);
  if (airborne(O)) O.y = clamp(O.y, F.y + 1.0, F.y + 2.6 * (F.hh || 1));
  const at = V3().set(O.x, O.y + 0.9, DUEL_Z);
  fx.burst(at, [0xff7a2a, 0xffc04a, 0xfff0b0, 0x8a8a8a], 30, 4.5, 0.09, 0.6); fx.ring(at, 0xff9a3a, 2.2, 0.4);
  sfx.boom(); sfx.clank(); shake(0.3); hitstop = Math.max(hitstop, fr(m.captureStop ?? 14)); steamAt(F.u, 10);
  if (!m.tick) floater(O.u, 'Caught!', 'state st-launch', 0.3);
  O.grip = { by: F, at: 'chest', one: true };          // the freeze frame shows the hand on them (holdPass)
}
function tryHit(D, F, O, m) {
  const dr = m.back ? -F.dir : F.dir;
  // the box starts 0.2 m behind the body (data `rear`: another start; negative starts it ahead, for a strike that
  // only lands in front, such as a leap that comes down gauntlet first)
  const bh = m.rear ?? 0.2;
  const a = m.both ? F.x - m.reach : F.x + (dr > 0 ? -bh : -m.reach), b = m.both ? F.x + m.reach : F.x + (dr > 0 ? m.reach : bh);
  const hy = m.hitY && m.hitY[Math.min(m.tick || 0, m.hitY.length - 1)];          // a hit of its own height (data hitY: [[lo, hi], ...] by hit)
  const y0 = F.y + (hy ? hy[0] : m.yLo ?? 0.15), y1 = F.y + (hy ? hy[1] : m.yHi ?? 1.85);
  if (D.acts.length && hitAssists(D, F.side, a, b, y0, y1) && !m.hit && !m.blk) m.blk = true;   // an assist in the way takes it
  if (D.ents.length) hitBeasts(D, F, a, b, y0, y1, m);                                               // a rival's creature in the way wears down
  const dc = m.kind !== 'throw' && m.type !== 'grab' && decoyBlocks(D, F, O, a, b, y0, y1);       // a rival's Understudy in the way takes it
  if (dc) { decoyStruck(D, dc, F.x); if (!m.pierce) { m.got = m.tick; m.blk = true; if (m.conT == null) m.conT = m.t; return; } }   // (pierce: a strike that goes through to the fighter: Smite)
  const [h0, h1] = hurtSpan(O);
  if (h1 < a || h0 > b) return;
  if (O.y > y1 || O.y + hurtTop(O) < y0) return;
  if (m.airOnly && !airborne(O)) return;                // an anti-air catch passes over anyone on the ground
  const cap = !!m.capture && (m.capture !== 'air' || airborne(O));   // capture: 'air' catches only someone in the air
  const r = resolve(D, F, O, m);
  if (r === 'miss') return;
  if (r !== 'countered' && r !== 'assimilated' && !(cap && r === 'hit')) contact(D, F, O, m);
  if (r === 'hit' && cap) captureAt(D, F, O, m);
  if (r === 'hit' && m.scene && m.type !== 'grab' && F.mv === m && O.u.alive && SCENE[m.scene]) sceneCatch(D, F, O, m);
  m.got = m.tick;
  if (m.conT == null) m.conT = m.t;                    // the first contact (frame data checks)
  if (r === 'hit' || r === 'armour') { m.hit = true; m.hitT = m.t; } else if (r === 'blocked' || r === 'parried' || r === 'absorbed' || r === 'assimilated') m.blk = true;
}
// what a hit runs into: invulnerability, a parry, a Shield, a guard (high, low, air, Faultless), armour,
// the floor, or the fighter (a counter hit if they were starting or swinging an attack)
// every hit attempt goes through here; test scripts can watch the outcomes (window.__onResolve)
function resolve(D, F, O, m, from = m.from || F.u) {
  const mode = O.mode, r = resolveHit(D, F, O, m, from);
  if ((r === 'hit' || r === 'blocked') && F && F.blC) blightHook(D, F, O, m, r);   // the Blight status (Elegy)
  if (window.__onResolve && r !== 'miss') window.__onResolve(F.side, m, r, mode);
  return r;
}
function resolveHit(D, F, O, m, from) {
  if (D.ending) return 'miss';
  if (!O.u.alive || O.inv > 0 || O.mode === 'getup' || O.mode === 'roll' || O.mode === 'thrown') return 'miss';
  if (O.mode === 'down') {
    const c = D.combo[F.side];
    if (!isOtg(m) || (c && (c.otg || 0) >= 3) || O.mt > O.dur - 0.08) return 'miss';
  }
  if (invNow(O, 'strike') || ((m.type === 'shot' || m.type === 'impact') && invNow(O, 'proj')) || (m.air && invNow(O, 'air'))) return 'miss';
  if (invNow(O, 'upper') && (m.air || (!m.beast && F && airborne(F) && F.y > 0.4) || (m.yLo ?? 0.15) >= 0.9) && m.type !== 'grab') return 'miss';
  if (invNow(O, 'low') && m.low && m.type !== 'grab' && m.kind !== 'super') return 'miss';     // a move that steps over lows (Crucible's 6B; not a super's)
  if (m.gndOnly && airborne(O)) return 'miss';                                   // a dive grab: only someone on the ground
  if (m.noStun && (HURT.includes(O.mode) || (O.mode === 'guard' && O.bs > 0))) return 'miss';   // ... not in hit- or blockstun
  if (clashes(O, m)) return clashHit(D, F, O, m);                                // a strike into a clash window (Solve 236B)
  D.quiet = 0;
  const cm = O.mode === 'atk' && O.mv && O.mv.type === 'counter' && O.ctr > 0 ? O.mv : null;
  if (cm && m.kind !== 'cover' && m.kind !== 'assist' && (!(m.type === 'shot' || m.type === 'drop' || m.type === 'quake' || m.type === 'impact') || cm.proj) && ctrTakes(cm, m)) { counterHit(D, O, F, m); return 'countered'; }
  const sm = O.mode === 'atk' && O.mv && O.mv.assim && O.mv.phase === 'ac' ? O.mv : null;   // an assimilation stance (Palimpsest)
  if (sm && assimOk(sm, m, F, O)) return assimHit(D, O, F, m);
  if (wardTakes(O, m)) return wardHit(D, O, F, m);                               // the Meniscus Ward takes a shot
  const pm = O.mode === 'atk' && O.mv && O.mv.parry && O.mv.reflecting && O.mv.phase === 'ac' ? O.mv : null;
  if (pm && parryable(pm, m, F, O)) return parryHit(D, O, F, m);
  const am = O.mode === 'atk' && O.mv && O.mv.absorbing && O.mv.phase === 'ac' ? O.mv : null;
  if (am && absorbable(am, m, F, O)) return absorbHit(D, O, F, m, from);
  if (O.mode === 'atk' && O.mv && O.mv.kind === 'shield' && O.mv.phase === 'ac' && shieldCovers(O, m, F)) { shieldHit(D, F, O, m); return 'shielded'; }
  if (guards(D, O, F, m)) { blockHit(D, F, O, m, from); if (m.status === 'curse' && m.statusBlock) applyCurse(D, F, O, m); return 'blocked'; }
  // a status shot (Typecast): no damage, no hitstun, only the status
  if (m.status === 'curse') { applyCurse(D, F, O, m); if (D.train) D.train.lastHit = { t: D.simT, id: m.id, status: true }; return 'status'; }
  const mv = O.mode === 'atk' && O.mv && O.mv.phase !== 'rc' ? O.mv : null;
  const aw = mv && mv.armorW;
  const arm = mv && (aw ? aw.hits > 0 && frameIn(mv, [aw.from, aw.to]) && !(m.low && aw.lows === false) : !mv.v2 && mv.armor > 0);
  if ((arm || (O.armor > 0 && ['idle', 'walk', 'crouch', 'atk', 'dash'].includes(O.mode))) && m.kind !== 'cover' && !m.art && m.kind !== 'super' && !m.burst && !m.armorBreak) {
    if (arm) { if (aw) aw.hits--; else mv.armor--; } else O.armor--;
    const k = aw ? aw.dmg ?? 1 : 0.5;
    if (m.v2) damage(from, O.u, (m.dmg || 0) * k, null, 'ptsChip'); else damage(from, O.u, m.dmg * 0.5, null, 'chip');
    floater(O.u, 'Armour', 'shield', 0.2);
    O.u.flash = 0.6; fx.burst(chest(O.u), [0xffb04a, 0xffe08a, 0xffffff], 14, 2.8); sfx.clank(); stopFor(m, O, m.v2 ? fr(m.hitstopF) : 0.06);
    if (D.train) D.train.armor = { t: D.simT, left: aw ? aw.hits : O.armor };
    return 'armour';
  }
  if (mv && aw && aw.hits <= 0 && frameIn(mv, [aw.from, aw.to]) && !aw.broke) { aw.broke = true; floater(O.u, 'Armour break', 'state st-reel', 0.3); }
  const ch = !m.noCH && O.mode === 'atk' && !!O.mv && O.mv.kind !== 'land' && (O.mv.phase === 'st' || O.mv.phase === 'ac');
  landHit(D, F, O, m, from, ch);
  return 'hit';
}
// is O guarding this? Holding away from where the hit comes from, at the right height: standing blocks
// highs and mids, crouching lows and mids, in the air everything but ground normals (those need Faultless
// Defense). Just after the sides switch, either way blocks.
function guards(D, O, F, m) {
  if (m.unblock || m.kind === 'throw' || m.type === 'grab') return false;
  if (O.aim && aimNoGuard(O)) return false;                  // targeting (entering, leaving it): no block at all
  // guard protection: a creature's hit within a few frames of another blocked hit from the same side is
  // blocked whatever its height or side (no high and low, or left and right, on the same frames)
  const gp = O.gprot;
  if (gp && gp.side === F.side && (m.beast || gp.beast) && O.mode === 'guard' && O.bs > 0 && O.hold.x && D.simT - gp.t <= fr(GPROT) + EPS) {
    if (D.train) D.train.gprot = (D.train.gprot || 0) + 1;
    return true;
  }
  const okMode = ['idle', 'walk', 'crouch', 'guard', 'air'].includes(O.mode) || (O.mode === 'dash' && O.mt > 0.1 && O.mvk.dash !== 'run');
  if (!okMode) return false;
  const from = Math.sign((m.ox ?? F.x) - O.x) || -O.dir, hx = Math.sign(O.hold.x);
  let back = !!hx && hx === -from;
  if (!back && hx && clock - O.ih.flipT <= fr(4)) back = true;
  if (!back) return false;
  if (airborne(O)) return !m.airUnblock && (m.airOK !== false || fdWanted(O, F));   // (airUnblock: no blocking it in the air)
  if (m.low && !O.hold.down) { floater(O.u, 'Low!', 'state st-down', 0.5); return false; }
  if (hitsHigh(F, m) && O.hold.down) { floater(O.u, 'Overhead!', 'state st-launch', 0.5); return false; }
  return true;
}
function blockHit(D, F, O, m, from) {
  const fd = fdWanted(O, F), strong = O.mvk.guard === 'strong', big = m.special || m.art;
  O.hitT = D.simT; O.gprot = { t: D.simT, side: F.side, beast: !!m.beast };
  if (O.mode !== 'guard') { O.vx = 0; setMode(O, 'guard'); }
  O.fd = fd;
  if (m.v2) {
    if (!fd && m.chip) damage(from, O.u, m.dmg * m.chip * (O.ward ? O.ward.chip : 1), null, 'ptsChip');
    O.bs = Math.max(O.bs, fr(m.blockstunF + (fd ? UNI.fdBs : 0) + 1));
    stopFor(m, O, fr(Math.max(6, m.hitstopF - 2)));
    gain(F.side, TENSION.blocked); gain(O.side, TENSION.guard);
  } else {
    damage(from, O.u, m.dmg * (big ? 0.22 : 0.1) * (strong ? 0.5 : 1) * (fd ? 0 : 1), null, 'chip');
    O.bs = Math.max(O.bs, (m.stun || 0.4) * 0.62);
    hitstop = Math.max(hitstop, 0.04);
  }
  floater(O.u, fd ? 'Faultless' : 'Block', fd ? 'shield' : 'miss', 0.2); sfx.block();
  fx.burst(chest(O.u), fd ? [0x7af0a0, 0xffffff] : [0x9ad0ff, 0xffffff], 8, 2.4, 0.05, 0.3);
  if (fd) fx.ring(chest(O.u), 0x7af0a0, 1.1, 0.25);
  const away = Math.sign(O.x - (m.ox ?? F.x)) || F.dir;
  O.vx = away * ((m.push || 0.2) + 0.12) * 5 * (strong ? 0.6 : 1) * (fd ? UNI.fdPush : 1);
  const gd = (m.guardDmg ?? (m.art || m.kind === 'super' ? 40 : m.unblockCrush || m.guardCrush ? 100 : big ? 18 : m.heavy ? 13 : 6)) * (strong ? 0.55 : 1) * (fd ? 0.5 : 1);
  O.gg -= gd; O.ggT = 0.8;
  if (O.gg <= 0) {
    O.gg = 55; O.bs = 0; O.fd = false; setMode(O, 'crush', 0.9);
    floater(O.u, 'Guard crush!', 'state st-reel', 0.4); sfx.wall(); shake(0.25); hitstop = Math.max(hitstop, 0.12);
  }
  if (m.phase && big && !m.v2) m.rc += 0.1;                          // a blocked special leaves a gap to punish
  if (Math.abs(O.x) >= STAGE_X - 0.05 && m.phase) F.vx = -away * (m.push || 0.2) * 4 * (fd ? 1.4 : 1);
  if (D.train) D.train.adv = { att: F.side, def: O.side, t: D.simT, kind: 'block', name: m.name };
}
function comboFor(D, side, O) {
  let c = D.combo[side];
  if (!c || !(HURT.includes(O.mode) || O.u.state)) {
    if (c) endCombo(D, side);
    c = D.combo[side] = newCombo(side); c.target = O.u;
    D.used[side] = {}; D.count[side] = {};                    // each chase answers once a combo
    c.used = D.used[side]; c.count = D.count[side];
  }
  return c;
}
function endCombo(D, side) {
  const c = D.combo[side]; if (!c) return; D.combo[side] = null;
  if (battle && c.n > battle.best[side]) battle.best[side] = c.n;
  setTimeout(() => { if (comboEl._c === c) comboUI(null); }, 900);
}
// Tension: gains are doubled under Positive Bonus (after a wall break)
function gain(side, n) { if (battle) battle.tension[side] = Math.min(100, battle.tension[side] + n * (n > 0 && battle.pos[side] > 0 ? TENSION.positive : 1)); }
function tumble(O, vy, vx, kd, untech) {
  setMode(O, 'tumble'); O.vy = vy; O.vx = vx; O.y = Math.max(O.y, 0.001); O.kd = kd || 'soft'; O.untech = untech;
}
// hitstop: the whole fight stops, except for a creature's hit far from its summoner, which stops only the
// creature and the one it hit (the summoner isn't frozen by something happening across the stage)
function stopFor(m, O, s) {
  if (m && m.beast && m.far) { O.frz = Math.max(O.frz, s); O.u.frz = Math.max(O.u.frz || 0, s); m.beast.frz = Math.max(m.beast.frz, s); }
  else hitstop = Math.max(hitstop, s);
}
function landHit(D, F, O, m, from = m.from || F.u, ch = false) {
  O.hitT = D.simT;
  if (D.ents.length) beastsShaken(D, O);
  if (m.v2) return landHitV2(D, F, O, m, from, ch);
  const c = comboFor(D, F.side, O);
  const otg = O.mode === 'down';
  if (otg) c.otg = (c.otg || 0) + 1;
  const kind = m.kind === 'assist' ? 'assist' : m.special ? 'special' : m.kind === 'cover' ? 'cover' : 'duel';
  const dmg = blow(from, O.u, m.dmg * (otg ? 0.85 : 1), c, kind, { heavy: m.heavy, noArc: m.noArc || m.kind === 'cover' || m.type === 'shot' || m.type === 'drop', arcCol: m.arcCol, tilt: m.tilt, burns: m.burns, share: m.share });
  if (dmg > 0) { gain(F.side, m.special ? 3 : 1); gain(O.side, 0.5); battle.burst[O.side] = Math.min(100, battle.burst[O.side] + 1.5); }
  O.mv = null; resetString(O); O.ctr = 0; O.stance = null; O.fd = false;
  if (!O.u.alive) return;
  const decay = Math.max(0.3, 1 - 0.09 * Math.max(0, c.n - 4));   // hitstun and juggle height shrink as the combo grows
  O.gs = 1 + Math.min(0.7, 0.035 * c.n);                            // and the rival falls faster
  const away = Math.sign(O.x - (m.ox ?? F.x)) || F.dir;
  if (otg) { floater(O.u, 'OTG', 'state st-down', 0.15); fx.ring(V3().set(O.x, 0.05, DUEL_Z), 0xc18cff, 1.2, 0.3); }
  if (F.mv === m && airborne(F) && m.air && !m.diving && airborne(O)) F.vy = Math.max(F.vy, 2.2);   // air-to-air hits hold you up with them; a jump-in keeps falling (and a dive keeps diving)
  if (m.state) return applyState(D, F, O, m.state, m.name, from, c, decay, away, m);
  if (m.fin) return finisher(D, F, O, m, from, c, decay, away);
  if ((m.spike || (m.spikeAir && airborne(O))) && (airborne(O) || otg)) return spikeHit(D, O, c);
  if (otg || airborne(O) || O.mode === 'tumble') {
    if (decay <= 0.3 && !otg && c.n > 24) return airTech(D, O, F);
    const base = otg ? 7.2 * (1 - 0.15 * (c.otg - 1)) : m.refloat || m.float || (m.pop ? m.pop + 1 : 0) || (m.knock ? 4.6 : m.heavy ? 4.8 : 3.8);
    if (m.refloat && F.mv === m) F.vy = Math.max(F.vy, 3.5);
    tumble(O, Math.max(0, O.vy) * 0.25 + base * decay, away * (m.knock ? 5 : (m.push || 0.2) * (otg ? 2 : 4)), O.kd || 'soft', (m.heavy ? 0.5 : 0.4) * decay);
    if (otg) O.kd = 'hard';
    if (m.knock) O.reel = true;
  } else if (m.pop) {
    tumble(O, m.pop * Math.max(0.6, decay), away * 0.6, 'soft', 0.45 * decay);
  } else if (O.mode === 'crumple') {
    O.vx = away * 0.6;
  } else {
    setMode(O, 'stun', (m.stun || 0.4) * decay);
    O.vx = away * (m.push || 0.2) * 7 * (decay < 0.6 ? 1.5 : 1);
  }
  if (m.pull) O.vx = -away * m.pull;
  if (Math.abs(O.x) >= STAGE_X - 0.05 && m.phase && !airborne(F)) F.vx = -away * (m.push || 0.2) * 5;   // cornered: the push comes back
}
// a hit from a character's move data: prorated damage, hitstun and hitstop by attack level, counter-hit
// bonuses, and the reaction the data asks for. The safeguards: combo-length scaling, initial and forced
// proration, repeated moves, Reverse Beat, Roman Cancel, hitstun and gravity scaling over combo time
function landHitV2(D, F, O, m, from, ch) {
  const c = comboFor(D, F.side, O), L = m.L || LEVELS[2];
  if (!c.t0) { c.t0 = D.simT; c.scale = 1; c.uses = {}; c.seen = new Set(); }
  const otg = O.mode === 'down';
  if (otg) c.otg = (c.otg || 0) + 1;
  // a use of a move counts once however many hits (or shots) it has; the same move again is prorated
  const key = m.uid || m, first = !c.seen.has(key);
  if (first) { c.seen.add(key); if (m.id) c.uses[m.id] = (c.uses[m.id] || 0) + 1; }
  const reps = Math.max(0, (c.uses[m.id] || 1) - 1);
  // combo-length scaling; a move marked scaleOnce (a multi-hit super) keeps the scaling its first hit landed with,
  // so its own hits don't scale each other down (raw, it deals its full damage)
  let hitF = Math.max(SCALE.floor, 1 - SCALE.perHit * Math.max(0, c.n - SCALE.after));
  if (m.scaleOnce) { c.once = c.once || new Map(); if (!c.once.has(key)) c.once.set(key, hitF); hitF = c.once.get(key); }
  let sc = c.scale * hitF * SCALE.repeat ** reps;
  if (ch) sc *= SCALE.ch;
  if (otg) sc *= 0.85;
  if (F.inst > 0 && !F.instKind && m.stretch && NORMALS.includes(m.kind)) sc *= INST.normDmg;   // Open Collection: the beast-limb normals bite harder
  if (m.streak && F.form && F.inst > 0 && F.form.streakDmg) sc *= F.form.streakDmg;   // Jade Wings: Streaks hit harder
  if (m.formLeft != null && m.formScale) sc *= m.formScale[0] + (m.formScale[1] - m.formScale[0]) * m.formLeft;   // more install left, more damage
  if (F.form && F.inst > 0 && F.form.boost && F.form.boost.ids.includes(m.id)) sc *= F.form.boost.dmg;   // Unbreakable Will: the heavy gauntlet normals
  if (m.domK && F.domT > 0) sc *= m.domK;                                   // Perpetual Dominion: the Smite (and Colossus Unbound) hit harder
  if (F.form && F.inst > 0 && F.form.dmgK) sc *= F.form.dmgK;               // Spring Tide: everything hits harder
  const dmg = blow(from, O.u, (m.dmg || 0) * sc, c, 'pts', { heavy: m.heavy, noArc: !!m.type && m.type !== 'hit', arcCol: m.arcCol, n: m.kind === 'super' ? 20 : 12 });
  if (c.n === 1 && m.pro) c.scale *= m.pro;
  if (m.fpro && first) c.scale *= m.fpro;
  if (m.rb && first) { c.scale *= SCALE.rb; c.rb = (c.rb || 0) + 1; floater(F.u, 'Reverse Beat', 'miss', 0.05); }
  if (m.gold) { battle.tension[F.side] = 100; floater(F.u, 'Tension max', 'state st-launch', 0.1); }
  if (dmg > 0) { gain(F.side, m.special ? TENSION.special : TENSION.hit); gain(O.side, TENSION.taken); battle.burst[O.side] = Math.min(100, battle.burst[O.side] + 1.5); }
  if (m.res && m.res.gain) F.res = Math.min((F.u.d.resource || {}).max || 100, F.res + m.res.gain);
  if (F.u.d.streak) streakHit(D, F, O, m, c, ch, first);
  if (m.ohGain && first && F.u.d.oh) ohGain(D, F, m, m.ohGain, c);           // Overhealth: once a use, on a hit
  if (first && F.u.d.resource && F.u.d.resource.gain) essHit(D, F, O, m, c);   // Essence (Palimpsest): once a use, by the hit's class
  if (first && F.u.d.altForm && F.u.d.altForm.gauge && !F.alt) cgHit(D, F, m);                     // the Colossus gauge: once a use, by the hit's class
  if (first && F.xcC) xcHit(D, F, O, m, ch, c);                            // Excitement (Ruckus): once a use, by the hit's class
  O.mv = null; resetString(O); O.ctr = 0; O.stance = null; O.fd = false;
  stopFor(m, O, fr(m.hitstopF + (ch ? L.chHs : 0)));
  if (ch) counterFx(D, F, O, m);
  if (D.train) D.train.adv = { att: F.side, def: O.side, t: D.simT, kind: 'hit', name: m.name };
  if (!O.u.alive) return;
  // deterioration: hitstun and juggle time shrink, and gravity grows, the longer the combo runs
  const ct = D.simT - c.t0;
  if (ct > SCALE.autoTech && !otg) return airTech(D, O, F);
  const decay = Math.max(0.3, 1 - 0.07 * Math.max(0, ct - 1.4) - 0.05 * (c.rb || 0)) * (m.rb ? SCALE.rbStun : 1) * 0.92 ** reps;
  O.gs = 1 + Math.min(0.8, 0.07 * ct + 0.012 * c.n) + (c.ssG || 0);   // (each extra Streak adds weight)
  const away = Math.sign(O.x - (m.ox ?? F.x)) || F.dir;
  const last = !(m.hits > 1) || m.tick >= m.hits - 1;
  // (onAir: on a rival in the air; onWall: a combo hit, not the first, that sends them toward a wall within onWall.within m)
  const nearW = m.onWall && c.n >= 2 && Math.sign(O.x) === away && Math.abs(O.x) > STAGE_X - (m.onWall.within ?? 2);
  // (a hit before the last of a multi-hit takes only onAir's float: how far each hit lifts a rival in the air; the last
  // takes lastHit in place of onHit where a multi-hit has one: Overdrive Piñata's ground bounce, Pink Lightning's wall)
  // (onAir.open: only when the hit opens the combo; in a juggle the hit takes onAir.juggle, or is an ordinary air hit:
  // Palimpsest's j.C spikes a rival it meets in the air but holds a juggled one level for the spec's j.C > j.236A enders)
  const oa = m.onAir && airborne(O) ? (m.onAir.open && c.n >= 2 ? m.onAir.juggle : m.onAir) : null;
  const R = last ? { ...((m.hits > 1 && m.lastHit) || m.onHit || {}), ...(oa || {}), ...(nearW ? m.onWall : {}), ...((ch && m.onCH) || {}) }
    : m.onAir && m.onAir.float != null && airborne(O) ? { float: m.onAir.float } : {};
  if (last) c.wstNext = R.wst && !c.wst ? fr(R.wst) : 0;                     // a wall stagger waits for the wall this sends them to
  if (F.mv && F.mv.id === m.id && airborne(F) && m.air && !F.mv.diving && airborne(O)) F.vy = Math.max(F.vy, 2.2);   // air-to-air hits hold you up with them; a jump-in keeps falling (and a dive keeps diving)
  if (m.homing && last) F.homing = fr(UNI.homing);
  // walls: hits near one fill its gauge; a full wall breaks on the next wall bounce, splat or Overdrive
  // (the hit that fills it still bounces or splats them off it: the next wall bounce, splat or super breaks it)
  const ws = Math.sign(O.x) || 1;
  O.wallHold = null;
  if (Math.abs(O.x) > STAGE_X - 1.3) {
    const was = D.wallG[ws];
    D.wallG[ws] = Math.min(100, was + (m.wallDmg ?? 4 + 0.12 * (m.dmg || 0)));
    if (was >= 100 && m.kind === 'super' && last) return wallBreak(D, O, F);
    if (was < 100 && D.wallG[ws] >= 100) O.wallHold = ws;
  }
  if (otg && (m.relaunch || m.otgPop)) otgCn(D, F, O, m, R, c, away, decay, L);   // OTG with a limit: one relaunch a combo, else a small bounce (Cinnabar)
  else if (otg) {
    floater(O.u, 'OTG', 'state st-down', 0.15); fx.ring(V3().set(O.x, 0.05, DUEL_Z), 0xc18cff, 1.2, 0.3);
    if (R.launch) tumble(O, R.launch[1] * Math.max(0.5, decay), away * R.launch[0], 'hard', fr(R.untech ?? L.ut + 10) * decay);
    else tumble(O, 6.6 * (1 - 0.15 * (c.otg - 1)), away * 1.2, 'hard', 0.4);
    O.st = 'down';
  } else if (R.snare && (!airborne(O) || (O.mode === 'tumble' && O.y < 0.8))) {
    // a trap's bite: held standing (hitstun that scales like any); a juggled rival it catches coming down is pulled to the floor
    if (airborne(O)) { O.y = 0; O.vy = 0; }
    setMode(O, 'stun', fr(R.snare) * Math.max(0.6, decay)); O.vx = 0; O.st = null;
    floater(O.u, R.word || 'Snapped!', 'state st-lift', 0.35); shake(0.1);
  } else if (R.crumple) {
    setMode(O, 'crumple', fr(R.crumple) * Math.max(0.6, decay)); O.vx = away * 0.8; O.st = null;
    floater(O.u, 'Crumple!', 'state st-lift', 0.35); shake(0.15);
  } else if (R.gb) {
    if (!airborne(O)) { O.y = 0.4; }
    spikeHit(D, O, c);
  } else if (R.launch) {
    const vy = R.launch[1] * (R.launch[1] > 0 ? Math.max(0.55, decay) : 1);
    const ut = R.untech != null ? fr(R.untech) : R.launch[1] >= 9 ? fr(42) : fr(L.ut + 14);
    tumble(O, vy, away * R.launch[0], R.kd || 'soft', ut * decay);
    if (R.wb) O.reel = true; if (R.ws) O.wsp = true;
    O.wbV = R.wb && R.wbV || null;                                           // (wbV [back, up]: this hit's own wall bounce)
  } else if (R.kd && !airborne(O)) {
    knockdown(D, O, R.kd, away * (R.kd === 'hard' ? 1.5 : 3));
  } else if (R.wb || R.ws) {
    tumble(O, 3.2, away * 9, 'hard', 0.6); O.reel = !!R.wb; O.wsp = !!R.ws; O.wbV = R.wb && R.wbV || null;
  } else if (!last && m.carry && F.mv && F.mv.id === m.id && airborne(F)) {
    // a rising multi-hit (data carry) takes them up with it: each hit before the last lifts them at his speed
    tumble(O, Math.max(F.vy, O.vy, 4), away * 0.6, 'soft', fr(L.ut + 10)); O.y = Math.max(O.y, 0.05);
  } else if (airborne(O) || O.mode === 'tumble') {
    tumble(O, Math.max(0, O.vy) * 0.25 + (R.float ?? 3.4 + 0.35 * m.lv) * decay, away * (m.push || 0.2) * 4, O.kd || 'soft', fr(L.ut + (ch ? L.chHt : 0)) * decay);
  } else if (O.mode === 'crumple') {
    O.vx = away * 0.6;
  } else {
    setMode(O, 'stun', fr((R.hitstun ?? m.hitstunF) + (ch ? L.chHt : 0)) * decay);   // (onCH.hitstun: a counter hit's own)
    O.vx = away * (m.push || 0.2) * 7;
  }
  if (R.pull && Math.abs(O.x - F.x) > 1.0) O.vx = -away * R.pull;          // (drawn in: never from closer than a metre, so never through them)
  if (R.slow && O.u.alive) slowApply(D, F, O, R.slow);                     // a movement slow (Live Wire)
  // the chase states the assists answer: from the data, or from what the hit did
  const st = R.state || (R.launch && R.launch[1] >= 9 ? 'launch' : R.launch && R.launch[1] >= 5 ? 'lift' : R.kd ? 'down' : R.wb ? 'reel' : null);
  if (st && !otg) stateTag(c, O, st, m, from);
  if (R.burns && from.d.burn && O.u.alive) O.u.burn = { n: 3, dmg: Math.round(from.d.atk * from.d.burn) };
  if (m.cine && last && F.mv && F.mv.id === m.id) runCine(D, F, O, m);
  if (Math.abs(O.x) >= STAGE_X - 0.05 && m.phase && !airborne(F) && !m.type) F.vx = -away * (m.push || 0.2) * 5;   // cornered: the push comes back
}
function stateTag(c, O, st, m, from) {
  O.st = st; c.chain.push({ who: nameOf(from), name: m.name, to: st }); comboUI(c);
  floater(O.u, STATES[st].name + '!', 'state st-' + st, 0.35); sfx.state(st);
}
// a counter hit: the word, and for big hits the slowdown
function counterFx(D, F, O, m) {
  const big = m.bigCH || m.lv >= 3;
  floater(O.u, big ? 'COUNTER!' : 'Counter', big ? 'state big counter' : 'state st-reel', 0.55);
  if (big) { slowmo(0.4); shake(0.3); fx.ring(chest(O.u), 0xff4a3a, 1.8, 0.35); sfx.wall(); document.body.classList.add('chflash'); setTimeout(() => document.body.classList.remove('chflash'), 260); }
}
// an Overdrive's cinematic: the scene plays, then the fight picks up
function runCine(D, F, O, m) {
  const u = F.u, sk = { ...m, desc: m.desc || '', mult: m.mult || 1.2 };
  runSeq(D, async () => {
    if (O.u.alive) { const st = stateOf(O); if (st) toScene(O, st); else { O.u.body.position.set(0, 0, 0); O.u.body.rotation.set(0, 0, 0); O.u.g.position.y = 0; } }
    await artIntro(u, sk);
    const c = comboFor(D, F.side, O);
    if (MOVES[m.cine]) { const ok = await MOVES[m.cine](u, [O.u], sk, c); if (ok && m.cineState && O.u.alive) await putState(O.u, m.cineState, u, c); }
    await goHome(u);
  });
}
// a chase state, played out in the fight: assists whose chase answers it light up
function applyState(D, F, O, st, name, from, c, decay, away, m = {}) {
  c.chain.push({ who: nameOf(from), name, to: st }); comboUI(c);
  floater(O.u, STATES[st].name + '!', 'state st-' + st, 0.35); sfx.state(st);
  const k = Math.max(0.6, decay), wasDown = O.mode === 'down';
  O.st = st; O.reel = false;
  if (st === 'launch') { tumble(O, 10.2 * k, away * 1.1, 'soft', 0.8 * decay); fx.burst(chest(O.u), [0xffffff, 0xffcf4a], 10, 3); }
  else if (st === 'lift') tumble(O, 6.8 * k, away * 1.5, 'soft', 0.6 * decay);
  else if (st === 'down') {
    if (wasDown) { tumble(O, 7.2 * k, away * 1.2, 'hard', 0.5); O.st = 'down'; }        // picked up off the floor
    else if (airborne(O)) spikeHit(D, O, c);
    else { knockdown(D, O, 'hard', away * 1.5); shake(0.12); }
  } else if (st === 'reel') {
    const blast = m.fin === 'blast';
    if (airborne(O) || blast) { tumble(O, blast ? 4 : 3, away * (blast ? 12 : 9), 'hard', 0.6); O.st = 'reel'; }
    else { setMode(O, 'stun', 0.62); O.vx = away * 10; }
    O.reel = true;
  }
  if (m.burns && from.d.burn && O.u.alive) O.u.burn = { n: 3, dmg: Math.round(from.d.atk * from.d.burn) };
}
function finisher(D, F, O, m, from, c, decay, away) {
  const f = m.fin;
  if (f === 'reel' || f === 'blast') return applyState(D, F, O, 'reel', m.name, from, c, decay, away, m);
  if (f === 'launch' || f === 'pillar') return applyState(D, F, O, 'launch', m.name, from, c, decay, away, m);
  if (f === 'pop') return applyState(D, F, O, 'lift', m.name, from, c, decay, away, m);
  if (f === 'hard' || f === 'pin') return applyState(D, F, O, 'down', m.name, from, c, decay, away, m);
  if (f === 'slide') {
    c.chain.push({ who: nameOf(from), name: m.name, to: 'down' }); comboUI(c);
    if (airborne(O)) return spikeHit(D, O, c);
    knockdown(D, O, 'soft', away * 6); floater(O.u, 'Slide!', 'state st-down', 0.3);
    return;
  }
  if (f === 'crumple') {
    if (airborne(O)) return spikeHit(D, O, c);
    setMode(O, 'crumple', 0.95 * Math.max(0.6, decay)); O.vx = away * 0.8; O.st = null;
    floater(O.u, 'Crumple!', 'state st-lift', 0.35); hitstop = Math.max(hitstop, 0.12); shake(0.15);
    return;
  }
  if (f === 'gbounce' || f === 'pound') return spikeHit(D, O, c);
}
// a spike or slam: off the floor once a combo, then it's a hard knockdown
function spikeHit(D, O, c) {
  setMode(O, 'tumble'); O.y = Math.max(O.y, 0.001); O.vy = airborne(O) && O.y > 0.3 ? -13 : -6; O.vx *= 0.2;
  O.kd = 'hard'; O.gbP = !c.gb; O.untech = 9; O.st = 'down'; O.reel = false;
  if (O.gbP) c.gb = true;
  shake(0.15); hitstop = Math.max(hitstop, 0.08);
}
function wallHit(D, F, O) {
  // F is the one flying into the wall, O the attacker
  const c = D.combo[O.side], ws = Math.sign(F.x) || 1, held = F.wallHold === ws;
  F.wallHold = null;
  if (D.wallG[ws] >= 100 && c && !held) return wallBreak(D, F, O);
  if (c && c.wstNext && !c.wst) return wallStagger(D, F, O, c);
  const splat = F.wsp;
  F.reel = false; F.wsp = false;
  const wv = F.wbV || [3.4, 6.8]; F.wbV = null;                            // (a hit's own bounce, data wbV: [back, up])
  if (!splat && (!c || (!c.wb && !c.wall))) {
    if (c) c.wb = true;
    if (O.xcC) xcAdd(D, O, O.xcC.gain.wb, 'wb', c);
    tumble(F, wv[1], -Math.sign(F.x) * wv[0], 'soft', 0.55); F.st = 'lift';
    floater(F.u, 'Wall bounce!', 'state st-reel', 0.5); sfx.wall(); shake(0.25); hitstop = Math.max(hitstop, 0.1);
  } else if (!c || !c.ws) {
    if (c) c.ws = true;
    setMode(F, 'splat', 0.55); F.vx = 0; F.vy = 0; F.st = null;
    floater(F.u, 'Wall splat!', 'state st-reel', 0.5); sfx.wall(); shake(0.3); hitstop = Math.max(hitstop, 0.12);
  } else { F.vx = 0; return; }
  fx.burst(chest(F.u), [0xffd0a0, 0xffffff, 0xb4a690], 18, 3.4);
  if (c) { D.wallG[ws] = Math.min(100, D.wallG[ws] + 18); blow(O.u, F.u, 0.12, c, 'wall', { noArc: true }); }
}
// a wall break: the wall gives, the fight moves to the middle of the hall with the victim on the floor, and
// the one who broke it gets Positive Bonus
function wallBreak(D, F, O) {
  const ws = Math.sign(F.x) || 1, c = D.combo[O.side];
  if (O.xcC) xcAdd(D, O, O.xcC.gain.wbreak, 'wbreak', null);
  D.wallG = { '-1': 0, 1: 0 };
  blow(O.u, F.u, 60, c, 'pts', { heavy: true, noArc: true, n: 30 });
  banner('Wall Break', '', 'duelb wb', 1300); sfx.boom(); sfx.wall(); shake(0.6); hitstop = Math.max(hitstop, 0.4); slowmo(0.6);
  fx.burst(V3().set(ws * WALL_X, 1.4, DUEL_Z), [0xb4a690, 0x8a7e72, 0xffffff, 0xffd0a0], 60, 6, 0.1, 1.2);
  document.body.classList.add('wbflash'); setTimeout(() => document.body.classList.remove('wbflash'), 700);
  if (O.u.d.streak) dashReset(D, O, 'Wall break', c);
  endCombo(D, O.side); clearShots(D);
  F.mv = null; F.reel = false; F.wsp = false; F.gbP = false; F.x = ws * 1.1; F.y = 0; F.vx = F.vy = 0;
  if (F.u.alive) { knockdown(D, F, 'hard', 0); F.dur = 1.3; } else setMode(F, 'down', 9);
  O.mv = null; O.x = F.x - ws * 2.4; O.y = 0; O.vx = O.vy = 0; setMode(O, 'idle'); O.dir = ws; F.dir = -ws;
  battle.pos[O.side] = TENSION.positiveT;
  floater(O.u, 'Positive Bonus', 'state st-launch', 0.6);
  for (const X of [F, O]) X.u.g.position.set(X.x, X.y, DUEL_Z);
}
function physics(D, F, O, dts) {
  if (F.mode === 'adash' || F.mode === 'splat' || F.mode === 'thrown' || (F.mv && F.mv.sc) || F.met) F.vy = 0;
  else if (F.mode === 'wall') { F.y += F.vy * dts; F.vx = 0; }
  else if (airborne(F) || (F.y > 0 && F.vy < 0)) {        // (a fall that ends a hair above the floor still lands)
    // (a move that hangs in the air: float, through its start-up and active frames; rcFloat, through its recovery)
    const mv = F.mode === 'atk' ? F.mv : null;
    const fl = mv && mv.gliding && mv.glide.dy ? 0 : mv && mv.phase === 'rc' ? mv.rcFloat ?? 1 : mv && mv.float != null ? mv.float : 1;
    F.vy -= (F.mvk.grav || 22) * fldK(F, 'air') * dts * (F.mode === 'tumble' ? 0.92 * F.gs : fl);   // (a gravity field pulls harder: fldK)
    F.y += F.vy * dts;
    if (F.y <= 0) land(D, F, O);
  }
  if (F.mode !== 'splat' && F.mode !== 'thrown') F.x += F.vx * dts;
  if (Math.abs(F.x) > STAGE_X) {
    F.x = clamp(F.x, -STAGE_X, STAGE_X);
    if ((F.reel && Math.abs(F.vx) > 3) || (F.wsp && Math.abs(F.vx) > 2)) wallHit(D, F, O); else F.vx = 0;
  }
  if (['stun', 'guard', 'crush', 'down', 'crumple', 'roll'].includes(F.mode)) F.vx *= Math.exp(-(F.reel ? 2.5 : F.mode === 'down' ? 3 : 9) * dts);
  else if ((F.mode === 'idle' || F.mode === 'crouch') && !airborne(F) && F.vx) { F.vx *= Math.exp(-14 * dts); if (Math.abs(F.vx) < 0.05) F.vx = 0; }   // (what's left of a run when it ends slides to a stop)
  // face the opponent whenever free to turn
  if (!airborne(F) && ['idle', 'walk', 'crouch', 'guard', 'stun', 'getup'].includes(F.mode) && Math.abs(O.x - F.x) > 0.08) F.dir = Math.sign(O.x - F.x);
}
function land(D, F, O) {
  const hopL = F.airFrom === 'hop' && !F.aonce.has('hopFU') ? F.hopLand || 0 : 0;   // a movement special's leap with no follow-up
  F.y = 0; F.jumps = F.mvk.jumps || 1; F.adash = F.mvk.air || 0; F.upUsed = false; resetAir(F); F.aonce.clear(); F.airFrom = null;
  F.wallUsed = false; F.wjUsed = false; F.ffUsed = false; F.airN = {}; F.wallLeft = null;
  fx.dust(V3().set(F.x, 0, DUEL_Z), 4);
  if (F.mode === 'tumble') {
    if (F.gbP) {
      F.gbP = false; F.vy = 7.6; F.y = 0.001; F.vx *= 0.3; F.kd = 'hard'; F.st = 'lift'; F.untech = 0.55;
      floater(F.u, 'Ground bounce!', 'state st-launch', 0.4); fx.dust(V3().set(F.x, 0, DUEL_Z), 18); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xffe08a, 1.6, 0.35);
      sfx.wall(); shake(0.25); hitstop = Math.max(hitstop, 0.08);
      return;
    }
    F.vy = 0;
    if (F.kd) knockdown(D, F, F.kd, F.vx * 0.4); else recover(D, F, O);
    return;
  }
  F.vy = 0;
  if (F.mode === 'atk' || F.mode === 'fall') {
    const m = F.mv;
    if (F.mode === 'atk' && m && m.onLand && m.phase === 'st') { F.vx = 0; return; }    // it strikes now it's down
    if (F.mode === 'fall' || (m && (m.air || m.diving || m.rise || m.hop))) {
      // a little landing recovery, longer after a special
      const lag = m && m.landRc != null ? fr(m.landRc) : F.mode === 'fall' || (m && m.special) ? 0.2 : 0.05;
      if (m && m.wave && F.mode === 'atk' && slamWave(D, F, O, m)) return;     // Seismic Slam: the wave is the landing
      if (m && m.leap) { fx.dust(V3().set(F.x + F.dir * 0.6, 0, DUEL_Z), 22); shake(0.18); sfx.step(true); }
      F.vx = 0; F.mv = { kind: 'land', phase: 'rc', t: 0, st: 0, ac: 0, rc: lag, hit: !!(m && m.hit), blk: !!(m && m.blk), src: m };
      setMode(F, 'atk'); F.u.poser.set(POSE.crouch, 0.05); resetString(F);
    }
    return;
  }
  if (F.mode === 'bdash' && F.mvk.bd) return;          // a heavy backdash keeps its recovery
  if (F.mode === 'air' || F.mode === 'adash' || F.mode === 'bdash') {
    F.vx = 0;
    if (F.mvk.heavy) { fx.dust(V3().set(F.x, 0, DUEL_Z), 14); sfx.step(true); shake(0.08); }
    // an empty landing out of a movement special's leap (hopOut.landRc), or a heavy landing: frames on the floor first
    if (hopL) { F.mv = { kind: 'land', phase: 'rc', t: 0, st: 0, ac: 0, rc: fr(hopL), hit: false }; setMode(F, 'atk'); F.u.poser.set(POSE.crouch, 0.04); if (D.train) D.train.emptyLand = { t: D.simT, rc: hopL }; }
    else if (F.mvk.land) { F.mv = { kind: 'land', phase: 'rc', t: 0, st: 0, ac: 0, rc: fr(F.mvk.land), hit: false }; setMode(F, 'atk'); F.u.poser.set(POSE.crouch, 0.04); }
    else setMode(F, 'idle');
  }
}
// which chase state the rival is in right now, as far as the assists are concerned
function stateOf(O) {
  if (O.u.state) return O.u.state;
  if (O.mode === 'tumble' && (O.st === 'launch' || O.st === 'lift')) return O.st;
  if (O.mode === 'down' && O.mt < O.dur - 0.12) return 'down';
  if ((O.mode === 'stun' || O.mode === 'tumble') && O.reel) return 'reel';
  return null;
}

// the scenes: a chase, a throw or an Art plays out while the clock waits, then the fight picks up from there
function runSeq(D, fn) {
  if (D.paused) return;
  D.paused = true;
  clearShots(D);
  for (const A of D.acts) goHome(A.u); D.acts.length = 0;
  for (const s of ['A', 'B']) { const F = D.f[s], u = F.u; u.g.position.set(F.x, F.y, DUEL_Z); u.anchor = u.g.position.clone(); u.anchor.y = 0; F.vx = 0; u.run = false; }
  (async () => {
    try { await fn(); } catch (e) { console.error(e); }
    if (battle && battle.duel === D) { settleScene(D); D.paused = false; }
  })();
}
// the victim's live state, as the pose the scripted chases expect
function toScene(O, st) {
  const u = O.u; u.state = st;
  u.g.position.set(O.x, 0, DUEL_Z); u.yawT = FACE(u); u.g.rotation.y = u.yawT;
  if (st === 'down') { u.body.position.set(0, 0.17, 0); u.body.rotation.x = -1.48; u.poser.set(POSE.lie, 0.05); }
  else if (st === 'reel') { u.body.position.set(0, O.y, 0); u.body.rotation.x = -0.28; u.poser.set(POSE.hurt, 0.05); }
  else { u.body.position.set(0, Math.max(0.8, O.y), 0); u.body.rotation.x = -0.45; u.poser.set(POSE.air, 0.05); }
}
function settleScene(D) {
  for (const s of ['A', 'B']) {
    const F = D.f[s], O = D.f[foe(s)], u = F.u; u.anchor = null;
    const w = worldOf(u);
    F.x = clamp(w.x, -STAGE_X, STAGE_X); F.vx = 0; F.vy = 0; F.mv = null; resetString(F); resetAir(F); F.ctr = 0; F.pend.length = 0;
    F.kd = false; F.reel = false; F.gbP = false; F.wsp = false; F.thrower = null; F.frz = 0;
    F.jumps = F.mvk.jumps - 1; F.adash = F.mvk.airdash;
    if (!u.alive) {                                              // knocked out in the scene: the round's end takes the body from here
      F.y = Math.max(0, w.y); u.state = null; u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
      u.g.position.set(F.x, F.y, DUEL_Z); setMode(F, 'stun', 0.3); continue;
    }
    const st = u.state, y = Math.max(0, w.y);
    u.state = null; u.busy = true; u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
    if (st === 'launch' || st === 'lift') { F.y = Math.max(0.5, y); tumble(F, st === 'launch' ? 3 : 2, 0, 'soft', 0.5); F.st = st; }
    else if (st === 'down') { F.y = 0; knockdown(D, F, 'hard', 0); u.body.position.y = 0.16; u.body.rotation.x = -1.48; }
    else if (st === 'reel') {
      F.y = y; const away = Math.sign(F.x - O.x) || -O.dir;
      if (y > 0.05) tumble(F, 2, away * 6, 'hard', 0.4); else { setMode(F, 'stun', 0.5); F.vx = away * 6; }
      F.reel = true; F.st = 'reel'; F.wbV = null;
    } else { F.y = y; setMode(F, y > 0.05 ? 'air' : 'idle'); }
    if (u.daze) {                                                // Dazed: a longer stagger, or a landing they can't tech
      if (F.mode === 'stun') F.dur += 0.7; else if (F.mode === 'tumble') { F.kd = 'hard'; F.untech = 99; } else if (F.mode === 'idle') setMode(F, 'stun', 0.7);
      u.daze = 0;
    }
    u.g.position.set(F.x, F.y, DUEL_Z);
  }
  const A = D.f.A, B = D.f.B;
  if (!airborne(A) && A.mode !== 'down') A.dir = Math.sign(B.x - A.x) || 1;
  if (!airborne(B) && B.mode !== 'down') B.dir = Math.sign(A.x - B.x) || -1;
  separate(D);
}
function separate(D) {
  if (D.cine) return;
  sepBodies(D);
  if (D.ents.length) phantomPush(D);                    // Nigredo's body in the way (Cinnabar)
}
function sepBodies(D) {
  if (D.decoys.length) decoyPush(D);                     // an Understudy's pushbox: the rival on the ground stops at it
  const A = D.f.A, B = D.f.B;
  if (ghosting(A) || ghosting(B)) { for (const F of [A, B]) F.x = clamp(F.x, -STAGE_X, STAGE_X); return; }   // a glide passes through
  const gap = ((A.hw || HW) + (B.hw || HW)) * 0.92, dx = B.x - A.x;
  for (const F of [A, B]) F.x = clamp(F.x, -STAGE_X, STAGE_X);
  // (they overlap while the higher one is below the lower one's shoulders: a giant's chest stops a rival hanging there)
  if (Math.abs(dx) >= gap || Math.abs(A.y - B.y) > 1.3 * ((A.y <= B.y ? A : B).hh || 1) || A.mode === 'down' || B.mode === 'down') return;
  const s = dx === 0 ? (A.dir || 1) : Math.sign(dx);
  const mid = clamp((A.x + B.x) / 2, -STAGE_X + gap / 2, STAGE_X - gap / 2);
  A.x = mid - s * gap / 2; B.x = mid + s * gap / 2;
}

/* ------------------------------------------------- shots, drops, snares -- */
const PROJ = {
  arrow: () => ARROW(), kunai: () => KUNAI(), orb: () => ORB(0xb07aff),
  pistol: () => { const o = ORB(0xffe08a); o.scale.setScalar(0.4); return o; },
  javelin: () => { const o = ARROW(); o.scale.set(1.6, 1.6, 1.9); return o; },
  axe: () => { const o = KUNAI(); o.scale.set(2, 2, 1.4); return o; },
  wave: () => { const o = ORB(0xffd070); o.scale.set(1.4, 0.6, 1.4); return o; },
  // a tall wall of light that walks across the stage
  barrier: () => {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const core = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const a = new THREE.Mesh(BARRIER_GEO[0], mat), b = new THREE.Mesh(BARRIER_GEO[1], core); g.add(a); g.add(b); g.userData.mats = [mat, core];
    return g;
  },
  quake: () => new THREE.Group(),
  // the ascetic's sphere of dark energy: a violet core in a black shell, crimson sparks; bigger with each charge level
  cinder: () => { const g = new THREE.Group(), c = ORB(0x7a2ad0), sh = ORB(0x1a0c22); sh.scale.setScalar(1.35); g.add(sh); g.add(c); return g; },
  cinderBig: () => { const g = new THREE.Group(), c = ORB(0xa040ff), sh = ORB(0x2a0a18), r = ORB(0xff3040); sh.scale.setScalar(1.5); r.scale.setScalar(1.15); g.add(sh); g.add(r); g.add(c); g.scale.setScalar(2.4); return g; },
  // Caprice's Typecast: a small dark-violet orb with a gold glint, lobbed (an arc: data vy0, grav)
  // Halcyon's feather darts of light: a long jade blade with a pale core (z along the flight); the Quill Lance is a big one
  feather: () => { const g = new THREE.Group(), sh = ORB(0x3cffa0), c = ORB(0xe0fff0); sh.scale.set(0.42, 0.26, 1.9); c.scale.set(0.2, 0.13, 1.35); g.add(sh); g.add(c); return g; },
  lance: () => { const g = new THREE.Group(), sh = ORB(0x3cffa0), c = ORB(0xe0fff0), tip = ORB(0xe2a066); sh.scale.set(0.75, 0.5, 3.4); c.scale.set(0.36, 0.24, 2.6); tip.scale.set(0.3, 0.2, 0.8); tip.position.z = 0.42; g.add(sh); g.add(c); g.add(tip); return g; },
  // Jade Wings' Spirit Wave: a low crescent of light along the floor
  jadeWave: () => { const g = new THREE.Group(), sh = ORB(0x3cffa0), c = ORB(0xe0fff0); sh.scale.set(1.5, 0.7, 0.7); c.scale.set(0.9, 0.4, 0.4); g.add(sh); g.add(c); return g; },
  // Crucible's kinetic bursts: a short-lived cluster of gold energy (a big orb and four small ones round it)
  kinetic: () => { const g = new THREE.Group(), c = ORB(0xffb040); c.scale.setScalar(0.62); g.add(c); for (const [x, y, z] of [[0.09, 0.07, 0.05], [-0.08, -0.06, 0.04], [0.05, -0.09, -0.06], [-0.06, 0.09, -0.04]]) { const o = ORB(0xffe08a); o.scale.setScalar(0.32); o.position.set(x, y, z); g.add(o); } return g; },
  curse: () => { const g = new THREE.Group(), c = ORB(0x7a2ad0), sh = ORB(0x1a0a24), gl = ORB(0xffd870); sh.scale.setScalar(1.3); gl.scale.setScalar(0.35); gl.position.set(0.05, 0.06, 0.08); g.add(sh); g.add(c); g.add(gl); g.scale.setScalar(0.75); return g; },
};
const BARRIER_GEO = [new THREE.BoxGeometry(0.42, 3.3, 1.3), new THREE.BoxGeometry(0.14, 3.1, 0.9)];
// Ruckus's shots (docs/characters/ruckus.md): Popcorn's pellets (a puff of glowing kernels, cyan, pink or white); the
// Piñata, a grinning star-shaped construct striped pink, cyan and yellow (its face forward); the big one for the super;
// Bouncing Mayhem's grinning ball (face to the camera, it rolls); a tiny tin toad, tumbling (the ultimate, the assist)
const PINATA = (big) => voxObj('pinata' + (big ? 'B' : ''), g => {
  const band = (x, y, z) => VX.glow([0xff4ad8, 0x4af0ff, 0xffe04a, 0x7affd4][((y + 20) >> 1) & 3]);
  g.ell(0, 0, 0, 6, 6, 5, band);
  for (const [x, y] of [[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]]) g.line(Math.sign(x) * 4, Math.sign(y) * 4, 0, x, y, 0, VX.glow(x * y ? 0xffffff : 0xffe04a), 1.4);
  for (const sx of [2, -2]) { g.ell(sx, 2, 5, 1.4, 1.6, 0.8, VX.glow(0xffffff)); g.set(sx, 2, 6, 0x1a1020); }
  for (let x = -3; x <= 3; x++) g.set(x, -2 - (Math.abs(x) < 3 ? 1 : 0), 5, 0x1a1020);
  if (big) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.set(Math.round(Math.cos(a) * 7), Math.round(Math.sin(a) * 7), -4, VX.glow(0xffffff)); }
});
const BOUNCER = () => voxObj('bouncer', g => {
  g.ell(0, 0, 0, 6, 6, 6, (x, y, z) => VX.glow(Math.abs(y) <= 1 ? 0x4af0ff : 0xff4ad8));
  for (const sx of [2, -2]) { g.ell(sx, 2, 5, 1.2, 1.5, 0.8, VX.glow(0xffffff)); g.set(sx, 2, 6, 0x1a1020); }
  for (let x = -3; x <= 3; x++) g.set(x, -3 + (Math.abs(x) > 2 ? 1 : 0), 6, 0x1a1020);
});
const TINY = () => voxObj('tinytoad', g => {
  g.ell(0, 0, 0, 4, 3, 5, (x, y, z) => (y < -1 ? 0x7affd4 : 0xff4fa8));
  for (const sx of [2, -2]) { g.ell(sx, 3, 3, 1.2, 1.2, 1.2, VX.glow(0x4af0ff)); }
  for (let x = -3; x <= 3; x++) g.set(x, -1, 5, x % 2 ? 0xd8d4e4 : 0x5a1438);
  for (let y = 3; y <= 6; y++) g.set(0, y, -2, y % 2 ? 0x8a86a0 : 0xd8d4e4);
});
const POPS = [0x4af0ff, 0xff4ad8, 0xffffff];
// Palimpsest's shots: a dart of pressurised water (turquoise, a white core), a tidal wave along the floor, a sphere of violet
// fire with a white heart, a mirrored ripple (silver), the four elements together (Elemental Convergence), and a copy's
// formula (iridescent: violet round a gold core, little gold tiles turning round it)
Object.assign(PROJ, {
  psWater: () => { const g = new THREE.Group(), sh = ORB(0x2ad8c8), c = ORB(0xe0fffa); sh.scale.set(0.8, 0.6, 1.9); c.scale.set(0.42, 0.3, 1.3); g.add(sh); g.add(c); return g; },
  psTide: () => { const g = new THREE.Group(), sh = ORB(0x2ad8c8), c = ORB(0xb48aff), w = ORB(0xe0fffa); sh.scale.set(1.5, 1.0, 0.8); c.scale.set(0.9, 0.55, 0.5); w.scale.set(0.5, 0.9, 0.4); w.position.y = 0.06; g.add(sh); g.add(c); g.add(w); return g; },
  psFire: () => { const g = new THREE.Group(), o = ORB(0x3a0a6a), sh = ORB(0x8a3aff), c = ORB(0xffffff); o.scale.setScalar(1.3); c.scale.setScalar(0.5); g.add(o); g.add(sh); g.add(c); return g; },
  psMirror: () => { const g = new THREE.Group(), sh = ORB(0xd8dce8), c = ORB(0x2ad8c8); sh.scale.set(0.9, 0.9, 1.4); c.scale.setScalar(0.5); g.add(sh); g.add(c); return g; },
  psConv: () => { const g = new THREE.Group(); for (const [col, x, y] of [[0x2ad8c8, 0.06, 0.05], [0x8a3aff, -0.06, 0.05], [0xd8dce8, 0.06, -0.05], [0xf6f2ff, -0.06, -0.05]]) { const o = ORB(col); o.position.set(x, y, 0); g.add(o); } const c = ORB(0xffffff); c.scale.setScalar(0.8); g.add(c); g.scale.setScalar(2.2); return g; },
  psRep: () => { const g = new THREE.Group(), sh = ORB(0xb48aff), c = ORB(0xe8c878); c.scale.setScalar(0.5); g.add(sh); g.add(c); for (const [x, y, z] of [[0.1, 0, 0], [-0.1, 0, 0], [0, 0.1, 0], [0, -0.1, 0]]) { const o = ORB(0xe8c878); o.scale.setScalar(0.28); o.position.set(x, y, z); g.add(o); } return g; },
});
// Palimpsest's scene props: a shell of starry water (Total Envelopment, Absolute Assimilation, Genesis Rewritten), a cage
// of geometry (Infinite Reconstruction), a page of the archive (Archive of Souls), a formation (The Endless Abyss)
const PS_STAR = (x, y, z) => { const h = VX.hash3(x, y, z); return VX.glow(h > 0.9 ? 0xd8dce8 : h > 0.75 ? 0x2ad8c8 : h > 0.4 ? 0xb48aff : 0x6a2ad0); };
Object.assign(PROJ, {
  psSphere: () => voxObj('psSphere', g => { for (let x = -16; x <= 16; x++) for (let y = -16; y <= 16; y++) for (let z = -16; z <= 16; z++) { const r = Math.hypot(x, y, z); if (r > 14.6 && r <= 16 && VX.hash3(x, y, z) < 0.2) g.set(x, y, z, PS_STAR(x, y, z)); } }, 0.04),
  psCage: () => voxObj('psCage', g => {
    const R = 14;
    for (const a of [-R, R]) for (const b of [-R, R]) for (let i = -R; i <= R; i++) { g.set(i, a, b, VX.glow(0xd8dce8)); g.set(a, i, b, VX.glow(0xd8dce8)); g.set(a, b, i, VX.glow(0xd8dce8)); }
    for (let i = -R; i <= R; i++) { const k = Math.round(i * 0.7); g.set(i, k, -R, VX.glow(0xb48aff)); g.set(-i, k, R, VX.glow(0xb48aff)); g.set(R, i, k, VX.glow(0x2ad8c8)); g.set(-R, -i, k, VX.glow(0x2ad8c8)); }
  }, 0.04),
  psSeat: () => voxObj('psSeat', g => {
    // a small throne of their water: a seat, a high back, silver edges; it floats (its underside is a drip)
    for (let x = -9; x <= 9; x++) for (let z = -8; z <= 8; z++) for (let y = 0; y <= 3; y++) g.set(x, y, z, Math.abs(x) === 9 || Math.abs(z) === 8 ? VX.glow(0xd8dce8) : PS_STAR(x, y, z));
    for (let x = -9; x <= 9; x++) for (let y = 4; y <= 26; y++) for (let z = -8; z <= -6; z++) if (Math.abs(x) <= 9 - Math.max(0, y - 20)) g.set(x, y, z, Math.abs(x) === 9 - Math.max(0, y - 20) || y === 26 ? VX.glow(0xd8dce8) : PS_STAR(x, y, z));
    for (const sx of [-1, 1]) for (let z = -6; z <= 7; z++) for (let y = 4; y <= 9; y++) g.set(sx * 9, y, z, y === 9 ? VX.glow(0xd8dce8) : PS_STAR(sx, y, z));
    for (let i = 0; i < 8; i++) g.set(0, -1 - i, 0, PS_STAR(0, i, 0));
    g.ell(0, 23, -5, 2, 2, 1, VX.glow(0xb48aff));
  }, 0.03),
  psGate: () => voxObj('psGate', g => {
    // a portal: an upright ring of light round a dark, starry disc
    for (let x = -22; x <= 22; x++) for (let y = -30; y <= 30; y++) { const r = Math.hypot(x / 22, y / 30); if (r <= 1 && r > 0.88) g.set(x, y, 0, VX.glow(r > 0.95 ? 0xd8dce8 : 0xb48aff)); else if (r <= 0.88) g.set(x, y, -1, VX.hash3(x, y, 0) > 0.93 ? VX.glow(0xb48aff) : 0x120626); }
  }, 0.03),
  psForm: () => voxObj('psForm', g => {
    // an octahedron of light, its edges bright, a core inside
    const R = 12;
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = Math.abs(x) + Math.abs(y) + Math.abs(z); if (d === R && (Math.abs(x) <= 1 || Math.abs(y) <= 1 || Math.abs(z) <= 1)) g.set(x, y, z, VX.glow(0xd8dce8)); }
    g.ell(0, 0, 0, 2.5, 2.5, 2.5, VX.glow(0xb48aff));
  }, 0.04),
});
const PROJ_TRAIL = { psWater: 0x2ad8c8, psTide: 0xe0fffa, psFire: 0xb48aff, psMirror: 0xd8dce8, psConv: 0xf6f2ff, psRep: 0xe8c878 };
Object.assign(PROJ, {
  pop: () => { const g = new THREE.Group(), c = ORB(POPS[(rnd() * 3) | 0]); g.add(c); for (const [x, y, z] of [[0.06, 0.05, 0.03], [-0.06, -0.03, 0.04], [0.02, -0.06, -0.05]]) { const o = ORB(0xfff6c8); o.scale.setScalar(0.5); o.position.set(x, y, z); g.add(o); } return g; },
  pinata: () => PINATA(false), pinataBig: () => { const o = PINATA(true); o.scale.setScalar(2.6); return o; },
  bouncer: () => BOUNCER(), toadTiny: () => TINY(),
});

function shoot(D, F, m) {
  const n = m.n || 1;
  for (let i = 0; i < n; i++) {
    if (!i || m.gap === 0) fireOne(D, F, m, i); else later(i * (m.gap || 0.1), () => { if (battle && battle.duel === D && D.live && !D.paused && F.u.alive) fireOne(D, F, m, i); });
  }
}
function fireOne(D, F, m, i = 0) {
  if (m.last && i === (m.n || 1) - 1) m = { ...m, ...m.last };             // a volley's last shot (Double Trouble)
  const kind = m.proj || 'arrow', obj = PROJ[kind](), dir = m.odir ?? F.dir, ox = m.ox ?? F.x, oy = m.oy ?? F.y;
  if (kind === 'pistol') { sfx.shot(); fx.burst(V3().set(ox + dir * 0.7, oy + 1.25, DUEL_Z), [0xffe08a, 0xffffff, 0x8a8a8a], 12, 2.4); shake(0.08); }
  else if (kind === 'arrow' || kind === 'javelin') sfx.bow(); else if (kind === 'kunai' || kind === 'axe') sfx.whoosh(); else if (kind === 'wave') { sfx.hit(true); shake(0.12); }
  else if (kind === 'barrier') { sfx.art(); sfx.boom(); shake(0.25); } else sfx.magic();
  scene.add(obj);
  const wave = kind === 'wave' || kind === 'jadeWave', arc = kind === 'javelin' || kind === 'axe', bar = kind === 'barrier';
  // an aimed shot (data ang: degrees below level, or angs: one per shot of a volley) flies down at that angle
  const ang = (m.angs ? m.angs[i % m.angs.length] : m.ang) || 0, sp = (m.spds ? m.spds[i % m.spds.length] : m.speed || 15) * ((F.form && F.inst > 0 && F.form.projK) || 1), ca = Math.cos(ang * Math.PI / 180), sa = Math.sin(ang * Math.PI / 180);
  if (m.size) obj.scale.multiplyScalar(m.size);
  if (kind === 'cinder' || kind === 'cinderBig') { sfx.magic(); sfx.hit(true); fx.burst(V3().set(ox + dir * 0.6, oy + 1.15, DUEL_Z), [0x7a2ad0, 0xff3040, 0x1a0c22], 14, 2.6); }
  D.projs.push({ F, m, obj, kind, x: ox + dir * (bar ? 1.0 + ((F.hw || HW) - HW) : 0.55), y: wave ? 0.25 : bar ? 1.65 : oy + (m.oyAt ?? 1.15), vx: dir * sp * ca, vy: ang ? -sp * sa : m.vy0 ?? (arc ? 3 : 0), g: m.grav ?? (arc ? 6 : 0), life: m.life || 1.6,
    spin: kind === 'axe' || kind === 'toadTiny', still: bar, trail: kind === 'orb' ? 0xc8a0ff : kind === 'pistol' ? 0xffe08a : kind === 'cinder' || kind === 'cinderBig' ? 0xff3040 : kind === 'curse' ? 0x9a4ad0 : kind === 'feather' || kind === 'lance' || kind === 'jadeWave' ? 0x3cffa0 : kind === 'pop' ? 0xfff0a0 : kind === 'pinata' || kind === 'pinataBig' || kind === 'bouncer' ? 0xff4ad8 : kind === 'lantern' ? 0xff4a6a : kind === 'crescent' ? 0xc0204a : PROJ_TRAIL[kind] ?? null,
    multi: m.multi || null, n: 0, cd: 0, dur: (m.dur || 1) * ((F.form && F.inst > 0 && F.form.projDur) || 1), boom: !!m.boom, x0: ox, bn: 0, ground: !!m.ground });   // (spds: each shot of a volley its own speed; projK: an install's faster shots; projDur: its sturdier shots; ground: along the floor, only at someone on it)
}
// a shot that meets the floor (data boom): it bursts there
function shotBoom(p) {
  const at = V3().set(p.x, 0.1, DUEL_Z);
  fx.burst(at, [0x7a2ad0, 0xff3040, 0x1a0c22, 0xffffff], 18, 3.2, 0.08, 0.45); fx.ring(at, 0xb050ff, 1.2, 0.3); fx.dust(at, 8, 0x3a2a3a); sfx.boom(); shake(0.08);
}
// a ground shockwave (Earthshaker): runs along the floor from where the body landed. It can't be blocked,
// passes under anyone in the air or on the floor, does no damage, and knocks down whoever it reaches
function quakeOut(D, F, m) {
  const q = m.quake, obj = PROJ.quake(); scene.add(obj);
  const qm = { ...m, id: m.id + '~quake', name: m.name, type: 'quake', dmg: 0, chip: 0, unblock: true, noCH: true, hits: 1, tick: 0, noReflect: true,
    hitstopF: 6, hitstunF: 20, blockstunF: 0, push: 0.1, wallDmg: 0, onHit: { kd: 'soft', state: 'down' }, onCH: null, armorW: null };
  D.projs.push({ F, m: qm, obj, kind: 'quake', x: F.x + F.dir * (m.reach || 1.2), y: 0.05, vx: F.dir * (q.speed || 14), vy: 0, g: 0, life: q.life || 1.2, still: true, ground: true, n: 0, cd: 0, pulse: 0 });
}
function projStep(D, dt) {
  for (let i = D.projs.length - 1; i >= 0; i--) {
    // a hit can clear every shot as it lands (a wall break, a scene starting): the ones not yet stepped are gone
    const p = D.projs[i]; if (!p) continue;
    const O = D.f[foe(p.F.side)];
    if (!p.obj.parent) { D.projs.splice(i, 1); continue; }
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.cd -= dt;
    p.obj.position.set(p.x, p.y, DUEL_Z);
    if (p.blast || p.beam) { if (stillStep(D, p, O)) projGo(D, p); continue; }     // a burst or a beam (Ruckus)
    if (p.spin) p.obj.rotation.z += dt * 18; else if (p.m.bounce) p.obj.rotation.z -= dt * 8 * Math.sign(p.vx || 1); else if (!p.still) p.obj.lookAt(p.x + p.vx, p.y + p.vy, DUEL_Z);
    if (p.trail && rnd() < 0.6) fx.spawn(p.obj.position, { col: p.trail, size: 0.05, life: 0.25, g: 0, drag: 2 });
    if ((p.kind === 'wave' || p.kind === 'jadeWave') && rnd() < 0.8) fx.dust(V3().set(p.x, 0, DUEL_Z), 2);
    if (p.kind === 'crescent' || p.kind === 'lantern') elShotStep(p, dt);
    if (p.kind === 'quake') {
      if ((p.pulse -= dt) <= 0) { p.pulse = 0.07; fx.ring(V3().set(p.x, 0.04, DUEL_Z), 0xd8b48a, 0.9, 0.25); shake(0.04); }
      fx.dust(V3().set(p.x, 0, DUEL_Z), 2, 0x9a8a72);
      if (rnd() < 0.5) fx.spawn(V3().set(p.x + (rnd() - 0.5) * 0.4, 0.05, DUEL_Z + (rnd() - 0.5) * 0.6), { v: V3().set(0, 2 + rnd() * 2, 0), col: 0x6a5a48, size: 0.08, life: 0.5, g: 9 });
    }
    if (p.kind === 'barrier') {
      const k = Math.min(1, p.life / 0.3), mats = p.obj.userData.mats;
      mats[0].opacity = 0.42 * k + Math.sin(clock * 40) * 0.06; mats[1].opacity = 0.8 * k;
      if (rnd() < 0.7) fx.spawn(V3().set(p.x + (rnd() - 0.5) * 0.4, rnd() * 3.2, DUEL_Z + (rnd() - 0.5) * 1.1), { v: V3().set(Math.sign(p.vx) * 0.5, 1.2, 0), col: rnd() < 0.5 ? 0xffb04a : 0xfff0c0, size: 0.06, life: 0.4, g: 0, drag: 1 });
      if (rnd() < 0.25) fx.dust(V3().set(p.x, 0, DUEL_Z), 2);
    }
    // a reflector on its active frames turns a shot in front of it around: the shot is theirs now
    const rf = O.mode === 'atk' && O.mv && O.mv.reflecting && O.mv.phase === 'ac' ? O.mv : null;
    if (rf && !p.m.noReflect && !p.ground && p.kind !== 'barrier' && p.m.kind !== 'super' && p.vx * O.dir < 0) {
      const ahead = (p.x - O.x) * O.dir;
      if (ahead > -0.2 && ahead < (rf.reach || 1.2) + 0.5 && p.y > O.y && p.y < O.y + 2.6 * (O.hh || 1)) {
        // its first `perfect` active frames: a perfect reflect (a stronger, faster shot; less recovery; a reset if it lands)
        const pf = !!rf.perfect && rf.t - rf.st < fr(rf.perfect) - EPS, rc = rf.reflCol || 0xffa040;
        p.F = O; p.vx = -p.vx * 1.15 * (pf ? rf.perfV || 1.25 : 1); p.m = { ...p.m, uid: ++useN, from: O.u, refl: true, perfect: pf, asst: false, dmg: (p.m.dmg || 0) * (pf ? rf.perfMul || 1.5 : rf.reflMul || 1.2) }; p.life = Math.max(p.life, 1.4); p.trail = rc;
        const at = p.obj.position.clone();
        fx.burst(at, [rc, 0xffe08a, 0xffffff], pf ? 34 : 22, pf ? 5 : 4); fx.ring(at, rc, pf ? 2.2 : 1.6, 0.3); sfx.clank(); sfx.boom(); shake(0.15);
        if (pf) { fx.ring(chest(O.u), 0xffffff, 1.8, 0.25); sfx.art(); }
        floater(O.u, pf ? 'Perfect!' : 'Reflect!', 'state st-launch', 0.3); rf.refl = true; hitstop = Math.max(hitstop, fr(pf ? 10 : 6));
        if (rf.rcOk != null) rf.rc = Math.min(rf.rc, fr(pf && rf.rcPerfect != null ? rf.rcPerfect : rf.rcOk));
        if (D.train) { D.train.reflect = (D.train.reflect || 0) + 1; D.train.reflLast = { t: D.simT, perfect: pf, frame: Math.round((rf.t - rf.st) * 60) + 1 }; }
        continue;
      }
    }
    // a rival's Sanctum Wall stops it (Exodus): the wall wears down
    if (D.bars && D.bars.length && barStops(D, p, p.x - p.vx * dt)) { scene.remove(p.obj); D.projs.splice(i, 1); continue; }
    // two shots that meet wear each other down by their durability (data dur, 1 by default): the weaker is gone,
    // the stronger keeps going with what is left; a barrier eats what it meets; a ground wave passes under both
    const clash = !p.ground && D.projs.find(q => q !== p && !q.ground && !q.blast && !q.beam && q.life > 0 && q.F.side !== p.F.side && Math.abs(q.x - p.x) < (p.kind === 'barrier' || q.kind === 'barrier' ? 0.55 : 0.35) && Math.abs(q.y - p.y) < (p.kind === 'barrier' || q.kind === 'barrier' ? 1.8 : 0.5));
    if (clash) {
      fx.burst(clash.obj.position, [0xffffff, 0xfff0b0], 10, 2);
      if (p.kind === 'barrier' && clash.kind !== 'barrier') { scene.remove(clash.obj); clash.life = -1; continue; }
      if (clash.kind === 'barrier' && p.kind !== 'barrier') { scene.remove(p.obj); D.projs.splice(i, 1); continue; }
      const a = p.dur || 1, b = clash.dur || 1, k = Math.min(a, b);
      p.dur = a - k; clash.dur = b - k;
      if (D.train) D.train.clash = { t: D.simT, left: { [p.F.side]: p.dur, [clash.F.side]: clash.dur } };
      if (clash.dur <= 0) { scene.remove(clash.obj); clash.life = -1; } else floater(clash.F.u, 'Overpowers', 'state', 0.15);
      if (p.dur <= 0) { scene.remove(p.obj); D.projs.splice(i, 1); continue; } else floater(p.F.u, 'Overpowers', 'state', 0.15);
    }
    // a shot that meets a rival's creature wears it down (by two for a barrier or an Overdrive's shot)
    if (D.ents.length && !p.ground) {
      const be = D.ents.find(e => {
        if (e.side === p.F.side || !beastHittable(e) || (p.hitE && p.hitE.has(e))) return false;
        const [a, b, y0, y1] = beastBox(e);
        return p.x > a - 0.2 && p.x < b + 0.2 && p.y > y0 - 0.2 && p.y < y1 + 0.2;
      });
      if (be && p.m.blast) { blastOut(D, p, 'creature'); projGo(D, p); continue; }   // a bursting shot bursts on it
      if (be) {
        (p.hitE || (p.hitE = new Set())).add(be);
        beastStruck(D, be, p.kind === 'barrier' || p.m.kind === 'super' ? 2 : 1, null);
        if (p.kind !== 'barrier' && !p.multi) { scene.remove(p.obj); D.projs.splice(i, 1); continue; }
      }
    }
    // a rival's Understudy in its path takes it (a barrier strikes it once and goes on)
    if (D.decoys.length && !p.ground) {
      const dc = D.decoys.find(d => d.side !== p.F.side && d.hp > 0 && !(p.hitD && p.hitD.has(d)) && Math.abs(p.x - d.x) < DECOY_W + 0.2 && p.y > -0.1 && p.y < 1.9);
      if (dc) {
        (p.hitD || (p.hitD = new Set())).add(dc); decoyStruck(D, dc, p.x);
        if (p.m.blast) { blastOut(D, p, 'decoy'); projGo(D, p); continue; }
        if (p.kind !== 'barrier') { scene.remove(p.obj); const j = D.projs.indexOf(p); if (j >= 0) D.projs.splice(j, 1); continue; }
      }
    }
    // a bouncing shot (data bounce): off the floor n times, off the walls; a bursting one (data blast) bursts at its range,
    // the floor, a wall or the end of its life
    if (p.m.bounce) {
      const B = p.m.bounce, fl = B.floor ?? 0.2;
      if (p.y <= fl && p.vy < 0) {
        p.bn++; p.y = fl;
        if (p.bn >= (B.n || 1)) { blastOut(D, p, 'bounce'); projGo(D, p); continue; }
        p.vy = B.vy ?? -p.vy * (B.k ?? 0.8); sfx.step(); if (fxLevel() > 0) fx.ring(V3().set(p.x, 0.05, DUEL_Z), 0xff4ad8, 0.6, 0.2);
        if (D.train) D.train.bounce = { t: D.simT, n: p.bn, x: p.x };
      }
      if (Math.abs(p.x) > STAGE_X + 0.3 && Math.sign(p.vx) === Math.sign(p.x)) { p.vx = -p.vx; p.x = Math.sign(p.x) * (STAGE_X + 0.3); sfx.step(); if (D.train) D.train.bounceWall = D.simT; }
    }
    if (p.m.blast) {
      const why = p.life <= 0 ? 'life' : p.m.range && Math.abs(p.x - p.x0) >= p.m.range ? 'range' : !p.m.bounce && Math.abs(p.x) > STAGE_X + 0.4 ? 'wall' : !p.m.bounce && p.y < 0.15 && p.vy < 0 ? 'floor' : null;
      if (why) { blastOut(D, p, why); projGo(D, p); continue; }
    }
    const wideB = p.kind === 'barrier' ? 0.3 : 0;
    const reachX = 0.45 + ((O.hw || HW) - HW) + wideB;
    let hit;
    if (p.ground) hit = O.u.alive && Math.abs(p.x - O.x) < reachX && !airborne(O) && !['down', 'getup', 'roll', 'thrown'].includes(O.mode);
    else if (p.kind === 'barrier') hit = O.u.alive && Math.abs(p.x - O.x) < reachX && O.y < 3.3 && p.cd <= 0;
    else hit = O.u.alive && Math.abs(p.x - O.x) < reachX && p.y > O.y - 0.3 - (p.m.hitY || 0) && p.y < O.y + hurtTop(O) + (p.m.hitY || 0) && (p.kind !== 'wave' || O.y < 0.45) && (!p.multi || p.cd <= 0);   // (hitY: a big shot's drawn half-height)
    if (hit && p.passed === O) hit = false;                                // (it went through them while they couldn't be hit: it's past them)
    let gone = p.life <= 0 || Math.abs(p.x) > WALL_X || p.y < -0.1;
    if (p.boom && p.y < -0.1) shotBoom(p);
    const sa = !hit && !p.ground && D.acts.find(A => A.side !== p.F.side && A.phase !== 'in' && !A.struck && Math.abs(p.x - A.x) < 0.45 + wideB && p.y > A.y - (wideB ? 2 : 0.3) && p.y < A.y + 1.9);
    if (sa) { assistStruck(D, sa, p.F.side); gone = !p.multi; }
    // a bouncing ball with a contact hit (bounce.hit): it hits them once and bounces off them (a bounce of its count); its
    // burst still waits for its last bounce (Bouncing Mayhem: "after its final bounce, a large impact")
    if (hit && p.m.blast && p.m.bounce && p.m.bounce.hit) {
      if (!p.touch) {
        p.touch = true;
        const r = resolve(D, p.F, O, { ...p.m, ...p.m.bounce.hit, blast: null, bounce: null, ox: p.x - Math.sign(p.vx || p.F.dir) });
        if (r !== 'miss') {
          if (p.F.mv && p.F.mv.uid === p.m.uid && r === 'hit') { p.F.mv.hit = true; p.F.mv.hitT = p.F.mv.t; }
          p.bn++; p.vx = -p.vx * (p.m.bounce.back ?? 0.35); p.vy = Math.max(Math.abs(p.vy) * 0.5, 0) + (p.m.bounce.up ?? 5); sfx.step();
          if (D.train) D.train.bounce = { t: D.simT, n: p.bn, x: p.x, on: 'rival' };
          if (p.bn >= (p.m.bounce.n || 1)) { blastOut(D, p, 'bounce'); projGo(D, p); }
        } else if (invNow(O, 'proj') || invNow(O, 'strike') || O.inv > 0) p.passed = O;
      }
      continue;
    }
    if (hit && p.m.blast) { blastOut(D, p, 'contact'); projGo(D, p); continue; }   // the burst is its hit
    if (hit) {
      // a shot weaker the farther it went (data falloff: [from, to, share] in metres)
      const fo = p.m.falloff, fk = fo ? 1 - (1 - fo[2]) * clamp((Math.abs(p.x - p.x0) - fo[0]) / (fo[1] - fo[0]), 0, 1) : 1;
      const r = resolve(D, p.F, O, { ...p.m, dmg: (p.m.dmg || 0) * fk, ox: p.x - Math.sign(p.vx), tick: p.n, hits: p.multi ? p.multi.hits : p.m.hits });
      if (r === 'miss' && (invNow(O, 'proj') || invNow(O, 'strike') || O.inv > 0)) p.passed = O;
      if (eaten(r)) gone = true;
      else if (r !== 'miss') {
        if (p.multi) { p.n++; p.cd = fr(p.multi.gap || 10); if (p.n >= p.multi.hits) gone = true; else if (p.multi.stick) p.vx = Math.sign(p.vx) * Math.min(Math.abs(p.vx), p.multi.stick); } else gone = true;
        if (p.F.mv && p.F.mv.uid === p.m.uid && r === 'hit') { p.F.mv.hit = true; p.F.mv.hitT = p.F.mv.t; }
        if (shotScene(D, p, O, r)) gone = true;                                  // a super's shot that starts its scene
      }
    }
    if (!gone && p.m.travel && Math.abs(p.x - p.x0) >= p.m.travel - 1e-6) gone = true;   // (a shot that goes so far and no farther)
    // a shot that stops where it was going and stays there a while (data linger: { at metres, t frames }; 236[B])
    if (!gone && p.m.linger && !p.lingered && Math.abs(p.x - p.x0) >= p.m.linger.at - 1e-6) { p.lingered = true; p.vx = 0; p.vy = 0; p.g = 0; p.life = Math.max(p.life, fr(p.m.linger.t)); }
    if (gone && p.m.anchor && !p.m.refl && D.projs.includes(p)) anchorFromShot(D, p);   // a moth where Elegy's lantern ended
    if (gone) { scene.remove(p.obj); const j = D.projs.indexOf(p); if (j >= 0) D.projs.splice(j, 1); }   // (the list may have been cleared by its hit)
  }
}
function projGo(D, p) { scene.remove(p.obj); const j = D.projs.indexOf(p); if (j >= 0) D.projs.splice(j, 1); }
// a shot whose hit starts its move's scene where they were caught (a super's projectile: Piñata Supreme, the ultimate)
function shotScene(D, p, O, r) {
  const F = p.F;
  if (r !== 'hit' || !p.m.scene || !SCENE[p.m.scene] || F.mode !== 'atk' || !F.mv || F.mv.uid !== p.m.uid || !O.u.alive || F.mv.grabbed) return false;
  remoteCatch(D, F, O, F.mv); return true;
}
// a burst or a beam, every frame: its look, its hit (a multi-hit one every gap frames), its end
function stillStep(D, p, O) {
  const k = clamp(1 - p.life / p.life0, 0, 1), M = p.obj.userData.mats;
  let hit;
  if (p.blast) {
    p.obj.scale.setScalar(p.r * (0.55 + 0.45 * Math.min(1, k * 4))); M[0].opacity = 0.45 * (1 - k * 0.8); M[1].opacity = 0.9 * (1 - k);
    for (const e of D.ents) if (e.side !== p.F.side && beastHittable(e)) { const [a, b, y0, y1] = beastBox(e); if (circBox(p.x, p.y, p.r, a, b, y0, y1)) beastStruck(D, e, p.m.kind === 'super' ? 2 : 1, 'x' + p.m.uid); }
    const hw = (O.hw || HW) * 0.9;
    hit = O.u.alive && circBox(p.x, p.y, p.r, O.x - hw, O.x + hw, O.y, O.y + hurtTop(O));
  } else {
    hit = beamStep(D, p, O);
    p.obj.scale.x = Math.max(0.05, p.len); const f = 0.75 + 0.25 * Math.sin(clock * 70); M[0].opacity = 0.95 * f * (1 - k * 0.6); M[1].opacity = 0.55 * f * (1 - k * 0.5);
  }
  if (hit && p.passed === O) hit = false;
  if (hit && !p.done && (!p.multi || p.cd <= 0)) {
    const r = resolve(D, p.F, O, { ...p.m, ox: p.blast ? p.x - (p.dirX || p.F.dir) * 0.6 : p.x, tick: p.n, hits: p.multi ? p.multi.hits : p.m.hits });
    if (r === 'miss' && (invNow(O, 'proj') || invNow(O, 'strike') || O.inv > 0)) p.passed = O;
    if (eaten(r)) { p.done = true; p.life = 0; return true; }
    if (r !== 'miss') {
      if (p.multi) { p.n++; p.cd = fr(p.multi.gap || 6); if (p.n >= p.multi.hits) p.done = true; } else p.done = true;
      if (p.F.mv && p.F.mv.uid === p.m.uid && r === 'hit') { p.F.mv.hit = true; p.F.mv.hitT = p.F.mv.t; }
      if (shotScene(D, p, O, r)) return true;
    }
  }
  return p.life <= 0;
}
function dropAt(D, F, O, m) {
  const x = clamp(O.x, -STAGE_X, STAGE_X);
  D.drops.push({ F, m, x, t: m.delay || 0.45 });
  fx.ring(V3().set(x, 0.05, DUEL_Z), m.fx === 'arrows' ? 0xc8ffa0 : m.art ? 0xffe08a : 0x9ad8ff, (m.w || 1.1) * 0.6, m.delay || 0.45);
  sfx.ui();
}
function dropStep(D, dt) {
  for (let i = D.drops.length - 1; i >= 0; i--) {
    const d = D.drops[i]; if (!d) continue;
    if (d.pre != null) {                                                          // a scripted drop (Everybody Get Down): its place, then its mark
      if ((d.pre -= dt) > EPS) continue;
      d.pre = null; d.x = clamp(D.f[foe(d.F.side)].x + (d.party.off || 0) * d.F.dir, -STAGE_X, STAGE_X); partyMark(d);
      continue;
    }
    d.t -= dt; if (d.t > 0) continue;
    D.drops.splice(i, 1);
    const O = D.f[foe(d.F.side)], m = d.m, base = V3().set(d.x, 0, DUEL_Z);
    if (m.fx === 'arrows') {
      for (let k = 0; k < 5; k++) { const to = V3().set(d.x + (rnd() - 0.5) * (m.w || 1.2), 0.1, DUEL_Z); fly(ARROW(), to.clone().add(V3().set(-0.6, 5, 0)), to, 0.12 + k * 0.02); }
      sfx.bow();
    } else if (m.fx === 'party') partyFx(d, base);
    else if (m.fx === 'elRest') elRestFx(d, base);
    else {
      for (let y = 0; y < 6; y += 0.4) fx.spawn(V3().set(d.x + (rnd() - 0.5) * 0.25, y, DUEL_Z), { col: m.art ? 0xffe08a : 0xd8f4ff, size: 0.09, life: 0.25, g: 0 });
      fx.ring(base, m.art ? 0xffe08a : 0x9ad8ff, 1.4, 0.4); sfx.magic(); shake(0.12);
    }
    if (O.u.alive && Math.abs(O.x - d.x) < (m.w || 1.1) / 2 + 0.38 && O.y < 3) {
      const r = resolve(D, d.F, O, { ...m, ...((d.party && d.party.hit) || {}), ox: d.x - d.F.dir });   // (a party piece's own hit: the last one launches)
      if (r === 'hit' && d.F.mv && d.F.mv.uid === m.uid) { d.F.mv.hit = true; d.F.mv.hitT = d.F.mv.t; }
    }
  }
}
// a party drop's mark (the rival's place when its turn comes), and its landing
function partyMark(d) {
  const s = d.party, col = s.col ?? [0xff4ad8, 0x4af0ff, 0xffe04a][(d.m.party.indexOf(s)) % 3];
  if (s.kind === 'none') { elBloomMark(d, col); return; }                       // (Elegy's Garden of Eternal Rest: a flower opens there; nothing falls)
  if (fxLevel() > 0) fx.ring(V3().set(d.x, 0.05, DUEL_Z), col, (d.m.w || 1.2) * 0.6, d.t);
  const mk = PROJ[s.kind || 'pinata'] || PROJ.orb, obj = mk();
  fly(obj, V3().set(d.x - d.F.dir * 1.2, 6.5, DUEL_Z), V3().set(d.x, 0.35, DUEL_Z), d.t, 0.8, col);
  sfx.whoosh();
}
function partyFx(d, base) {
  if (fxLevel() > 0) {
    const at = base.clone(); at.y = 0.5;
    fx.burst(at, [0xff4ad8, 0x4af0ff, 0xffe04a, 0xffffff], 26, 3.6, 0.08, 0.5); fx.ring(base, 0xff4ad8, 1.6, 0.35);
    for (let i = 0; i < 8; i++) fx.spawn(at, { v: V3().set((rnd() - 0.5) * 5, 2 + rnd() * 4, (rnd() - 0.5) * 2), col: [0xff4ad8, 0x4af0ff, 0xffe04a, 0x8aff6a][i & 3], size: 0.06, life: 0.8, g: 8 });
  }
  sfx.boom();
}
function placeTrap(D, F, m) {
  for (const t of D.traps.filter(t => t.F === F)) { scene.remove(t.obj); t.life = -1; }
  D.traps = D.traps.filter(t => t.life > 0);
  const x = clamp(F.x + F.dir * (m.place || 1.5), -STAGE_X, STAGE_X), obj = ORB(0x7ae070);
  obj.scale.set(1.3, 0.35, 1.3); obj.position.set(x, 0.06, DUEL_Z); scene.add(obj);
  D.traps.push({ F, m: { ...m, unblock: true }, x, life: m.life || 7, obj });
  sfx.ui();
}
function trapStep(D, dt) {
  for (let i = D.traps.length - 1; i >= 0; i--) {
    const t = D.traps[i]; if (!t) continue;
    const O = D.f[foe(t.F.side)]; t.life -= dt;
    let gone = t.life <= 0;
    if (!gone && O.u.alive && O.y < 0.1 && Math.abs(O.x - t.x) < 0.45 && O.inv <= 0 && !['down', 'getup', 'roll'].includes(O.mode)) {
      fx.burst(V3().set(t.x, 0.2, DUEL_Z), [0x7ae070, 0xffffff], 16, 3); sfx.hit(true);
      resolve(D, t.F, O, { ...t.m, ox: t.x - t.F.dir }); gone = true;
    }
    if (gone) { scene.remove(t.obj); D.traps.splice(i, 1); }
  }
}
function clearShots(D) {
  for (const p of D.projs) scene.remove(p.obj); D.projs.length = 0;
  D.drops.length = 0;
  if (D.imps) { for (const ip of D.imps) impFree(ip); D.imps.length = 0; }
  if (D.ents) { for (const e of D.ents) beastGo(e, 'cleared'); D.ents.length = 0; }
  if (D.bars) for (const b of D.bars.slice()) barGo(D, b, 'cleared');
  if (D.fields) for (const f of D.fields.slice()) fieldGo(D, f, 'cleared');
  propsClear(D);
}
// what targeting leaves on the stage goes at the end of a round (and when the match is left): the Understudies, the
// marks, the stage's spotlights, the Spotlight itself
function aimClear(D) {
  if (!D) return;
  for (const d of (D.decoys || []).slice()) decoyGo(D, d, 'cleared');
  for (const F of Object.values(D.f || {})) {
    if (!F) continue;
    if (F.aim) { if (F.aim.mark) { markGo(F.aim.mark, 'cleared'); F.aim.mark = null; } F.aim.st = 'off'; }
    if (F.spots) { spotsShow(F, false); F.spots = null; }
    aimHide(F.u);
  }
}
function aimHide(u) {
  if (!u) return;
  for (const k of ['aimVis', 'decoyRig', 'echoRig']) if (u[k]) u[k].g.visible = false;
  if (u.curseVis) u.curseVis.visible = false;
  if (u.blVis) u.blVis.visible = false;
  if (u.spotVis) for (const o of u.spotVis) o.visible = false;
}
/* ------------------------------------------------------------ creatures -- */
// Creatures a summoner lets loose (the BLACK_MENAGERIE spec's summoning system; docs/characters/myriad.md;
// reusable by any character with `beasts`). Each lives in D.ents with its own id, owner, state, position,
// velocity, facing, durability (hp), life, hit count and hit (a move of its character, compiled by
// engine.js: attack level, stun, scaling, counter hits as any move). Once out it acts on its own: the
// summoner walks, blocks and attacks while it flies. States: emerge (coming out of the body), rise (a dive's
// climb), wait (hovering, held, beside him, underground), move (travelling), aim (a dive's target taken),
// attack (its hit is live), recover, gone. Before it commits a hit on the summoner sends it back into the
// dark (unless its data says keep); once committed it finishes what it started.
let entN = 0;
const BEAST_FAR = 2.6;                   // metres from the summoner past which a creature's hit stops only it and the victim
const GPROT = 4;                         // frames: guard protection when a creature's hit follows another blocked hit
const BZ = 0.28;                         // creatures pass a little in front of the bodies
const beastPool = {};
// a creature's models (one, or a group that counts as one summon): pooled per kind
function beastModel(def) {
  const spec = Array.isArray(def.model) ? def.model : [[def.model || 'crow', 0, 0, 0, 1]];
  const obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group(), cs = [];
  obj.add(yaw); yaw.add(pitch);
  // offsets in the creature's own frame: [kind, across (depth), up, ahead, scale]
  for (const [kind, dx = 0, dy = 0, dz = 0, s = 1] of spec) {
    const pool = beastPool[kind] || (beastPool[kind] = []);
    const c = pool.pop() || buildCreature(kind);
    const h = new THREE.Group(); h.position.set(dx, dy, dz); h.scale.setScalar(s); h.add(c.root); pitch.add(h);
    c.ph = rnd() * 3; cs.push(c);
  }
  scene.add(obj);
  return { obj, yaw, pitch, cs };
}
function beastFree(e) {
  const v = e.vis; if (!v) return;
  scene.remove(v.obj);
  if (v.ph) (phRigPool[v.ph.key] || (phRigPool[v.ph.key] = [])).push(v.ph);   // a homunculus' figure, kept for the next
  for (const c of v.cs) { if (c.root.parent) c.root.parent.remove(c.root); (beastPool[c.kind] || (beastPool[c.kind] = [])).push(c); }
  e.vis = null;
}
const beastLive = e => e.st !== 'gone';
const beastHittable = e => beastLive(e) && !e.under && (e.def.hp ?? 1) > 0;
// a creature still to resolve: out and not yet done (it hasn't landed all its hits, been blocked, been destroyed,
// been recalled or run out of time). A creature on its way out after its last hit has resolved; a `free` one
// (a decoy, an anchor: nothing that hits on its own) is never a projectile.
const beastPending = e => beastLive(e) && !e.def.free && (e.path === 'trap' ? ['emerge', 'move', 'arm'].includes(e.st)   // (a trap: till it waits)
  : e.path === 'familiar' ? famBusy(e)                                                                                 // (the familiar: while it attacks)
  : e.def.field ? e.st === 'wait'                                                                                      // (a garden: while it grows)
  : e.st !== 'recover' && e.hitN < ((e.def.m && e.def.m.hits) || 1));
const beastsPending = (D, F, ex) => D.ents.reduce((n, e) => n + (e.F === F && e !== ex && beastPending(e) ? 1 : 0), 0);
// THE PROJECTILE RULE (owner, every fighter): a projectile move (a shot, a creature, a ground shockwave, a drop; an
// EX or a super that sends one too) waits until every projectile of the fighter's own has resolved: landed all its
// hits, been blocked, clashed, been destroyed, recalled or reflected away, or left the screen or run out. One move's
// volley is one move. An assist's shots are the assist's, not the point fighter's; a reflected shot is the reflector's.
const projMove = m => !m.notProj && (m.type === 'shot' || m.type === 'summon' || m.type === 'drop' || m.type === 'party' || m.type === 'impact' || m.type === 'field' || !!m.quake || !!m.famDo);   // (party: Everybody Get Down's rain of drops)
const projsOut = (D, F, ex) => D.projs.some(p => p.F === F && !p.m.asst && !p.done) || D.drops.some(d => d.F === F && !d.m.asst) || beastsPending(D, F, ex) > 0
  || (D.imps || []).some(ip => ip.F === F && !ip.m.asst) || (D.fields || []).some(f => f.F === F && !f.m.asst);   // (a gravity field is out until it runs out)
function beastBox(e) {
  const b = e.def.box || { w: 0.3, y0: -0.3, y1: 0.3 };
  if (e.path === 'phantom' && e.act) { const r = e.def.reach || 1; return e.dir > 0 ? [e.x - 0.1, e.x + r, e.y + b.y0, e.y + b.y1] : [e.x - r, e.x + 0.1, e.y + b.y0, e.y + b.y1]; }   // a homunculus' blow: ahead of it
  return [e.x - b.w, e.x + b.w, e.y + b.y0, e.y + b.y1];
}
// the creatures a command can act on: 6E sends those waiting that answer it; 4E takes back those that haven't struck
function beastsFor(D, F, need) {
  return D.ents.filter(e => e.F === F && beastLive(e) && (need === 'recall' ? !e.hitN && e.def.recall !== false && !e.busy : !!e.def.cmd && !e.go && (e.path === 'phantom' ? phWaiting(e) : !e.committed && (e.path !== 'trap' || e.st === 'wait'))));
}
// a move that can't be done: a projectile of theirs still out, no stock, or no creature to act on
function gateWhy(D, F, m) {
  const ph = m.at === 'phantom' ? phantomPick(D, F) : null;
  if (m.at === 'phantom' && !ph) return m.noPhantomWhy || 'No homunculus';     // Dissolve: a homunculus that hasn't struck
  if (projMove(m) && projsOut(D, F, ph)) return 'Still out';                  // (the one it spends is not "out")
  const R = F.u.d.resource;
  if (m.res && m.res.cost && F.res < m.res.cost - 1e-9) return lowWhy(F);
  if (m.type === 'summon' && !(m.group ? m.group.map(g => g.beast) : [m.beast]).every(k => F.C.beasts && F.C.beasts[k])) return 'No such creature';
  const bw = budgetWhy(D, F, m); if (bw) return bw;                         // one liquid object at a time (Palimpsest)
  if (m.need && !beastsFor(D, F, m.need).length) return m.need === 'recall' ? 'Nothing to recall' : 'Nothing to command';
  // Caprice: Composure, his own health, cues already full (targeting: docs/characters/caprice.md)
  const A = F.aim;
  if (A && m.aimCost && A.comp < m.aimCost - 1e-9) return 'No composure';
  if (A && m.toAim && (A.depT > 0 || A.comp < A.cfg.reEnter)) return 'No composure';
  if (m.hpCost && F.u.hp - Math.round(F.u.max * m.hpCost) < 1) return 'Not enough health';
  if (m.type === 'recharge' && R && F.res >= R.max) return R.name + ' full';
  // the cyber-ninja: a cooldown still running, the combo's streaks spent, nothing to refill, no darts in the install
  if (m.cool && !m.coolFree && (F.cd[m.coolKey || m.id] || 0) > 1e-9) return 'Not ready';
  if (m.streak && streakCapped(D, F)) return 'Combo limit';
  if (m.refill && !refillHas(F, m)) return 'Already full';
  if (F.form && F.inst > 0 && F.form.noProj && projMove(m) && !m.form) return F.form.noProjWhy || 'Not now';
  if (m.xcNeed && (F.xc || 0) < m.xcNeed - 1e-6) return 'Not excited yet';            // Sugar Rush needs a full gauge
  if (m.at === 'anchor' && !anchorPick(D, F)) return m.noAnchorWhy || 'No moth';        // Elegy: a move at a moth needs one
  return null;
}
const swallows = m => m.swallow ?? (m.at === 'phantom' || m.type === 'summon' || !!m.need || projMove(m) || !!m.aimCost || !!m.hpCost || !!m.toAim || m.type === 'recharge' || !!m.cool || !!m.streak || !!m.refill || !!m.xcNeed || m.at === 'anchor');   // never read as another move
function gateNote(D, F, why) {
  if (D.simT - (F.gateT ?? -9) > 0.35 || F.gateW !== why) { floater(F.u, why, 'miss', 0.2); F.gateT = D.simT; F.gateW = why; if (F.u.d.analysis && why === lowWhy(F)) psNote(D, F, 'low'); }
  if (D.train) D.train.gate = { t: D.simT, why };
}
function spendRes(F, n) {
  if (!n) return;
  F.res -= n; const R = F.u.d.resource;
  if (R && R.pause) F.resP = Math.max(F.resP || 0, fr(R.pause));
}
// stocks come back one at a time, paused in hit/blockstun and for a moment after one is spent
function resTick(F, dts, stunned) {
  const R = F.u.d.resource; if (!R || !R.regen) return;
  if (F.res >= R.max) { F.resT = 0; return; }
  if (F.resP > 0) { F.resP -= dts; return; }
  if (stunned && !R.always) return;
  F.resT = (F.resT || 0) + dts * (F.inst > 0 ? (F.form ? F.form.resRate || 1 : R.instRegen || 1) : 1) * (F.medK || 1) * (F.alt ? R.altRegen ?? 1 : 1);   // (altRegen: slower in the dual-form fighter's other body)
  const per = fr(R.regen);
  while (F.resT >= per - EPS && F.res < R.max) { F.resT -= per; F.res = Math.min(R.max, F.res + 1); }
}
// a summon's active frame: the creature comes out (the stock is spent now: a summon cancelled before this costs nothing)
function summonOut(D, F, O, m) {
  const why = gateWhy(D, F, m);
  if (why) { gateNote(D, F, why); return null; }
  if (m.places) return trapsOut(D, F, O, m);                              // a formation of traps (Ruckus)
  spendRes(F, (m.res && m.res.cost) || 0);
  if (m.absorb) beastsAbsorb(D, F);
  if (m.grp) for (const q of D.ents) if (q.F === F && q.grp === m.grp && beastLive(q)) beastGo(q, 'replaced');   // one of a group at a time (a garden)
  const e = m.group ? groupOut(D, F, O, m) : F.C.beasts[m.beast].path === 'owl' ? owlOut(D, F, O, m) : spawnEnt(D, F, O, m);
  const at = chest(F.u); at.x += F.dir * 0.25;
  if (fxLevel() > 0) { fx.burst(at, [0x141219, 0x2c2838, 0x6e0c16, 0x1e1a26], 14, 2.4, 0.07, 0.45, 0); fx.spawn(at, { col: 0xffb020, size: 0.05, life: 0.3, g: 0 }); }
  sfx.whoosh();
  return e;
}
function spawnEnt(D, F, O, m) {
  const d = F.C.beasts[m.beast], dir = F.dir, at = d.at || [0.6, 1.2], p = d.path || 'line';
  const e = { id: ++entN, uid: ++useN, F, side: F.side, k: d.key, def: d, path: p, st: 'emerge', t: 0, age: 0,
    x: clamp(F.x + dir * at[0], -WALL_X, WALL_X), y: Math.max(0, F.y + at[1]), vx: 0, vy: 0, dir, mdir: dir,
    hp: d.hp ?? 1, hitN: 0, cd: 0, committed: false, go: false, frz: 0, held: false, pressT: null, struck: {},
    cost: (m.res && m.res.cost) || 0, by: m.id, mv: m, act: false, under: false, rise: 1, open: 0, lunge: 0, ripT: 0 };
  // a held summon (236[B]): it waits while the very press that made it stays down
  if (d.hold && m.ev && F.hold.btn[d.hold.btn] === m.ev.t) { e.held = true; e.pressT = m.ev.t; }
  if (p === 'crawl' || p === 'charge' || p === 'hound' || p === 'burrow') e.y = Math.max(0, F.y + (at[1] || 0));
  if (p === 'burrow') e.tx = clamp(F.x + dir * (d.place || 1.4), -STAGE_X, STAGE_X);
  const pl = m.place ?? d.place;
  if (p === 'pit') { e.x = clamp(pl != null ? F.x + dir * pl : O.x, -STAGE_X, STAGE_X); e.y = 0; e.st = 'wait'; e.under = true; e.rise = 0; }
  if (p === 'anchor') { e.x = clamp(m.anchorXY[0], -STAGE_X, STAGE_X); e.y = m.anchorXY[1]; e.st = 'wait'; e.dir = Math.sign(O.x - e.x) || dir; }   // a moth (Elegy)
  if (m.grp) e.grp = m.grp;
  if (p === 'phantom') phantomPlace(D, F, O, m, e);                         // a homunculus (Cinnabar)
  // a trap: thrown from her hand (or dropped from the air) to its spot, armed there (faster in Sugar Rush: form.armK)
  if (p === 'trap') { e.y = Math.max(0, F.y + (at[1] ?? 0.9)); e.tx = clamp(F.x + dir * (m.place ?? d.place ?? 1.2), -STAGE_X + 0.25, STAGE_X - 0.25);
    e.armT = fr(m.arm ?? d.arm ?? 25) * (rushOn(F) ? F.form.armK || 1 : 1); e.grp = m.grp || null; }
  e.vis = p === 'phantom' ? phantomVis(d) : beastModel(m.model ? { ...d, model: m.model } : d);
  if (p === 'pit' && !d.show) e.vis.obj.visible = false;                   // (a garden's flower shows while it grows)
  D.ents.push(e);
  if (D.train) D.train.summons = (D.train.summons || 0) + 1;
  beastAnim(e, 0);
  return e;
}
function beastGo(e, why) {
  if (e.st === 'gone') return;
  e.st = 'gone'; e.act = false; e.why = why;
  if (e.def.stock && e.cost && e.F && e.F.trapRet) e.F.trapRet.push(fr(e.def.ret ?? 60));   // a trap's stock comes back a moment after it is gone
  if (e.anchor) { const a = e.anchor; e.anchor = null; if (beastLive(a)) { if (['destroyed', 'shaken', 'cleared'].includes(why)) a.busy = null; else anchorTouch(null, a, 'consume'); } }   // an owl's moth: used, or let go
  if (e.vis && !e.under && fxLevel() > 0) {
    const b = e.def.box || {}, at = V3().set(e.x, e.y + ((b.y0 || 0) + (b.y1 || 0)) / 2, DUEL_Z + BZ);
    fx.burst(at, [0x141219, 0x2c2838, 0x6e0c16], why === 'destroyed' ? 20 : 10, why === 'destroyed' ? 3.2 : 1.8, 0.07, 0.45, why === 'destroyed' ? 4 : 0);
  }
  beastFree(e);
}
function beastCommit(e) { e.committed = true; }
// a hit on the summoner: what hasn't committed goes back into the dark
function beastsShaken(D, O) {
  let n = 0;
  for (const e of D.ents) if (e.F === O && beastLive(e) && !e.committed && !e.def.keep) { beastGo(e, 'shaken'); n++; }
  if (n) floater(O.u, 'Scattered', 'miss', 0.45);
}
// 6E: the waiting creatures that answer it go now
function beastCommand(D, F) {
  const L = beastsFor(D, F, 'command');
  for (const e of L) {
    e.go = true; e.held = false;
    if (fxLevel() > 0) fx.spawn(V3().set(e.x, e.y + 0.3, DUEL_Z + BZ), { col: 0xffb020, size: 0.09, life: 0.3, g: 0 });
  }
  if (L.length) { sfx.ui(); if (D.train) D.train.cmd = (D.train.cmd || 0) + 1; }
  return L.length;
}
// 4E: creatures that haven't struck come back; one stock for each (none for those already destroyed)
function beastRecall(D, F) {
  const L = beastsFor(D, F, 'recall'), R = F.u.d.resource, to = chest(F.u);
  for (const e of L) {
    if (fxLevel() > 0) for (let i = 0; i < 8; i++) {
      const from = V3().set(e.x + (rnd() - 0.5) * 0.4, e.y + 0.2 + (rnd() - 0.5) * 0.4, DUEL_Z + BZ);
      fx.spawn(from, { v: to.clone().sub(from).multiplyScalar(2.2), col: i & 1 ? 0x141219 : 0x6e0c16, size: 0.07, life: 0.45, g: 0, drag: 0 });
    }
    e.under = true; beastGo(e, 'recalled');
    if (R) F.res = Math.min(R.max, F.res + 1);
  }
  if (L.length) { sfx.magic(); floater(F.u, L.length > 1 ? `Recalled ×${L.length}` : 'Recalled', 'miss', 0.3); }
  return L.length;
}
// a creature takes a hit (a strike, a shot, another creature): it wears down and, at nothing, is destroyed
function beastStruck(D, e, n, key) {
  if (!beastHittable(e)) return false;
  if (key != null) { if (e.struck[key]) return false; e.struck[key] = true; }
  e.hp -= n;
  const at = V3().set(e.x, e.y + 0.2, DUEL_Z + BZ);
  if (fxLevel() > 0) fx.burst(at, [0xffffff, 0xe6dcc6, 0x6e0c16], 8, 2.6, 0.05, 0.3);
  sfx.hit(false);
  if (e.hp <= 0) {
    floatAt(at.add(V3().set(0, 0.4, 0)), 'Destroyed', 'state st-reel');
    beastGo(e, 'destroyed');
    if (D.train) D.train.destroyed = (D.train.destroyed || 0) + 1;
  }
  return true;
}
// a fighter's strike box [a, b] x [y0, y1] over a rival's creatures: each hit of the move counts once
function hitBeasts(D, F, a, b, y0, y1, m) {
  let n = 0;
  for (const e of D.ents) {
    if (e.side === F.side || !beastHittable(e)) continue;
    const [ea, eb, ey0, ey1] = beastBox(e);
    if (eb < a || ea > b || ey1 < y0 || ey0 > y1) continue;
    if (beastStruck(D, e, m.lv >= 3 || m.kind === 'super' ? 2 : 1, 'm' + (m.uid || m.id) + ':' + (m.tick || 0))) n++;
  }
  return n;
}
// its hit: through the same resolution as any hit (invulnerability, Shield, guard, armour, counter hits)
function beastTouch(D, e, O) {
  if (!O.u.alive || D.ending) return;
  const [a, b, y0, y1] = beastBox(e), [h0, h1] = hurtSpan(O);
  // a rival's Understudy in its way takes the creature's attack (its attack is spent on it)
  const dc = D.decoys.length && D.decoys.find(d => d.side !== e.side && d.hp > 0 && !(b < d.x - DECOY_W || a > d.x + DECOY_W || y1 < 0 || y0 > 1.9));
  if (dc) { decoyStruck(D, dc, e.x); e.hitN = e.def.m.hits; e.cd = fr(e.def.gap || 8); e.open = 1; if (e.path !== 'pit' && e.path !== 'burrow') { e.act = false; e.st = 'recover'; e.t = 0; } return; }
  if (h1 < a || h0 > b || O.y > y1 || O.y + hurtTop(O) < y0) return;
  const F = e.F, m = e.def.m;
  const mm = { ...m, type: 'shot', proj: 'beast', beast: e, uid: e.uid, ox: e.x - e.mdir * 0.4, tick: e.hitN, hits: m.hits, from: F.u,
    far: Math.abs(e.x - F.x) > BEAST_FAR, yLo: y0 - O.y };
  if (e.def.trap) trapScale(D, e, mm);                                    // later traps in one combo: less
  const r = resolve(D, F, O, mm);
  if (r === 'miss') return;
  if (eaten(r)) { beastGo(e, 'absorbed'); return; }                       // taken in by an assimilation (Palimpsest)
  if (e.def.trap && r === 'hit') { const c = D.combo[F.side]; if (c) c.trapN = (c.trapN || 0) + 1; }
  e.hitN++; e.cd = fr(e.def.gap || 8); e.open = 1;
  if (e.vis) beastContacts.push({ D, e, O });                            // shown touching once the frame is posed
  if (r === 'hit' || r === 'armour') e.landed = true;
  // a creature that connects while its summoner is still in the move that sent it: that move made contact (a Red RC)
  if (F.mode === 'atk' && F.mv === e.mv && r !== 'countered') F.mv.viaHit = true;
  if (fxLevel() > 0) { const at = V3().set(clamp(e.x, h0, h1), clamp(e.y + 0.1, O.y + 0.2, O.y + hurtTop(O)), DUEL_Z + 0.1); fx.burst(at, [0xffffff, 0xe6dcc6, 0x9a1424], 10, 3, 0.06, 0.3); }
  if (e.hitN >= m.hits && e.path !== 'pit' && e.path !== 'burrow') { e.act = false; e.st = 'recover'; e.t = 0; }
}
// one step of every creature: its path, its hit, what it meets
function beastStep(D, dt) {
  for (let i = D.ents.length - 1; i >= 0; i--) {
    const e = D.ents[i]; if (!e) continue;
    if (e.st === 'gone') { beastFree(e); D.ents.splice(i, 1); continue; }
    if (e.frz > 0) { e.frz -= dt; continue; }
    beastMove(D, e, dt);
    if (e.st === 'gone') { D.ents.splice(i, 1); continue; }
    beastAnim(e, dt);
  }
  // two summoners' creatures that meet wear each other down
  for (const e of D.ents) for (const q of D.ents) {
    if (e.side !== 'A' || q.side !== 'B' || !beastHittable(e) || !beastHittable(q)) continue;
    const [a, b, y0, y1] = beastBox(e), [c, d, z0, z1] = beastBox(q);
    if (b < c || a > d || y1 < z0 || y0 > z1) continue;
    beastStruck(D, e, 1, 'e' + q.id); beastStruck(D, q, 1, 'e' + e.id);
  }
}
function beastMove(D, e, dt) {
  const d = e.def, F = e.F, O = D.f[foe(e.side)], T = n => e.t >= fr(n) - EPS, floor = d.floor ?? 0.25;
  e.t += dt; e.age += dt; e.cd -= dt; e.open = Math.max(0, e.open - dt * 4);
  // a held summon: letting go of its button sends it (so does holding it past its limit, below)
  if (e.held && F.hold.btn[d.hold.btn] !== e.pressT) { e.held = false; e.go = true; }
  if (e.st !== 'pend' && e.age >= (e.lifeT ?? fr(d.life || 600)) - EPS && !e.act) return beastGo(e, 'expired');
  const run = (vx, vy = 0) => { e.vx = vx; e.vy = vy; if (vx) e.mdir = Math.sign(vx); };
  switch (e.path) {
    case 'trap': trapMove(D, e, dt, O); break;
    case 'anchor': anchorMove(D, e, dt, O); break;                         // a lantern moth (Elegy)
    case 'owl': owlMove(D, e, dt, O); break;
    case 'familiar': famMove(D, e, dt, O); break;                         // the Liquid Familiar (Palimpsest)
    case 'phantom': phantomMove(D, e, dt, O, F); if (e.st === 'pend' || e.st === 'gone') return; break;   // a homunculus (Cinnabar)
    case 'line': case 'crawl':
      if (e.st === 'emerge') { if (T(d.emerge || 6)) { beastCommit(e); e.st = 'move'; e.t = 0; run(e.dir * (d.speed || 7), d.vy || 0); e.act = true; } }
      else if (e.st === 'move') {
        const k = d.stick && e.hitN > 0 && e.hitN < e.def.m.hits ? d.stick : 1;
        e.x += e.vx * k * dt; e.y += e.vy * k * dt;
        if (e.vy < 0 && e.y <= floor) { if (d.skim) { e.y = floor; e.vy = 0; } else return beastGo(e, 'crash'); }
      }
      break;
    case 'dive':
      if (e.st === 'emerge') { if (T(d.emerge || 6)) { e.st = 'rise'; e.t = 0; run(e.dir * ((d.rise || [1.5, 4])[0]), (d.rise || [1.5, 4])[1]); } }
      else if (e.st === 'rise') {
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.go) beastAim(e, O);
        else if (T(d.climb || 20)) { e.st = 'wait'; e.t = 0; e.vx = e.vy = 0; }
      } else if (e.st === 'wait') {
        e.dir = Math.sign(O.x - e.x) || e.dir; e.y += Math.sin(e.age * 9) * 0.15 * dt;
        if (e.held && T(d.hold.max)) { e.held = false; e.go = true; }
        if (e.go || (!e.held && T(d.hover ?? 12))) beastAim(e, O);
      } else if (e.st === 'aim') {
        if (T(d.aim || 5)) { e.st = 'attack'; e.t = 0; const dx = e.tx - e.x, dy = e.ty - e.y, L = Math.hypot(dx, dy) || 1; run(dx / L * (d.speed || 9), dy / L * (d.speed || 9)); e.act = true; }
      } else if (e.st === 'attack') { e.x += e.vx * dt; e.y += e.vy * dt; if (e.y <= floor && e.vy <= 0) return beastGo(e, 'crash'); }
      break;
    case 'charge':
      if (e.st === 'emerge') { if (T(d.emerge || 8)) { e.st = 'wait'; e.t = 0; } }
      else if (e.st === 'wait') {
        if (e.held && T(d.hold.max)) { e.held = false; e.go = true; }
        if (e.go || (!e.held && T(d.wait || 0))) { beastCommit(e); e.st = 'attack'; e.t = 0; run(e.dir * (d.speed || 9)); e.act = true; }
      } else if (e.st === 'attack') { const k = d.stick && e.hitN > 0 && e.hitN < d.m.hits ? d.stick : 1; e.x += e.vx * k * dt; if (Math.abs(e.x) > STAGE_X + 0.3) return beastGo(e, 'out'); }
      break;
    case 'hound':
      if (e.st === 'emerge') { if (T(d.emerge || 8)) { beastCommit(e); e.st = 'move'; e.t = 0; } }
      else if (e.st === 'move') {
        // it tracks the rival only until it leaps
        e.dir = Math.sign(O.x - e.x) || e.dir; run(e.dir * (d.speed || 8));
        e.x += e.vx * dt;
        const lp = d.leap || { at: 2, t: 24, h: 1.4 };
        if (Math.abs(O.x - e.x) <= lp.at || T(d.run || 90) || Math.abs(e.x) >= STAGE_X) {
          const Tt = fr(lp.t), g = 8 * (lp.h || 1.4) / (Tt * Tt), tx = clamp(O.x, -STAGE_X, STAGE_X);
          e.g = g; e.tx = tx; e.st = 'attack'; e.t = 0; run((tx - e.x) / Tt + e.dir * 0.4, g * Tt / 2); e.act = true; e.lunge = 1;
        }
      } else if (e.st === 'attack') {
        e.vy -= e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y <= 0 && e.vy < 0) { e.y = 0; e.st = 'recover'; e.t = 0; e.act = false; e.vx *= 0.4; e.lunge = 0; if (fxLevel() > 0) fx.dust(V3().set(e.x, 0, DUEL_Z + BZ), 6, 0x2c2838); }
      }
      break;
    case 'burrow':
      if (e.st === 'emerge') { e.rise = Math.max(0, 1 - e.t / fr(d.emerge || 8)); if (T(d.emerge || 8)) { e.st = 'move'; e.t = 0; e.under = true; e.vis.obj.visible = false; } }
      else if (e.st === 'move') {
        const s = Math.sign(e.tx - e.x), step = (d.speed || 6) * dt;
        e.x = Math.abs(e.tx - e.x) <= step ? e.tx : e.x + s * step; if (s) e.mdir = s;
        if (e.x === e.tx) { e.st = 'wait'; e.t = 0; }
        if (e.go) beastErupt(e);
      } else if (e.st === 'wait') { if (e.go || T(d.delay || 60)) beastErupt(e); }
      else if (e.st === 'attack') { e.rise = Math.min(1, 0.75 + e.t / fr(3) * 0.25); if (T(d.act || 12)) { e.st = 'recover'; e.t = 0; e.act = false; } }
      else if (e.st === 'recover') { e.rise = Math.max(0, 1 - e.t / fr(8)); if (T(8)) return beastGo(e, 'done'); }
      break;
    case 'pit':
      if (e.st === 'wait') { if ((d.cmd && e.go) || T(d.delay || 40)) { beastCommit(e); e.st = 'attack'; e.t = 0; e.under = false; e.vis.obj.visible = true; e.act = true; e.rise = 0.75; sfx.boom(); shake(0.12); } }
      else if (e.st === 'attack') { e.rise = Math.min(1, 0.75 + e.t / fr(4) * 0.25); if (T(d.act || 30) || e.hitN >= d.m.hits) { e.st = 'recover'; e.t = 0; e.act = false; } }
      else if (e.st === 'recover') { e.rise = Math.max(0, 1 - e.t / fr(10)); if (T(10)) return beastGo(e, 'done'); }
      break;
  }
  if (e.st === 'recover' && e.path !== 'burrow' && e.path !== 'pit') {
    e.x += e.vx * 0.5 * dt; e.y += Math.max(e.vy, 0) * 0.3 * dt;
    if (T(d.fade || (e.path === 'phantom' ? 10 : 6))) return beastGo(e, 'done');
  }
  // the ground shows where something waits under it
  if (e.under && beastLive(e) && fxLevel() > 0 && (e.ripT -= dt) <= 0) {
    const pit = e.path === 'pit', w = (d.box && d.box.w) || 0.4;
    e.ripT = pit ? 0.12 : e.st === 'move' ? 0.06 : 0.2;
    fx.ring(V3().set(e.x, 0.04, DUEL_Z + (pit ? 0 : BZ)), pit ? d.col ?? 0x6e0c16 : 0x3a1a2a, pit ? w * 1.4 : 0.5, pit ? 0.3 : 0.35);
    if (pit && rnd() < 0.7) fx.spawn(V3().set(e.x + (rnd() - 0.5) * w * 2, 0.06, DUEL_Z + (rnd() - 0.5) * 0.6), { col: 0xffb020, size: 0.05, life: 0.25, g: 0 });
    else if (rnd() < 0.5) fx.dust(V3().set(e.x, 0, DUEL_Z + BZ), 1, 0x2c2838);
  }
  if (e.act && e.cd <= 0 && e.hitN < e.def.m.hits) beastTouch(D, e, O);
  if (beastLive(e) && (Math.abs(e.x) > WALL_X + 0.6 || e.y > 9)) beastGo(e, 'out');
}
// a dive takes its target: where the rival is now, not where they'll be
function beastAim(e, O) {
  beastCommit(e); e.held = false;
  e.st = 'aim'; e.t = 0; e.vx = e.vy = 0;
  e.tx = O.x; e.ty = O.y + Math.min(0.9, hurtTop(O) * 0.5);
  e.dir = Math.sign(e.tx - e.x) || e.dir;
}
function beastErupt(e) {
  beastCommit(e); e.st = 'attack'; e.t = 0; e.under = false; e.act = true; e.vis.obj.visible = true; e.rise = 0.75;
  const bc = e.def.burstCols || [0x141219, 0x6e0c16];                     // (a creature's own colours: Palimpsest's copies are water)
  if (fxLevel() > 0) { fx.dust(V3().set(e.x, 0, DUEL_Z + BZ), 10, e.def.burstCols ? bc[0] : 0x2c2838); fx.burst(V3().set(e.x, 0.2, DUEL_Z + BZ), bc, 10, 2.4); }
  sfx.whoosh();
}
function beastAnim(e, dt) {
  const v = e.vis; if (!v) return;
  if (e.path === 'phantom') return phantomAnim(e, dt);
  const d = e.def;
  const L = e.lean;
  if (L && dt > 0) { L.x *= CONTACT.decay; L.y *= CONTACT.decay; if (Math.abs(L.x) + Math.abs(L.y) < 0.004) e.lean = null; }
  v.obj.position.set(e.x + (e.lean ? L.x : 0), e.y + (e.def.visY || 0) + (e.bobY || 0) + (e.lean ? L.y : 0), DUEL_Z + BZ);   // (def.visY: a model drawn up from its base, lowered onto a box centred on it)
  if (e.lifeT) v.obj.visible = e.lifeT - e.age > fr(60) || Math.sin(e.age * 40) > -0.4;   // (a moth near its end flickers)
  const face = e.st === 'move' || e.st === 'attack' || e.st === 'recover' ? e.mdir : e.dir;
  v.yaw.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2;
  const fly = e.path === 'line' || e.path === 'dive' || e.path === 'owl';
  v.pitch.rotation.x = fly && (e.vx || e.vy) ? clamp(Math.atan2(-e.vy, Math.abs(e.vx) + 1e-3), -1.3, 1.3) : e.st === 'aim' ? 0.5 : 0;
  const em = e.st === 'emerge' && e.path !== 'burrow' ? easeOut(Math.min(1, e.t / Math.max(fr(d.emerge || 6), 1e-3))) : 1;
  v.obj.scale.setScalar(0.3 + 0.7 * em);
  const ground = !fly, spd = Math.abs(e.vx);
  const s = { t: 0, flap: e.st === 'wait' ? 0.7 : e.st === 'attack' && e.path === 'dive' ? 0.15 : 1, run: ground && spd > 0.1 ? spd / 2.2 : 0,
    open: Math.max(e.open, e.act ? 0.6 : 0.15), rise: e.rise, dive: e.path === 'dive' && (e.st === 'aim' || e.st === 'attack') ? 1 : 0,
    lunge: e.lunge, lower: e.path === 'charge' && e.st === 'attack' ? 1 : 0, st: e.st };
  for (const c of v.cs) { s.t = e.age + c.ph; animCreature(c, s); }
}
/* ------------------------------------------------------------- targeting -- */
// The targeting system (the AZURE_HERETIC spec, sections 9-12, 23-25 and 35-38; docs/characters/caprice.md). A
// character with `aim` data runs a second state machine beside the body's, every frame, whatever the body is doing:
//   off -> enter -> std | prec -> exit -> off      ('off' with a regen delay when Composure runs out)
// The Spotlight (the reticle) follows the rival's chest: its centre eases toward them, and its instability i (0..1)
// falls over the stabilisation time and rises with his own movement, his impacts, the rival's speed, a teleport or a
// turn. An impact lands on the dot: the centre plus i metres round a fixed orbit. Nothing is random: what is drawn
// is what hits. E is read by its own rules: a press arms an attack and its release fires it (a tap is a short hold);
// 2E or 4E dismisses; an E that completes a command (236236E, 236B+E, 214B+E) belongs to that command. One press,
// one attack at most. Targeting can't block (guards, act, fdWanted), slows the walk in precision and stops the dash.
const AIM_DEF = {
  comp: 100, drain: { std: 3, prec: 8 }, regen: 8, regenDelay: 45, enter: 6, exit: 8, reEnter: 10,
  stab: { std: 21, cursed: 12, prec: 10, precCursed: 6 }, track: { std: 7, prec: 12 }, cursedTrack: 1.6,
  wobble: 1.0, spin: 0.22, after: { std: 0.55, prec: 0.45 }, dashKick: 0.3, jumpKick: 0.2, airKick: 0.5, turnKick: 0.5,
  foeSpeed: 0.08, teleport: 1.5, buffer: 18, precWalk: 0.45, shieldDelay: 6, dismiss: [1, 2, 4],
  method: { drain: 0.35, stab: 0.6, after: 0.5, track: 1.3 }, stage: { stab: 0.6, track: 1.3, near: 0.8, mark: 240 },
  exFocus: 0.5, mark: 120, markHit: 0.15,
};
const AIM_NAME = { off: 'Inactive', enter: 'Entering', std: 'Standard tracking', prec: 'Precision tracking', exit: 'Exiting', spent: 'Resource depleted' };
function aimNew(d) {
  const c = { ...AIM_DEF, ...d };
  for (const k of ['drain', 'stab', 'track', 'after', 'method', 'stage']) c[k] = { ...AIM_DEF[k], ...(d[k] || {}) };
  return { cfg: c, st: 'off', t: 0, to: 'std', comp: c.comp, depT: 0, cx: 0, cy: 1, i: 1, th: 0, rc: 0, rcMax: 0, ps: [], req: null,
    tx: null, ty: null, dir0: 0, mode0: null, jumps0: 0, boost: 0, lowDrain: 0, mark: null, arm: 0, armAt: null, log: [], fired: 0 };
}
const aimOn = F => !!F.aim && ['enter', 'std', 'prec'].includes(F.aim.st);
// no ordinary block (standing, crouching, in the air) or Faultless Defense while targeting, entering or leaving it
const aimNoGuard = F => !!F.aim && F.aim.st !== 'off';
const aimWalk = F => (F.aim && F.aim.st === 'prec' ? F.aim.cfg.precWalk : 1);
// the cue or the showstopper: the character's own move data (cue: 'cue', prec: 'showstopper' by default)
const aimMove = (F, prec) => F.C.moves[prec ? F.u.d.aim.prec || 'showstopper' : F.u.d.aim.cue || 'cue'];
function aimLog(F, what, x = '') {
  const A = F.aim, D = battle && battle.duel; A.log.push({ t: D ? D.simT : 0, what, x }); if (A.log.length > 8) A.log.shift();
  if (D && D.train && F.side === 'A') D.train.aimLog = A.log;
}
// an E press or release (readEvent): each press is kept until its chord window has passed and it has been read
function aimEvent(F, e) {
  const A = F.aim, D = battle && battle.duel, t = D ? D.simT : 0;
  if (!e.up) {
    const num = numAt(F.ih, e.t, F.dir);
    A.ps.push({ e, t, num, dis: !airborne(F) && A.cfg.dismiss.includes(num), armed: false, up: false, done: false });   // on the ground only: j.4E is a cue
    if (A.ps.length > 4) A.ps.shift();
    aimLog(F, 'press', GLYPH[num] || '');
  } else {
    const P = A.ps.find(P => !P.up);
    if (P) { P.up = true; P.upT = t; aimLog(F, 'release'); if (P.armed && !P.done) { P.done = true; A.req = { t }; } }
  }
}
// a move made with E (236236E, 236B+E, 214B+E, an EX's fallback) takes the press: no impact comes of it
function aimTake(F, p) {
  const A = F.aim; if (!A) return;
  const P = A.ps.find(P => !P.done && (!p || !p.e || Math.abs(P.e.t - p.e.t) <= SIM + 1e-9)); if (!P) return;
  P.done = true; P.took = true; aimLog(F, 'taken');
}
const aimVoid = (F, why) => { for (const P of F.aim.ps) if (!P.done) { P.done = true; aimLog(F, 'void', why || ''); } F.aim.req = null; };
// a press still waiting on a command it may complete
const eMove = m => !m.only && m.cmds.some(c => c.btns.includes('E'));
function aimWaiting(F, P) {
  return F.pend.some(p => p.kind === 'cmd' && !p.e.up && p.chord && p.chord.has('E') && Math.abs(p.e.t - P.e.t) <= SIM + 1e-9
    && p.cands.some(k => eMove(k.m) && k.m.cost <= battle.tension[F.side] + 1e-6));
}
function aimEnter(D, F, O, to) {
  const A = F.aim;
  if (HURT.includes(F.mode) || (F.mode === 'guard' && F.bs > 0) || F.mode === 'getup' || !F.u.alive) return false;
  if (A.depT > 0 || A.comp < A.cfg.reEnter) { gateNote(D, F, 'No composure'); return false; }
  if (A.st === 'std' || A.st === 'prec') { if (to !== A.st) { A.st = to; A.t = 0; aimLog(F, to); } return true; }
  if (A.st !== 'enter') {
    // the Spotlight appears near them, wide, and closes in
    const [tx, ty] = aimTarget(O);
    A.cx = tx - F.dir * 0.9; A.cy = ty + 0.5; A.i = 1; A.tx = tx; A.ty = ty;
  }
  A.st = 'enter'; A.t = 0; A.to = airborne(F) ? 'std' : to;
  aimLog(F, 'enter'); sfx.ui();
  return true;
}
function aimOff(F, why) {
  const A = F.aim; if (!A || A.st === 'off') return;
  A.st = 'off'; A.t = 0; A.req = null; aimLog(F, 'off', why || '');
}
function aimExit(F, why) {
  const A = F.aim; if (!A || A.st === 'off' || A.st === 'exit') return;
  A.st = 'exit'; A.t = 0; A.req = null; aimLog(F, 'exit', why || '');
}
// where the Spotlight looks: the rival's chest (lower when they crouch, lie or tumble)
const aimTarget = O => [O.x, O.y + hurtTop(O) * 0.55];
// the dot: the centre, thrown off by the instability round a fixed orbit
function aimDot(A) { const r = A.i * A.cfg.wobble; return [A.cx + r * Math.cos(A.th), A.cy + 0.6 * r * Math.sin(A.th)]; }
// may an impact go now? (a reason if not: busy and recovery wait in the buffer; no cues or no composure don't)
function aimWhy(D, F, O) {
  const A = F.aim, m = F.mv;
  if (A.st === 'enter') return 'entering';
  if (A.st !== 'std' && A.st !== 'prec') return 'off';
  if (D.cine || !F.u.alive || HURT.includes(F.mode) || F.mode === 'getup' || F.mode === 'roll' || F.mode === 'guard') return 'busy';
  if (F.mode === 'atk' && m && m.kind !== 'land') {
    if (m.burst || m.kind === 'shield' || m.aimEnd || m.grabbed || m.sc || m.kind === 'throw' || m.type === 'grab') return 'busy';
    if (!taOk(m)) return 'busy';
  }
  if (A.rc > 0) return 'recovery';
  const mv = aimMove(F, A.st === 'prec');
  if (F.res < (mv.cues ?? 1)) return 'No cues';
  if (A.comp < (mv.comp || 0) - 1e-9) return 'No composure';
  if (projsOut(D, F)) return 'Still out';
  return null;
}
// a physical move's independent attack window (data ta: true, [from, to] frames, 'rc' recovery, 'con' after contact)
function taOk(m) {
  const ta = m.ta;
  if (ta === true) return true;
  if (!ta) return false;
  if (Array.isArray(ta)) return frameIn(m, ta);
  if (ta === 'rc') return m.phase === 'rc';
  if (ta === 'con') return !!(m.hit || m.blk);
  return false;
}
// an impact: the cue or showstopper's data, on the dot, paid now
function aimFire(D, F, O) {
  const A = F.aim, prec = A.st === 'prec', mv = aimMove(F, prec), c = A.cfg;
  F.res = Math.max(0, F.res - (mv.cues ?? 1)); A.comp = Math.max(0, A.comp - (mv.comp || 0));
  const [x, y] = aimDot(A), stab = A.i <= c.markHit;
  const m = { ...mv, uid: ++useN, phase: 'ac', stab };
  if (stab && mv.stabGuard) m.guardDmg = mv.stabGuard;
  impAdd(D, F, m, x, y);
  const meth = F.inst > 0 && F.instKind === 'method';
  A.rc = A.rcMax = mv.rc; A.fired++;
  A.i = Math.min(1, A.i + (prec ? c.after.prec : c.after.std) * (meth ? c.method.after : 1));
  A.arm = fr(16); A.armAt = [x, y];
  aimLog(F, prec ? 'showstopper' : 'cue', stab ? 'stable' : Math.round(A.i * 100) + '%');
  if (D.train) D.train.aimFired = (D.train.aimFired || 0) + 1;
}
// one step of the targeting system (every frame, after the body has acted)
function aimStep(D, F, O, dts) {
  const A = F.aim, c = A.cfg;
  A.t += dts; A.rc = Math.max(0, A.rc - dts); A.arm = Math.max(0, A.arm - dts);
  if (A.boost > 0) A.boost -= dts; if (A.lowDrain > 0) A.lowDrain -= dts;
  // hit, thrown, knocked down: targeting ends at once, and the presses in hand with it
  if (HURT.includes(F.mode) || F.mode === 'getup' || !F.u.alive) { if (A.st !== 'off') aimOff(F, 'hit'); aimVoid(F, 'hit'); }
  // the presses in hand: once a press's chord window has passed (and no command it completes is still waiting) it
  // dismisses or arms; an armed press's release asks for an impact (aimEvent)
  for (const P of A.ps) {
    if (P.done || P.armed || D.simT - P.t < SIM - 1e-9 || aimWaiting(F, P)) continue;
    if (P.dis) { P.done = true; if (A.st !== 'off' && A.st !== 'exit') { aimExit(F, 'dismissed'); floater(F.u, 'Lights up', 'miss', 0.1); } else aimLog(F, 'dismiss'); }
    else if (aimEnter(D, F, O, A.st === 'prec' ? 'prec' : 'std')) { P.armed = true; if (P.up) { P.done = true; A.req = { t: P.upT }; } }
    else P.done = true;
  }
  A.ps = A.ps.filter(P => !P.done || D.simT - P.t < 0.5);
  if (A.req) {
    const why = aimWhy(D, F, O);
    if (!why) { aimFire(D, F, O); A.req = null; }
    // refused outright (the projectile rule's "Still out" included): the press is used up, never kept for later
    else if (why === 'No cues' || why === 'No composure' || why === 'Still out') { gateNote(D, F, why); aimLog(F, 'refused', why); A.req = null; }
    else if (D.simT - A.req.t > fr(c.buffer) + 1e-9) { aimLog(F, 'dropped', why); A.req = null; }
    else A.req.why = why;
  }
  // the states
  if (A.st === 'enter' && A.t >= fr(c.enter) - 1e-9) { A.st = A.to; A.t = 0; aimLog(F, A.st); }
  if (A.st === 'exit' && A.t >= fr(c.exit) - 1e-9) { A.st = 'off'; A.t = 0; aimLog(F, 'off'); }
  if (A.st === 'prec' && airborne(F)) { A.st = 'std'; A.t = 0; aimLog(F, 'std', 'airborne'); }
  // Composure: drains while targeting, comes back while not (after a pause when it ran out); Between Acts adds its own
  const on = A.st === 'enter' || A.st === 'std' || A.st === 'prec', meth = F.inst > 0 && F.instKind === 'method';
  if (on && !D.cine) {
    A.comp -= (A.st === 'prec' ? c.drain.prec : c.drain.std) * (meth ? c.method.drain : 1) * (A.lowDrain > 0 ? c.exFocus : 1) * dts;
    if (A.comp <= 0) { A.comp = 0; A.depT = fr(c.regenDelay); aimExit(F, 'spent'); floater(F.u, 'Composure spent', 'state st-down', 0.2); if (D.train) D.train.aimSpent = D.simT; }
  } else if (A.depT > 0) A.depT -= dts;
  else if (!(F.mode === 'atk' && F.mv && F.mv.type === 'focus')) A.comp = Math.min(c.comp, A.comp + c.regen * dts);
  // the Spotlight
  const [tx, ty] = aimTarget(O);
  if (A.tx == null) { A.tx = tx; A.ty = ty; }
  const vx = (tx - A.tx) / Math.max(dts, 1e-4), vy = (ty - A.ty) / Math.max(dts, 1e-4), jump = Math.hypot(tx - A.tx, ty - A.ty);
  A.tx = tx; A.ty = ty;
  const cursed = O.curse > 0, stage = F.inst > 0 && F.instKind === 'stage', near = stage && (F.spots || []).some(x => Math.abs(O.x - x) < c.stage.near);
  if (A.st !== 'off') {
    if (jump > c.teleport) A.i = Math.max(A.i, 0.8);                                    // they vanished and reappeared
    const prec = A.st === 'prec';
    let T = prec ? (cursed ? c.stab.precCursed : c.stab.prec) : (cursed ? c.stab.cursed : c.stab.std);
    if (meth) T *= c.method.stab; if (near) T *= c.stage.stab; if (A.boost > 0) T *= 0.5;
    A.i -= dts / fr(Math.max(1, T));
    A.i += c.foeSpeed * Math.hypot(vx, vy) * (cursed ? 0.5 : 1) * dts;
    if (airborne(F)) A.i += c.airKick * dts;
    if (F.mode !== A.mode0 && ['dash', 'bdash', 'adash'].includes(F.mode)) A.i += c.dashKick;
    if (F.mode === 'air' && (A.mode0 === 'pre' || F.jumps < A.jumps0)) A.i += c.jumpKick;
    if (A.dir0 && F.dir !== A.dir0) A.i = Math.max(A.i, c.turnKick);
    A.i = clamp(A.i, 0, 1);
    const k = (prec ? c.track.prec : c.track.std) * (cursed ? c.cursedTrack : 1) * (meth ? c.method.track : 1) * (near ? c.stage.track : 1);
    const e = 1 - Math.exp(-k * dts);
    A.cx += (tx - A.cx) * e; A.cy += (ty - A.cy) * e;
    A.th += c.spin * 60 * dts;
  }
  A.dir0 = F.dir; A.mode0 = F.mode; A.jumps0 = F.jumps;
  // the mark (22B): when they cross it the Spotlight settles at once and settles faster for a while
  const M = A.mark;
  if (M && (M.t -= dts) <= 0) { markGo(M, 'faded'); A.mark = null; }
  else if (M && O.u.alive && Math.abs(O.x - M.x) < (O.hw || HW) + 0.15 && O.y < 2.4) {
    A.boost = fr(stage ? c.stage.mark : c.mark); if (A.st !== 'off') A.i = 0;
    markGo(M, 'crossed'); A.mark = null; floater(F.u, 'Marked!', 'state st-launch', 0.2);
    if (D.train) D.train.marked = D.simT;
  }
}
// Composure and cues: a move's costs and gains (data aimCost: Composure, res.cost: cues; recharge and focus moves)
function aimPay(F, m) { if (F.aim && m.aimCost) F.aim.comp = Math.max(0, F.aim.comp - m.aimCost); }
// a move that enters (toAim) or ends (aimEnd) targeting
function aimMoveStart(D, F, O, m) {
  const A = F.aim; if (!A) return;
  if (m.aimEnd && A.st !== 'off') aimOff(F, m.id);
  if (m.aimEnd) aimVoid(F, m.id);
  if (m.kind === 'shield' && A.st !== 'off') {
    // a Shield out of targeting: it ends at once and the Shield comes out late (no free defence), no impact
    aimOff(F, 'shield'); m.st += fr(A.cfg.shieldDelay); aimVoid(F, 'shield');
  }
}

/* -------------------------------------------------------------- impacts -- */
// Impacts: an attack that appears at a point and hits on its own (a cue, a showstopper, Perfect Timing, the supers'
// first strike). Each is a projectile under the projectile rule until it has landed all its hits or run out. Data:
// st (frames before it bursts), ac (frames it can hit), r (its radius: the burst drawn is the hitbox), hits, gap.
const IMP_COL = { cue: [0xffd870, 0xfff6d8, 0xff6aa0], prec: [0xfff0b0, 0xffffff, 0x8ad8ff] };
function impAdd(D, F, m, x, y) {
  const r = m.r || 0.4, ip = { F, m, x: clamp(x, -WALL_X, WALL_X), y: Math.max(0.1, y), r, t: 0, st: m.st, ac: m.ac, n: 0, cd: 0, hits: m.hits || 1, done: false, live: false };
  D.imps.push(ip);
  // the gathering: a ring closes on the point
  const at = V3().set(ip.x, ip.y, DUEL_Z + 0.35), col = (m.impCol || IMP_COL[m.prec ? 'prec' : 'cue']);
  if (fxLevel() > 0) { fx.burst(at, col, 6, 1.0, 0.04, Math.max(0.12, m.st), 0); }
  ip.ring = impRing(col[0]); ip.ring.position.copy(at); scene.add(ip.ring);
  impMark(ip);                                                             // (a sigil's mark on the floor: Elegy)
  sfx.ui();
  return ip;
}
const IMP_RING_GEO = new THREE.RingGeometry(0.86, 1, 36), IMP_BALL_GEO = new THREE.SphereGeometry(1, 16, 12);
function impRing(col) { return new THREE.Mesh(IMP_RING_GEO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); }
function impFree(ip) {
  for (const k of ['ring', 'ball', 'mark']) if (ip[k]) { scene.remove(ip[k]); ip[k].material.dispose(); ip[k] = null; }
}
// a circle against a box: does the burst reach the body (or a creature, a decoy)?
function circBox(x, y, r, a, b, y0, y1) { const nx = clamp(x, a, b), ny = clamp(y, y0, y1); return (x - nx) ** 2 + (y - ny) ** 2 <= r * r; }
function impStep(D, dt) {
  for (let i = D.imps.length - 1; i >= 0; i--) {
    const ip = D.imps[i]; if (!ip) continue;
    const F = ip.F, O = D.f[foe(F.side)], m = ip.m;
    ip.t += dt; ip.cd -= dt;
    const at = V3().set(ip.x, ip.y, DUEL_Z + 0.35);
    if (ip.t < ip.st - 1e-9) {
      const k = clamp(ip.t / Math.max(ip.st, 1e-3), 0, 1), s = ip.r * (2.6 - 1.6 * k);
      if (ip.ring) { ip.ring.scale.setScalar(s); ip.ring.material.opacity = 0.35 + 0.6 * k; ip.ring.rotation.z += dt * 6; }
      if (ip.mark) { ip.mark.rotation.z += dt * 3; ip.mark.material.opacity = 0.5 + 0.4 * Math.sin(ip.t * 30); }
      continue;
    }
    if (!ip.live) {
      // it bursts: the ball drawn is the hitbox
      ip.live = true; if (ip.ring) { scene.remove(ip.ring); ip.ring.material.dispose(); ip.ring = null; }
      const col = m.impCol || IMP_COL[m.prec ? 'prec' : 'cue'];
      ip.ball = new THREE.Mesh(IMP_BALL_GEO, new THREE.MeshBasicMaterial({ color: col[0], transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      ip.ball.position.copy(at); ip.ball.scale.setScalar(ip.r); scene.add(ip.ball);
      if (fxLevel() > 0) { fx.burst(at, col, m.prec ? 22 : 14, m.prec ? 3.6 : 2.6, 0.06, 0.35, 0); fx.ring(at, col[0], ip.r * 2.6, 0.25); }
      if (m.prec) { sfx.boom(); shake(0.08); } else sfx.magic();
      if (m.impFx && IMPFX[m.impFx]) IMPFX[m.impFx](D, ip);
    }
    const end = ip.st + ip.ac;
    if (ip.ball) { const k = clamp((ip.t - ip.st) / Math.max(ip.ac, 1e-3), 0, 1); ip.ball.scale.setScalar(ip.r * (1 + 0.15 * Math.sin(ip.t * 60))); ip.ball.material.opacity = 0.8 * (1 - 0.6 * k); }
    let gone = ip.t >= end - 1e-9 || ip.done;
    if (!gone && ip.cd <= 0) {
      const a = ip.x - ip.r, b = ip.x + ip.r, y0 = ip.y - ip.r, y1 = ip.y + ip.r;
      // a rival's decoy or creature in the burst takes it
      const dc = D.decoys.find(d => d.side !== F.side && d.hp > 0 && circBox(ip.x, ip.y, ip.r, d.x - DECOY_W, d.x + DECOY_W, 0, 1.9));
      if (dc) { decoyStruck(D, dc, ip.x); gone = true; }
      else {
        if (D.ents.length) hitBeasts(D, F, a, b, y0, y1, { ...m, tick: ip.n });
        const [h0, h1] = hurtSpan(O);
        if (O.u.alive && circBox(ip.x, ip.y, ip.r, h0, h1, O.y, O.y + hurtTop(O))) {
          const x = { ...m, ox: F.x, tick: ip.n, hits: ip.hits, from: F.u };
          const r = resolve(D, F, O, x);
          if (r !== 'miss') {
            ip.n++; ip.cd = fr(m.gap || 6);
            if (fxLevel() > 0) fx.burst(V3().set(clamp(ip.x, h0, h1), clamp(ip.y, O.y + 0.2, O.y + hurtTop(O)), DUEL_Z + 0.2), [0xffffff, 0xfff0b0], 10, 3, 0.05, 0.3);
            if (ip.n >= ip.hits) gone = true;
            // a super's first strike: on a clean hit the scene takes them where they stand
            if (r === 'hit' && m.scene && SCENE[m.scene] && F.mode === 'atk' && F.mv && F.mv.uid === m.uid && O.u.alive && !F.mv.grabbed) { remoteCatch(D, F, O, F.mv); gone = true; }
            if (r === 'hit' && F.mode === 'atk' && F.mv && F.mv.uid === m.uid) { F.mv.hit = true; F.mv.hitT = F.mv.t; }
          }
        }
      }
    }
    if (gone) { impFree(ip); const j = D.imps.indexOf(ip); if (j >= 0) D.imps.splice(j, 1); }
  }
}
// a move whose active frame puts an impact on them (data type 'impact'; at: 'foe', the default, their chest where
// they are; 'aim': the dot, snapped onto them first: Perfect Timing)
function impMove(D, F, O, m) {
  const A = F.aim, w = impWhere(D, F, O, m);
  if (w === null) return;                                                  // (the moth it needed is gone)
  let [x, y] = w || aimTarget(O);
  if (m.at === 'aim' && A) { A.cx = x; A.cy = y; A.i = 0; if (A.st !== 'off') aimLog(F, 'snap'); }
  if (m.seq) {                                                             // eruptions one after another (EX Precipitate)
    for (const q of m.seq) impAdd(D, F, { ...m, phase: 'ac', st: fr((m.impSt ?? 6) + (q.at || 0)), ac: fr(m.impAc ?? 4), r: m.r || 0.5, gap: m.gap, prec: false, stab: true }, clamp(F.x + F.dir * q.dx, -STAGE_X, STAGE_X), y);
    return;
  }
  impAdd(D, F, { ...m, phase: 'ac', st: fr(m.impSt ?? 6), ac: fr(m.impAc ?? 4), r: m.r || 0.5, gap: m.gap, prec: !w, stab: true }, x, y);
}

/* ----------------------------------------------------- scenes at a distance -- */
// a super that catches them where they are (its first strike was an impact): the scene keeps them there (data: the
// scene array's remote flag; keys' ox/oy are offsets from where they were caught) and the camera can sit on them
function remoteCatch(D, F, O, m) {
  m.phase = 'ac'; m.t = Math.max(m.st, Math.min(m.t, m.st + m.ac - fr(1)));
  sceneCatch(D, F, O, m); sceneStart(D, F, O, m);
}

/* ---------------------------------------------------------------- curse -- */
// Typecast: a status on the rival (any fighter: O.curse, seconds left). It does no damage and no hitstun; a cursed
// rival is easier for the Spotlight to settle on and follow. A dark-purple ring under them and a mark over the head.
function applyCurse(D, F, O, m) {
  const t = fr(m.curse || 300);
  O.curse = Math.max(O.curse || 0, t); O.curseMax = Math.max(O.curse, O.curseMax && O.curse > 0 ? O.curseMax : 0, t);
  floater(O.u, m.kind === 'ex' ? 'Typecast (EX)' : 'Typecast', 'state st-down', 0.3); sfx.magic();
  if (fxLevel() > 0) { const c = chest(O.u); fx.burst(c, [0x3a1458, 0x7a2ad0, 0x140a20, 0xc070ff], m.kind === 'ex' ? 34 : 20, 2.4, 0.08, 0.7, -0.5); fx.ring(c, 0x7a2ad0, m.kind === 'ex' ? 2.2 : 1.5, 0.4); }
  if (D.train) D.train.curse = { t: D.simT, len: t };
}
const CURSE_GEO = new THREE.RingGeometry(0.42, 0.52, 28);
function curseDraw(F, dt) {
  const u = F.u, on = F.curse > 0 && u.alive && u.g.visible;
  if (!on) { if (u.curseVis) u.curseVis.visible = false; return; }
  if (!u.curseVis) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x7a2ad0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const ring = new THREE.Mesh(CURSE_GEO, mat); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xb070ff, toneMapped: false })); mark.position.y = 2.25; g.add(mark);
    g.userData = { ring, mark }; scene.add(g); u.curseVis = g;
  }
  const g = u.curseVis, k = clamp(F.curse / Math.max(F.curseMax || F.curse, 1e-3), 0, 1);
  g.visible = true; g.position.set(F.x, 0.04, DUEL_Z); g.userData.ring.rotation.z += dt * 2; g.userData.ring.scale.setScalar(0.8 + 0.4 * k);
  g.userData.mark.position.y = F.y + 1.95 * (F.hh || 1) + 0.3; g.userData.mark.rotation.y += dt * 3;
  if (fxLevel() > 0 && rnd() < dt * 10) fx.spawn(V3().set(F.x + (rnd() - 0.5) * 0.7, F.y + 0.2 + rnd() * 1.6, DUEL_Z + (rnd() - 0.5) * 0.4), { v: V3().set(0, 0.5, 0), col: rnd() < 0.5 ? 0x7a2ad0 : 0x2a1040, size: 0.04, life: 0.6, g: -0.3, drag: 2 });
}

/* ----------------------------------------------------------------- mark -- */
// Marked for Trouble (22B): a small floating sign in front of him, one at a time, for a while (data life, place)
function markPlace(D, F, m) {
  const A = F.aim; if (!A) return;
  if (A.mark) markGo(A.mark, 'replaced');
  const x = clamp(F.x + F.dir * (m.place || 2.2), -STAGE_X, STAGE_X), obj = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xffd870, toneMapped: false }));
  obj.position.set(x, 1.2, DUEL_Z + 0.2); scene.add(obj);
  A.mark = { x, t: fr(m.life || 600), obj };
  if (fxLevel() > 0) { fx.ring(obj.position, 0xffd870, 0.8, 0.3); fx.burst(obj.position, [0xffd870, 0xffffff], 10, 1.4, 0.04, 0.3, 0); }
  sfx.ui();
}
function markGo(M, why) {
  if (!M || !M.obj) return;
  if (fxLevel() > 0 && why !== 'cleared') fx.burst(M.obj.position, why === 'crossed' ? [0xffffff, 0xffd870, 0x8ad8ff] : [0xffd870], why === 'crossed' ? 16 : 6, 2, 0.05, 0.3, 0);
  scene.remove(M.obj); M.obj.geometry.dispose(); M.obj.material.dispose(); M.obj = null;
}

/* ---------------------------------------------------------------- decoy -- */
// The Understudy (214B): a translucent copy of him that stands where it appears. It takes one strike, shot,
// creature or impact meant for him (two for the EX), stops the rival on the ground (a pushbox), and goes when struck
// out, when its time is up, when a new one replaces it, and at the end of the round. One per fighter. Its health
// cost is paid once it stands (never below 1); it doesn't come back when it goes.
const DECOY_W = 0.34;
function decoySpawn(D, F, O, m) {
  for (const d of D.decoys.filter(d => d.F === F)) decoyGo(D, d, 'replaced');
  const x = clamp(F.x + F.dir * (m.place ?? 0.75), -STAGE_X, STAGE_X), hp = m.decoyHp || 1;
  const d = { id: ++entN, F, side: F.side, x, y: 0, dir: F.dir, hp, hpMax: hp, life: fr(m.life || 180), lifeMax: fr(m.life || 180), t: 0, vis: decoyVis(F.u) };
  D.decoys.push(d);
  const cost = Math.round(F.u.max * (m.hpCost || 0)), was = F.u.hp;
  F.u.hp = Math.max(1, F.u.hp - cost); F.u.dmg = (F.u.dmg || 0);
  if (was - F.u.hp > 0) floater(F.u, '-' + (was - F.u.hp) + ' health', 'dmg', 0.1);
  if (fxLevel() > 0) { const at = V3().set(x, 1.1, DUEL_Z); fx.burst(at, [0xc8b0ff, 0xffffff, 0xffd870], 22, 2.4, 0.06, 0.45, 0); fx.ring(V3().set(x, 0.05, DUEL_Z), 0xc8b0ff, 1.2, 0.35); }
  sfx.magic();
  if (D.train) D.train.decoy = { t: D.simT, paid: was - F.u.hp };
  return d;
}
// the copy's body: a second build of the fighter's look, see-through and lilac, posed at ease (built once per unit)
function decoyVis(u) {
  if (!u.decoyRig) {
    const rig = buildFighter(u.d.look || u.key), g = new THREE.Group(); g.add(rig.root);
    for (const mt of [rig.mat, rig.gmat]) if (mt) { mt.transparent = true; mt.opacity = 0.5; mt.depthWrite = false; }
    rig.mat.color.setHex(0xc4b4ff); if (rig.mat.emissive) rig.mat.emissive.setRGB(0.12, 0.08, 0.22);
    const P = new Poser(rig); P.set(STANCE[u.d.decoyPose] || POSE[u.d.decoyPose] || u.stance || {}, 0.0001); P.update(0.001);
    u.decoyRig = { rig, g, P }; g.visible = false; scene.add(g);
  }
  const V = u.decoyRig; V.g.visible = true; return V;
}
function decoyGo(D, d, why) {
  if (d.gone) return; d.gone = true; d.why = why;
  if (d.vis) d.vis.g.visible = false;
  if (fxLevel() > 0 && why !== 'cleared') { const at = V3().set(d.x, 1.0, DUEL_Z); fx.burst(at, [0xc8b0ff, 0xffffff, 0x8a6ad0], why === 'struck' ? 26 : 12, 2.6, 0.06, 0.45, 0); }
  if (why === 'struck') floater(d.F.u, 'Understudy down', 'miss', 0.2);
  const j = D.decoys.indexOf(d); if (j >= 0) D.decoys.splice(j, 1);
  if (D.train) D.train.decoyGone = { t: D.simT, why };
}
function decoyStruck(D, d, fromX) {
  d.hp--;
  if (fxLevel() > 0) fx.burst(V3().set(d.x, 1.1, DUEL_Z + 0.1), [0xffffff, 0xc8b0ff], 10, 2.4, 0.05, 0.3);
  sfx.hit(false); hitstop = Math.max(hitstop, fr(6));
  floater(d.F.u, d.hp > 0 ? 'Understudy' : 'Understudy!', 'state st-lift', 0.1);
  if (D.train) D.train.decoyHit = (D.train.decoyHit || 0) + 1;
  if (d.hp <= 0) decoyGo(D, d, 'struck');
}
// a strike's box [a, b] x [y0, y1] by F: a decoy of the rival's, no further from F than the rival, takes it
function decoyBlocks(D, F, O, a, b, y0, y1) {
  if (!D.decoys.length) return null;
  const far = (O.x - F.x) * F.dir;
  return D.decoys.find(d => d.side !== F.side && d.hp > 0 && !(b < d.x - DECOY_W || a > d.x + DECOY_W || y1 < 0 || y0 > 1.9) && (d.x - F.x) * F.dir <= far + 0.1) || null;
}
function decoyStep(D, dt) {
  for (let i = D.decoys.length - 1; i >= 0; i--) {
    const d = D.decoys[i]; if (!d) continue;
    d.t += dt; d.life -= dt;
    if (d.life <= 0) { decoyGo(D, d, 'expired'); continue; }
    const O = D.f[foe(d.side)], V = d.vis;
    d.dir = Math.sign(O.x - d.x) || d.dir;
    if (V) {
      V.g.position.set(d.x, 0, DUEL_Z - 0.05); V.g.rotation.y = d.dir > 0 ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28;
      const fade = Math.min(1, d.t / 0.15, d.life / 0.3);
      for (const mt of [V.rig.mat, V.rig.gmat]) if (mt) mt.opacity = 0.5 * fade * (d.hp < d.hpMax ? 0.7 + 0.3 * Math.sin(d.t * 30) : 1);
      V.P.update(dt, { torso: [Math.sin(d.t * 2.1) * 0.03, 0, 0], head: [0, Math.sin(d.t * 1.3) * 0.08, 0] });
    }
  }
}
// its pushbox: the rival on the ground can't walk through it (nor it through a wall: they're pushed clear of it)
function decoyPush(D) {
  for (const d of D.decoys) {
    const O = D.f[foe(d.side)]; if (airborne(O) || O.mode === 'down' || ghosting(O)) continue;
    const gap = (O.hw || HW) + DECOY_W * 0.92, dx = O.x - d.x;
    if (Math.abs(dx) >= gap) continue;
    const s = dx === 0 ? -d.dir : Math.sign(dx);
    O.x = clamp(d.x + s * gap, -STAGE_X, STAGE_X);
  }
}

/* ------------------------------------------------------------ installs -- */
// Method Acting and The World Is a Stage (data aimInst: { kind, dur }): F.inst counts down (the HUD's install bar),
// F.instKind says which. They don't stack. Method Acting: full Composure, slower drain, faster settling, half the
// kick after an impact. The stage: three spotlights on the floor (where they stood and either side) that settle the
// Spotlight faster near them, and afterimages on his normals.
function aimInstStart(D, F, O, m) {
  const k = m.aimInst, A = F.aim;
  F.inst = F.instMax = fr(k.dur); F.instKind = k.kind;
  if (k.kind === 'method' && A) { A.comp = A.cfg.comp; A.depT = 0; }
  if (k.kind === 'stage') { F.spots = [-2.4, 0, 2.4].map(dx => clamp(O.x + dx, -STAGE_X + 0.3, STAGE_X - 0.3)); spotsShow(F, true); }
  floater(F.u, k.kind === 'method' ? 'Method Acting' : 'The World Is a Stage', 'state big burstf', 0.4);
  if (D.train) D.train.inst = { t: D.simT, kind: k.kind };
}
function aimInstTick(D, F, dts) {
  F.inst -= dts;
  const u = F.u;
  if (fxLevel() > 0 && u.alive && rnd() < dts * 8) {
    const w = worldOf(u);
    fx.spawn(V3().set(w.x + (rnd() - 0.5) * 0.8, 0.3 + rnd() * 1.8, w.z + (rnd() - 0.5) * 0.5), { col: F.instKind === 'method' ? 0xffd870 : 0xfff0c0, size: 0.04, life: 0.5, g: -0.6 });
  }
  if (F.instKind === 'stage' && F.spots) spotsShow(F, true);
  if (F.inst <= 0) {
    F.inst = 0; floater(u, F.instKind === 'method' ? 'Curtain' : 'House lights', 'miss', 0.2);
    if (F.instKind === 'stage') { spotsShow(F, false); F.spots = null; }
    F.instKind = null;
  }
}
// an afterimage: a gold see-through copy of him in the move's pose, a step behind, fading (built once per unit)
// an afterimage of him in a pose (o: x, the pose, how long it lasts)
function echoShow(F, m, o = {}) {
  const u = F.u;
  if (!u.echoRig) {
    const rig = buildFighter(u.d.look || u.key), g = new THREE.Group(); g.add(rig.root);
    for (const mt of [rig.mat, rig.gmat]) if (mt) { mt.transparent = true; mt.opacity = 0.4; mt.depthWrite = false; }
    partsShow(rig, u.d.hideParts, false);
    u.echoRig = { rig, g, P: new Poser(rig), t: 0 }; scene.add(g);
  }
  const E = u.echoRig;
  if (typeof o.col === 'number') {                                     // a colour of its own (Cinnabar's vermilion)
    const c = new THREE.Color(o.col); E.rig.mat.color.copy(c).lerp(new THREE.Color(0xffffff), 0.35); if (E.rig.mat.emissive) E.rig.mat.emissive.copy(c).multiplyScalar(0.3);
    E.P.set(P_(o.pose || m.pose) || u.stance, 0.0001); E.P.update(0.001); E.t = E.t0 = o.t ?? 0.3; E.g.visible = true;
    E.g.position.set(o.x ?? F.x - F.dir * 0.3, o.y ?? F.y, DUEL_Z - 0.1); E.g.rotation.y = o.dir != null ? (o.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : u.g.rotation.y;
    return;
  }
  const lilac = o.col === 'lilac', jade = o.col === 'jade', pink = o.col === 'pink';
  E.rig.mat.color.setHex(lilac ? 0xc8b0ff : jade ? 0x8affc8 : pink ? 0xffa0e0 : 0xffe08a); if (E.rig.mat.emissive) lilac ? E.rig.mat.emissive.setRGB(0.12, 0.08, 0.2) : jade ? E.rig.mat.emissive.setRGB(0.04, 0.26, 0.14) : pink ? E.rig.mat.emissive.setRGB(0.3, 0.06, 0.2) : E.rig.mat.emissive.setRGB(0.3, 0.22, 0.05);
  E.P.set(P_(o.pose || m.pose) || u.stance, 0.0001); E.P.update(0.001); E.t = E.t0 = o.t ?? 0.3; E.g.visible = true;
  E.g.position.set(o.x ?? F.x - F.dir * 0.3, F.y, DUEL_Z - 0.1); E.g.rotation.y = u.g.rotation.y;
}
function echoTick(u, dt) {
  const E = u.echoRig; if (!E || !E.g.visible) return;
  E.t -= dt; if (E.t <= 0) { E.g.visible = false; return; }
  E.P.update(dt);
  for (const mt of [E.rig.mat, E.rig.gmat]) if (mt) mt.opacity = 0.4 * Math.min(1, E.t / Math.min(E.t0 || 0.3, 0.3));   // it holds, then fades in its last 0.3 s
}
const SPOT_GEO = new THREE.CylinderGeometry(0.55, 0.75, 0.04, 28);
function spotsShow(F, on) {
  const u = F.u;
  if (!on) { if (u.spotVis) for (const o of u.spotVis) o.visible = false; return; }
  if (!u.spotVis) u.spotVis = [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(SPOT_GEO, new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(o); return o; });
  // the three spots, and a fourth that follows him round the stage
  u.spotVis.forEach((o, i) => { const x = i === 3 ? F.x : F.spots[i]; o.visible = x != null; if (x != null) { o.position.set(x, 0.03, DUEL_Z); o.material.opacity = (i === 3 ? 0.18 : 0.25) + 0.1 * Math.sin(clock * 4 + i); } });
}

/* ------------------------------------------------------- resource moves -- */
// Wind the Watch (data type 'recharge'): cues come back one at a time, the first once the start-up is done, one more
// every `every` frames while the button stays held, up to the maximum; then `rc` frames out. Each restored cue opens a
// short window (bnd frames) where the move can be cancelled. `all`: every cue, one every `every` frames, on a fixed
// clock (the EX). Hit out of it, the cues already back stay.
function rechargeStep(D, F, O, m, dts) {
  const R = F.u.d.resource || { max: 6 }, every = fr(m.every || 10);
  m.bnd = Math.max(0, (m.bnd || 0) - dts);
  m.rt = (m.rt || 0) + dts;
  const holding = m.all || (m.holdBtn && (m.ev ? F.hold.btn[m.holdBtn] === m.ev.t : held(F, m.holdBtn)));
  if (m.rt >= every - 1e-9) { m.rt -= every; if (holding && F.res < R.max) rechargeOne(D, F, m); }
  if (!m.all && (!holding || F.res >= R.max) && !m.ended) { m.ended = true; m.phase = 'rc'; m.t = m.st + m.ac; }
}
function rechargeOne(D, F, m) {
  const R = F.u.d.resource || { max: 6 };
  if (F.res >= R.max) return;
  F.res++; m.bnd = fr(m.bndF || 3); m.got1 = true;
  const at = palmOf(F.u, 'R') || chest(F.u);
  if (fxLevel() > 0) { fx.burst(at, [0xffd870, 0xffffff], 8, 1.4, 0.04, 0.3, 0); fx.ring(at, 0xffd870, 0.5, 0.2); }
  sfx.ui(); if (D.train) D.train.recharged = (D.train.recharged || 0) + 1;
}
// Between Acts (data type 'focus'): `gain` Composure once the start-up is done; held, `rate` a second more for up to
// `holdMax` frames; let go and it ends after `min` frames of that. No targeting through it.
function focusStep(D, F, O, m, dts) {
  const A = F.aim; if (!A) return;
  const holding = !!m.holdBtn && (m.ev ? F.hold.btn[m.holdBtn] === m.ev.t : held(F, m.holdBtn));
  const ft = m.t - m.st;
  if (holding && ft < fr(m.holdMax || 60)) { A.comp = Math.min(A.cfg.comp, A.comp + (m.rate || 30) * dts); if (fxLevel() > 0 && rnd() < dts * 12) fx.rise(worldOf(F.u), [0xffd870, 0xfff0c0], 1, 1.4, 0.4); return; }
  if (ft >= fr(m.min || 2) - 1e-9 && !m.ended) { m.ended = true; m.phase = 'rc'; m.t = m.st + m.ac; }
}
function focusGain(D, F, m) {
  const A = F.aim; if (!A) return;
  A.comp = m.full ? A.cfg.comp : Math.min(A.cfg.comp, A.comp + (m.gain || 50)); A.depT = 0;
  if (m.lowDrain) A.lowDrain = fr(m.lowDrain);
  floater(F.u, m.full ? 'Composure full' : '+' + (m.gain || 50) + ' composure', 'state st-launch', 0.2);
  if (fxLevel() > 0) { fx.ring(worldOf(F.u), 0xffd870, 1.6, 0.4); fx.rise(worldOf(F.u), [0xffd870, 0xfff0c0, 0xffffff], 16, 2, 0.5); }
  sfx.heal();
}

/* -------------------------------------------------------------- drawing -- */
// the Spotlight: a ring the size of where the impact can land (radius + instability), red when wide, gold, then white
// and steady; a dot where it lands now; four ticks that turn with the instability; a second, six-sided ring in
// precision; a faint beam from above. A cursed rival's ring gets a violet edge.
function aimDraw(D, F, dt) {
  const A = F.aim, u = F.u;
  const show = A && A.st !== 'off' && D.live && !D.ending && !D.cine && !D.paused && u.alive;
  if (!show) { if (u.aimVis) u.aimVis.g.visible = false; return; }
  if (!u.aimVis) {
    const g = new THREE.Group(), add = (geo, col, o = 0.85) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(m); return m; };
    const ring = add(new THREE.RingGeometry(0.9, 1, 48), 0xffd870), hex = add(new THREE.RingGeometry(0.62, 0.7, 6), 0xffffff, 0.9), curse = add(new THREE.RingGeometry(1.02, 1.1, 48), 0x9a4ad0, 0.7);
    const dot = add(new THREE.CircleGeometry(0.07, 16), 0xffffff, 1), ticks = new THREE.Group(); g.add(ticks);
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.2), ring.material); t.position.set(Math.cos(k * Math.PI / 2) * 1.12, Math.sin(k * Math.PI / 2) * 1.12, 0); t.rotation.z = k * Math.PI / 2 + Math.PI / 2; ticks.add(t); }
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    g.add(beam); scene.add(g);
    u.aimVis = { g, ring, hex, curse, dot, ticks, beam };
  }
  const V = u.aimVis, c = A.cfg, mv = aimMove(F, A.st === 'prec'), r0 = (mv && mv.r) || 0.4;
  const O = D.f[foe(F.side)], [dx, dy] = aimDot(A), R = r0 + A.i * c.wobble;
  const fade = A.st === 'enter' ? clamp(A.t / Math.max(fr(c.enter), 1e-3), 0, 1) : A.st === 'exit' ? 1 - clamp(A.t / Math.max(fr(c.exit), 1e-3), 0, 1) : 1;
  const meth = F.inst > 0 && F.instKind === 'method', bright = meth ? 1.25 : 1;
  V.g.visible = true; V.g.position.set(0, 0, DUEL_Z + 0.4);
  V.ring.position.set(A.cx, A.cy, 0); V.ring.scale.setScalar(R);
  const col = A.i > 0.6 ? 0xff5a4a : A.i > 0.15 ? 0xffc84a : 0xfff6e0;
  V.ring.material.color.setHex(col); V.ring.material.opacity = Math.min(1, (0.45 + 0.4 * (1 - A.i) + 0.12 * Math.sin(clock * (8 + 12 * A.i))) * fade * bright);
  V.ticks.position.copy(V.ring.position); V.ticks.scale.setScalar(R); V.ticks.rotation.z = A.th * 0.5;
  V.hex.visible = A.st === 'prec' || (A.st === 'enter' && A.to === 'prec'); V.hex.position.set(A.cx, A.cy, 0.01); V.hex.scale.setScalar(Math.max(0.35, R * 0.8)); V.hex.rotation.z = -A.th * 0.3;
  V.hex.material.opacity = 0.9 * fade;
  V.curse.visible = O.curse > 0; V.curse.position.copy(V.ring.position); V.curse.scale.setScalar(R); V.curse.material.opacity = 0.6 * fade;
  V.dot.position.set(dx, dy, 0.02); V.dot.scale.setScalar(A.i <= c.markHit ? 1.4 : 1); V.dot.material.opacity = fade; V.dot.material.color.setHex(A.st === 'prec' ? 0xbfe8ff : 0xffffff);
  V.beam.position.set(A.cx, A.cy + 4, -0.05); V.beam.scale.set(R * 1.1, 1, 1); V.beam.material.opacity = (A.st === 'prec' ? 0.1 : 0.06) * fade * bright;
  // the side's own tint on the ticks in a mirror match (the dot and ring stay readable)
  V.ticks.children.forEach(t => { t.material = V.ring.material; });
}
// what targeting, Typecast and the stage draw, every frame the game runs (hitstop keeps them where they are)
function aimFrame(dt) {
  const D = battle && battle.duel; if (!D || !D.f || !D.f.A) return;
  for (const s of ['A', 'B']) { const F = D.f[s]; if (F.aim) aimDraw(D, F, dt); curseDraw(F, dt); blightDraw(F, dt); if (F.u.echoRig) echoTick(F.u, dt); if (F.u.d.claws) clawTick(F, dt); }
}
// the arm that holds the baton points at the impact for a moment (an additive layer over whatever the body is doing)
function aimArmAdd(u, F, add) {
  const A = F && F.aim; if (!A || A.arm <= 0 || !A.armAt) return;
  const w = clamp(A.arm / fr(6), 0, 1), cur = u.poser.cur;
  const sh = worldOf(u, 'uArmR'), ang = Math.atan2(A.armAt[1] - sh.y, Math.abs(A.armAt[0] - sh.x)) * 180 / Math.PI;
  const tgt = { uArmR: [(-90 - clamp(ang, -40, 70)) * Math.PI / 180, 0, -0.1], fArmR: [-0.08, 0, 0], handR: [1.5, 0, 0] };
  for (const n in tgt) if (cur[n]) { const o = add[n] || [0, 0, 0]; add[n] = [0, 1, 2].map(i => o[i] + (tgt[n][i] - cur[n][i]) * w); }
}

/* --------------------------------------------------------- scene props -- */
// A cinematic's crowd: creatures and great jaws that are only for show (no boxes, no hits). They live on the
// duel, step with the scene, and go when it ends. model: a creature kind or a list (as a creature's), or
// 'head:<kind>' for one of the limb heads, built big.
const headPool = {}, mouthPool = [], voidPool = [];
// 'void': the dark inside an opened coat, full of eyes (a flat ellipse facing the camera with pairs of eyes in it).
// p.rise opens the dark (0..1), p.open opens the eyes one pair after another (0..1)
function buildVoid() {
  const root = new THREE.Group(), rx = 0.2, ry = 0.56;
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x040306 }));
  root.add(dark);
  const geo = new THREE.PlaneGeometry(1, 1), amber = new THREE.MeshBasicMaterial({ color: 0xffb020 }), red = new THREE.MeshBasicMaterial({ color: 0xff4030 });
  const pairs = [];
  for (let tries = 0; pairs.length < 96 && tries < 6000; tries++) {
    const x = (rnd() * 2 - 1) * (rx - 0.045), y = (rnd() * 2 - 1) * (ry - 0.03);
    if ((x / (rx - 0.04)) ** 2 + (y / (ry - 0.03)) ** 2 > 1) continue;
    if (pairs.some(q => Math.abs(q.x - x) < 0.075 && Math.abs(q.y - y) < 0.042)) continue;
    const g = new THREE.Group(), m = rnd() < 0.85 ? amber : red, w = 0.022 + rnd() * 0.008, gap = 0.024 + w * 0.6;
    for (const dx of [-gap, gap]) { const e = new THREE.Mesh(geo, m); e.position.x = dx; e.scale.set(w, w * 0.62, 1); g.add(e); }
    g.position.set(x, y, 0.004); g.rotation.z = (rnd() - 0.5) * 0.25; root.add(g);
    pairs.push({ g, x, y, o: Math.min(0.88, Math.hypot(x / rx, y / ry) * 0.6 + rnd() * 0.3), ph: rnd() * 40 });
  }
  return { root, dark, pairs, rx, ry };
}
function animVoid(V, rise, open, t) {
  V.dark.scale.set(Math.max(0.001, V.rx * rise), V.ry * (0.55 + 0.45 * rise), 1);
  for (const q of V.pairs) {
    let k = clamp((open - q.o) / 0.12, 0, 1);
    if (Math.abs(q.x) > V.rx * rise - 0.03) k = 0;                              // only inside the opening
    if (Math.sin(t * 2.3 + q.ph) > 0.985) k *= 0.15;                            // now and then one blinks
    q.g.scale.y = Math.max(0.001, k); q.g.visible = k > 0.02;
  }
}
function propAdd(D, model, o = {}) {
  let v;
  if (model === 'void') {
    const m = voidPool.pop() || buildVoid();
    const obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(m.root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], void: m };
  } else if (model === 'mouth') {                                                       // the great mouth: faces the camera
    const m = mouthPool.pop() || buildMouth();
    const obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(m.root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], mouth: m };
  } else if (typeof model === 'string' && model.startsWith('head:')) {
    const kind = model.slice(5), h = (headPool[kind] || (headPool[kind] = [])).pop() || buildHead(kind);
    const obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(h.root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], head: h };
  } else if (model === 'panel') {                                                      // Caprice's panels: a pane of light in a gold frame
    const root = new THREE.Group(), col = o.col ?? 0xffd870;
    const face = new THREE.Mesh(PANEL_GEO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    const edge = new THREE.LineSegments(PANEL_EDGE, new THREE.LineBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.95, toneMapped: false }));
    root.add(face, edge);
    const obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], panel: { root, face, edge, col } };
  } else if (model === 'chair') {                                                      // Caprice's conjured armchair: crimson velvet, gilt frame
    const root = chairModel(), obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], chair: root };
  } else if (typeof model === 'string' && model.startsWith('proj:')) {                 // a shot's model as a prop (Ruckus's piñata)
    const root = PROJ[model.slice(5)](), obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(root); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], proj: root };
  } else if (typeof model === 'string' && model.startsWith('phantom:')) {              // a homunculus' figure (Cinnabar's scenes)
    const R = phRig(model.slice(8), o.col), obj = new THREE.Group(), yaw = new THREE.Group(), pitch = new THREE.Group();
    obj.add(yaw); yaw.add(pitch); pitch.add(R.g); scene.add(obj);
    v = { obj, yaw, pitch, cs: [], phRig: R };
  } else v = beastModel({ model });
  const p = { v, t: 0, yawA: o.yawA, life: o.life ?? 9, x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0,
    dir: o.dir ?? 1, scale: o.scale ?? 1, pitch: o.pitch || 0, roll: o.roll || 0, open: o.open ?? 0.2, run: o.run ?? 0, flap: o.flap ?? 1, rise: o.rise ?? 1,
    upd: o.upd || null, tag: o.tag || null, pose: o.pose || null, op: o.op ?? 0.72 };
  (D.props || (D.props = [])).push(p); propPlace(p);
  return p;
}
const PANEL_GEO = new THREE.PlaneGeometry(1.0, 0.62), PANEL_EDGE = new THREE.EdgesGeometry(PANEL_GEO);
// an armchair (local +z is the way it faces; the seat's top 0.56 m up): boxes on shared geometry and materials
let CHAIR = null;
function chairModel() {
  if (!CHAIR) {
    const box = new THREE.BoxGeometry(1, 1, 1), M = c => new THREE.MeshLambertMaterial({ color: c });
    CHAIR = { box, gold: M(0xe8be4a), velvet: M(0xa8182c), dark: M(0x5a1020) };
  }
  const root = new THREE.Group(), add = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(CHAIR.box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); root.add(m); };
  for (const x of [-0.26, 0.26]) for (const z of [-0.22, 0.22]) add(CHAIR.gold, 0.07, 0.4, 0.07, x, 0.2, z);       // legs
  add(CHAIR.dark, 0.64, 0.1, 0.58, 0, 0.43, 0);                                                       // the seat frame
  add(CHAIR.velvet, 0.58, 0.08, 0.54, 0, 0.52, 0.01);                                                 // the cushion
  add(CHAIR.gold, 0.7, 0.92, 0.08, 0, 0.92, -0.3);                                                    // the back's gilt frame
  add(CHAIR.velvet, 0.56, 0.74, 0.06, 0, 0.92, -0.26);                                                // the back's velvet
  add(CHAIR.gold, 0.18, 0.12, 0.08, 0, 1.43, -0.3);                                                   // a crest on top
  for (const x of [-0.33, 0.33]) { add(CHAIR.gold, 0.08, 0.08, 0.56, x, 0.76, -0.02); add(CHAIR.gold, 0.06, 0.24, 0.06, x, 0.6, 0.22); }   // arms
  return root;
}
function propPlace(p) {
  const v = p.v; if (!v) return;
  v.obj.position.set(p.x, p.y, DUEL_Z + BZ + p.z); v.obj.scale.setScalar(p.scale);
  v.yaw.rotation.y = p.yawA ?? (v.panel || v.mouth || v.void || v.proj ? 0 : p.dir > 0 ? Math.PI / 2 : -Math.PI / 2); v.pitch.rotation.set(p.pitch, 0, p.roll);
  if (v.panel) {
    if (p.flash > 0) p.flash -= 1 / 60;
    v.panel.face.material.opacity = (p.flash > 0 ? 0.8 : 0.3) * p.open; v.panel.edge.material.opacity = 0.95 * p.open;
    v.panel.face.material.color.setHex(p.flash > 0 ? 0xffffff : v.panel.col);
  }
  if (v.void) animVoid(v.void, p.rise, p.open, p.t);
  if (v.head) animHead(v.head, p.open);
  if (v.mouth) animMouth(v.mouth, p.open);
  if (v.phRig) {                                                                     // a homunculus: its pose (p.pose) and its glow
    const R = v.phRig;
    if (p.pose !== p.pk) { p.pk = p.pose; R.P.set(P_(p.pose) || POSE.charge, p.t ? 0.06 : 0.0001, true); }
    R.P.update(p.dt || 0.0001);
    for (const mt of R.mats) mt.opacity = p.op * (0.88 + 0.12 * Math.sin(p.t * 37));
  }
  for (const c of v.cs) animCreature(c, { t: p.t + c.ph, open: p.open, run: p.run, flap: p.flap, rise: p.rise });
}
function propFree(p) {
  const v = p.v; if (!v) return;
  scene.remove(v.obj);
  if (v.head) { v.pitch.remove(v.head.root); headPool[v.head.kind].push(v.head); }
  if (v.mouth) { v.pitch.remove(v.mouth.root); mouthPool.push(v.mouth); }
  if (v.void) { v.pitch.remove(v.void.root); voidPool.push(v.void); }
  if (v.phRig) { v.pitch.remove(v.phRig.g); (phRigPool[v.phRig.key] || (phRigPool[v.phRig.key] = [])).push(v.phRig); }
  if (v.panel) { v.panel.face.material.dispose(); v.panel.edge.material.dispose(); }
  for (const c of v.cs) { if (c.root.parent) c.root.parent.remove(c.root); (beastPool[c.kind] || (beastPool[c.kind] = [])).push(c); }
  p.v = null;
}
function propStep(D, dt, tag) {
  for (const p of D.props) {
    if (tag && p.tag !== tag) continue;
    p.t += dt; p.dt = dt;
    if (p.upd) p.upd(p, dt);
    else { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    if (p.t >= p.life) propFree(p); else propPlace(p);
  }
  D.props = D.props.filter(p => p.v);
}
function propsClear(D) { if (D.props) { for (const p of D.props) propFree(p); D.props.length = 0; } }
const propsTagged = (D, tag) => (D.props || []).filter(p => p.tag === tag);
// ease a prop toward a value over time (for the jaws that rise and close)
const toward = (a, b, k) => a + (b - a) * Math.min(1, k);

// Myriad's scene beats (SCENE.devour, SCENE.everyLiving)
const INK = [0x141219, 0x1e1a26, 0x2c2838], CRIMSON = [0x6e0c16, 0xb0182c, 0xff3040];
function eyesAt(x, y, z, n, spread) {
  if (fxLevel() <= 0) return;
  for (let i = 0; i < n; i++) fx.spawn(V3().set(x + (rnd() - 0.5) * spread * 2, Math.max(0.2, y + (rnd() - 0.3) * spread * 1.4), z + (rnd() - 0.5) * 1.6),
    { col: rnd() < 0.7 ? 0xff3040 : 0xffb020, size: 0.05 + rnd() * 0.03, life: 0.6 + rnd() * 0.8, g: 0, v: V3().set(0, 0.1, 0) });
}
/* ------------------------------------------------- intros and victories -- */
// A character's entrance (data `intro`, before the first round) and win sequences (data `wins`, one picked at
// random when they take a round): short timed sequences played while the duel is paused, with scene props
// tagged for that side. Characters without them use the plain victory pose.
function showRun(D, F, dur, beats) {
  const tag = 'show' + F.side, done = new Set(); let last = 0;
  D.props = D.props || [];
  return tween(dur, k => {
    const t = k * dur, dt = Math.max(0, t - last); last = t;
    beats.forEach(([at, f], i) => { if (t >= at && !done.has(i)) { done.add(i); f(); } });
    propStep(D, dt, tag);
  }).then(() => { for (const p of propsTagged(D, tag)) propFree(p); D.props = D.props.filter(p => p.v); F.u.body.visible = true; });
}
// a prop of a show: its own path until `at`, then drawn into a point (gx, gy) and shrunk away by `at + 0.35`
function showProp(D, F, model, o, path, at, gx, gy) {
  return propAdd(D, model, { ...o, life: 30, tag: 'show' + F.side, upd(p) {
    if (at == null || p.t < at) { path(p); return; }
    if (!p.c0) p.c0 = [p.x, p.y, p.z, p.scale];
    const k = easeIn(Math.min(1, (p.t - at) / 0.35));
    p.x = lerp(p.c0[0], gx, k); p.y = lerp(p.c0[1], gy, k); p.z = lerp(p.c0[2], 0, k); p.scale = lerp(p.c0[3], 0.15, k); p.run = 0;
    if (k >= 1) p.life = 0;
  } });
}
const SHOW = {
  // Myriad's entrance: black animals cross the floor, ravens land, a great wolf comes out of the dark; they run
  // together into one mass, which becomes him; he settles his collar
  myriadIntro(D, F) {
    const u = F.u, x0 = F.x, s = F.dir, G = 1.55;
    u.body.visible = false;
    return showRun(D, F, 2.9, [
      [0, () => {
        for (let i = 0; i < 3; i++) {
          const z = -1.1 + i * 1.1, xa = x0 - s * (5.2 + i * 0.7), xb = x0 + s * (0.9 + 0.4 * i) * (i === 1 ? -1 : 1), v = 5 + i * 0.4;
          showProp(D, F, 'hound', { x: xa, z, dir: s, run: 3, scale: 0.85 }, p => { const x = xa + s * v * p.t; const past = s * (x - xb) >= 0; p.x = past ? xb : x; p.run = past ? 0 : 3; }, G, x0, 1.0);
        }
        for (let i = 0; i < 4; i++) {
          const y = 2.6 + (i % 2) * 0.6, z = -1.4 + i * 0.9, ph = i * 1.3;
          showProp(D, F, 'crow', { x: x0 + s * 6, y, z, dir: -s, scale: 0.85 }, p => { const r = 1.3 + 0.2 * i, a = ph + p.t * 3.2 * (i & 1 ? 1 : -1); p.x = lerp(x0 + s * 6, x0 + Math.cos(a) * r, Math.min(1, p.t / 0.9)); p.y = y + Math.sin(a) * 0.3; p.z = lerp(z, Math.sin(a) * r * 0.7, Math.min(1, p.t / 0.9)); p.dir = Math.sign(-Math.sin(a)) || 1; }, G, x0, 1.2);
        }
        sfx.whoosh();
      }],
      [0.45, () => {
        for (let i = 0; i < 3; i++) {
          const xl = x0 + (i - 1) * 1.3 + s * 0.3, zl = -0.9 + i * 0.8;
          showProp(D, F, 'raven', { x: xl - s * 1.5, y: 4, z: zl, dir: s, scale: 0.95 }, p => { const k = Math.min(1, p.t / 0.6); p.x = lerp(xl - s * 1.5, xl, k); p.y = lerp(4, 0.05, easeOut(k)); p.flap = k >= 1 ? 0.05 : 1; }, G - 0.45, x0, 1.2);
        }
      }],
      [0.85, () => {
        if (fxLevel() > 0) fx.dust(V3().set(x0, 0, DUEL_Z + BZ - 2.4), 14, 0x2c2838);
        eyesAt(x0, 0.6, DUEL_Z - 2.2, 6, 0.4);
        showProp(D, F, 'hound', { x: x0, z: -2.6, dir: s, run: 1.5, scale: 1.45 }, p => { const k = Math.min(1, p.t / 0.6); p.z = lerp(-2.6, -0.5, k); p.x = x0 - s * 0.3 * (1 - k); p.run = k < 1 ? 1.5 : 0; p.open = k >= 1 ? 0.5 : 0.2; }, G - 0.85, x0, 1.0);
        sfx.thud();
      }],
      [G + 0.3, () => {
        u.poser.set(POSE.adjust, 0.01); u.body.visible = true;
        if (fxLevel() > 0) fx.burst(V3().set(x0, 1.1, DUEL_Z), INK, 34, 2.6, 0.09, 0.7, 0);
        sfx.whoosh(); shake(0.08);
      }],
      [2.45, () => rest(u, 0.4)],
    ]);
  },
  // a raven comes down onto his arm; he looks at it; it melts back into his sleeve
  myriadRaven(D, F) {
    const u = F.u, s = F.dir;
    u.poser.set(POSE.perch, 0.35);
    let raven = null;
    return showRun(D, F, 2.1, [
      [0.05, () => {
        const x1 = F.x + s * 4.5, y1 = 3.4;
        raven = propAdd(D, 'raven', { x: x1, y: y1, dir: -s, scale: 0.8, life: 30, tag: 'show' + F.side, upd(p) {
          const h = palmOf(u, 'R'); if (!h) return;
          const k = Math.min(1, p.t / 0.8), e = easeOut(k);
          p.x = lerp(x1, h.x, e); p.y = lerp(y1, h.y + 0.1, e); p.z = lerp(0.6, h.z - DUEL_Z - BZ, e); p.flap = k >= 1 ? 0.05 : 1;
          if (p.fade) { p.scale = Math.max(0.01, 0.8 * (1 - (p.t - p.fade) / 0.3)); }
        } });
        sfx.whoosh();
      }],
      [1.45, () => {
        if (raven && raven.v) { raven.fade = raven.t; if (fxLevel() > 0) fx.burst(V3().set(raven.x, raven.y, DUEL_Z + BZ + raven.z), INK, 18, 1.4, 0.06, 0.5, 0); }
        sfx.whoosh();
      }],
      [1.8, () => u.poser.set(POSE.still, 0.35)],
    ]);
  },
  // wolves come out of his coat round him; he turns his back on the loser and they follow him into the dark
  myriadWolves(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, spots = [[-1.2, 0.7], [1.2, 0.5], [-0.8, -0.9], [0.9, -1.0]];
    u.poser.set(POSE.coatOpen, 0.25);
    return showRun(D, F, 2.2, [
      [0.05, () => {
        const c = chest(u);
        if (fxLevel() > 0) fx.burst(c, INK, 26, 2.2, 0.08, 0.5, 0);
        spots.forEach(([dx, dz], i) => {
          const tx = x0 + dx, tz = dz;
          propAdd(D, 'hound', { x: c.x, y: c.y - 0.6, z: 0.3, dir: Math.sign(dx) || s, scale: 0.3, life: 30, tag: 'show' + F.side, upd(p) {
            const k = Math.min(1, p.t / 0.45), e = easeOut(k);
            if (p.t < 1.05) { p.x = lerp(c.x, tx, e); p.y = Math.max(0, lerp(c.y - 0.6, 0, e)); p.z = lerp(0.3, tz, e); p.scale = lerp(0.3, 1.0, e); p.run = k < 1 ? 2 : 0; p.dir = Math.sign(tx - x0) || s; }
            else { const w = Math.min(1, (p.t - 1.05) / 1.0); p.z = lerp(tz, -4.5, w); p.x = lerp(tx, x0 + dx * 0.4, w); p.run = 1.4; p.dir = Math.sign(x0 - tx) || s; p.scale = 1.0 - 0.6 * w; }
          } });
        });
        sfx.whoosh();
      }],
      [0.7, () => { u.poser.set(POSE.still, 0.35); u.yawT = Math.PI - s * 0.5; }],
    ]);
  },
  // his coat opens on hundreds of eyes, then closes on an ordinary man
  myriadEyes(D, F) {
    const u = F.u, c = chest(u);
    u.poser.set(POSE.coatOpen, 0.3);
    // his coat opens a little: the dark inside it, and in the dark, eyes opening by the hundred; it closes again
    propAdd(D, 'void', { life: 30, tag: 'show' + F.side, x: c.x + F.dir * 0.05, y: c.y - 0.42, z: 0.02, rise: 0, open: 0, upd(p) {
      const t = p.t;
      p.rise = t < 0.35 ? easeOut(t / 0.35) : t < 1.45 ? 1 : Math.max(0, 1 - (t - 1.45) / 0.25);
      p.open = clamp((t - 0.3) / 0.85, 0, 1);
      if (t > 1.75) p.life = 0;
    } });
    return showRun(D, F, 2.0, [[0.1, () => sfx.magic()], [1.45, () => u.poser.set(POSE.still, 0.35)]]);
  },
};
// Ordeal: out of drifting dust he walks in, stops, raises his head, his eyes light; he clenches a fist and a burst
// of violet throws the dust off him; his stance
function dustDrift(x, n, life = 2.6) {
  if (fxLevel() === 0) return;
  for (let i = 0; i < n; i++) fx.spawn(V3().set(x + (rnd() - 0.5) * 6, 0.1 + rnd() * 2.2, DUEL_Z + (rnd() - 0.5) * 3),
    { v: V3().set(0.3 + rnd() * 0.4, (rnd() - 0.4) * 0.15, (rnd() - 0.5) * 0.2), col: rnd() < 0.5 ? 0x8a7a66 : 0xa89a86, size: 0.06 + rnd() * 0.07, life: life * (0.7 + rnd() * 0.5), g: 0, drag: 0.1, shrink: false });
}
Object.assign(SHOW, {
  ordealIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, xs = x0 - s * 2.6;
    u.g.position.x = xs; u.poser.set(POSE.treadL, 0.01); setFace(u, 'shut', 'flat');
    const step = (i) => () => { u.poser.set(i & 1 ? POSE.treadR : POSE.treadL, 0.28); sfx.step(); if (fxLevel() > 0) fx.dust(V3().set(u.g.position.x, 0, DUEL_Z), 6, 0x8a7a66); };
    return showRun(D, F, 3.0, [
      [0, () => { dustDrift(x0, 70); tween(1.3, k => { u.g.position.x = lerp(xs, x0, k); }); step(0)(); }],
      [0.33, step(1)], [0.66, step(2)], [0.99, step(3)],
      [1.32, () => { u.g.position.x = x0; u.poser.set(POSE.bowed, 0.3); dustDrift(x0, 30, 1.6); }],
      [1.8, () => { u.poser.set(POSE.emblemBack, 0.3); setFace(u, 'stern', 'flat'); eyesFlare(u); sfx.magic(); }],
      [2.15, () => { u.poser.set(POSE.introClench, 0.18); const h = palmOf(u, 'R') || chest(u); if (fxLevel() > 0) fx.burst(h, WRATH, 12, 1.2, 0.05, 0.4, -1); sfx.grip(); }],
      [2.45, () => {
        const at = V3().set(x0, 0.6, DUEL_Z);
        fx.burst(at, WRATH.concat([0x1a0c22]), 40, 4.5, 0.08, 0.6, 0); fx.ring(V3().set(x0, 0.05, DUEL_Z), 0x9a2ad0, 3.2, 0.5); fx.dust(V3().set(x0, 0, DUEL_Z), 34, 0x8a7a66);
        sfx.boom(); shake(0.15);
      }],
      [2.7, () => rest(u, 0.3)],
    ]);
  },
  // he turns his back on them, arms folded; the wind in his mane; a word on strength
  ordealTurn(D, F) {
    const u = F.u, s = F.dir;
    u.yawT = Math.PI - s * 0.55; u.poser.set(POSE.crossArms, 0.35);
    return showRun(D, F, 2.2, [
      [0.2, () => dustDrift(F.x, 30, 1.8)],
      [0.6, () => floater(u, 'Strength is paid for in pain.', 'state st-down', 0.2)],
    ]);
  },
  // his fist held out, the dark coming off his knuckles; he lowers it and walks away
  ordealFist(D, F) {
    const u = F.u, s = F.dir, x0 = u.g.position.x;
    u.poser.set(POSE.fistOut, 0.25);
    const smoke = () => { const h = palmOf(u, 'R'); if (h && fxLevel() > 0) fx.rise(h, [0x1a0c22, 0x3a1448, 0x7a2ad0], 6, 0.8, 0.08); };
    return showRun(D, F, 2.4, [
      [0.15, smoke], [0.45, smoke], [0.75, smoke], [1.05, smoke],
      [1.3, () => { u.poser.set(POSE.emblemBack, 0.3); }],
      [1.6, () => { u.yawT = s > 0 ? -Math.PI / 2 : Math.PI / 2; u.poser.set(POSE.treadL, 0.25); tween(0.8, k => { u.g.position.x = x0 - s * 1.2 * k; }); }],
      [1.9, () => { u.poser.set(POSE.treadR, 0.25); sfx.step(); }], [2.2, () => { u.poser.set(POSE.treadL, 0.25); sfx.step(); }],
    ]);
  },
  // he sits and meditates; the aura round him slows and goes still
  ordealMeditate(D, F) {
    const u = F.u;
    u.poser.set(POSE.meditate, 0.6); setFace(u, 'shut', 'flat');
    const breath = n => () => { if (fxLevel() > 0) fx.rise(worldOf(u), [0x3a1448, 0x7a2ad0, 0xff3040], n, 0.9, 0.5); };
    return showRun(D, F, 2.4, [[0.3, breath(14)], [0.8, breath(9)], [1.3, breath(5)], [1.8, breath(2)]]);
  },
  // the ultimate's own victory: the finishing pose held, his back to us, the emblem burning, the smoke thinning
  ordealEmblem(D, F) {
    const u = F.u, s = F.dir, e = u.rig.parts.emblem;
    u.yawT = Math.PI - s * 0.3; u.poser.set(POSE.emblemBack, 0.2); if (e) e.visible = true;
    const smoke = n => () => { if (fxLevel() > 0) fx.rise(worldOf(u), [0x1a1418, 0x2a2430, 0x4a4048], n, 0.9, 0.6); };
    return showRun(D, F, 2.0, [[0.1, smoke(16)], [0.6, smoke(10)], [1.1, smoke(5)], [1.6, smoke(2)]]);
  },
});
// Caprice: his broken nimbus drifts down out of nowhere and the air under it bends; he steps out of the bend mid-bow,
// straightens and sets his monocle. His victories: a bow to an audience nobody else can hear; a conjured armchair to
// talk the fight over from; a shrug and a stroll off; an argument with his own understudy
Object.assign(SHOW, {
  capIntro(D, F) {
    const u = F.u, x0 = F.x, y0 = u.yawT;
    u.body.visible = false;
    const halo = (y, n) => () => { if (fxLevel() > 0) { fx.ring(V3().set(x0, y, DUEL_Z), 0xffd870, 0.5, 0.35); fx.burst(V3().set(x0, y, DUEL_Z), STAGE_GOLD, n, 0.4, 0.04, 0.4, 0); } };
    return showRun(D, F, 3.6, [
      [0, halo(3.6, 6)], [0.25, halo(3.1, 6)], [0.5, halo(2.7, 8)], [0.75, halo(2.4, 8)],
      [0.95, () => { if (fxLevel() > 0) { const c = V3().set(x0, 1.1, DUEL_Z); fx.ring(c, 0x8ad8ff, 1.8, 0.5); fx.ring(c, 0xfff6d8, 1.1, 0.4); fx.burst(c, [0xfff6d8, 0x8ad8ff, 0xffd870], 26, 2.2, 0.06, 0.5, 0); } sfx.magic(); }],
      // he steps out facing the wrong way, a hand over his eyes, peering about; then he notices them and turns round
      [1.1, () => { u.body.visible = true; u.yawT = y0 + Math.PI; u.g.rotation.y = u.yawT; u.poser.set(POSE.peer, 0.01); setFace(u, 'calm', 'flat'); }],
      [1.45, () => u.poser.set(POSE.peer2, 0.25)],
      [1.8, () => { u.yawT = y0; u.poser.set(POSE.oneFinger, 0.2); setFace(u, 'calm', 'smile'); floater(u, 'Ah! There you are.', 'state st-down', 0.2); }],
      [2.25, () => { u.poser.set(POSE.monocle, 0.3); sfx.ui(); }],
      [2.7, () => { u.poser.set(POSE.bowLow, 0.3); floater(u, 'Places, everyone.', 'state st-launch', 0.2); }],
      [3.2, () => rest(u, 0.4)],
    ]);
  },
  capBow(D, F) {
    const u = F.u, x0 = F.x, confetti = n => () => { if (fxLevel() > 0) for (let i = 0; i < n; i++) fx.spawn(V3().set(x0 + (rnd() - 0.5) * 4, 3.2 + rnd() * 0.6, DUEL_Z + (rnd() - 0.5) * 2), { v: V3().set((rnd() - 0.5) * 0.4, -0.6, 0), col: STAGE_GOLD[i % 3], size: 0.05, life: 2.2, g: 0.4, drag: 0.4, shrink: false }); };
    u.poser.set(POSE.bowLow, 0.4); setFace(u, 'calm', 'smile');
    return showRun(D, F, 2.4, [[0.1, confetti(30)], [0.3, () => sfx.hit(false)], [0.5, () => sfx.hit(false)], [0.7, () => sfx.hit(false)], [0.8, confetti(20)],
      [1.4, () => { u.poser.set(POSE.monocle, 0.3); floater(u, 'Thank you, thank you.', 'state st-launch', 0.2); }]]);
  },
  // victory 2: he conjures an armchair, sits, crosses his legs and talks the fight over
  capChair(D, F) {
    const u = F.u, s = F.dir, x0 = u.g.position.x, yaw = u.g.rotation.y;
    u.poser.set(POSE.oneFinger, 0.25); setFace(u, 'calm', 'smile');
    return showRun(D, F, 2.8, [
      [0.05, () => { sfx.magic(); if (fxLevel() > 0) { const c = V3().set(x0 - s * 0.1, 0.6, DUEL_Z); fx.ring(c, 0xffd870, 1.0, 0.35); fx.burst(c, STAGE_GOLD, 16, 1.2, 0.05, 0.4, 0); } }],
      [0.15, () => showProp(D, F, 'chair', { x: x0 - s * 0.1, y: 0, z: 0, yawA: yaw, scale: 0.01 }, p => { p.scale = Math.max(0.01, easeOut(Math.min(1, p.t / 0.3))); })],
      [0.6, () => u.poser.set(POSE.sitCross, 0.3)],
      [1.1, () => { u.poser.set(POSE.sitTalk, 0.25); floater(u, 'Now. About that second act…', 'state st-launch', 0.2); }],
      [1.8, () => { u.poser.set(POSE.sitCross, 0.3); floater(u, 'The timing! The drama!', 'state st-launch', 0.2); }],
    ]);
  },
  capShrug(D, F) {
    const u = F.u, s = F.dir, x0 = u.g.position.x;
    u.poser.set(POSE.shrug, 0.3); setFace(u, 'calm', 'smile');
    return showRun(D, F, 2.4, [[0.4, () => floater(u, 'Was that the whole act?', 'state st-launch', 0.2)],
      [1.1, () => { u.yawT = s > 0 ? -Math.PI / 2 : Math.PI / 2; u.poser.set(POSE.stroll, 0.25); tween(1.2, k => { u.g.position.x = x0 - s * 1.5 * k; }); }],
      [1.4, () => { u.poser.set(POSE.strollB, 0.28); sfx.step(); }], [1.7, () => { u.poser.set(POSE.stroll, 0.28); sfx.step(); }], [2.0, () => { u.poser.set(POSE.strollB, 0.28); sfx.step(); }]]);
  },
  // his understudy steps out beside him and they argue over who did it
  capDouble(D, F) {
    const u = F.u, s = F.dir;
    u.poser.set(POSE.oneFinger, 0.3);
    return showRun(D, F, 2.6, [
      [0.1, () => { echoShow(F, { pose: 'shrug' }, { x: u.g.position.x + s * 1.0, t: 2.4, col: 'lilac' }); u.echoRig.g.rotation.y = u.g.rotation.y + Math.PI; sfx.magic(); }],
      [0.5, () => floater(u, 'I had them first.', 'state st-launch', 0.2)],
      [1.2, () => { const E = u.echoRig; if (E) { E.P.set(POSE.oneFinger, 0.2); } u.poser.set(POSE.shrug, 0.3); }],
      [1.5, () => floater(u, '…Fine. We both did.', 'state st-down', 0.35)],
      [2.0, () => u.poser.set(POSE.laugh, 0.3)],
    ]);
  },
});
// Halcyon (spec section 35): a jade afterimage crosses the empty stage, he drops from above into a crouch on a ring of
// light, stands slowly and his lenses light. Victories: hands together and a bow; meditation while a small kingfisher
// of light circles him and comes apart; gone, afterimages left where he was, standing calmly on the other side. Won in
// Jade Wings (or by its finisher): the wings stay open, the kingfisher behind him, and he lets the light go
const lensGlow = u => { const h = worldOf(u, 'head'); h.y += 0.08; if (fxLevel() > 0) fx.burst(h, [0x3cffa0, 0xe0fff0], 10, 0.6, 0.04, 0.35, 0); };
// a small kingfisher of light flying a circle round (x0, y0): an amber head and a jade body and tail, then it comes apart
function kfCircle(u, x0, y0, r, dur, sp = 3) {
  return tween(dur, k => {
    if (fxLevel() === 0) return;
    const a = k * dur * sp, fade = k > 0.75 ? (1 - k) / 0.25 : 1;
    for (let i = 0; i < 4; i++) { const b = a - i * 0.12; fx.spawn(V3().set(x0 + Math.cos(b) * r, y0 + Math.sin(b * 2) * 0.15, DUEL_Z + Math.sin(b) * r * 0.7), { col: i === 0 ? 0xff9a3a : i === 1 ? 0xe0fff0 : 0x3cffa0, size: (i === 0 ? 0.09 : 0.07) * (0.4 + 0.6 * fade), life: 0.25, g: 0 }); }
    if (k > 0.75 && rnd() < 0.5) fx.spawn(V3().set(x0 + Math.cos(a) * r, y0, DUEL_Z + Math.sin(a) * r * 0.7), { v: V3().set(0, 0.6, 0), col: 0x3cffa0, size: 0.05, life: 0.8, g: -0.3, drag: 1 });
  });
}
Object.assign(SHOW, {
  halIntro(D, F) {
    const u = F.u, x0 = u.g.position.x, s = F.dir;
    u.body.visible = false; partsShow(u.rig, u.d.hideParts, false);
    return showRun(D, F, 2.7, [
      [0, () => { if (fxLevel() > 0) for (let i = 0; i < 30; i++) fx.spawn(V3().set(x0 - s * 5 + s * i * 0.33, 1.1 + (rnd() - 0.5) * 0.3, DUEL_Z - 0.3), { v: V3().set(s * 4, 0, 0), col: i % 5 ? 0x3cffa0 : 0xe0fff0, size: 0.09, life: 0.3 + i * 0.01, g: 0, drag: 3 }); sfx.whoosh(); }],
      [0.25, () => { echoShow(F, { pose: 'streakDash' }, { x: x0 + s * 1.5, pose: 'streakDash', t: 0.4, col: 'jade' }); }],
      [0.7, () => { u.body.visible = true; u.poser.set(POSE.vaultTuck, 0.01); tween(0.4, k => { u.g.position.y = 4.2 * (1 - k * k); }); }],
      [1.1, () => { u.g.position.y = 0; u.poser.set(POSE.kneel, 0.05); sfx.step(); if (fxLevel() > 0) { const at = V3().set(x0, 0.05, DUEL_Z); fx.ring(at, 0x3cffa0, 1.6, 0.4); fx.burst(at, [0x3cffa0, 0xc8ffe4], 18, 2.2, 0.05, 0.4, 0); fx.dust(at, 10); } }],
      [1.45, () => { u.poser.set(u.stance, 0.35); lensGlow(u); sfx.ui(); }],
      [1.85, () => u.poser.set(POSE.palmsBow, 0.3)],                       // a brief bow toward them (spec section 35)
      [2.3, () => u.poser.set(u.stance, 0.35)],
    ]);
  },
  halBow(D, F) {
    const u = F.u;
    u.poser.set(POSE.palmsTogether, 0.35);
    return showRun(D, F, 2.4, [[0.7, () => u.poser.set(POSE.palmsBow, 0.4)], [1.2, () => floater(u, 'Thank you for the lesson.', 'state st-launch', 0.2)], [1.9, () => u.poser.set(POSE.palmsTogether, 0.4)]]);
  },
  halMeditate(D, F) {
    const u = F.u, x0 = u.g.position.x;
    u.poser.set(POSE.meditate, 0.6);
    kfCircle(u, x0, 1.0, 1.0, 2.2);
    return showRun(D, F, 2.6, [[1.6, () => floater(u, 'Stillness first.', 'state st-down', 0.2)]]);
  },
  halAfterimage(D, F) {
    const u = F.u, s = F.dir, x0 = u.g.position.x, x1 = clamp(x0 - s * 3, -STAGE_X + 0.5, STAGE_X - 0.5);
    return showRun(D, F, 2.4, [
      [0.2, () => { echoShow(F, { pose: u.d.stance }, { x: x0, pose: u.d.stance, t: 1.4, col: 'jade' }); u.body.visible = false; sfx.whoosh();
        if (fxLevel() > 0) for (const k of [0.33, 0.66]) { const x = lerp(x0, x1, k); for (let i = 0; i < 16; i++) fx.spawn(V3().set(x + (rnd() - 0.5) * 0.3, 0.2 + i * 0.11, DUEL_Z), { col: i % 4 ? 0x3cffa0 : 0xe0fff0, size: 0.08, life: 1.1, g: -0.2, drag: 1 }); } }],
      [0.75, () => { u.g.position.x = x1; u.body.visible = true; u.poser.set(u.stance, 0.01); lensGlow(u); }],
      [1.3, () => floater(u, 'Already here.', 'state st-launch', 0.2)],
    ]);
  },
  halWings(D, F) {
    const u = F.u, x0 = u.g.position.x, s = F.dir;
    partsShow(u.rig, ['wings', 'talonL', 'talonR'], true); u.poser.set(POSE.jadeRise, 0.3);
    kfCircle(u, x0 - s * 0.4, 1.9, 0.6, 1.4, 4);
    return showRun(D, F, 2.6, [
      [0.2, () => { if (fxLevel() > 0) fx.rise(worldOf(u), [0x3cffa0, 0xc8ffe4, 0xff9a3a], 20, 2.4, 0.5); }],
      [1.5, () => { u.poser.set(POSE.palmsTogether, 0.3); partsShow(u.rig, ['wings', 'talonL', 'talonR'], false); if (fxLevel() > 0) fx.burst(chest(u), [0x3cffa0, 0xc8ffe4, 0xff9a3a], 30, 2.6, 0.06, 0.6, 0); sfx.magic(); }],
      [2.0, () => floater(u, 'Let it go.', 'state st-down', 0.2)],
    ]);
  },
});
// Crucible (spec IRON_DOMINION section 37): heavy steps before he's in view, then he walks in; he lifts the gauntlet
// and looks it over, closes it (an orange pulse runs up it), looks across at them, says it, and sets. His victories: a
// slow walk up to the fallen rival, the fist raised, a word on adversity, and he turns away; arms folded, looking down
// at them; the gauntlet raised, blue energy round it, clenched, gone. Won by Heaven's Anvil (finShow): he rises out of
// the crater through the dust
function forgePulse(u, cols, n = 10) {
  if (fxLevel() === 0) return;
  const h = palmOf(u, 'R'), c = chest(u); if (!h) return;
  for (let i = 0; i < n; i++) { const p = c.clone().lerp(h, i / (n - 1)); setTimeout(() => fx.spawn(p, { v: V3().set(0, 0.6, 0), col: cols[i % cols.length], size: 0.1, life: 0.3, g: 0, drag: 2 }), i * 28); }
}
Object.assign(SHOW, {
  crucibleIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, xs = clamp(x0 - s * 3.2, -STAGE_X, STAGE_X);
    u.g.position.x = xs; u.body.visible = false; setFace(u, 'stern', 'flat');
    const thud = () => { sfx.step(); sfx.thud(); shake(0.06); };
    const step = i => () => { u.poser.set(i & 1 ? POSE.treadR : POSE.treadL, 0.3); thud(); if (fxLevel() > 0) fx.dust(V3().set(u.g.position.x, 0, DUEL_Z), 7, 0x7a6a58); };
    return showRun(D, F, 3.2, [
      [0, thud], [0.3, thud],                                                    // the stage empty; the footsteps first
      [0.55, () => { u.body.visible = true; step(0)(); tween(1.25, k => { u.g.position.x = lerp(xs, x0, k); }); }],
      [0.87, step(1)], [1.18, step(2)], [1.5, step(3)],
      [1.8, () => { u.g.position.x = x0; u.poser.set(POSE.overclock, 0.35); }],    // the gauntlet up, looked over
      [2.2, () => { u.poser.set(POSE.introClench, 0.12); sfx.grip(); sfx.steam(); forgePulse(u, [0xff9a3a, 0xffd08a, 0xffffff]); }],
      [2.5, () => { rest(u, 0.3); floater(u, 'Strength is forged. Show me yours.', 'state st-down', 0.2); }],
    ]);
  },
  // he walks up to them with the fist raised; a word on adversity; he turns his back
  crucibleAdversity(D, F) {
    const u = F.u, s = F.dir, O = D.f[F.side === 'A' ? 'B' : 'A'], x0 = u.g.position.x;
    const x1 = clamp(O.x - s * 1.7, -STAGE_X, STAGE_X), go = Math.abs(x1 - x0) > 0.3 && Math.sign(x1 - x0) === s;
    const step = i => () => { u.poser.set(i & 1 ? POSE.treadR : POSE.treadL, 0.32); sfx.step(); };
    return showRun(D, F, 3.0, go ? [
      [0, () => { step(0)(); tween(0.9, k => { u.g.position.x = lerp(x0, x1, k); }); }], [0.45, step(1)],
      [0.95, () => u.poser.set(POSE.willRaise, 0.35)],
      [1.3, () => floater(u, 'Every fire leaves the iron harder.', 'state st-down', 0.2)],
      [2.3, () => { u.yawT = Math.PI - s * 0.4; u.poser.set(POSE.treadL, 0.4); }],
    ] : [
      [0, () => u.poser.set(POSE.willRaise, 0.4)],
      [0.5, () => floater(u, 'Every fire leaves the iron harder.', 'state st-down', 0.2)],
      [1.8, () => { u.yawT = Math.PI - s * 0.4; u.poser.set(POSE.treadL, 0.4); }],
    ]);
  },
  // arms folded, looking down at them
  crucibleFolded(D, F) {
    const u = F.u;
    u.poser.set(POSE.crossArms, 0.4); setFace(u, 'stern', 'flat');
    return showRun(D, F, 2.4, [[0.2, () => { if (fxLevel() > 0) fx.dust(V3().set(F.x, 0, DUEL_Z), 10, 0x7a6a58); }], [0.9, () => floater(u, 'Stay down. Get stronger.', 'state st-down', 0.2)]]);
  },
  // the gauntlet raised, the blue round it, clenched; it goes; back to his stance
  crucibleCharge(D, F) {
    const u = F.u, glow = () => { const h = palmOf(u, 'R'); if (h && fxLevel() > 0) { fx.ring(h, 0x58c8ff, 0.9, 0.3); fx.rise(h, [0x58c8ff, 0xe0f6ff], 8, 0.9, 0.1); } };
    u.poser.set(POSE.willRaise, 0.4);
    return showRun(D, F, 2.6, [
      [0.35, () => { glow(); sfx.magic(); }], [0.65, glow], [0.95, glow],
      [1.2, () => { u.poser.set(POSE.introClench, 0.12); sfx.grip(); forgePulse(u, [0x58c8ff, 0xe0f6ff, 0xffffff]); }],
      [1.6, () => { const h = palmOf(u, 'R'); if (h && fxLevel() > 0) fx.burst(h, [0x58c8ff, 0xffffff], 12, 1.4, 0.04, 0.3, 0); sfx.steam(); }],
      [1.9, () => { rest(u, 0.4); floater(u, 'The hammer doesn’t ask the iron.', 'state st-down', 0.2); }],
    ]);
  },
  // won by Heaven's Anvil: he comes up out of the crater, the dust and smoke round him; the last word
  crucibleCrater(D, F) {
    const u = F.u, x0 = F.x, at = V3().set(x0, 0.03, DUEL_Z);
    u.poser.set(POSE.earthPunch, 0.01);
    const smoke = n => () => { if (fxLevel() > 0) { fx.rise(V3().set(x0, 0, DUEL_Z), [0x4a4038, 0x6a5a48, 0x2a2420], n, 1.4, 0.9); fx.dust(at, n, 0x7a6a58); } };
    return showRun(D, F, 3.0, [
      [0, () => { fx.ring(at, 0x2a2420, 3.0, 1.4); fx.ring(at, 0xff9a3a, 2.2, 0.6); smoke(20)(); }],
      [0.5, smoke(14)], [1.0, () => { u.poser.set(u.stance, 1.1); smoke(10)(); }], [1.5, smoke(6)],
      [2.0, () => { floater(u, 'Everything falls to the anvil.', 'state st-down', 0.2); sfx.thud(); }],
    ]);
  },
});
// Exodus (spec VIOLET_SOVEREIGN section 44). The intro: violet motes drift over the stage; he walks in, the staff upright;
// stops, looks; a hand raised, a small violet sphere over the palm, the fingers close and it's gone; a calm word.
// Victories: the staff lowered and a look at them; his people drawn in violet over his palm, then the hand closed; the
// Colossus for a moment, fists up in a dark cloud, then back. Won in Requiem: still the Colossus, the motes circling, the
// tether fading, the arms lowered, the field gone. Defeated in the Colossus: the arms come apart and he is the Cantor again
const exMote = (x, n) => { if (fxLevel() > 0) for (let i = 0; i < n; i++) fx.spawn(V3().set(x + (rnd() - 0.5) * 6, 0.3 + rnd() * 2.6, DUEL_Z + (rnd() - 0.5) * 2), { v: V3().set((rnd() - 0.5) * 0.3, 0.25, 0), col: rnd() < 0.7 ? EXO_COL : EXO_PALE, size: 0.05, life: 1.6, g: 0, drag: 0.2 }); };
function exPalm(u, f) { const h = palmOf(u, 'R') || chest(u); return f(h.clone().add(V3().set(0, 0.3, 0))); }
function exFlesh(D, F, on) {
  const u = F.u; if (!u.forms) return;
  if (fxLevel() > 0) { fx.burst(chest(u), on ? [EXO_COL, EXO_DARK, 0x000000] : [EXO_COL, EXO_PALE], on ? 40 : 22, on ? 4 : 2.4, 0.08, 0.6, 0); fx.ring(worldOf(u), EXO_COL, on ? 2.4 : 1.4, 0.4); }
  altRig(u, on ? 1 : 0); u.poser.set(u.stance, 0.15); if (on) { sfx.boom(); sfx.art(); shake(0.15); } else { sfx.whoosh(); sfx.magic(); }
}
function exDefeat(D, F) {
  const u = F.u; if (!u.forms) return;
  if (u.reqVis) { u.reqVis.g.visible = false; u.reqVis.teth.visible = false; }
  if (u.formI) {
    // (the giant arms flicker and come apart, then the Cantor's body)
    const bc = u.d.analysis ? [PS.ink, PS.deep, PS.vio] : [EXO_COL, 0x000000, EXO_PALE];   // (Palimpsest's water, not his void)
    if (fxLevel() > 0) for (let i = 0; i < 3; i++) later(0.12 * i, () => fx.burst(chest(u), bc, 14, 2.4, 0.07, 0.4, 0));
    later(0.4, () => { altRig(u, 0); sfx.whoosh(); });                         // (the Cantor's body takes up the pose it fell in)
  }
  if (u.alive) later(0.5, () => u.poser.set(POSE.kneel, 0.4));                  // (a loss on time: one knee, the staff down)
}
Object.assign(SHOW, {
  exodusIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, xs = clamp(x0 - s * 2.6, -STAGE_X, STAGE_X);
    u.g.position.x = xs;
    const step = i => () => { u.poser.set(i & 1 ? POSE.treadR : POSE.treadL, 0.36); sfx.step(); };
    return showRun(D, F, 3.6, [
      [0, () => exMote(x0, 30)], [0.25, () => exMote(x0, 20)],
      [0.4, () => { step(0)(); tween(1.4, k => { u.g.position.x = lerp(xs, x0, k); }); }], [0.75, step(1)], [1.1, step(2)], [1.45, step(3)],
      [1.8, () => { u.g.position.x = x0; u.poser.set(u.stance, 0.35); }],
      [2.1, () => { u.poser.set(POSE.introClench, 0.3); }],
      [2.4, () => { sfx.magic(); exPalm(u, p => { if (fxLevel() > 0) { fx.burst(p, [EXO_COL, EXO_PALE], 10, 0.4, 0.06, 0.6, 0); fx.ring(p, EXO_COL, 0.4, 0.4); } }); }],
      [2.8, () => { sfx.grip(); exPalm(u, p => { if (fxLevel() > 0) fx.burst(p, [EXO_PALE, 0xffffff], 8, 1.2, 0.04, 0.25, 0); }); }],
      [3.0, () => { rest(u, 0.35); floater(u, 'Let us begin with a conversation.', 'state st-down', 0.2); }],
    ]);
  },
  exodusSolemn(D, F) {
    const u = F.u;
    u.poser.set(POSE.still, 0.5);
    return showRun(D, F, 2.6, [[0.3, () => exMote(F.x, 12)], [0.9, () => floater(u, 'You were told to wait as well.', 'state st-down', 0.2)]]);
  },
  exodusPeople(D, F) {
    const u = F.u;
    u.poser.set(POSE.introClench, 0.4);
    // (small figures of light over the palm: a head and a body each, held still a moment)
    const people = () => exPalm(u, p => {
      if (fxLevel() === 0) return;
      for (let i = -2; i <= 2; i++) {
        const x = p.x + i * 0.12, y = p.y + Math.abs(i) * -0.03;
        fx.spawn(V3().set(x, y + 0.2, p.z), { v: V3(), col: EXO_PALE, size: 0.05, life: 1.2, g: 0, shrink: false });
        for (let j = 0; j < 3; j++) fx.spawn(V3().set(x, y + j * 0.05, p.z), { v: V3(), col: EXO_COL, size: 0.05, life: 1.2, g: 0, shrink: false });
      }
    });
    return showRun(D, F, 3.0, [
      [0.4, () => { people(); sfx.magic(); }], [1.4, people],
      [1.9, () => floater(u, 'This is who I stand for.', 'state st-down', 0.2)],
      [2.5, () => { sfx.grip(); u.poser.set(POSE.still, 0.3); }],
    ]);
  },
  exodusRise(D, F) {
    const u = F.u;
    return showRun(D, F, 3.2, [
      [0.1, () => exFlesh(D, F, true)],
      [0.5, () => { u.poser.set(POSE.hammerUp, 0.35); if (fxLevel() > 0) fx.rise(worldOf(u), [EXO_DARK, EXO_COL, 0x000000], 40, 3.6, 1.0); }],
      [1.1, () => { floater(u, 'The patience is over.', 'state st-down', 0.2); sfx.art(); }],
      [2.4, () => exFlesh(D, F, false)],
    ]);
  },
  exodusRequiem(D, F) {
    const u = F.u, V = u.reqVis;
    const circle = () => { if (fxLevel() > 0) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; fx.spawn(V3().set(F.x + Math.cos(a) * 1.6, 0.3 + (i % 4) * 0.5, DUEL_Z + Math.sin(a) * 0.8), { v: V3().set(-Math.sin(a) * 1.2, 0.2, Math.cos(a) * 0.6), col: i & 1 ? EXO_COL : 0x000000, size: 0.06, life: 0.9, g: 0 }); } };
    if (V) { V.g.visible = true; V.g.position.set(F.x, 0, DUEL_Z); }
    return showRun(D, F, 3.2, [
      [0, circle], [0.5, circle], [0.6, () => { if (V) V.teth.visible = false; }],
      [1.0, () => { u.poser.set(POSE.still, 0.6); circle(); }],
      [1.6, () => floater(u, 'It is finished. Go in peace.', 'state st-down', 0.2)],
      [2.4, () => { if (V) V.g.visible = false; if (fxLevel() > 0) fx.ring(V3().set(F.x, 0.05, DUEL_Z), EXO_COL, 3.6, 0.6); sfx.whoosh(); }],
    ]);
  },
});
async function playIntros(D) {
  await Promise.all(['A', 'B'].map(sd => { const F = D.f[sd], n = F.u.d.intro; return n && SHOW[n] ? SHOW[n](D, F) : null; }));
}
// Ruckus (spec NEON_HAVOC section 39; docs/characters/ruckus.md). The intro: an empty stage; a tin toad hops on and looks
// round; a second one; a cloud of colour bursts behind them and she comes out of it laughing, scoops one up and holds it
// by her face, looks at them, grins, stance. Victories: she dances and her toads try to copy her; she pulls out a toad,
// praises it, then argues with it; she sits on the floor beside a big grinning piñata construct and chats to it. In
// Sugar Rush: she zips about leaving pink afterimages, stops dead, looks at the camera and laughs in a spray of paint.
// By her ultimate: still sitting in the confetti, a toad hops up beside her and pops a tiny puff; she jumps, then laughs.
// Defeated: a toad hops over and sits beside her
const rkPuff = (at, n = 14, r = 1.6) => { if (fxLevel() > 0) { fx.burst(at, RK_PARTY, n, r, 0.06, 0.5, 0); rkConfetti(at, n >> 1, 3); } };
function rkToadProp(D, F, x, o = {}) {
  return showProp(D, F, 'toad', { x, y: o.y ?? 0, dir: o.dir ?? -F.dir, scale: o.scale ?? 1, open: 0.2 }, o.path || (p => {}), o.at, o.gx, o.gy);
}
function rkDefeat(D, F) {
  if (!F.u.d.excite) return;
  const x = clamp(F.x + F.dir * 0.7, -STAGE_X, STAGE_X);
  later(0.6, () => { if (!battle || battle.duel !== D) return; const p = propAdd(D, 'toad', { x: x + F.dir * 1.5, y: 0, dir: -F.dir, life: 3.5, tag: 'rkLoss', open: 0.2,
    upd: (q, dt) => { const k = Math.min(1, q.t / 0.9); q.x = lerp(x + F.dir * 1.5, x, k); q.y = k < 1 ? Math.abs(Math.sin(q.t * 10)) * 0.12 : 0; q.run = k < 1 ? 2 : 0; q.open = k < 1 ? 0.2 : 0.05 + 0.05 * Math.sin(q.t * 3); } });
    const tick = () => { if (p.v && battle && battle.duel === D) { propStep(D, 1 / 60, 'rkLoss'); later(1 / 60, tick); } }; tick(); });
}
Object.assign(SHOW, {
  ruckusIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    u.body.visible = false;
    const hop = (x1, x2, t0, t1) => p => { const k = clamp((p.t - t0) / (t1 - t0), 0, 1); p.x = lerp(x1, x2, k); p.y = k > 0 && k < 1 ? Math.abs(Math.sin(p.t * 9)) * 0.15 : 0; p.run = k > 0 && k < 1 ? 2.5 : 0; p.open = 0.15 + (p.t > t1 && p.t < t1 + 0.5 ? 0.5 : 0); };
    const a = x0 + s * 0.9, b = x0 - s * 0.6;
    return showRun(D, F, 4.2, [
      [0.0, () => rkToadProp(D, F, x0 + s * 3.2, { dir: -s, path: hop(x0 + s * 3.2, a, 0, 1.0) })],
      [0.9, () => sfx.ui()],
      [1.0, () => rkToadProp(D, F, x0 - s * 3, { dir: s, path: hop(x0 - s * 3, b, 0, 0.8) })],
      [1.9, () => { sfx.boom(); if (fxLevel() > 0) { const c = V3().set(x0, 1.0, DUEL_Z - 0.3); fx.burst(c, RK_PARTY, 60, 4, 0.14, 0.9, 0); for (const k of [1.6, 2.4]) fx.ring(c, 0xff4ad8, k, 0.5); rkConfetti(c, 24, 5); } shake(0.2); }],
      [2.05, () => { u.body.visible = true; u.poser.set(POSE.rkLaugh, 0.15); sfx.art(); floater(u, 'Ha! Did I miss the start?', 'state st-launch', 0.2); }],
      [2.8, () => { u.poser.set(POSE.rkPeek, 0.25); rkToadProp(D, F, x0 + s * 0.25, { y: 1.35, dir: s, scale: 0.7, path: p => { p.x = x0 + s * 0.25; p.y = 1.35; p.open = 0.3 + 0.2 * Math.sin(p.t * 6); } }); }],
      [3.4, () => { u.poser.set(POSE.rkShow, 0.25); floater(u, 'You look fun.', 'state st-launch', 0.2); }],
      [3.85, () => rest(u, 0.3)],
    ]);
  },
  ruckusDance(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, poses = [POSE.rkLaugh, POSE.rkWave, POSE.rkShow, POSE.rkHop, POSE.rkWave, POSE.rkLaugh];
    const copy = (i) => p => { const k = (p.t * 2.2 + i * 0.3) % 1; p.y = Math.abs(Math.sin(k * Math.PI)) * 0.3; p.pitch = Math.sin(p.t * 9 + i) * 0.2; p.roll = Math.sin(p.t * 7 + i) * 0.3; p.open = 0.4; };
    return showRun(D, F, 3.4, [
      [0, () => { for (let i = 0; i < 3; i++) rkToadProp(D, F, x0 + s * (0.9 + i * 0.55), { dir: -s, scale: 0.8, path: copy(i) }); }],
      ...poses.map((P, i) => [0.1 + i * 0.42, () => { u.poser.set(P, 0.18); rkPuff(chest(u), 6, 1); sfx.step(); }]),
      [2.7, () => { u.poser.set(POSE.rkLaugh, 0.2); floater(u, 'Everybody, again!', 'state st-launch', 0.2); }],
    ]);
  },
  ruckusToad(D, F) {
    // (spec: she walks up to the beaten rival first; at most 1.6 m, stopping 1.1 m short of them)
    const u = F.u, s = F.dir, O = D.f[foe(F.side)], xs = F.x;
    const x0 = !O ? xs : s > 0 ? Math.max(xs, Math.min(O.x - 1.1, xs + 1.6)) : Math.min(xs, Math.max(O.x + 1.1, xs - 1.6));
    const step = i => () => { u.poser.set(i & 1 ? POSE.treadR : POSE.treadL, 0.16); sfx.step(); };
    let t = null;
    return showRun(D, F, 4.1, [
      [0, () => { tween(0.6, k => { u.g.position.x = lerp(xs, x0, k); }).then(() => { F.x = x0; }); step(0)(); }],
      [0.2, step(1)], [0.4, step(2)],
      [0.6, () => { u.poser.set(POSE.rkPeek, 0.3); t = rkToadProp(D, F, x0 + s * 0.3, { y: 1.3, dir: -s, scale: 0.75, path: p => { p.x = x0 + s * 0.3; p.y = 1.3; p.open = p.t > 1.6 ? 0.2 + 0.6 * Math.abs(Math.sin(p.t * 12)) : 0.2; } }); }],
      [1.1, () => floater(u, 'Who did great? You did great.', 'state st-launch', 0.2)],
      [2.1, () => { u.poser.set(POSE.rkShow, 0.2); floater(u, '...What do you mean, you did all the work?', 'state st-reel', 0.2); }],
      [3.1, () => { u.poser.set(POSE.rkLaugh, 0.2); rkPuff(chest(u), 10); floater(u, 'Fine. We both did.', 'state st-launch', 0.2); }],
    ]);
  },
  ruckusFriend(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    return showRun(D, F, 3.8, [
      [0.1, () => { u.poser.set(POSE.rkSit, 0.4); sfx.step(); }],
      [0.5, () => { const x = x0 + s * 0.85; rkPuff(V3().set(x, 0.8, DUEL_Z), 20, 2.4); sfx.magic();
        showProp(D, F, 'proj:pinataBig', { x, y: 0.75, scale: 0.6, yawA: 0 }, p => { p.y = 0.75 + Math.sin(p.t * 3) * 0.05; p.roll = Math.sin(p.t * 2) * 0.1; p.scale = 0.6 + (p.t > 1.6 && p.t < 2.0 ? 0.12 : 0) + (p.t > 2.6 ? 0.08 * Math.sin(p.t * 14) : 0); }); }],
      [1.0, () => floater(u, 'So then I said...', 'state st-launch', 0.2)],
      [2.1, () => { floater(u, 'Right? RIGHT?', 'state st-launch', 0.2); sfx.ui(); }],
      [3.0, () => { u.poser.set(POSE.rkLaugh, 0.25); rkPuff(chest(u), 8); }],
    ]);
  },
  ruckusRush(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, xs = [x0 + s * 1.2, x0 - s * 1.0, x0 + s * 0.6, x0 - s * 0.4, x0];
    return showRun(D, F, 3.4, [
      ...xs.map((x, i) => [0.05 + i * 0.32, () => { echoShow(F, {}, { x: u.g.position.x, pose: i % 2 ? 'rkHop' : 'rkShow', t: 0.45, col: 'pink' }); u.g.position.x = clamp(x, -STAGE_X, STAGE_X); u.poser.set(i % 2 ? POSE.rkShow : POSE.rkHop, 0.1); sfx.whoosh(); rkPuff(chest(u), 6, 1.2); }]),
      [1.8, () => { u.poser.set(POSE.rkPeek, 0.15); cam.cineO = { w: 4.5, y0: 1.35, yk: 1, pitch: 0.05 }; cam.cine = u; }],
      [2.2, () => { u.poser.set(POSE.rkLaugh, 0.2); sfx.art(); floater(u, 'AGAIN! AGAIN!', 'state st-launch', 0.25);
        if (fxLevel() > 0) for (let i = 0; i < 6; i++) later(i * 0.08, () => { const at = chest(u).add(V3().set((rnd() - 0.5) * 3, (rnd() - 0.3) * 2, 0.6)); fx.burst(at, [RK_PARTY[i % 5], 0xffffff], 18, 2.4, 0.1, 0.6, 0); fx.ring(at, RK_PARTY[(i + 2) % 5], 0.9, 0.4); }); }],
      [3.2, () => { cam.cine = null; cam.cineO = null; u.g.position.x = x0; }],
    ]);
  },
  ruckusParty(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    u.poser.set(POSE.rkSit, 0.1);
    return showRun(D, F, 3.4, [
      [0.5, () => rkToadProp(D, F, x0 + s * 1.6, { dir: -s, scale: 0.8, path: p => { const k = Math.min(1, p.t / 0.6); p.x = lerp(x0 + s * 1.6, x0 + s * 0.6, k); p.y = k < 1 ? Math.abs(Math.sin(p.t * 10)) * 0.12 : 0; p.run = k < 1 ? 2 : 0; p.open = p.t > 1.0 && p.t < 1.3 ? 0.9 : 0.15; } })],
      [1.55, () => { rkPuff(V3().set(x0 + s * 0.6, 0.35, DUEL_Z + 0.3), 10, 0.8); sfx.ui(); }],
      [1.65, () => { u.poser.set(POSE.rkHop, 0.08); u.g.position.y = 0.4; later(0.25, () => { u.g.position.y = 0; }); floater(u, 'Eep!', 'state st-reel', 0.15); }],
      [2.2, () => { u.poser.set(POSE.rkLaugh, 0.2); sfx.art(); rkPuff(chest(u), 12); }],
    ]);
  },
});
// Exodus's drawn energy (MFX): each fills the move's hitbox (area moves), so what touches them is what is drawn
function exArcFx(F, m, up, n) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.1, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.4), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  for (let a = 0; a <= n; a++) {
    const t = (a / n - 0.5) * Math.PI * up;                                  // from below to above (or down), out in front
    for (const k of [0.35, 0.7, 1]) fx.spawn(V3().set(F.x + F.dir * Math.cos(t) * r * k, Math.max(0.05, cy + Math.sin(t) * hh * k), DUEL_Z), { v: V3().set(F.dir * 0.6, up * 1.2, 0), col: k === 1 ? EXO_COL : k > 0.5 ? EXO_PALE : 0xffffff, size: 0.11, life: 0.24, g: 0, drag: 3 });
  }
}
function exLineFx(F, m, w) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.8, y = F.y + ((m.yLo ?? 0.8) + (m.yHi ?? 1.7)) / 2, hh = ((m.yHi ?? 1.7) - (m.yLo ?? 0.8)) / 2;
  for (let i = 0; i <= 22; i++) {
    const k = 0.25 + 0.75 * i / 22;
    for (const dy of [-hh * 0.8, 0, hh * 0.8]) fx.spawn(V3().set(F.x + F.dir * r * k, y + dy * (dy ? 1 : 0), DUEL_Z), { v: V3().set(F.dir * 2, 0, 0), col: dy ? EXO_COL : EXO_PALE, size: (dy ? 0.07 : 0.12) * w, life: 0.22, g: 0, drag: 4 });
  }
  fx.ring(V3().set(F.x + F.dir * r, y, DUEL_Z), EXO_COL, 0.9 * w, 0.25);
}
function exColFx(F, m, w, fwd) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.0, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.6), x0 = F.x + F.dir * 0.25, x1 = F.x + F.dir * r;
  for (let i = 0; i < 40 * w; i++) {
    const x = lerp(x0, x1, rnd()), y = lerp(y0, y1, rnd());
    fx.spawn(V3().set(x, y, DUEL_Z + (rnd() - 0.5) * 0.5), { v: V3().set(fwd ? F.dir * 2 : 0, 3 + rnd() * 3, 0), col: rnd() < 0.5 ? EXO_COL : rnd() < 0.5 ? EXO_PALE : 0x000000, size: 0.1, life: 0.3, g: -2, drag: 1 });
  }
  fx.ring(V3().set((x0 + x1) / 2, 0.05, DUEL_Z), EXO_COL, Math.abs(x1 - x0) * 1.4, 0.35);
}
// Ruckus's drawn energy (MFX): a construct off the Mitt in pink, cyan and yellow, with confetti; each fills the move's
// hitbox (area moves), so what touches them is what is drawn
const RK_COLS = [0xff4ad8, 0x4af0ff, 0xffe04a, 0xffffff];
function rkConfetti(at, n, up = 3) {
  for (let i = 0; i < n; i++) fx.spawn(at, { v: V3().set((rnd() - 0.5) * 4, up * (0.5 + rnd()), (rnd() - 0.5) * 2), col: [0xff4ad8, 0x4af0ff, 0xffe04a, 0x8aff6a][i & 3], size: 0.055, life: 0.7, g: 8 });
}
function rkArcFx(F, m, up, n) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.1, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.4), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  for (let a = 0; a <= n; a++) {
    const t = (a / n - 0.5) * Math.PI * up;
    for (const k of [0.4, 0.75, 1]) fx.spawn(V3().set(F.x + F.dir * Math.cos(t) * r * k, Math.max(0.05, cy + Math.sin(t) * hh * k), DUEL_Z), { v: V3().set(F.dir * 0.6, up * 1.4, 0), col: RK_COLS[(a + (k * 4 | 0)) % 4], size: 0.11, life: 0.24, g: 0, drag: 3 });
  }
  rkConfetti(V3().set(F.x + F.dir * r * 0.7, y1, DUEL_Z), 6);
}
function rkLineFx(F, m, w) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.6, y = F.y + ((m.yLo ?? 0.8) + (m.yHi ?? 1.7)) / 2, hh = ((m.yHi ?? 1.7) - (m.yLo ?? 0.8)) / 2;
  for (let i = 0; i <= 22; i++) {
    const k = 0.25 + 0.75 * i / 22;
    for (const dy of [-hh * 0.8, 0, hh * 0.8]) fx.spawn(V3().set(F.x + F.dir * r * k, y + dy, DUEL_Z), { v: V3().set(F.dir * 2, 0, 0), col: dy ? RK_COLS[i % 2] : 0xffffff, size: (dy ? 0.07 : 0.12) * w, life: 0.22, g: 0, drag: 4 });
  }
  fx.ring(V3().set(F.x + F.dir * r, y, DUEL_Z), 0xff4ad8, 0.9 * w, 0.25); rkConfetti(V3().set(F.x + F.dir * r, y, DUEL_Z), 5);
}
// a construct slammed down: the hitbox's box from the floor up, filled with a falling burst
function rkSlamFx(F, m, w) {
  if (fxLevel() === 0) return;
  const r = m.reach || 1.0, y0 = Math.max(0.05, F.y + (m.yLo ?? 0)), y1 = F.y + (m.yHi ?? 2), x0 = F.x + F.dir * 0.25, x1 = F.x + F.dir * r;
  for (let i = 0; i < 30 * w; i++) fx.spawn(V3().set(lerp(x0, x1, rnd()), lerp(y0, y1, rnd()), DUEL_Z + (rnd() - 0.5) * 0.4), { v: V3().set(0, -3 - rnd() * 3, 0), col: RK_COLS[i % 4], size: 0.1, life: 0.25, g: 0, drag: 1 });
  const at = V3().set((x0 + x1) / 2, Math.max(0.05, y0), DUEL_Z);
  fx.ring(at, 0xff4ad8, Math.abs(x1 - x0) * 1.4 * w, 0.3); rkConfetti(at, 8, 4);
}
// a burst under her feet as she leaps (her leaps' takeoff hits)
function rkPopFx(F, m, w) {
  if (fxLevel() === 0) return;
  const at = V3().set(F.x, 0.3, DUEL_Z);
  fx.burst(at, RK_COLS, 18 * w, 3 * w, 0.07, 0.4); fx.ring(V3().set(F.x, 0.05, DUEL_Z), 0xff4ad8, (m.reach || 0.9) * 2 * w, 0.3); rkConfetti(at, 10, 5);
}
Object.assign(MFX, {
  rkArc(D, F, O, m) { rkArcFx(F, m, 1, 18); sfx.whoosh(); },
  rkArcBig(D, F, O, m) { rkArcFx(F, m, 1, 26); sfx.whoosh(); sfx.magic(); },
  rkLine(D, F, O, m) { rkLineFx(F, m, 1); sfx.magic(); },
  rkLineBig(D, F, O, m) { rkLineFx(F, m, 1.6); sfx.magic(); sfx.whoosh(); },
  rkSlam(D, F, O, m) { rkSlamFx(F, m, 1); sfx.whoosh(); },
  rkSlamBig(D, F, O, m) { rkSlamFx(F, m, 1.5); sfx.boom(); shake(0.12); },
  rkPop(D, F, O, m) { rkPopFx(F, m, 1); sfx.boom(); },
  rkPopBig(D, F, O, m) { rkPopFx(F, m, 1.5); sfx.boom(); shake(0.12); },
  rkPink(D, F, O, m) { if (fxLevel() > 0) { fx.burst(chest(F.u), [0xff4ad8, 0xffffff], 30, 4, 0.1, 0.5, 0); for (const c of [0xff4ad8, 0xffffff]) fx.ring(chest(F.u), c, 2.2, 0.35); } sfx.art(); shake(0.2); },
  rkRush(D, F, O, m) { if (fxLevel() > 0) { fx.burst(chest(F.u), RK_COLS, 34, 4, 0.08, 0.6, 0); rkConfetti(chest(F.u), 18, 6); } sfx.art(); },
});
// a Smite's wave: on from the fist to the end of its reach
function exSmiteFx(F, m, w) {
  if (fxLevel() === 0) return;
  const h = strikeHand(F, m), end = F.x + F.dir * (m.reach || 2), y = clamp(h.y, F.y + (m.yLo ?? 0.5), F.y + (m.yHi ?? 2.1));
  const n = 12, x0 = h.x;
  for (let i = 0; i <= n; i++) { const x = lerp(x0, end, i / n), s = (1 - i / n * 0.5) * w; fx.spawn(V3().set(x, y + (rnd() - 0.5) * 0.3 * w, DUEL_Z), { v: V3().set(F.dir * 3, 0, 0), col: i & 1 ? EXO_COL : EXO_PALE, size: 0.16 * s, life: 0.22, g: 0, drag: 4 }); }
  fx.ring(V3().set(end, y, DUEL_Z), EXO_COL, 1.1 * w, 0.25); fx.burst(h, [EXO_COL, EXO_PALE, 0x000000], 10, 2 * w, 0.06, 0.3, 0);
}
const PFX = {
  // Exodus's scenes: Suffering Grasp (the hand on them, lifted in violet light, driven down), Colossus Unbound, End of All
  // Suffering (a vast geometric field that collapses to a point)
  exGrip(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); fx.burst(h, [EXO_COL, EXO_PALE, 0xffffff], 14, 1.6, 0.05, 0.3, 0); sfx.grip(); },
  exLift(D, F, O) { fx.rise(V3().set(O.x, 0, DUEL_Z), [EXO_COL, EXO_PALE, 0x000000], 22, 3.4, 0.5); fx.ring(chest(O.u), EXO_COL, 1.6, 0.4); sfx.magic(); },
  exDrive(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, EXO_COL, 3.2, 0.45); fx.ring(x, EXO_PALE, 1.6, 0.3); fx.burst(x, [EXO_COL, EXO_PALE, 0x3a2a4a, 0x000000], 40, 5.5, 0.1, 0.6, 8); fx.dust(x, 28, 0x3a2a4a); sfx.boom(); sfx.thud(); shake(0.55); },
  exUnCharge(D, F, O) { const c = chest(F.u); c.x += F.dir * 0.6; fx.ring(c, EXO_COL, 1.4, 0.4); if (fxLevel() > 0) for (let i = 0; i < 18; i++) fx.spawn(c.clone().add(V3().set((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2, 0)), { v: V3().set((rnd() - 0.5) * 2, (rnd() - 0.5) * 2, 0), col: rnd() < 0.5 ? EXO_COL : 0x000000, size: 0.07, life: 0.25, g: 0, drag: 3 }); sfx.art(); },
  exUnHit(D, F, O) { const c = chest(O.u); fx.burst(c, [EXO_COL, EXO_PALE, 0x000000, 0xffffff], 26, 4, 0.08, 0.4, 0); fx.ring(c, EXO_COL, 1.8, 0.3); sfx.thud(); shake(0.3); hitstop = Math.max(hitstop, 0.06); },
  exUnHold(D, F, O) { const c = chest(O.u); for (const r of [1.2, 1.8, 2.4]) fx.ring(c, EXO_COL, r, 0.5); sfx.magic(); },
  exUnCrash(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, EXO_COL, 4.4, 0.6); fx.ring(x, 0xffffff, 2.2, 0.35); fx.burst(x, [EXO_COL, EXO_PALE, 0x000000, 0xffffff], 70, 7, 0.12, 0.9, 9); fx.rise(x, [EXO_COL, EXO_DARK], 34, 5, 1.2); fx.dust(x, 34, 0x3a2a4a); sfx.boom(); sfx.thud(); shake(0.85); },
  exSufCatch(D, F, O) { document.body.classList.add('housedim'); const c = chest(O.u); fx.ring(c, EXO_PALE, 2.6, 0.5); fx.burst(c, [EXO_COL, EXO_PALE], 30, 3, 0.07, 0.5, 0); sfx.art(); },
  exSufField(D, F, O) {
    const c = chest(O.u);
    if (fxLevel() > 0) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; for (let k = 0; k < 10; k++) { const t = k / 10; fx.spawn(V3().set(c.x + Math.cos(a) * 2.4 * t, c.y + Math.sin(a) * 2.4 * t, DUEL_Z), { col: k & 1 ? EXO_COL : EXO_PALE, size: 0.12, life: 0.9, g: 0 }); } }
    for (const r of [1.6, 3.0, 4.4]) fx.ring(c, EXO_COL, r, 0.9); sfx.magic();
  },
  exSufPulse(D, F, O) { const c = chest(O.u); fx.burst(c, [EXO_COL, 0x000000, EXO_PALE], 30, 3.6, 0.08, 0.4, 0); fx.ring(c, EXO_COL, 2, 0.3); sfx.thud(); shake(0.25); },
  exSufCollapse(D, F, O) { const c = chest(O.u); if (fxLevel() > 0) for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = 3 + rnd() * 2; fx.spawn(V3().set(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, DUEL_Z), { v: V3().set(-Math.cos(a) * r * 3, -Math.sin(a) * r * 3, 0), col: rnd() < 0.5 ? EXO_COL : 0xffffff, size: 0.1, life: 0.32, g: 0 }); } sfx.art(); },
  exSufBlast(D, F, O) { document.body.classList.remove('housedim'); const c = chest(O.u); fx.burst(c, [EXO_COL, 0xffffff, EXO_PALE], 90, 8, 0.14, 1.0, 0); fx.ring(c, 0xffffff, 5, 0.5); fx.ring(c, EXO_COL, 3, 0.45); flashBody('wbflash', 0.12); sfx.boom(); sfx.wall(); shake(0.9); },
  // Crucible's scenes (orange forge light; blue-white for the Tempered energy)
  crushGrip(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); fx.burst(h, [0xff9a3a, 0xffd08a, 0xffffff], 12, 1.6, 0.05, 0.3, 0); sfx.clank(); },
  crushLift(D, F, O) { fx.rise(V3().set(F.x, 0, DUEL_Z), [0xff9a3a, 0xffd08a], 14, 3, 0.4); fx.dust(V3().set(F.x, 0, DUEL_Z), 12); sfx.steam(); },
  crushSlam(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, 0xff9a3a, 3, 0.45); fx.ring(x, 0xffd08a, 1.6, 0.3); fx.burst(x, [0xff9a3a, 0xffd08a, 0x7a6a58], 34, 5, 0.1, 0.6, 8); fx.dust(x, 26, 0x7a6a58); sfx.boom(); sfx.thud(); shake(0.5); },
  domImpact(D, F, O) { const c = chest(O.u); fx.burst(c, [0xff9a3a, 0x58c8ff, 0xffffff], 30, 4, 0.08, 0.5, 0); fx.ring(c, 0xff9a3a, 1.8, 0.3); sfx.boom(); shake(0.3); hitstop = Math.max(hitstop, 0.12); },
  domCharge(D, F, O) {
    const h = palmOf(F.u, 'R') || chest(F.u); fx.ring(h, 0x58c8ff, 1.6, 0.4); fx.rise(V3().set(F.x, 0, DUEL_Z), [0x58c8ff, 0xff9a3a, 0xe0f6ff], 26, 3.5, 0.6);
    if (fxLevel() > 0) for (let i = 0; i < 16; i++) fx.spawn(h.clone().add(V3().set((rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8, 0)), { v: V3().set((rnd() - 0.5) * 3, (rnd() - 0.5) * 3, 0), col: rnd() < 0.5 ? 0x58c8ff : 0xffffff, size: 0.05, life: 0.18, g: 0, drag: 3 });
    sfx.magic(); sfx.art();
  },
  domBlast(D, F, O) { const c = chest(O.u); fx.burst(c, [0xff9a3a, 0x58c8ff, 0xffd08a, 0xffffff], 60, 7, 0.12, 0.8, 0); fx.ring(c, 0x58c8ff, 3.4, 0.45); fx.ring(c, 0xff9a3a, 2.2, 0.35); sfx.boom(); sfx.wall(); shake(0.6); flashBody('wbflash', 0.1); },
  domBarrier(D, F, O) {
    const s = Math.sign(O.x - F.x) || F.dir, wx = clamp(O.x + s * 0.5, -WALL_X, WALL_X);
    // a wall of light where they land, cracking: bright lines out from the impact, shards falling
    if (fxLevel() > 0) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; for (let k = 1; k <= 6; k++) fx.spawn(V3().set(wx, 1.2 + Math.sin(a) * k * 0.22, DUEL_Z + Math.cos(a) * k * 0.22), { col: k > 4 ? 0x58c8ff : 0xffffff, size: 0.09, life: 0.45, g: 0, drag: 2 }); }
    fx.burst(V3().set(wx, 1.2, DUEL_Z), [0x58c8ff, 0xff9a3a, 0xffffff, 0xe0f6ff], 50, 6, 0.1, 0.9, 6); fx.ring(V3().set(wx, 1.2, DUEL_Z), 0x58c8ff, 3.2, 0.5);
    sfx.wall(); sfx.boom(); shake(0.75); hitstop = Math.max(hitstop, 0.14);
  },
  domSettle(D, F, O) { steamAt(F.u, 14); sfx.steam(); if (fxLevel() > 0) fx.burst(palmOf(F.u, 'R') || chest(F.u), [0xff9a3a, 0x6a4a2a], 10, 1, 0.05, 0.4, -1); },
  catRise(D, F, O) { const at = V3().set(F.x, 0.05, DUEL_Z); fx.ring(at, 0xff9a3a, 2.4, 0.45); fx.rise(at, [0xff9a3a, 0xffd08a, 0xffffff], 40, 9, 0.5); fx.dust(V3().set(F.x, 0, DUEL_Z), 24); sfx.boom(); sfx.whoosh(); shake(0.35); },
  catBlast(D, F, O) { const c = chest(O.u); fx.burst(c, [0xff9a3a, 0xffd08a, 0xffffff], 24, 3.6, 0.08, 0.4, 0); fx.ring(c, 0xff9a3a, 1.5, 0.25); sfx.hit(true); shake(0.2); },
  catBurst(D, F, O) { const c = chest(O.u); fx.burst(c, [0xffb040, 0xffe08a, 0xffffff], 30, 4, 0.07, 0.4, 0); sfx.magic(); sfx.hit(true); shake(0.2); },
  catGather(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); fx.ring(h, 0xff9a3a, 2, 0.35); fx.burst(h, [0xff9a3a, 0x58c8ff, 0xffffff], 20, 2.4, 0.07, 0.4, 0); sfx.magic(); },
  catCrash(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, 0xff9a3a, 4.2, 0.6); fx.ring(x, 0xffffff, 2, 0.35); fx.burst(x, [0xff9a3a, 0xffd08a, 0x7a6a58, 0xffffff], 60, 6.5, 0.12, 0.9, 9); fx.rise(x, [0xff9a3a, 0xffd08a], 30, 5, 1.2); fx.dust(x, 34, 0x7a6a58); sfx.boom(); sfx.thud(); shake(0.8); },
  // Halcyon's scenes (jade light)
  phantomVanish(D, F, O) { echoShow(F, { pose: 'streakDash' }, { x: F.x, pose: 'streakDash', t: 0.4, col: 'jade' }); fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4, 0xffffff], 24, 3, 0.07, 0.4, 0); sfx.whoosh(); },
  phantomCut(D, F, O) {
    const c = chest(O.u), a = rnd() * TAU, r = 1.2;
    for (let i = 0; i <= 10; i++) { const k = i / 10 * 2 - 1; fx.spawn(V3().set(c.x + Math.cos(a) * r * k, Math.max(0.1, c.y + Math.sin(a) * r * k), DUEL_Z + 0.1), { col: i === 5 ? 0xffffff : 0x3cffa0, size: 0.11, life: 0.2, g: 0 }); }
    fx.burst(c, [0x3cffa0, 0xc8ffe4], 8, 2, 0.05, 0.25, 0); sfx.hit(false);
  },
  phantomAbove(D, F, O) { fx.ring(chest(F.u), 0x3cffa0, 1.6, 0.35); fx.burst(chest(F.u), [0x3cffa0, 0xffffff], 18, 2.6, 0.07, 0.4, 0); sfx.magic(); },
  phantomCrash(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, 0x3cffa0, 3, 0.5); fx.ring(x, 0xffffff, 1.6, 0.3); fx.burst(x, [0x3cffa0, 0xc8ffe4, 0x8a7a66], 36, 5, 0.1, 0.7, 8); fx.dust(x, 24); sfx.boom(); shake(0.5); },
  plungeRise(D, F, O) { fx.rise(V3().set(F.x, 0, DUEL_Z), [0x3cffa0, 0xc8ffe4, 0xff9a3a], 24, 4, 0.5); sfx.art(); },
  kfCall(D, F, O) { fx.ring(chest(F.u), 0x3cffa0, 2.8, 0.5); fx.burst(chest(F.u), [0x3cffa0, 0xff9a3a, 0xffffff], 30, 4, 0.08, 0.6, 0); sfx.magic(); shake(0.15); },
  // the kingfisher of light: a jade body with an amber head crossing through them, a stream behind it
  kfPass(D, F, O) {
    const c = chest(O.u), s = rnd() < 0.5 ? 1 : -1, tilt = (rnd() - 0.5) * 0.9;
    for (let i = 0; i < 22; i++) { const k = (i / 21) * 2 - 1; fx.spawn(V3().set(c.x + k * 2.2 * s, Math.max(0.1, c.y + k * 2.2 * tilt), DUEL_Z + 0.15), { v: V3().set(s * 6, tilt * 6, 0), col: i > 18 ? 0xff9a3a : i > 15 ? 0xffffff : 0x3cffa0, size: i > 15 ? 0.2 : 0.12, life: 0.25, g: 0, drag: 4 }); }
    fx.burst(c, [0x3cffa0, 0xff9a3a, 0xffffff], 12, 2.4, 0.05, 0.3, 0); sfx.whoosh(); sfx.hit(true); shake(0.12);
  },
  kfGather(D, F, O) { fx.ring(chest(F.u), 0xff9a3a, 2, 0.4); fx.ring(chest(F.u), 0x3cffa0, 3, 0.5); fx.burst(chest(F.u), [0x3cffa0, 0xff9a3a, 0xffffff], 34, 3.6, 0.08, 0.5, 0); sfx.art(); },
  kfCrash(D, F, O) { const x = V3().set(O.x, 0.05, DUEL_Z); fx.ring(x, 0x3cffa0, 4, 0.6); fx.ring(x, 0xff9a3a, 2.4, 0.45); fx.burst(x, [0x3cffa0, 0xff9a3a, 0xc8ffe4, 0x8a7a66], 50, 6, 0.1, 0.8, 9); fx.rise(x, [0x3cffa0, 0xc8ffe4], 30, 4, 1.2); fx.dust(x, 30); sfx.boom(); sfx.thud(); shake(0.7); },
  wingsFold(D, F, O) { partsFold(F); fx.burst(chest(F.u), [0x3cffa0, 0xc8ffe4], 20, 2.2, 0.06, 0.5, 0); },
  clutch(D, F, O) { const at = chest(O.u); fx.burst(at, INK.concat(CRIMSON.slice(0, 1)), 18, 2.2, 0.07, 0.5, 0); sfx.grip(); },
  dark(D, F, O) { fx.burst(chest(F.u), INK, 40, 3.2, 0.1, 0.9, 0); eyesAt(F.x, 1.3, DUEL_Z, 16, 0.9); sfx.art(); shake(0.15); },
  // his body comes apart: birds burst out of where he stood and wheel round them
  scatter(D, F, O) {
    const c = chest(F.u);
    fx.burst(c, INK, 46, 3.6, 0.1, 0.8, 0); sfx.whoosh(); sfx.boom();
    for (let i = 0; i < 9; i++) {
      const a0 = i / 9 * TAU, r = 1.1 + (i % 3) * 0.35, h = 1.2 + (i % 4) * 0.45, sp = (i & 1 ? 1 : -1) * (2.4 + (i % 3) * 0.4);
      propAdd(D, i % 3 ? 'crow' : 'raven', { life: 1.6, scale: 0.9, tag: 'flock', upd(p, dt) {
        const k = Math.min(1, p.t / 0.35), a = a0 + p.t * sp;
        p.x = lerp(c.x, O.x + Math.cos(a) * r, k); p.y = lerp(c.y, h + Math.sin(p.t * 3 + i) * 0.2, k); p.z = Math.sin(a) * r * 0.8;
        p.dir = Math.sign(-Math.sin(a) * sp) || 1;
      } });
    }
  },
  eyes(D, F, O) { eyesAt(O.x, 1.2, DUEL_Z, 30, 1.6); sfx.magic(); },
  // wolves and a stag close in from both sides
  closeIn(D, F, O) {
    for (const [kind, side, z, s] of [['hound', -1, -0.7, 1.05], ['hound', 1, 0.6, 1.0], ['stag', 1, -0.9, 1.0], ['hound', -1, 0.9, 0.95]]) {
      const x0 = O.x + side * 3.2, x1 = O.x + side * 0.75;
      propAdd(D, kind, { x: x0, z, dir: -side, scale: s, run: 2.6, life: 1.15, tag: 'pack', upd(p) { const k = Math.min(1, p.t / 0.32); p.x = lerp(x0, x1, easeOut(k)); p.run = k < 1 ? 2.6 : 0; p.open = k < 1 ? 0.3 : 0.9; } });
    }
    sfx.whoosh();
  },
  // a great mouth comes up out of the floor under them, open
  jaws(D, F, O) {
    for (const p of propsTagged(D, 'pack')) p.life = Math.min(p.life, p.t + 0.25);
    const y1 = O.y + 1.0;
    propAdd(D, 'mouth', { x: O.x, y: y1 - 2.2, z: 0.45, scale: 0.4, open: 1, life: 1.2, tag: 'jaws', upd(p, dt) { p.y = toward(p.y, y1, dt * 10); p.scale = toward(p.scale, 1, dt * 10); } });
    fx.dust(V3().set(O.x, 0, DUEL_Z), 24, 0x2c2838); fx.burst(V3().set(O.x, 0.3, DUEL_Z), INK.concat(CRIMSON), 30, 4, 0.1, 0.7, 9);
    sfx.boom(); shake(0.35);
  },
  // the jaws close
  bite(D, F, O) {
    for (const p of propsTagged(D, 'jaws')) p.upd = ((u0) => (q, dt) => { if (u0) u0(q, dt); q.open = toward(q.open, 0, dt * 18); })(p.upd);
    fx.burst(chest(O.u), CRIMSON.concat(INK), 26, 3.4, 0.08, 0.6, 0); sfx.hit(true); sfx.boom(); shake(0.5);
  },
  // and spit them out across the stage
  spit(D, F, O) {
    for (const p of propsTagged(D, 'jaws')) p.upd = (q, dt) => { q.open = toward(q.open, 1, dt * 20); q.scale = toward(q.scale, 0.2, dt * 5); };
    for (const p of propsTagged(D, 'flock')) p.life = Math.min(p.life, p.t + 0.2);
    fx.burst(chest(O.u), INK.concat(CRIMSON), 36, 5, 0.1, 0.8, 0); sfx.boom(); shake(0.45);
  },
  reform(D, F, O) { fx.burst(chest(F.u), INK, 28, 2.4, 0.08, 0.6, 0); eyesAt(F.x, 1.4, DUEL_Z, 8, 0.5); sfx.whoosh(); },
  // the ultimate: a stampede across the floor, the sky full of birds, serpents up from the dark, jaws on every side
  stampede(D, F, O) {
    for (let i = 0; i < 7; i++) {
      const kind = i % 3 === 1 ? 'stag' : 'hound', z = -1.6 + (i % 4) * 1.05, x0 = O.x - F.dir * (6 + i * 0.9), v = F.dir * (13 + (i % 3) * 1.5);
      propAdd(D, kind, { x: x0, z, dir: F.dir, scale: 1 + (i % 2) * 0.15, run: 3, vx: v, life: 1.3, tag: 'herd' });
    }
    fx.dust(V3().set(O.x - F.dir * 2, 0, DUEL_Z), 30, 0x2c2838); sfx.boom(); shake(0.4);
  },
  ravens(D, F, O) {
    for (let i = 0; i < 12; i++) {
      const y = 2.4 + (i % 4) * 0.55, z = -1.8 + (i % 5) * 0.9, s0 = (i & 1 ? 1 : -1), x0 = O.x - s0 * (4 + (i % 3)), ph = i * 0.7;
      propAdd(D, i % 4 ? 'crow' : 'raven', { x: x0, y, z, dir: s0, scale: 0.9 + (i % 3) * 0.12, life: 1.9, tag: 'sky', upd(p) { p.x = x0 + s0 * p.t * (5 + (i % 3)); p.y = y + Math.sin(p.t * 4 + ph) * 0.35; } });
    }
    sfx.whoosh();
  },
  serpents(D, F, O) {
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + 0.4, x = O.x + Math.cos(a) * 1.3, z = Math.sin(a) * 1.3;
      propAdd(D, 'serpent', { x, z, dir: Math.sign(O.x - x) || 1, rise: 0, scale: 1.3, open: 0.8, life: 1.6, tag: 'snakes', pitch: -0.5, upd(p, dt) { p.rise = toward(p.rise, 1, dt * 6); } });
    }
    fx.dust(V3().set(O.x, 0, DUEL_Z), 20, 0x2c2838); sfx.magic();
  },
  surround(D, F, O) {
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + Math.PI / 4, x = O.x + Math.cos(a) * 1.5, z = Math.sin(a) * 1.2, y = 0.6 + (i % 2) * 1.0;
      propAdd(D, 'head:maw', { x, y, z, dir: Math.sign(O.x - x) || 1, scale: 2.6, open: 1, life: 0.65, tag: 'ring', pitch: (i % 2 ? 0.25 : -0.2), upd(p, dt) { p.open = p.t > 0.4 ? toward(p.open, 0, dt * 16) : 1; } });
    }
    eyesAt(O.x, 1.4, DUEL_Z, 24, 1.8); sfx.boom(); shake(0.3);
  },
  // they rise into one towering beast over them, its mouth open
  colossus(D, F, O) {
    for (const t of ['herd', 'sky', 'snakes', 'flock', 'ring']) for (const p of propsTagged(D, t)) p.life = Math.min(p.life, p.t + 0.3);
    const x = O.x + F.dir * 1.6;
    propAdd(D, [['stag', 0, 0, 0, 3.2], ['hound', 1.2, 0.2, 0.9, 2.5], ['hound', -1.2, 0.2, -0.6, 2.4], ['serpent', 0.8, 0, 1.6, 2.6], ['raven', -0.6, 3.6, 0.4, 2.2], ['crow', 1.0, 4.4, -0.5, 1.9], ['raven', -1.4, 4.8, 0.8, 1.8]],
      { x, z: -1.4, dir: -F.dir, open: 0.8, life: 1.3, tag: 'giant', scale: 0.2, upd(p, dt) { p.scale = toward(p.scale, 1, dt * 5); } });
    propAdd(D, 'mouth', { x: O.x, y: 5.5, z: 0.5, scale: 1.7, open: 1, life: 1.3, tag: 'jaws', upd(p, dt) { p.y = toward(p.y, O.y + 1.6, dt * 5); } });
    fx.burst(V3().set(x, 2.5, DUEL_Z - 1), INK, 50, 5, 0.12, 1.0, 0); eyesAt(x, 3.2, DUEL_Z - 1, 40, 2.4); sfx.boom(); shake(0.6);
  },
  face(D, F, O) { fx.burst(chest(F.u), INK, 16, 1.6, 0.06, 0.5, 0); },
  // the whole mass falls in on them in a burst of crimson and black
  collapse(D, F, O) {
    for (const p of D.props) p.life = Math.min(p.life, p.t + 0.12);
    const at = V3().set(O.x, 1.0, DUEL_Z);
    fx.burst(at, CRIMSON.concat(INK), 70, 7, 0.14, 1.1, 0); fx.ring(at, 0xff3040, 4.5, 0.6); fx.ring(at, 0x141219, 3.0, 0.5);
    fx.rise(V3().set(O.x, 0, DUEL_Z), INK, 30, 3, 1.4); sfx.boom(); sfx.thud(); shake(0.8);
  },
  // Ordeal's beats (SCENE.grasp, penances, penancesLow, lastOrdeal)
  seize(D, F, O) { fx.burst(worldOf(O.u, 'head'), WRATH.concat(INK.slice(0, 1)), 18, 2.2, 0.06, 0.45, 0); eyesFlare(F.u); sfx.grip(); },
  gather(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); fx.burst(h, WRATH, 16, 1.2, 0.05, 0.4, -1); sfx.magic(); },
  ashBurst(D, F, O) {
    const at = V3().set(O.x, 0.05, DUEL_Z);
    fx.burst(at, WRATH.concat(ASHES), 40, 5, 0.09, 0.7, 6); fx.ring(at, 0x9a2ad0, 2.8, 0.45); fx.ring(at, 0xff3040, 1.6, 0.3);
    fx.dust(at, 26, 0x8e8a86); sfx.thud(); sfx.boom(); shake(0.5);
  },
  penStrike(D, F, O) { const at = chest(O.u); fx.burst(at, WRATH, 16, 3.2, 0.06, 0.35, 0); fx.ring(at, 0xff3040, 0.9, 0.18); sfx.hit(true); shake(0.12); },
  penLaunch(D, F, O) { const at = chest(O.u); fx.burst(at, WRATH.concat([0xffd0c0]), 26, 4.4, 0.08, 0.5, 0); fx.rise(V3().set(O.x, 0, DUEL_Z), WRATH, 16, 4); sfx.boom(); shake(0.3); },
  penRush(D, F, O) { fx.burst(chest(F.u), INK.concat(WRATH.slice(0, 1)), 18, 1.6, 0.07, 0.4, -1); sfx.whoosh(); },
  penCrash(D, F, O) {
    const at = V3().set(O.x, 0.05, DUEL_Z);
    fx.burst(at, WRATH.concat([0xffd0c0, 0x8e8a86]), 50, 6.5, 0.1, 0.8, 8); fx.ring(at, 0xff3040, 3.6, 0.55); fx.ring(at, 0x9a2ad0, 2.2, 0.4);
    fx.dust(at, 34, 0x6c6864); sfx.thud(); sfx.boom(); shake(0.7);
  },
  penCrashLow(D, F, O) {
    PFX.penCrash(D, F, O);
    const at = V3().set(O.x, 0.05, DUEL_Z);
    fx.burst(at, [0xffffff, 0xffd0c0, 0xff3040], 40, 8, 0.12, 0.9, 6); fx.ring(at, 0xffffff, 5.2, 0.7);
    for (const dx of [-1.6, -0.8, 0.8, 1.6]) fx.rise(V3().set(O.x + dx, 0, DUEL_Z), WRATH.concat([0x1a0c22]), 12, 5, 0.3);
    sfx.boom(); shake(0.95); flashBody('wbflash', 0.12);
  },
  penSmoke(D, F, O) { fx.rise(worldOf(F.u), [0x2a2430, 0x4a4048, 0x6a2030], 26, 1.4, 0.6); sfx.steam(); },
  lastSeize(D, F, O) { eyesFlare(F.u); fx.burst(chest(F.u), INK.concat([0x9a1e2e]), 30, 2.4, 0.09, 0.6, -1); sfx.art(); shake(0.15); },
  // the world drains to ash (index.html: body.ashen); each blow a crimson flash and a crack across the screen
  ashVeil(D, F, O) { document.body.classList.add('ashen'); sfx.whoosh(); },
  ashHit(D, F, O) {
    const b = document.body.classList; b.add('ashhit'); ashCrack();
    later(0.07, () => b.remove('ashhit'));
    fx.burst(chest(O.u), [0xff3040, 0xffffff], 10, 3, 0.06, 0.25, 0); sfx.hit(true); shake(0.14);
  },
  ashFinal(D, F, O) {
    const b = document.body.classList; b.remove('ashhit'); b.add('ashwhite'); ashCrack();
    later(0.28, () => b.remove('ashwhite'));
    const at = chest(O.u);
    fx.burst(at, [0xffffff, 0xffd0c0, 0xff3040, 0x9a1e2e], 70, 8, 0.13, 1.0, 0); fx.ring(at, 0xffffff, 5, 0.6); fx.ring(at, 0xff3040, 3.2, 0.5);
    sfx.boom(); sfx.thud(); shake(0.9);
  },
  // the ash lifts: smoke drifting off him, the emblem burning on his back
  ashLift(D, F, O) {
    document.body.classList.remove('ashen', 'ashhit', 'ashwhite');
    const e = F.u.rig.parts.emblem; if (e) e.visible = true;
    fx.rise(worldOf(F.u), [0x1a1418, 0x2a2430, 0x4a4048, 0x6a2030], 34, 1.2, 0.7); sfx.magic();
  },
};
// Caprice's beats (SCENE.applause, punchline)
Object.assign(PFX, {
  houseDim(D, F, O) { document.body.classList.add('housedim'); fx.burst(batonTip(F.u), STAGE_GOLD, 14, 1.4, 0.05, 0.4, -1); sfx.magic(); },
  // spotlights ring them: five rings close in from all sides
  spotRing(D, F, O) {
    const c = chest(O.u);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, at = V3().set(c.x + Math.cos(a) * 1.1, c.y + Math.sin(a) * 0.9, DUEL_Z + 0.3); fx.ring(at, i % 2 ? 0xffd870 : 0xfff6d8, 0.7, 0.5); }
    fx.ring(c, 0xffd870, 2.2, 0.5); sfx.ui();
  },
  applauseBeat(D, F, O) {
    const c = chest(O.u), at = V3().set(c.x + (rnd() - 0.5) * 0.5, c.y + (rnd() - 0.4) * 0.6, DUEL_Z + 0.3);
    fx.burst(at, STAGE_GOLD.concat([0xffffff]), 16, 3.2, 0.06, 0.35, 0); fx.ring(at, 0xffd870, 1.1, 0.2);
    fx.burst(batonTip(F.u), STAGE_GOLD, 4, 0.8, 0.04, 0.25, 0); sfx.hit(true); shake(0.1);
  },
  batonGlow(D, F, O) { fx.burst(batonTip(F.u), STAGE_GOLD.concat([0xffffff]), 22, 1.6, 0.06, 0.5, -1); fx.ring(batonTip(F.u), 0xffd870, 0.9, 0.3); sfx.magic(); },
  applauseFinale(D, F, O) {
    const at = chest(O.u);
    fx.burst(at, STAGE_GOLD.concat([0xffffff, 0xff6aa0]), 70, 8, 0.13, 1.0, 0); fx.ring(at, 0xfff6d8, 5, 0.6); fx.ring(at, 0xffd870, 3.2, 0.5);
    document.body.classList.remove('housedim'); flashBody('wbflash', 0.1); sfx.boom(); sfx.thud(); shake(0.85);
  },
  houseUp(D, F, O) { document.body.classList.remove('housedim'); fx.burst(worldOf(F.u, 'head'), [0xfff6d8, 0xffd870], 6, 0.6, 0.04, 0.3, 0); sfx.ui(); },
  // the colour goes out of the world; his understudy and his marks are gone
  worldStill(D, F, O) {
    document.body.classList.add('mono'); sfx.art(); shake(0.1);
    for (const d of D.decoys.filter(d => d.F === F)) decoyGo(D, d, 'cleared');
    if (F.aim && F.aim.mark) { markGo(F.aim.mark, 'cleared'); F.aim.mark = null; }
    fx.burst(worldOf(F.u, 'head'), [0xfff6d8, 0x8ad8ff], 12, 1.0, 0.05, 0.5, 0);
  },
  lookOver(D, F, O) { fx.burst(worldOf(F.u, 'head'), [0xfff6d8, 0xffd870], 6, 0.5, 0.04, 0.3, 0); sfx.ui(); },
  // gold panels open all round them: frames of other endings
  panelsOpen(D, F, O) {
    document.body.classList.add('monosoft');
    const c = chest(O.u);
    for (let i = 0; i < 10; i++) {
      const a0 = i / 10 * TAU, r = 1.3 + (i % 3) * 0.35, h = (i % 4 - 1.5) * 0.45, tilt = (rnd() - 0.5) * 0.8;
      propAdd(D, 'panel', { life: 1.4, tag: 'panel', col: i % 3 ? 0xffd870 : 0x8ad8ff, scale: 0.7 + (i % 3) * 0.15, upd(p, dt) {
        const k = Math.min(1, p.t / 0.25), a = a0 + p.t * 0.6;
        p.x = c.x + Math.cos(a) * r * k; p.y = c.y + h * k + Math.sin(p.t * 2 + i) * 0.05; p.z = Math.sin(a) * r * 0.6 * k;
        p.roll = tilt; p.pitch = Math.sin(a) * 0.4; p.yawA = -a * 0.5; p.open = k;
      } });
    }
    fx.ring(c, 0xffd870, 3, 0.5); sfx.magic();
  },
  panelHit(D, F, O) {
    const c = chest(O.u); fx.burst(c, [0xffffff, 0xffd870, 0x8ad8ff], 18, 3.4, 0.06, 0.35, 0); fx.ring(c, 0x8ad8ff, 1.2, 0.2);
    const ps = propsTagged(D, 'panel'); if (ps.length) { const p = ps[(rnd() * ps.length) | 0]; p.flash = 0.12; }
    sfx.hit(true); shake(0.14);
  },
  // he snaps his fingers: every panel folds into one point
  punchSnap(D, F, O) {
    const c = chest(O.u);
    for (const p of propsTagged(D, 'panel')) { const x0 = p.x, y0 = p.y, z0 = p.z, t0 = p.t; p.life = t0 + 0.26; p.upd = (q) => { const k = Math.min(1, (q.t - t0) / 0.24); q.x = lerp(x0, c.x, k); q.y = lerp(y0, c.y, k); q.z = lerp(z0, 0, k); q.open = 1 - k * 0.7; q.scale = Math.max(0.05, q.scale * (1 - k * 0.2)); }; }
    fx.burst(palmOf(F.u, 'L') || chest(F.u), [0xffffff, 0xffd870], 8, 1.2, 0.04, 0.25, 0); sfx.ui(); sfx.magic();
  },
  punchErupt(D, F, O) {
    const b = document.body.classList; b.remove('mono', 'monosoft'); b.add('gcflash'); later(0.24, () => b.remove('gcflash'));
    const at = chest(O.u);
    fx.burst(at, [0xffffff, 0xffd870, 0x8ad8ff, 0xfff6d8], 90, 9, 0.14, 1.1, 0); fx.ring(at, 0xffffff, 5.5, 0.6); fx.ring(at, 0x8ad8ff, 3.6, 0.5); fx.ring(at, 0xffd870, 2.2, 0.4);
    sfx.boom(); sfx.thud(); shake(0.95);
  },
  // the joke lands: he laughs; his Composure is back
  punchLaugh(D, F, O) {
    if (F.aim) { F.aim.comp = F.aim.cfg.comp; F.aim.depT = 0; aimLog(F, 'restored'); }
    fx.burst(worldOf(F.u, 'head'), [0xfff6d8, 0xffd870], 10, 0.9, 0.04, 0.4, -0.5); sfx.ui();
  },
});
// Ruckus (NEON_HAVOC). Piñata Supreme: the giant piñata has them; it bursts on them again and again while she turns to
// the camera and laughs, then it goes up in an enormous eruption of light and confetti. The Biggest Party Ever: calm for
// once, she tosses a tiny toad; the world goes quiet; then the lights come up and the party lands on them: tin toads,
// piñatas, the Mitt, and one huge piñata from the sky; she sits down in the confetti, very pleased with herself
SCENE.rkPinata = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'rkShow', free: true, fx: 'rkPinCatch', cam: { on: 'O', w: 7, y0: 1.4, yk: 1 } },
  ...[0.35, 0.55, 0.75].map((t, i) => ({ t, ox: 0.1 * (i + 1), oy: 0.15 + i * 0.1, rot: i % 2 ? -0.2 : 0.15, free: true, hit: 30 / 280, fx: 'rkPinHit' })),
  { t: 0.95, ox: 0.3, oy: 0.45, rot: -0.1, pose: 'rkLaugh', free: true, fx: 'rkLaughCam', cam: { w: 4.6, y0: 1.35, yk: 1, dx: 0.1, pitch: 0.06 } },
  { t: 1.55, ox: 0.4, oy: 0.5, rot: -0.2, pose: 'rkLaugh', free: true, cam: { on: 'O', w: 11, y0: 1.8, yk: 1, pitch: 0.12 } },
  { t: 1.7, ox: 1.2, oy: 0.4, rot: -1.3, pose: 'rkShow', free: true, hit: 190 / 280, fx: 'rkErupt' },
  { t: 2.3, pose: 'ruckus', free: true, cam: { w: 6.5, y0: 1.5, yk: 1 } },
  { t: 2.6, end: true },
], { remote: true });
SCENE.rkParty = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'rkPeek', free: true, fx: 'rkHush', cam: { on: 'O', w: 6, y0: 1.3, yk: 1 } },
  { t: 0.5, ox: 0, oy: 0, rot: 0, pose: 'rkWave', free: true, fx: 'rkLightsUp', cam: { on: 'O', w: 9.5, y0: 1.8, yk: 1, pitch: 0.1 } },
  ...[0.8, 0.95, 1.1, 1.25, 1.4].map((t, i) => ({ t, ox: i % 2 ? 0.1 : -0.1, oy: 0.1 + i * 0.06, rot: i % 2 ? -0.2 : 0.2, pose: i % 2 ? 'rkLaugh' : 'rkWave', free: true, hit: 25 / 440, fx: 'rkToadBite' })),
  { t: 1.62, ox: 0.2, oy: 0.5, rot: -0.3, free: true, hit: 40 / 440, fx: 'rkPinHit', cam: { on: 'O', w: 7.5, y0: 1.8, yk: 1, dx: -0.5, pitch: 0.15 } },
  { t: 1.82, ox: 0.1, oy: 0.8, rot: 0.3, free: true, hit: 40 / 440, fx: 'rkPinHit' },
  { t: 2.05, near: 1.0, ox: 0.1, oy: 1.1, rot: 0, pose: 'rkUpSwing', free: true, hit: 40 / 440, fx: 'rkMittBlast', cam: { w: 7, y0: 1.9, yk: 1, dx: 0.5 } },
  { t: 2.45, near: 1.0, ox: 0.2, oy: 1.6, rot: -0.4, pose: 'rkShow', free: true, fx: 'rkBigCome', cam: { on: 'O', w: 12, y0: 2.2, yk: 1, pitch: 0.14 } },
  { t: 2.75, near: 1.0, ox: 1.4, oy: 0.4, rot: -1.4, pose: 'rkLaugh', free: true, hit: 195 / 440, fx: 'rkErupt' },
  { t: 3.25, pose: 'rkSit', free: true, fx: 'rkConfettiRain', cam: { w: 5, y0: 1.0, yk: 1, pitch: 0.08 } },
  { t: 3.8, end: true },
], { remote: true });
const RK_PARTY = [0xff4ad8, 0x4af0ff, 0xffe04a, 0x8aff6a, 0xffffff];
function rkRain(at, n, spread = 2) {
  if (fxLevel() === 0) return;
  for (let i = 0; i < n; i++) fx.spawn(V3().set(at.x + (rnd() - 0.5) * spread * 2, at.y + rnd() * 2, DUEL_Z + (rnd() - 0.5) * 1.2), { v: V3().set((rnd() - 0.5) * 1.5, -0.5 - rnd(), 0), col: RK_PARTY[i % 5], size: 0.06, life: 1.4, g: 2, drag: 1 });
}
Object.assign(PFX, {
  // the giant piñata closes over them from behind, grinning at the camera; each hit squashes it and spits confetti
  rkPinCatch(D, F, O) {
    const c = chest(O.u);
    propAdd(D, 'proj:pinataBig', { x: O.x, y: c.y + 0.4, z: -0.5, yawA: 0, life: 1.8, tag: 'rkPin', scale: 1.15,
      upd: (p, dt) => { p.x = O.x; p.y = chest(O.u).y + 0.4 + Math.sin(p.t * 9) * 0.05; p.roll = Math.sin(p.t * 7) * 0.12; p.scale = toward(p.scale, 1.15, dt * 8); } });
    fx.burst(c, RK_PARTY, 30, 3.4, 0.08, 0.5, 0); fx.ring(c, 0xff4ad8, 2.4, 0.4); sfx.boom(); shake(0.2);
  },
  rkPinHit(D, F, O) {
    for (const p of propsTagged(D, 'rkPin')) p.scale = 1.45;
    const c = chest(O.u); fx.burst(c, RK_PARTY, 22, 3.2, 0.07, 0.4, 0); fx.ring(c, RK_PARTY[(rnd() * 3) | 0], 1.6, 0.25); rkConfetti(c, 10, 4); sfx.hit(true); sfx.boom(); shake(0.18);
  },
  rkLaughCam(D, F, O) { const h = worldOf(F.u, 'head'); fx.burst(h, [0xff4ad8, 0xffe04a, 0xffffff], 12, 1.2, 0.05, 0.5, -0.5); rkConfetti(h, 8, 3); sfx.ui(); },
  rkErupt(D, F, O) {
    for (const p of propsTagged(D, 'rkPin')) p.life = 0;
    const at = chest(O.u); document.body.classList.remove('housedim'); flashBody('wbflash', 0.12);
    fx.burst(at, RK_PARTY, 100, 9, 0.14, 1.1, 0); for (const [c, r] of [[0xffffff, 5.5], [0xff4ad8, 3.8], [0x4af0ff, 2.4]]) fx.ring(at, c, r, 0.55);
    rkConfetti(at, 40, 8); rkRain(V3().set(at.x, 4, 0), 50, 3);
    sfx.boom(); sfx.thud(); sfx.art(); shake(0.9);
  },
  // the world goes quiet for a moment (she's calm, for once)
  rkHush(D, F, O) { document.body.classList.add('housedim'); fx.ring(chest(O.u), 0xffffff, 1.2, 0.5); sfx.ui(); },
  // the lights come up: rings of colour round them, the toads arrive
  rkLightsUp(D, F, O) {
    document.body.classList.remove('housedim'); const c = chest(O.u);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.ring(V3().set(c.x + Math.cos(a) * 1.3, c.y + Math.sin(a) * 1.0, DUEL_Z + 0.3), RK_PARTY[i % 5], 0.8, 0.5); }
    for (let i = 0; i < 5; i++) propAdd(D, 'toad', { x: O.x + (i - 2) * 0.45, y: 4 + i * 0.3, vy: -2, g: 14, dir: i % 2 ? -1 : 1, life: 1.2, tag: 'rkToads', open: 0.8,
      upd: (p, dt) => { p.vy -= p.g * dt; p.y = Math.max(0, p.y + p.vy * dt); p.open = 0.5 + 0.4 * Math.sin(p.t * 18); } });
    rkRain(V3().set(c.x, 3, 0), 30, 2.5); sfx.art(); sfx.boom(); shake(0.2);
  },
  rkToadBite(D, F, O) { const c = chest(O.u); c.x += (rnd() - 0.5) * 0.4; fx.burst(c, [0xff4ad8, 0x7affd4, 0xffffff], 14, 2.4, 0.06, 0.3, 0); fx.ring(c, 0x7affd4, 1.0, 0.2); sfx.hit(); sfx.clank(); shake(0.1); },
  rkMittBlast(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); fx.burst(h, [0xff4ad8, 0x4af0ff, 0xffffff], 30, 4, 0.08, 0.4, 0); fx.ring(h, 0x4af0ff, 1.8, 0.3); sfx.hit(true); sfx.boom(); shake(0.3); },
  // one huge piñata from the sky
  rkBigCome(D, F, O) {
    const c = chest(O.u);
    propAdd(D, 'proj:pinataBig', { x: O.x, y: 7, z: -0.3, yawA: 0, life: 0.32, tag: 'rkPin', scale: 2.2, upd: (p, dt) => { p.x = O.x; p.y = toward(p.y, chest(O.u).y + 0.6, dt * 9); p.roll += dt * 3; } });
    fx.ring(V3().set(O.x, 0.05, DUEL_Z), 0xff4ad8, 2.6, 0.3); sfx.whoosh(); sfx.art();
  },
  rkConfettiRain(D, F, O) { rkRain(V3().set(F.x, 3.5, 0), 70, 3.5); fx.burst(worldOf(F.u, 'head'), RK_PARTY, 14, 1.2, 0.05, 0.6, -0.5); sfx.ui(); },
});
/* --------------------------------------------- Elegy's visuals (CRIMSON_REVENANT) -- */
// Elegy (docs/characters/elegy.md). Their crescents: a filled wake of crimson light fitted to the move's hitbox (an ellipse
// sector from the parasol out over the reach, yLo..yHi), with a bright band at its edge (the blade) that sweeps into
// place, then fades, petals and violet motes over it. Drawn at every effects level: it is how the hitbox is seen (the
// contact rule: area moves show their field). Thorns: crimson spikes up from the floor across the reach, as tall as the
// box. Lanterns: a crimson flame in a little black cage. Crimson Funeral's wave: a tall crescent of light rolling out.
const EL_COLS = [0xc0204a, 0x8a3ad0, 0xff6a8a, 0x1a0a14], EL_PETAL = [0xc0204a, 0xff6a8a, 0x8a1430, 0xffd0a0];
function elSector(at, rx, ry, a0, a1, o = {}) {
  const dir = o.dir ?? 1, life = o.life ?? 0.3, sw = o.sweep ?? 0, op = o.op ?? 0.9;
  const m = new THREE.Mesh(new THREE.RingGeometry(o.r0 ?? 0, o.r1 ?? 1, 36, 1, a0, a1 - a0), new THREE.MeshBasicMaterial({ color: o.col ?? 0xc0204a, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.position.copy(at); m.scale.set(rx * dir, ry, 1);
  fx.mesh(m, life, (mm, u) => { mm.rotation.z = dir * sw * (1 - easeOut(Math.min(1, u * 3))); mm.material.opacity = op * (1 - u * u); });
  return m;
}
const deg = a => a * Math.PI / 180;
// kind: rise (up out of the floor in front), down (over and down), low (along the floor), line (straight out), spiral (all
// round Elegy), diag (up and out). k: a size for the band and particles; col: the blade's colour
// (the sector a kind of sweep covers: its centre, radii and angles; Cinnabar's claws use it too)
function elArcOf(F, m, kind) {
  const r = m.reach || 1.1, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.2), dir = F.dir, z = DUEL_Z + 0.2;
  let at, rx, ry, a0, a1, sw;
  if (kind === 'line') { at = V3().set(F.x - dir * 0.1, (y0 + y1) / 2, z); rx = (r + 0.1) * 1.08; ry = (y1 - y0) / 2 * 1.45; a0 = deg(-84); a1 = deg(84); sw = 0.5; }
  else if (kind === 'low') { at = V3().set(F.x - dir * 0.15, Math.max(0.02, y0), z); rx = (r + 0.15) * 1.15; ry = Math.max(0.5, y1 - Math.max(0, y0)) * 1.75; a0 = deg(-2); a1 = deg(88); sw = -0.25; }
  else if (kind === 'down') { at = V3().set(F.x - dir * 0.05, Math.max(0.02, y0), z); rx = (r + 0.05) * 1.16; ry = (y1 - y0) * 1.1; a0 = deg(-8); a1 = deg(98); sw = 0.9; }
  else if (kind === 'under') { at = V3().set(F.x - dir * 0.05, y1, z); rx = (r + 0.05) * 1.16; ry = (y1 - y0) * 1.1; a0 = deg(-98); a1 = deg(8); sw = 0.9; }
  else if (kind === 'spiral') { at = V3().set(F.x, (y0 + y1) / 2, z); rx = r * 1.05; ry = (y1 - y0) / 2 * 1.1; a0 = 0; a1 = Math.PI * 2; sw = 2.5; }
  else if (kind === 'diag') { at = V3().set(F.x - dir * 0.05, Math.max(0.02, y0), z); rx = (r + 0.05) * 1.16; ry = (y1 - y0) * 1.1; a0 = deg(-12); a1 = deg(92); sw = 0.7; }
  else { at = V3().set(F.x - dir * 0.05, Math.max(0.02, y0), z); rx = (r + 0.05) * 1.16; ry = (y1 - y0) * 1.1; a0 = deg(-12); a1 = deg(100); sw = -1.0; }   // rise
  return { at, rx, ry, a0, a1, sw, r, y0, y1, dir, z };
}
function elCrescent(F, m, kind, o = {}) {
  const { at, rx, ry, a0, a1, sw, r, y0, y1, dir, z } = elArcOf(F, m, kind), life = Math.max(0.22, (m.ac || 0.07) + 0.14);
  const col = o.col ?? 0xc0204a, k = o.k ?? 1, op = o.op ?? 0.32;
  elSector(at, rx, ry, a0, a1, { dir, life, sweep: sw, op, col: o.fill ?? 0x8a1430 });                                 // the wake: covers the hitbox
  elSector(at, rx, ry, a0, a1, { dir, life: life * 0.9, sweep: sw, op: 0.95, r0: 0.84, col });                       // the blade
  elSector(at, rx, ry, a0, a1, { dir, life: life * 0.7, sweep: sw, op: 0.9, r0: 0.94, col: 0xffd0d8 });              // its bright edge
  if (fxLevel() === 0) return;
  const n = Math.round(14 * k);
  for (let i = 0; i < n; i++) {
    const t = lerp(a0, a1, rnd()), q = 0.85 + rnd() * 0.15;
    fx.spawn(V3().set(at.x + dir * Math.cos(t) * rx * q, Math.max(0.04, at.y + Math.sin(t) * ry * q), z), { v: V3().set(dir * (0.4 + rnd()), 0.3 + rnd() * 0.8, (rnd() - 0.5) * 0.6), col: EL_PETAL[i & 3], size: 0.05 + rnd() * 0.04, life: 0.5 + rnd() * 0.4, g: 1.2, drag: 2 });
  }
  if (o.motes) for (let i = 0; i < 8; i++) fx.spawn(V3().set(F.x + dir * rnd() * r, lerp(y0, y1, rnd()), z), { v: V3().set(0, 0.6, 0), col: 0x8a3ad0, size: 0.04, life: 0.6, g: -0.4, drag: 1 });
}
// thorns: crimson spikes up out of the floor across [x0, x1] (in front of Elegy: from, to along their facing), as tall as h
function elThornsFx(F, x0, x1, h, o = {}) {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.22) + 1), life = o.life ?? 0.4, dir = F.dir;
  for (let i = 0; i < n; i++) {
    const x = F.x + dir * lerp(x0, x1, i / (n - 1)), hh = h * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.3 + 1))), w = 0.1 + 0.05 * (i & 1);
    const g = new THREE.ConeGeometry(w, 1, 5); g.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 3 ? 0x8a1430 : 0xc0204a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    mesh.position.set(x, 0, DUEL_Z + 0.1 + (i & 1) * 0.15); mesh.rotation.z = (rnd() - 0.5) * 0.25 * dir;
    fx.mesh(mesh, life, (mm, u) => { const k = Math.min(1, u * 5); mm.scale.set(1, Math.max(0.01, hh * easeOut(k) * (u > 0.75 ? (1 - u) * 4 : 1)), 1); mm.material.opacity = 0.95 * (1 - u * u * u); });
  }
  if (fxLevel() === 0) return;
  for (let i = 0; i < 16; i++) fx.spawn(V3().set(F.x + dir * lerp(x0, x1, rnd()), rnd() * h, DUEL_Z + 0.2), { v: V3().set((rnd() - 0.5), 1.5 + rnd() * 2, 0), col: EL_PETAL[i & 3], size: 0.06, life: 0.5, g: 2, drag: 1.5 });
  fx.dust(V3().set(F.x + dir * (x0 + x1) / 2, 0.05, DUEL_Z), 8, 0x3a1a22);
}
function elPetals(at, n = 14, sp = 2.2) {
  if (fxLevel() === 0) return;
  for (let i = 0; i < n; i++) fx.spawn(at, { v: V3().set((rnd() - 0.5) * sp * 2, rnd() * sp, (rnd() - 0.5) * sp), col: EL_PETAL[i & 3], size: 0.05 + rnd() * 0.04, life: 0.7 + rnd() * 0.5, g: 1.4, drag: 1.6 });
}
function elFeathers(at, n = 16, sp = 2) {
  if (fxLevel() === 0) return;
  for (let i = 0; i < n; i++) fx.spawn(at.clone().add(V3().set((rnd() - 0.5) * 0.6, (rnd() - 0.3) * 1.2, (rnd() - 0.5) * 0.4)), { v: V3().set((rnd() - 0.5) * sp, rnd() * sp * 0.8, (rnd() - 0.5) * sp), col: i % 4 ? 0x1a141c : 0x8a1430, size: 0.06 + rnd() * 0.04, life: 0.8 + rnd() * 0.4, g: 0.8, drag: 2 });
}
Object.assign(MFX, {
  elTouch(D, F, O, m) { if (fxLevel() > 0) fx.burst(strikeHand(F, m), [0xc0204a, 0xffd0a0], 5, 0.8, 0.04, 0.2, 0); },
  elArcUp(D, F, O, m) { elCrescent(F, m, 'rise'); sfx.whoosh(); },
  elArcBig(D, F, O, m) { elCrescent(F, m, 'rise', { k: 1.6, motes: true }); sfx.whoosh(); sfx.magic(); },
  elArcFwd(D, F, O, m) { elCrescent(F, m, 'diag', { k: 1.3 }); sfx.whoosh(); },
  elLine(D, F, O, m) { elCrescent(F, m, 'line'); sfx.whoosh(); },
  elLineBig(D, F, O, m) { elCrescent(F, m, 'line', { k: 1.8, motes: true }); sfx.whoosh(); sfx.magic(); shake(0.06); },
  elLow(D, F, O, m) { elCrescent(F, m, 'low'); sfx.whoosh(); },
  elLowBig(D, F, O, m) { elCrescent(F, m, 'low', { k: 1.5 }); sfx.whoosh(); sfx.magic(); },
  elDown(D, F, O, m) { elCrescent(F, m, 'down'); sfx.whoosh(); },
  elDownBig(D, F, O, m) { elCrescent(F, m, 'under', { k: 1.5 }); sfx.whoosh(); sfx.magic(); },
  elDiag(D, F, O, m) { elCrescent(F, m, 'diag', { k: 1.6, motes: true }); sfx.whoosh(); sfx.magic(); },
  elWing(D, F, O, m) { elCrescent(F, m, 'rise', { col: 0x8a3ad0, fill: 0x2a1036, op: 0.45 }); elFeathers(V3().set(F.x + F.dir * 0.5, F.y + 2, DUEL_Z), 10, 1.6); sfx.whoosh(); },
  elSpiral(D, F, O, m) { elCrescent(F, m, 'spiral', { k: 1.4, motes: true }); sfx.whoosh(); sfx.magic(); },
  // Blood Moon: a crimson moon over them before the crescent comes down
  elMoon(D, F, O, m) { elCrescent(F, m, 'down', { k: 1.4, col: 0xe0305a }); if (fxLevel() > 0) fx.ring(V3().set(F.x + F.dir * (m.reach || 1.3) * 0.6, F.y + (m.yHi || 2.4) + 0.3, DUEL_Z), 0xc0204a, 1.0, 0.3); sfx.magic(); },
  elThorns(D, F, O, m) { elThornsFx(F, 0.25, m.reach || 1, m.yHi || 2.4, { life: Math.max(0.3, (m.ac || 0.07) + 0.2) }); sfx.boom(); },
  elThornsBig(D, F, O, m) { elThornsFx(F, 0.2, m.reach || 1.2, m.yHi || 3, { life: Math.max(0.35, (m.ac || 0.08) + 0.22) }); sfx.boom(); shake(0.1); },
  elThornsHuge(D, F, O, m) { elThornsFx(F, 0.15, m.reach || 1.4, m.yHi || 3.6, { life: Math.max(0.4, (m.ac || 0.2) + 0.25) }); elPetals(V3().set(F.x + F.dir * 0.8, 1.5, DUEL_Z), 30, 3); sfx.boom(); sfx.magic(); shake(0.2); },
  elFeathers(D, F, O, m) { elFeathers(chest(F.u), 22, 2.4); sfx.whoosh(); },
  elRibbons(D, F, O, m) { if (fxLevel() > 0) for (let i = 0; i < 3; i++) later(i * 0.05, () => { if (F.u.alive) elPetals(chest(F.u), 8, 1.4); }); sfx.whoosh(); },
  elEcho(D, F, O, m) { echoShow(F, m, { x: F.x, pose: 'elVanish', t: 0.45 }); elFeathers(chest(F.u), 20, 2.2); sfx.whoosh(); },
  // Briar Cathedral: briars and wings round Elegy, both sides, as tall as the box
  elCathedral(D, F, O, m) {
    const r = m.reach || 2, h = m.yHi || 4.2, life = Math.max(0.5, (m.ac || 0.4) + 0.2);
    elThornsFx(F, -r, r, h, { life });
    elSector(V3().set(F.x, F.y + h * 0.45, DUEL_Z + 0.15), r * 1.1, h * 0.6, 0, Math.PI * 2, { life, op: 0.28, col: 0x8a1430 });
    elSector(V3().set(F.x, F.y + h * 0.45, DUEL_Z + 0.15), r * 1.1, h * 0.6, 0, Math.PI * 2, { life: life * 0.9, op: 0.9, r0: 0.88, col: 0xc0204a, sweep: 3 });
    flashBody('housedim', 0.5); elFeathers(chest(F.u), 30, 3); sfx.boom(); sfx.art(); shake(0.3);
  },
  elTwilight(D, F, O, m) { const c = chest(F.u); elFeathers(c, 26, 2.6); elPetals(c, 20, 2.4); if (fxLevel() > 0) { fx.ring(c, 0xc0204a, 2.4, 0.5); fx.ring(c, 0x8a3ad0, 1.6, 0.4); } sfx.art(); sfx.magic(); },
});
// Elegy's shots: the lantern (a crimson flame in a black cage) and the Funeral's wave (a crescent of light, bulging the way
// it goes; obj.lookAt turns its +z along its flight); the moon, a bench, a teacup, a bouquet, a book for the scenes
const EL_LANTERN = () => voxObj('elLantern', g => {
  g.ell(0, 0, 0, 3, 3.6, 3, VX.glow(0xff3a5a)); g.ell(0, 0.4, 0, 1.6, 2, 1.6, VX.glow(0xffd0a0));
  for (const [x, z] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) for (let y = -4; y <= 4; y++) g.set(x, y, z, 0x1a141c);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { g.set(x, 5, z, Math.abs(x) + Math.abs(z) > 6 ? -1 : 0x1a141c); g.set(x, -5, z, 0x1a141c); }
  for (let a = 0; a < 10; a++) { const t = a / 10 * Math.PI; g.set(Math.round(Math.cos(t) * 2.5), 6 + Math.round(Math.sin(t) * 2.5), 0, 0xc8c0d0); }
}, 0.03);
function elCrescentObj(col, h) {
  const g = new THREE.Group(), mk = (r0, c, op) => {
    const geo = new THREE.RingGeometry(r0, 1, 32, 1, deg(-78), deg(156)); geo.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.scale.set(1, h, 0.45); return m;
  };
  g.add(mk(0.55, col, 0.75)); g.add(mk(0.82, 0xffd0d8, 0.9));
  return g;
}
Object.assign(PROJ, {
  lantern: () => EL_LANTERN(),
  crescent: () => elCrescentObj(0xc0204a, 1.0),
  elMoon: () => {
    const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xd02048, toneMapped: false }));
    const bite = new THREE.Mesh(new THREE.CircleGeometry(0.92, 48), new THREE.MeshBasicMaterial({ color: 0x0c0610, toneMapped: false })); bite.position.set(0.42, 0.18, 0.01);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), new THREE.MeshBasicMaterial({ color: 0x8a1430, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.z = -0.02;
    g.add(halo); g.add(disc); g.add(bite); return g;
  },
  elBench: () => voxObj('elBench', g => {
    const I = 0x1a161e, I2 = 0x2e2836;
    for (let x = -20; x <= 20; x++) for (let z = -5; z <= 5; z++) g.set(x, 0, z, (z & 1) ? I : I2);                  // the seat's slats
    for (let x = -20; x <= 20; x++) for (let y = 2; y <= 16; y++) if ((x % 4 === 0) || y === 16 || y === 9) g.set(x, y, -6, I);   // the back's iron
    for (let x = -12; x <= 12; x += 6) { g.ell(x, 12, -6, 1.6, 1.6, 0.6, 0xc0204a); }                                 // iron roses on it
    for (const x of [-19, 19]) for (const z of [-5, 4]) for (let y = -16; y <= -1; y++) g.set(x, y, z, I);           // legs
    for (const x of [-21, 21]) for (let z = -6; z <= 5; z++) g.set(x, 4 + Math.round(Math.sin((z + 6) / 11 * Math.PI) * 2), z, I2);   // arms
  }, 0.03),
  elCup: () => voxObj('elCup', g => { g.ell(0, 0, 0, 2.2, 1.6, 2.2, (x, y, z) => (y > 1 ? 0x2a1014 : 0xf4eef2)); g.set(0, 1, 0, 0x6a2a1a); for (let y = -1; y <= 1; y++) g.set(3, y, 0, 0xf4eef2); g.ell(0, -2, 0, 3, 0.5, 3, 0xc0204a); }, 0.022),
  elBouquet: () => voxObj('elBouquet', g => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.round(Math.cos(a) * 2.5), z = Math.round(Math.sin(a) * 2.5); g.ell(x, 6 + (i & 1), z, 1.6, 1.4, 1.6, i & 1 ? 0xc0204a : 0x8a1430); }
    g.ell(0, 7, 0, 1.8, 1.6, 1.8, 0xe0306a); for (let y = -6; y <= 4; y++) g.set(0, y, 0, 0x1a2a1e); g.ell(0, -1, 0, 1.6, 2, 1.6, 0x2a2030);
  }, 0.03),
  elBook: () => voxObj('elBook', g => { for (let x = -5; x <= 5; x++) for (let y = -4; y <= 4; y++) { g.set(x, y, 0, x === 0 ? 0x1a141c : 0xf0e6d8); g.set(x, y, -1, 0x2a1020); } g.set(-3, 2, 1, 0x3a3038); g.set(3, 2, 1, 0x3a3038); }, 0.024),
});
// a lantern's flicker and motes; the wave's petals
function elShotStep(p, dt) {
  if (fxLevel() === 0) return;
  if (p.kind === 'lantern') { if (rnd() < 0.35) fx.spawn(p.obj.position, { v: V3().set(0, 0.6, 0), col: rnd() < 0.5 ? 0xffd0a0 : 0x8a3ad0, size: 0.035, life: 0.35, g: -0.5, drag: 1 }); return; }
  const h = (p.m.hitY || 0.7) + 0.3;
  if (rnd() < 0.8) fx.spawn(V3().set(p.x, p.y + (rnd() - 0.5) * h * 2, DUEL_Z), { v: V3().set(-Math.sign(p.vx) * 1.5, 0.5, (rnd() - 0.5)), col: EL_PETAL[(rnd() * 4) | 0], size: 0.06, life: 0.5, g: 1, drag: 1.5 });
}
// Garden of Eternal Rest: where each piece will burst, a crimson flower opens on the floor; then thorns
function elBloomMark(d, col) {
  const at = V3().set(d.x, 0.05, DUEL_Z);
  fx.ring(at, col, (d.m.w || 1.4) * 0.6, d.t);
  if (fxLevel() > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fx.spawn(at.clone().add(V3().set(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3)), { v: V3().set(Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.2), col: i & 1 ? col : 0xff6a8a, size: 0.08, life: d.t + 0.1, g: 0, drag: 2, shrink: false }); }
  sfx.ui();
}
function elRestFx(d, base) {
  const F = d.F, w = d.m.w || 1.4, x0 = (d.x - F.x) * F.dir;
  elThornsFx(F, x0 - w / 2 - 0.2, x0 + w / 2 + 0.2, 3.0, { life: 0.45 });
  elPetals(V3().set(d.x, 1.2, DUEL_Z), 22, 3); sfx.boom(); shake(0.12);
}
// Requiem of the Crimson Moon (spec 28; the scene is ours). The crescent catches them; the world goes dark; a crimson
// moon rises behind them; a garden of crimson roses opens round them; thorns go through them again and again while Elegy's
// moths gather; they lower their hat's brim; under the moon one great flower opens beneath them and bursts
SCENE.elRequiem = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'elSweep', free: true, fx: 'elReqDark', cam: { on: 'O', w: 7, y0: 1.4, yk: 1 } },
  { t: 0.45, ox: 0, oy: 0.1, rot: 0, pose: 'elRaise', free: true, fx: 'elReqMoon', cam: { on: 'O', w: 11.5, y0: 2.4, yk: 1, pitch: 0.12 } },
  { t: 0.95, ox: 0, oy: 0.15, rot: 0, pose: 'elGesture', free: true, fx: 'elReqGarden' },
  ...[1.25, 1.45, 1.65, 1.85, 2.05].map((t, i) => ({ t, ox: i % 2 ? 0.1 : -0.1, oy: 0.2 + i * 0.08, rot: i % 2 ? -0.25 : 0.2, pose: i % 2 ? 'elGesture' : 'elRaise', free: true, hit: 30 / 430, fx: 'elReqThorn' })),
  { t: 2.35, ox: 0.1, oy: 0.6, rot: -0.2, pose: 'elHat', free: true, fx: 'elReqMoths', cam: { w: 4.6, y0: 1.5, yk: 1, dx: 0.2, pitch: 0.06 } },
  { t: 2.95, ox: 0.2, oy: 0.7, rot: -0.3, pose: 'elCathedral', free: true, fx: 'elReqRise', cam: { on: 'O', w: 12, y0: 2.6, yk: 1, pitch: 0.14 } },
  { t: 3.25, ox: 1.2, oy: 1.4, rot: -1.4, pose: 'elCathedral', free: true, hit: 280 / 430, fx: 'elReqBloom' },
  { t: 3.8, pose: 'elegy', free: true, fx: 'elReqEnd', cam: { w: 7, y0: 1.5, yk: 1 } },
  { t: 4.1, end: true },
], { remote: true });
function elRoseProp(D, x, z, s, t0, tag = 'elReq') {
  return propAdd(D, 'briar', { x, y: 0, z, scale: s, life: 9, tag, rise: 0, upd: (p) => { p.rise = clamp((p.t - t0) / 0.5, 0, 1) * 0.55; } });
}
Object.assign(PFX, {
  elReqDark(D, F, O) { document.body.classList.add('housedim'); const c = chest(O.u); fx.ring(c, 0xc0204a, 2.2, 0.5); elPetals(c, 20, 2.4); sfx.art(); },
  elReqMoon(D, F, O) {
    propAdd(D, 'proj:elMoon', { x: O.x + F.dir * 0.8, y: 2.5, z: -3.2, yawA: 0, life: 9, tag: 'elReq', scale: 0.4, upd: (p, dt) => { p.y = toward(p.y, 5.2, dt * 3); p.scale = toward(p.scale, 2.2, dt * 2.4); } });
    if (fxLevel() > 0) fx.ring(V3().set(O.x, 4.5, DUEL_Z - 2), 0xc0204a, 4, 0.8); sfx.magic(); sfx.boom();
  },
  elReqGarden(D, F, O) {
    for (const [dx, dz, sc, t0] of [[-1.6, -0.5, 1.0, 0], [-0.9, 0.6, 0.8, 0.08], [-0.4, -0.9, 0.9, 0.15], [0.5, 0.7, 0.85, 0.05], [1.1, -0.6, 1.0, 0.12], [1.8, 0.3, 0.8, 0.2]]) elRoseProp(D, O.x + dx, dz, sc, t0);
    elPetals(V3().set(O.x, 0.6, DUEL_Z), 30, 3); sfx.ui(); sfx.magic();
  },
  elReqThorn(D, F, O) {
    const c = chest(O.u), x = (O.x - F.x) * F.dir;
    elThornsFx(F, x - 0.4, x + 0.4, 2.6, { life: 0.3 }); fx.burst(c, [0xc0204a, 0xff6a8a, 0xffffff], 14, 2.6, 0.06, 0.3, 0); sfx.hit(true); shake(0.12);
  },
  elReqMoths(D, F, O) {
    for (let i = 0; i < 8; i++) {
      const a0 = i / 8 * TAU, r0 = 1.3 + (i & 1) * 0.4;
      propAdd(D, i & 1 ? 'mothV' : 'moth', { x: O.x, y: 1.4, z: 0, life: 1.6, tag: 'elReq', scale: 0.9, dir: i & 1 ? 1 : -1,
        upd: (p, dt) => { const a = a0 + p.t * 2.6; p.x = O.x + Math.cos(a) * r0; p.z = Math.sin(a) * r0 * 0.6; p.y = 1.2 + Math.sin(p.t * 3 + i) * 0.4; p.dir = Math.sin(a) > 0 ? 1 : -1; } });
    }
    fx.burst(worldOf(F.u, 'head'), [0xc0204a, 0xffd0a0], 10, 0.9, 0.04, 0.4, -0.5); sfx.ui();
  },
  elReqRise(D, F, O) { for (const p of propsTagged(D, 'elReq')) if (p.v && p.v.proj) p.scale = 2.6; flashBody('wbflash', 0.06); const at = V3().set(O.x, 0.05, DUEL_Z); fx.ring(at, 0xc0204a, 3.2, 0.4); fx.ring(at, 0xffd0a0, 1.6, 0.3); sfx.magic(); },
  elReqBloom(D, F, O) {
    document.body.classList.remove('housedim'); flashBody('wbflash', 0.12);
    const at = chest(O.u), x = (O.x - F.x) * F.dir;
    elThornsFx(F, x - 1.2, x + 1.2, 4.2, { life: 0.6 });
    if (fxLevel() > 0) { fx.burst(at, [0xc0204a, 0xff6a8a, 0x8a3ad0, 0xffffff], 100, 9, 0.14, 1.1, 0); for (const [c, r] of [[0xffffff, 5.5], [0xc0204a, 3.8], [0x8a3ad0, 2.4]]) fx.ring(at, c, r, 0.55); }
    elPetals(V3().set(O.x, 3, DUEL_Z), 60, 4);
    sfx.boom(); sfx.thud(); sfx.art(); shake(0.9);
  },
  elReqEnd(D, F, O) { for (const p of propsTagged(D, 'elReq')) p.life = Math.min(p.life, p.t + 0.6); elFeathers(chest(F.u), 12, 1.4); },
});
// Elegy's intro and victories (spec 40, adapted: the owl for the raven, the moths for the familiars). The intro: lantern
// moths drift over an empty stage; a crimson rose grows out of the floor in a circle of light; Elegy comes together out of
// black feathers, takes the hat out of the air and puts it on; the owl lands on their shoulder; a polite smile; a crescent
// from the parasol; stance. Victories: tea (a moth beside them, offered a little something); the owl on their hand, stroked,
// gone in motes, the hat settled, they turn away; the two moths bring them a bouquet of crimson roses; they sit on an iron
// garden bench with a book while the moths settle beside them. By the ultimate: the moon stays up over the roses, the
// owl lands on their shoulder and they walk slowly away through the garden as feathers drift down
function elMothProp(D, F, model, x, y, o = {}) {
  return showProp(D, F, model, { x, y, dir: o.dir ?? -F.dir, scale: o.scale ?? 1 }, o.path || (p => { p.y = y + Math.sin(p.t * 2.4) * 0.12; }));
}
function elOwlTo(D, F, from, to, t1, o = {}) {
  return showProp(D, F, 'owl', { x: from[0], y: from[1], dir: Math.sign(to[0] - from[0]) || F.dir, scale: o.scale ?? 0.7 }, p => {
    const k = clamp(p.t / t1, 0, 1), e = easeOut(k); p.x = lerp(from[0], to[0], e); p.y = lerp(from[1], to[1], e) + Math.sin(k * Math.PI) * 0.6; p.flap = k < 1 ? 1 : 0;
    if (o.follow) { const at = o.follow(); if (k >= 1) { p.x = at[0]; p.y = at[1]; } }
  });
}
const elShoulder = (F) => { const v = worldOf(F.u, 'uArmR'); return [v.x - F.dir * 0.05, v.y + 0.22]; };
Object.assign(SHOW, {
  elegyIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    u.body.visible = false;
    return showRun(D, F, 4.6, [
      [0.0, () => { for (let i = 0; i < 3; i++) elMothProp(D, F, i & 1 ? 'mothV' : 'moth', x0 + s * (0.8 + i * 0.9), 1.6 + i * 0.4, { scale: 0.8, path: p => { p.x += Math.sin(p.t * 1.3 + i) * 0.005; p.y = 1.6 + i * 0.4 + Math.sin(p.t * 2 + i) * 0.2; } }); }],
      [0.4, () => { showProp(D, F, 'briar', { x: x0, y: 0, scale: 0.6, rise: 0 }, p => { p.rise = clamp((p.t - 0.2) / 0.8, 0, 1) * 0.3; }); fx.ring(V3().set(x0, 0.05, DUEL_Z), 0xc0204a, 1.8, 1.2); sfx.magic(); }],
      [1.2, () => { elFeathers(V3().set(x0, 1.2, DUEL_Z), 40, 2.6); sfx.whoosh(); }],
      [1.45, () => { u.body.visible = true; u.poser.set(POSE.elVanish, 0.01); u.poser.set(POSE.elRaise, 0.35); sfx.art(); }],
      [2.0, () => { u.poser.set(POSE.elHat, 0.25); floater(u, 'Ah. There it is.', 'state st-launch', 0.2); }],
      [2.6, () => { const at = elShoulder(F); elOwlTo(D, F, [x0 - s * 3, 3.2], at, 0.7, { follow: () => elShoulder(F) }); }],
      [3.4, () => { u.poser.set(POSE.elBow, 0.3); floater(u, 'Good evening.', 'state st-launch', 0.2); }],
      [4.0, () => { u.poser.set(POSE.elSweep, 0.15); elCrescent(F, { reach: 1.4, yLo: 0.6, yHi: 1.8, ac: 0.2 }, 'line'); sfx.whoosh(); }],
      [4.35, () => rest(u, 0.3)],
    ]);
  },
  elegyTea(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    return showRun(D, F, 4.2, [
      [0.1, () => { u.poser.set(POSE.elRose, 0.3); elPetals(chest(u), 10, 1); showProp(D, F, 'proj:elCup', { x: x0, y: 1.5, scale: 1, yawA: 0 }, p => { const h = palmOf(u, 'L') || chest(u); p.x = h.x; p.y = h.y + 0.06; }); }],
      [0.9, () => { floater(u, '...', 'state st-launch', 0.2); sfx.ui(); }],
      [1.5, () => { elMothProp(D, F, 'moth', x0 + s * 0.9, 1.4, { scale: 0.9 }); elPetals(V3().set(x0 + s * 0.9, 1.4, DUEL_Z), 10, 1); sfx.magic(); }],
      [2.3, () => { u.poser.set(POSE.elGesture, 0.3); floater(u, 'For you. Don’t tell the owl.', 'state st-launch', 0.2); }],
      [3.6, () => rest(u, 0.3)],
    ]);
  },
  elegyOwl(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, hand = () => { const h = palmOf(u, 'L') || chest(u); return [h.x, h.y + 0.15]; };
    let owl = null;
    return showRun(D, F, 4.4, [
      [0.1, () => { u.poser.set(POSE.elGesture, 0.3); }],
      [0.3, () => { owl = elOwlTo(D, F, [x0 + s * 3.5, 3.4], hand(), 0.9, { follow: hand }); }],
      [1.5, () => { u.poser.set(POSE.elBeckon, 0.4); floater(u, 'There, there.', 'state st-launch', 0.2); }],
      [2.6, () => { if (owl) owl.life = 0; const h = hand(); elFeathers(V3().set(h[0], h[1], DUEL_Z), 24, 1.6); sfx.magic(); }],
      [3.0, () => { u.poser.set(POSE.elHat, 0.3); }],
      [3.6, () => { tween(0.4, k => { u.g.rotation.y = lerp(s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2, k); }); }],
    ]);
  },
  elegyRoses(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    return showRun(D, F, 4.4, [
      [0.1, () => { elMothProp(D, F, 'moth', x0 + s * 1.2, 1.5, { scale: 0.9 }); elMothProp(D, F, 'mothV', x0 - s * 0.9, 1.7, { scale: 0.9 }); sfx.magic(); }],
      [0.9, () => { showProp(D, F, 'proj:elBouquet', { x: x0 + s * 1.1, y: 1.2, scale: 1, yawA: 0 }, p => { const k = clamp((p.t - 0.1) / 0.8, 0, 1), h = palmOf(u, 'L') || chest(u); p.x = lerp(x0 + s * 1.1, h.x, k); p.y = lerp(1.2, h.y, k); }); }],
      [1.2, () => { u.poser.set(POSE.elRose, 0.4); }],
      [2.2, () => { floater(u, 'Thank you for a most interesting evening.', 'state st-launch', 0.2); elPetals(chest(u), 12, 1); }],
      [3.6, () => { u.poser.set(POSE.elBow, 0.3); }],
    ]);
  },
  elegyBench(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    return showRun(D, F, 4.4, [
      [0.1, () => { showProp(D, F, 'proj:elBench', { x: x0, y: 0.42, z: -0.25, scale: 1, yawA: s > 0 ? Math.PI / 2 : -Math.PI / 2 }, p => {}); elPetals(V3().set(x0, 0.6, DUEL_Z), 20, 2); sfx.magic(); }],
      [0.4, () => { u.poser.set(POSE.rkSit, 0.4); u.g.position.y = 0.05; }],
      [1.0, () => { showProp(D, F, 'proj:elBook', { x: x0, y: 1.1, scale: 1, yawA: 0 }, p => { const h = palmOf(u, 'L') || chest(u); p.x = h.x + s * 0.1; p.y = h.y + 0.1; }); sfx.ui(); }],
      [1.6, () => { elMothProp(D, F, 'moth', x0 + s * 0.6, 0.65, { scale: 0.7 }); elMothProp(D, F, 'mothV', x0 - s * 0.6, 0.7, { scale: 0.7 }); }],
      [2.6, () => floater(u, '...', 'state st-launch', 0.2)],
    ]);
  },
  elegyRequiem(D, F) {
    const u = F.u, s = F.dir, x0 = F.x;
    return showRun(D, F, 5.0, [
      [0.0, () => { document.body.classList.add('housedim'); showProp(D, F, 'proj:elMoon', { x: x0 + s * 1.5, y: 5.2, z: -3.2, scale: 2.2, yawA: 0 }, p => {});
        for (let i = 0; i < 7; i++) showProp(D, F, 'briar', { x: x0 + s * (i - 2) * 0.7, y: 0, z: (i & 1 ? 0.5 : -0.6), scale: 0.9, rise: 0.5 }, p => { p.rise = 0.5; }); }],
      [0.5, () => { const at = elShoulder(F); elOwlTo(D, F, [x0 - s * 3, 3.5], at, 0.8, { follow: () => elShoulder(F) }); }],
      [1.5, () => { const xs = F.x; tween(2.6, k => { u.g.position.x = lerp(xs, xs - s * 1.6, k); u.poser.set(Math.floor(k * 8) & 1 ? POSE.treadR : POSE.treadL, 0.3); }); u.g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; }],
      ...[1.6, 2.2, 2.8, 3.4, 4.0].map(t => [t, () => elFeathers(V3().set(x0 + (rnd() - 0.5) * 3, 3, DUEL_Z), 8, 0.6)]),
      [2.0, () => { cam.cineO = { w: 12, y0: 2.6, yk: 1, pitch: 0.14 }; cam.cine = u; }],
      [4.6, () => { cam.cine = null; cam.cineO = null; document.body.classList.remove('housedim'); }],
    ]);
  },
});
const STAGE_GOLD = [0xffd870, 0xfff6d8, 0xe8be4a];
// the tip of his baton (the hand when he holds none)
function batonTip(u) {
  const w = u.rig && u.rig.parts.wpnR; if (!w) return palmOf(u, 'R') || chest(u);
  w.updateWorldMatrix(true, false); return V3().set(0, 0, 0.6).applyMatrix4(w.matrixWorld).setZ(DUEL_Z);
}
const WRATH = [0x3a1448, 0x7a2ad0, 0xff3040, 0x9a1e2e], ASHES = [0x8e8a86, 0xc8c2ba, 0x4a4642];
function eyesFlare(u) { const h = worldOf(u, 'head'); h.y += 0.08; fx.burst(h, [0xff3040, 0xffb0a0], 10, 0.8, 0.04, 0.3, 0); }
function flashBody(cls, s) { if (fxLevel() === 0) return; document.body.classList.add(cls); later(s, () => document.body.classList.remove(cls)); }
// a crimson crack across the screen, a new shape for each blow (index.html #veil svg)
function ashCrack() {
  const svg = document.getElementById('ashcrack'); if (!svg) return;
  const cx = 30 + rnd() * 40, cy = 30 + rnd() * 40; let d = '';
  for (let i = 0, n = 4 + ((rnd() * 3) | 0); i < n; i++) {
    let a = rnd() * TAU, x = cx, y = cy; d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 6; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * (6 + rnd() * 8); y += Math.sin(a) * (6 + rnd() * 8); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
  }
  svg.innerHTML = `<path d="${d}" fill="none" stroke="#ff3040" stroke-width="0.7" stroke-linejoin="bevel"/><path d="${d}" fill="none" stroke="#fff0e8" stroke-width="0.2"/>`;
}

// Open Collection (an install): the time runs only out of cinematics; a dark aura with eyes in it; when it ends,
// the stocks are clamped to what he may hold
const INST = { summonRc: 0.7, commandSt: 0.5, normDmg: 1.1 };       // proposed, untuned (docs/characters/myriad.md)
function instTick(D, F, dts) {
  F.inst -= dts;
  if (fxLevel() > 0 && F.u.alive && rnd() < dts * 14) {
    const w = worldOf(F.u);
    fx.spawn(V3().set(w.x + (rnd() - 0.5) * 0.9, 0.3 + rnd() * 1.8, w.z + (rnd() - 0.5) * 0.6), { col: rnd() < 0.75 ? INK[(rnd() * 3) | 0] : 0xb0182c, size: 0.06 + rnd() * 0.05, life: 0.6, g: -1.2 });
    if (rnd() < 0.25) eyesAt(w.x, 1.3, w.z, 1, 0.4);
  }
  if (F.inst <= 0) {
    F.inst = 0; const R = F.u.d.resource; if (R) F.res = Math.min(F.res, R.max);
    floater(F.u, 'Collection closed', 'miss', 0.2);
  }
}
// a super that takes back what is out (Throne of the Beasts, Every Living Thing): each streaks home
function beastsAbsorb(D, F) {
  for (const e of D.ents) if (e.F === F && beastLive(e)) {
    if (fxLevel() > 0 && e.vis && !e.under) fx.burst(V3().set(e.x, e.y + 0.4, DUEL_Z + BZ), INK, 10, 1.8, 0.06, 0.4, 0);
    beastGo(e, 'absorbed');
  }
}
function applyBuff(F, m) {
  const u = F.u;
  if (m.heal) { heal(u, u.max * m.heal); sfx.heal(); }
  if (m.armor) { F.armor = m.armor; F.armorT = m.dur || 6; floater(u, 'Armour', 'shield'); }
  if (m.pow) { F.powT = m.dur || 6; if (u.buf) u.buf.pow = m.pow; floater(u, 'Power up', 'state st-launch'); }
  if (m.guardFill) F.gg = 100;
  if (m.inst) {
    const R = u.d.resource;
    F.inst = F.instMax = m.inst / 60; if (R) { F.res = R.max; F.resT = 0; F.resP = 0; }
    sfx.art();
    if (fxLevel() > 0) { fx.burst(chest(u), [0x141219, 0x6e0c16, 0xff3040, 0x2c2838], 40, 4, 0.08, 0.7, 0); fx.ring(worldOf(u), 0x8a1c2c, 2.4, 0.5); }
  }
  fx.ring(worldOf(u), parseInt(u.d.hue.slice(1), 16), 1.4, 0.5); fx.rise(worldOf(u), [parseInt(u.d.hue.slice(1), 16), 0xffffff], 14, 2);
}
// a command grab: it goes through a guard, picks them up off the floor, and the throw plays as a short scene
function tryGrab(D, F, O, m) {
  const dx = (O.x - F.x) * F.dir;
  const c0 = D.combo[F.side];
  const ok = dx >= -0.2 && dx <= m.reach && O.y < 0.15 && O.inv <= 0 && O.u.alive && !['getup', 'roll', 'tumble'].includes(O.mode)
    && (O.mode !== 'down' || ((!c0 || (c0.otg || 0) < 3) && O.mt < O.dur - 0.08));
  if (!ok) { sfx.whoosh(); return; }
  m.hit = true; m.hitT = m.t; D.quiet = 0;
  if (D.ents.length) beastsShaken(D, O);
  const c = comboFor(D, F.side, O);
  if (O.mode === 'down') { c.otg = (c.otg || 0) + 1; floater(O.u, 'OTG grab', 'state st-down', 0.2); }
  c.chain.push({ who: nameOf(F.u), name: m.name, to: m.state }); comboUI(c);
  O.mv = null; O.ctr = 0;
  runSeq(D, async () => {
    const a = F.u, t = O.u;
    t.body.position.set(0, 0, 0); t.body.rotation.set(0, 0, 0); t.g.position.y = 0;
    t.poser.set(POSE.hurt, 0.06, true); a.poser.set(POSE.scoop, 0.06, true); setFace(a, 'stern', 'shout');
    floater(t, 'Grabbed!', 'miss', 0.3); sfx.hit(false); await wait(0.16);
    a.poser.set(POSE.raise, 0.12); t.poser.set(POSE.air, 0.12);
    await moveG(t, V3().set(clamp(F.x - F.dir * 0.85, -STAGE_X, STAGE_X), 0, DUEL_Z), 0.26, 1.9, false);
    a.poser.set(POSE.chop, 0.06, true);
    blow(a, t, m.dmg, c, 'special', { heavy: true, noArc: true, n: 20 }); gain(F.side, 3);
    fx.dust(worldOf(t), 18); shake(0.3);
    if (t.alive && m.state) await putState(t, m.state, a, c);
  });
}
// a parry stance caught something: the attack is cancelled and the answer lands
// a counter that names what it takes (data ctrAll: every strike and ordinary shot, but no throw, command grab, super, ultimate,
// unblockable or Burst: Infinite Reconstruction)
const ctrTakes = (cm, m) => !cm.ctrAll || !(m.type === 'grab' || m.kind === 'throw' || m.kind === 'super' || m.ultimate || m.unblock || m.art || m.burst || (RANGED(m) && !ordinaryShot(m)));
function counterHit(D, C, A, m) {
  const cm = C.mv; C.ctr = 0;
  const scn = cm.v2 && cm.scene && SCENE[cm.scene];                       // (a cinematic counter: its catch gives the reward)
  if (cm.ess && !scn) essGain(D, C, cm.ess, cm.id, null);                  // (Palimpsest's counter super reads them too)
  if (cm.ana && !scn) anaAdd(D, C, A, cm.ana, cm.id);
  floater(C.u, 'Counter!', 'state st-launch', 0.45); sfx.wall(); hitstop = Math.max(hitstop, 0.16);
  fx.ring(chest(C.u), 0xfff3c8, 1.4, 0.35); fx.burst(chest(C.u), [0xfff3c8, 0xffffff], 16, 3);
  if (cm.heal) heal(C.u, C.u.max * cm.heal);
  cm.phase = 'rc'; cm.t = cm.st + cm.ac; cm.hit = true;
  const ranged = m.type === 'shot' || m.type === 'drop' || m.type === 'quake';
  if (ranged && Math.abs(A.x - C.x) > C.kit.reach + 0.8 && !cm.tele) return;     // a shot is just stopped
  if (!ranged) { A.mv = null; resetString(A); if (!airborne(A)) setMode(A, 'stun', 0.3); }
  if (cm.tele) { vanish(C, clamp(A.x - A.dir * 0.9, -STAGE_X, STAGE_X) - C.x); }
  C.dir = Math.sign(A.x - C.x) || C.dir;
  C.u.poser.set(P_(cm.pose) || C.u.stance, 0.05, true);
  // a cinematic counter (Infinite Reconstruction; with tele, a shot from afar: they come apart and reform at the shooter):
  // its scene deals the damage (the move goes back to its active frames, where a caught rival's scene is stepped); any
  // other counter strikes back with its own hit
  if (scn && A.u.alive) { cm.phase = 'ac'; cm.t = cm.st; sceneCatch(D, C, A, cm); sceneStart(D, C, A, cm); return; }
  if (cm.v2) { landHit(D, C, A, { ...cm, phase: 'ac', ox: C.x }, C.u, false); return; }

  landHit(D, C, A, { dmg: cm.dmg, state: cm.state, name: cm.name, special: true, heavy: true, stun: 0.5, push: 0.35, kind: 'special', arcCol: cm.arc });
}

// A reflect stance that also meets strikes (data parry: 'negate' | 'counter'; the cyber-ninja's Still Water and Mirror
// Lake): a strike from in front on its active frames is turned aside. 'negate' (the plain stance) stops highs and mids
// (a low, a throw, a projectile it can't send back and a super get through) and the stance goes on; 'counter' (the EX)
// answers any close strike with the move's own hit (its dmg, lv and onHit), then recovers
function parryable(pm, m, F, O) {
  if (['shot', 'drop', 'quake', 'impact', 'grab'].includes(m.type) || m.kind === 'throw' || m.beast) return false;
  if (m.kind === 'cover' || m.kind === 'assist' || m.kind === 'super' || m.ultimate || m.burst) return false;
  if ((F.x - O.x) * O.dir < -0.15) return false;                                   // from behind
  if (pm.parry === 'counter') return Math.abs(F.x - O.x) <= (pm.parryRange || 2.4);
  return !m.low;
}
function parryHit(D, C, A, m) {
  const cm = C.mv, at = chest(C.u); at.x += C.dir * 0.4;
  cm.refl = true;
  if (D.train) D.train.parry = { t: D.simT, kind: cm.parry, name: m.name };
  if (cm.parry === 'counter') {
    floater(C.u, cm.parryWord || 'Counter!', 'state st-launch', 0.45); sfx.wall(); hitstop = Math.max(hitstop, 0.16);
    fx.ring(at, cm.reflCol || 0xfff3c8, 1.6, 0.35); fx.burst(at, [cm.reflCol || 0xfff3c8, 0xffffff], 20, 3.4);
    cm.phase = 'rc'; cm.t = cm.st + cm.ac; cm.hit = true;
    A.mv = null; resetString(A); if (!airborne(A)) setMode(A, 'stun', 0.3);
    C.dir = Math.sign(A.x - C.x) || C.dir;
    C.u.poser.set(P_(cm.ctrPose || cm.pose) || C.u.stance, 0.05, true);
    landHit(D, C, A, { ...cm, uid: ++useN, phase: 'ac', ox: C.x, type: 'hit', parry: null }, C.u, false);
    return 'countered';
  }
  floater(C.u, cm.parryWord || 'Deflected', 'state', 0.2); sfx.clank();
  if (fxLevel() > 0) { fx.burst(at, [cm.reflCol || 0xfff3c8, 0xffffff], 12, 2.6, 0.05, 0.25); fx.ring(at, cm.reflCol || 0xfff3c8, 0.9, 0.2); }
  stopFor(m, C, fr(8));
  if (!airborne(A)) A.vx = (Math.sign(A.x - C.x) || -C.dir) * 3.2;
  return 'parried';
}
/* ------------------------------------------- the hungry theorem (VIOLET_APOCRYPHA) -- */
// Cinnabar (docs/characters/cinnabar.md). Her homunculi are creatures on path 'phantom': humanoid figures (a rig from
// gear.js LOOKS, drawn see-through in their own colour) that stand up out of quicksilver where she calls them and act on
// their own (spec 14-15, 42-43). Placement: place (metres ahead), far (farPlace: further out, beyond the rival if they're
// nearer), behind (behindAt: just beyond the rival); each faces the rival. States (spec 15): pend (a group's later one,
// not yet there) -> emerge (materialising) -> wait -> advance (Nigredo walks, Rubedo rushes) -> wind -> attack ->
// recover -> gone ('done', 'shaken': interrupted, 'expired', 'dissolved', 'cleared'). keepAt: frames after which a hit on
// her no longer sends it away (null: never; 0: from the start). ph: 'pale' (strikes where it stands: hits × gap),
// 'rush' (a run of `travel` m at `speed`, one hit), 'walk' (walks at walkV; at strikeT frames or within strikeAt m,
// sst frames of start-up then sac active; a body in the way from pushAt frames, farPushAt when called from afar),
// 'volley' (shots, sub-moves, at its waves' frames). Never hit by strikes (hp 0): the answer to one is the summoner.
// Boiling Point's phK: { emerge, wait, life } factors. One at a time (the projectile rule); a group (data group: [{ beast,
// wait, behind, far }]) is one move's volley.
const dashWin = (F, w) => F.mode === 'dash' && !airborne(F) && F.vx * F.dir > 0 && F.mt >= fr(w[0] - 1) - EPS && F.mt <= fr(w[1]) + EPS;
const phK = F => (F.form && F.inst > 0 && F.form.phK) || {};
// struck already (or striking): no longer something to send (6E) or burst (22E)
const phStruck = e => e.hitN > 0 || e.act || e.st === 'attack' || e.st === 'recover' || (e.fired && e.fired.size > 0);
const phWaiting = e => e.st === 'emerge' || e.st === 'wait' || (e.def.ph === 'walk' && e.st === 'advance');
const phantomPick = (D, F) => D.ents.find(e => e.F === F && e.path === 'phantom' && beastLive(e) && e.st !== 'pend' && !phStruck(e)) || null;
// its state as the HUD names it (spec 58): materialising, waiting, advancing, attacking, expiring (its last half second)
function phStateName(e) {
  if (e.st === 'pend' || e.st === 'emerge') return 'Forming';
  if (e.st === 'recover' || (e.lifeT && e.lifeT - e.age < fr(30) && !e.act)) return 'Fading';
  if (e.st === 'wait') return 'Waiting';
  if (e.st === 'advance' && !e.act) return 'Advancing';
  return 'Attacking';
}
// a move that calls several (Magnum Opus, the EX calls): one after another, each at its own frame
function groupOut(D, F, O, m) {
  let first = null;
  for (const g of m.group) {
    const e = spawnEnt(D, F, O, { ...m, beast: g.beast, far: g.far ?? m.far, behind: g.behind });
    if (g.wait > 0) { e.st = 'pend'; e.pend = fr(g.wait); e.vis.obj.visible = false; } else phRise(e);
    first = first || e;
  }
  return first;
}
function phantomPlace(D, F, O, m, e) {
  const d = e.def, k = phK(F);
  e.far = !!(m.far || m.behind); e.behind = !!m.behind;
  e.kE = k.emerge ?? 1; e.kW = k.wait ?? 1; e.lifeT = fr(d.life || 100) * (k.life ?? 1);
  e.fired = new Set(); e.dist = 0; e.step = 0;
  if (d.keepAt === 0) e.committed = true;                                 // (the EX's and the super's: committed from the start)
  phantomSpot(D, F, O, e);
  if (!m.group) phRise(e);
}
function phantomSpot(D, F, O, e) {
  const d = e.def;
  let x;
  if (e.behind) { const s = Math.sign(O.x - F.x) || F.dir; x = O.x + s * (d.behindAt ?? 1.2); }
  else x = F.x + F.dir * (e.far ? d.farPlace ?? 3.2 : d.place ?? 0.8);
  e.x = clamp(x, -STAGE_X + 0.2, STAGE_X - 0.2); e.y = 0;
  e.dir = e.mdir = Math.abs(O.x - e.x) > 0.1 ? Math.sign(O.x - e.x) : F.dir;
}
// quicksilver threads spread on the floor and the figure stands up out of them
function phRise(e) {
  if (fxLevel() === 0) return;
  const c = e.def.col ?? 0xffffff, at = V3().set(e.x, 0.05, DUEL_Z);
  fx.ring(at, 0xd8dde6, 1.3, 0.35); fx.ring(at, c, 0.8, 0.3);
  fx.rise(at, [0xd8dde6, c, 0xffffff], 14, 2.2, 0.45);
}
function phantomMove(D, e, dt, O, F) {
  const d = e.def, T = n => e.t >= n - EPS;
  if (e.st === 'pend') {
    e.age = 0; e.pend -= dt;
    if (e.pend <= EPS) { e.st = 'emerge'; e.t = 0; phantomSpot(D, F, O, e); e.vis.obj.visible = true; phRise(e); }
    return;
  }
  if (!e.committed && d.keepAt != null && e.age >= fr(d.keepAt) * e.kE - EPS) { e.committed = true; if (D.train) D.train.phKeep = { t: D.simT, k: e.k }; }
  const face = () => { if (Math.abs(O.x - e.x) > 0.2) e.dir = e.mdir = Math.sign(O.x - e.x); };
  switch (e.st) {
    case 'emerge':
      if (T(fr(d.emerge || 8) * e.kE)) { e.t = 0; e.st = d.ph === 'volley' ? 'attack' : 'wait'; }
      break;
    case 'wait':
      face();
      if (e.go || T(fr(d.wait || 0) * e.kW)) phGo(D, e);
      break;
    case 'advance':
      if (d.ph === 'walk') {
        face(); e.vx = e.dir * (d.walkV || 1.2);
        const nx = clamp(e.x + e.vx * dt, -STAGE_X + 0.2, STAGE_X - 0.2); e.step += Math.abs(nx - e.x); e.x = nx;
        if (e.go || Math.abs(O.x - e.x) <= (d.strikeAt || 1.2) || e.age >= fr(d.strikeT || 60) - EPS) { e.st = 'wind'; e.t = 0; e.vx = 0; e.go = false; }
      } else {
        const nx = clamp(e.x + e.vx * dt, -STAGE_X + 0.1, STAGE_X - 0.1); e.dist += Math.abs(nx - e.x); e.x = nx;
        if (e.dist >= (d.travel || 4) - EPS || Math.abs(nx) >= STAGE_X - 0.1) phEnd(e);
      }
      break;
    case 'wind':
      face();
      if (T(fr(d.sst || 8))) { e.st = 'attack'; e.t = 0; e.act = true; e.cd = 0; sfx.whoosh(); }
      break;
    case 'attack':
      if (d.ph === 'volley') {
        const W = d.waves || [];
        for (const w of W) if (!e.fired.has(w.at) && e.age >= fr(w.at) - EPS) { e.fired.add(w.at); phShot(D, e, F, w); }
        if (e.fired.size >= W.length) { e.doneT ??= e.age; if (e.age - e.doneT >= fr(8) - EPS) phEnd(e); }
      } else if (d.ph === 'pale') { if (T(fr((d.m.hits || 1) * (d.gap || 5) + 3))) phEnd(e); }
      else if (T(fr(d.sac || 6))) phEnd(e);
      break;
  }
}
// what it does once its wait is over (or 6E sends it)
function phGo(D, e) {
  const d = e.def; e.t = 0; e.go = false;
  if (d.ph === 'pale') { e.st = 'attack'; e.act = true; e.cd = 0; sfx.whoosh(); }
  else if (d.ph === 'rush') { e.st = 'advance'; e.act = true; e.cd = 0; e.dist = 0; e.vx = e.dir * (d.speed || 9); e.mdir = e.dir; sfx.whoosh(); }
  else if (d.ph === 'walk') e.st = 'advance';
  else e.st = 'attack';
  if (D.train) D.train.phGo = { t: D.simT, k: e.k, st: e.st };
}
function phEnd(e) { e.st = 'recover'; e.t = 0; e.act = false; e.vx *= 0.3; }
// Pavo's waves: shots of hers (sub-moves), fired from where it stands, one move's volley
function phShot(D, e, F, w) {
  const sm = F.C.moves[w.shot]; if (!sm) return;
  fireOne(D, F, { ...sm, uid: e.uid, ox: e.x, oy: e.y, odir: e.dir, from: F.u });
  if (fxLevel() > 0) { const at = V3().set(e.x + e.dir * 0.5, e.y + (sm.oyAt ?? 1.1), DUEL_Z); fx.burst(at, [e.def.col ?? 0x2a90d8, 0xd8f0ff, 0xffffff], 10, 2.4, 0.05, 0.25); fx.ring(at, e.def.col ?? 0x2a90d8, 0.7, 0.2); }
}
// the figure: one rig per homunculus kind, pooled; see-through, tinted and glowing in its colour
const phRigPool = {};
const PH_POSE = {
  pale: { idle: 'phCrouch', atk: ['phClawA', 'phClawB'] },
  rush: { idle: 'phCrouch', run: 'phRush', atk: 'phRushHit' },
  walk: { idle: 'phStand', step: ['phStepA', 'phStepB'], wind: 'phWind', atk: 'phSmash' },
  volley: { idle: 'phConduct', atk: 'phCast' },
};
// a homunculus' figure from the pool (or built), tinted toward its colour: translucent, glowing a little
const PH_COL = { phAlbedo: 0xf0ecff, phRubedo: 0xd02a30, phNigredo: 0x3a2050, phPavo: 0x2a90d8 };
function phRig(key, col) {
  const pool = phRigPool[key] || (phRigPool[key] = []);
  let R = pool.pop();
  if (!R) {
    const rig = buildFighter(key), g = new THREE.Group(); g.add(rig.root);
    const mats = [rig.mat, rig.gmat].filter(Boolean);
    for (const mt of mats) { mt.transparent = true; mt.depthWrite = false; }
    R = { key, rig, g, mats, P: new Poser(rig) };
  }
  const tint = new THREE.Color(col ?? PH_COL[key] ?? 0xffffff);
  for (const mt of R.mats) { mt.color.setRGB(1, 1, 1).lerp(tint, 0.4); if (mt.emissive) mt.emissive.copy(tint).multiplyScalar(0.25); mt.opacity = 0; }
  R.g.visible = true; R.g.scale.setScalar(1); R.g.position.set(0, 0, 0); R.g.rotation.set(0, 0, 0);
  return R;
}
function phantomVis(d) {
  const R = phRig(d.rig || 'phAlbedo', d.col); scene.add(R.g);
  const P = { ...PH_POSE[d.ph] || PH_POSE.pale, ...(d.poses || {}) };
  R.P.set(P_(P.idle) || POSE.charge, 0.0001); R.P.update(0.001);
  return { obj: R.g, yaw: R.g, pitch: null, cs: [], ph: R, unit: { rig: R.rig, g: R.g } };
}
function phPoseFor(e) {
  const d = e.def, P = { ...PH_POSE[d.ph] || PH_POSE.pale, ...(d.poses || {}) };
  if (e.st === 'advance') return d.ph === 'walk' ? P.step[Math.floor(e.step / 0.36) & 1] : P.run;
  if (e.st === 'wind') return P.wind;
  if (e.st === 'attack' || (e.st === 'recover' && (e.hitN || d.ph === 'walk'))) return Array.isArray(P.atk) ? P.atk[Math.floor(e.t / fr(d.gap || 5)) & 1] : P.atk;
  return P.idle;
}
function phantomAnim(e, dt) {
  const v = e.vis, R = v.ph, d = e.def, L = e.lean;
  if (L && dt > 0) { L.x *= CONTACT.decay; L.y *= CONTACT.decay; if (Math.abs(L.x) + Math.abs(L.y) < 0.004) e.lean = null; }
  v.obj.position.set(e.x + (e.lean ? L.x : 0), e.y + (e.lean ? L.y : 0), DUEL_Z - 0.12);
  const face = e.st === 'advance' || e.st === 'attack' || e.st === 'recover' ? e.mdir : e.dir;
  v.obj.rotation.y = face > 0 ? Math.PI / 2 - 0.22 : -Math.PI / 2 + 0.22;
  // it rises out of the quicksilver and fades at the end, flickering a little all the while
  const em = e.st === 'emerge' ? easeOut(Math.min(1, e.t / Math.max(fr(d.emerge || 8) * (e.kE || 1), 1e-3))) : 1;
  const fade = e.st === 'recover' ? Math.max(0, 1 - e.t / fr(d.fade || 10)) : 1;
  v.obj.scale.set(1, 0.12 + 0.88 * em, 1);
  const op = (d.op ?? 0.72) * em * fade * (0.86 + 0.14 * Math.sin(e.age * 37 + e.id * 1.7));
  for (const mt of R.mats) mt.opacity = op;
  const key = phPoseFor(e);
  if (key !== e.pk) { e.pk = key; R.P.set(P_(key) || POSE.charge, e.st === 'attack' ? 0.04 : 0.1, e.st === 'attack'); }
  R.P.update(dt);
  if (fxLevel() > 0 && dt > 0 && rnd() < dt * 12 * fade) fx.spawn(V3().set(e.x + (rnd() - 0.5) * 0.5, 0.2 + rnd() * 1.6 * (d.box ? d.box.y1 / 1.7 : 1), DUEL_Z - 0.12 + (rnd() - 0.5) * 0.3), { col: rnd() < 0.6 ? d.col ?? 0xffffff : 0xd8dde6, size: 0.04, life: 0.4, g: -0.8, drag: 2 });
}
// Nigredo's body (spec 43, data push: { w }): from pushAt frames the rival on the ground can't walk through it. It
// never crushes them (against a wall it gives way), never moves them past the stage's edge, and goes the moment it does;
// she can't shove them back through it either (she stops at them)
function phantomPush(D) {
  for (const e of D.ents) {
    const d = e.def;
    if (e.path !== 'phantom' || !d.push || !beastLive(e) || e.st === 'pend' || e.st === 'recover') continue;
    if (e.age < fr(e.far ? d.farPushAt ?? d.pushAt : d.pushAt) - EPS) continue;
    const O = D.f[foe(e.side)], F = e.F;
    if (!O.u.alive || airborne(O) || O.mode === 'down' || O.mode === 'thrown' || ghosting(O)) continue;
    const gap = (O.hw || HW) + d.push.w, dx = O.x - e.x;
    if (Math.abs(dx) >= gap) continue;
    const s = dx === 0 ? -e.dir : Math.sign(dx);
    let x = e.x + s * gap;
    if (Math.abs(x) > STAGE_X) { x = clamp(x, -STAGE_X, STAGE_X); e.x = clamp(x - s * gap, -STAGE_X + 0.2, STAGE_X - 0.2); }
    O.x = x; e.blocked = (e.blocked || 0) + 1;
    if (D.train) D.train.phPush = { t: D.simT, x: O.x, ex: e.x };
    const g2 = ((F.hw || HW) + (O.hw || HW)) * 0.92;
    if (F.u.alive && !airborne(F) && !ghosting(F) && Math.abs(F.x - O.x) < g2 && Math.sign(F.x - O.x) === s) F.x = clamp(O.x + s * g2, -STAGE_X, STAGE_X);
  }
}
// a clash (move data clash: [from, to], start-up frames; Solve 236B): a strike that meets it then is stopped there, her
// move goes on (spec 21: "designated clash properties during startup")
function clashes(O, m) {
  const cm = O.mode === 'atk' && O.mv && O.mv.clash && O.mv.phase === 'st' ? O.mv : null;
  if (!cm || !frameIn(cm, cm.clash)) return false;
  return !m.beast && !['shot', 'drop', 'quake', 'impact', 'grab'].includes(m.type) && m.kind !== 'throw' && m.kind !== 'super' && !m.burst && m.kind !== 'cover' && m.kind !== 'assist';
}
function clashHit(D, F, O, m) {
  const at = chest(O.u); at.x += O.dir * 0.45;
  floater(O.u, 'Clash!', 'state st-launch', 0.35); sfx.clank();
  if (fxLevel() > 0) { fx.burst(at, [0xffffff, 0xe34234, 0xd8dde6], 18, 3.2, 0.06, 0.3); fx.ring(at, 0xffffff, 1.3, 0.25); }
  hitstop = Math.max(hitstop, fr(10));
  O.mv.clashed = (O.mv.clashed || 0) + 1;
  if (D.train) D.train.sClash = { t: D.simT, by: m.id, frame: frameOf(O.mv) };
  return 'clashed';
}
// an OTG hit with a limit (move data relaunch, otgPop; spec 40): a relaunch once a combo (relaunch 'ex': one more), else
// a small bounce off the floor that leaves them down again; Roman Cancel doesn't reset it (it's the combo's count)
function otgCn(D, F, O, m, R, c, away, decay, L) {
  floater(O.u, 'OTG', 'state st-down', 0.15); fx.ring(V3().set(O.x, 0.05, DUEL_Z), 0xc18cff, 1.2, 0.3);
  const same = c.relU === m.uid, lim = m.relaunch === 'ex' ? 2 : 1;
  if (!R.launch && m.relaunch && m.onHit && m.onHit.launch) R = m.onHit;   // (a multi-hit's first hits relaunch with its onHit: EX Precipitate)
  if (m.relaunch && R.launch && (same || (c.rel || 0) < lim)) {
    if (!same) { c.rel = (c.rel || 0) + 1; c.relU = m.uid; }
    const ut = R.untech != null ? fr(R.untech) : R.launch[1] >= 9 ? fr(42) : fr(L.ut + 14);
    tumble(O, R.launch[1] * Math.max(0.6, decay), away * R.launch[0], 'soft', ut * decay); O.st = R.state || 'launch';
    if (!same) floater(O.u, 'Relaunch', 'state st-launch', 0.3);
    if (D.train) D.train.relaunch = { t: D.simT, id: m.id, n: c.rel };
    return;
  }
  const P = m.otgPop || [0.4, 3.2];
  tumble(O, P[1] * Math.max(0.6, decay), away * P[0], 'hard', fr(12)); O.st = 'down';
  if (D.train) D.train.otgPop = { t: D.simT, id: m.id, rel: c.rel || 0 };
}
// her healing (move data heal: a share of her health; character healCap: the most a round): once, on the scene's last
// blow (never from a missed or blocked grab, a Roman Cancel or a replay of the scene)
function healCapped(D, F, share, id) {
  const u = F.u, cap = u.d.healCap;
  const room = cap != null ? Math.max(0, Math.round(u.max * cap) - (F.healed || 0)) : Infinity;
  const hp0 = u.hp; heal(u, Math.min(room, u.max * share)); const got = u.hp - hp0;
  F.healed = (F.healed || 0) + got;
  if (got <= 0 && room <= 0) floater(u, 'Sated', 'miss', 0.3);
  if (D.train) D.train.heal = { t: D.simT, id, got, total: F.healed };
}
// EX Distillation (move data landSide): held 6 at the end she lands across them, 4 on her own side
function landSide(D, F, O, m) {
  const h = Math.sign(F.hold.x || 0) * F.dir;
  if (D.train) D.train.landSide = { t: D.simT, h };
  if (!h) return;
  F.x = clamp(O.x + h * F.dir * 0.95, -STAGE_X + 0.2, STAGE_X - 0.2);
  if (Math.abs(O.x - F.x) > 0.05) F.dir = Math.sign(O.x - F.x);
}
// a super that reaches them wherever they are (move data remote with a scene: Q.E.D.)
function remoteStrike(D, F, O, m) {
  if (!O.u.alive || O.inv > 0 || ['getup', 'roll', 'thrown'].includes(O.mode) || invNow(O, 'strike')) { floater(F.u, 'Whiff', 'miss', 0.2); return; }
  D.quiet = 0; if (D.ents.length) beastsShaken(D, O);
  O.mv = null; O.fd = false; m.hit = true; m.hitT = m.t;
  remoteCatch(D, F, O, m);
}
// the dive grab's warning: a ring of quicksilver and a sound as it starts (spec 30)
function cnCue(F) {
  const c = chest(F.u);
  if (fxLevel() > 0) { fx.ring(c, 0xd8dde6, 1.7, 0.3); fx.ring(c, 0xe34234, 1.1, 0.25); }
  sfx.ui(); sfx.magic();
}
const CN_SHARD_GEO = new THREE.OctahedronGeometry(0.1, 0);
Object.assign(PROJ, {
  // Pavo's crystal shards: a cluster of thin blue crystals, long way along the flight
  shard: () => {
    const g = new THREE.Group();
    const a = new THREE.MeshBasicMaterial({ color: 0x2a90d8, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const b = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, toneMapped: false });
    for (const [x, y, z, s, mat] of [[0, 0, 0, 1.2, b], [0, 0, 0, 1.7, a], [0.05, 0.13, -0.18, 0.9, a], [-0.05, -0.12, -0.14, 0.8, a], [0, 0.02, -0.34, 0.7, b]]) {
      const o = new THREE.Mesh(CN_SHARD_GEO, mat); o.position.set(x, y, z); o.scale.set(s * 0.55, s * 0.55, s * 2.2); g.add(o);
    }
    return g;
  },
});

/* ------------------------------------------- Cinnabar's visuals (VIOLET_APOCRYPHA) -- */
// Cinnabar (docs/characters/cinnabar.md). Her claws: a dark vermilion wake fitted to the move's hitbox (Elegy's sector
// shapes, elArcOf), three bright claw marks across it and a quicksilver edge where it ends; quicksilver beads fall off
// it. Drawn at every effects level: it is how the hitbox is seen (the contact rule). Her threads: thin lines of
// quicksilver. Her lance: a bar of quicksilver from her hand to the end of its reach, carried with her. Her scenes:
// claw marks across them, a circle of quicksilver on the floor, the crimson light drawn out of them into her, a giant
// claw of shadow out of the dark (Q.E.D. and the Theorem), the four homunculi round them (the Theorem)
const CNC = { ver: 0xe34234, verD: 0x9a1a14, verL: 0xff7a5a, qs: 0xd8dde6, qsL: 0xf6f9ff, brass: 0xc9a24a };
const CN_SPARK = [CNC.ver, CNC.qs, CNC.verL, CNC.qsL];
// a bar from a to b that draws itself from a, then fades (a claw mark, a thread)
function cnSlash(a, b, o = {}) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), w = o.w ?? 0.05, life = o.life ?? 0.3, op = o.op ?? 0.95;
  const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: o.col ?? CNC.ver, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.position.set(a.x, a.y, a.z ?? DUEL_Z + 0.3); m.rotation.z = Math.atan2(dy, dx); m.scale.set(0.01, w, 1);
  fx.mesh(m, life, (mm, u) => { const k = Math.min(1, u * (o.grow ?? 6)); mm.scale.set(Math.max(0.01, len * easeOut(k)), w * (1 - u * 0.5), 1); mm.material.opacity = op * (1 - (o.hold ? Math.max(0, u - 0.7) / 0.3 : u) ** 2); });
  return m;
}
// three claw marks through `at` (ang: their slant), and sparks
function cnMarks(at, size = 1, ang = -0.9, o = {}) {
  const c = Math.cos(ang), s = Math.sin(ang), z = DUEL_Z + 0.35;
  for (let i = -1; i <= 1; i++) {
    const off = i * size * 0.2, l = size * (1 - Math.abs(i) * 0.15);
    cnSlash(V3().set(at.x - c * l / 2 - s * off, at.y - s * l / 2 + c * off, z), V3().set(at.x + c * l / 2 - s * off, at.y + s * l / 2 + c * off, z), { w: (o.w ?? 0.06) * size, life: o.life ?? 0.34, col: i ? CNC.ver : CNC.verL });
  }
  if (fxLevel() > 0) fx.burst(at, CN_SPARK, Math.round(10 * size), 2.2 * size, 0.05, 0.35, 2);
}
const cnThread = (a, b, o = {}) => cnSlash(a, b, { w: 0.025, col: CNC.qsL, op: 0.9, grow: 10, ...o });
function cnMist(at, n = 14, sp = 1.6) {
  if (fxLevel() === 0) return;
  for (let i = 0; i < n; i++) fx.spawn(at.clone().add(V3().set((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 1.0, (rnd() - 0.5) * 0.3)), { v: V3().set((rnd() - 0.5) * sp, rnd() * sp * 0.6, (rnd() - 0.5) * sp * 0.5), col: CN_SPARK[i & 3], size: 0.05 + rnd() * 0.03, life: 0.5 + rnd() * 0.4, g: 0.6, drag: 2 });
}
// her claw over a hitbox: kind as Elegy's crescents (line, low, down, under, rise, diag, spiral); k: a size for the
// sparks; col: the marks' colour; fill: the wake's
function cnClaw(F, m, kind, o = {}) {
  const A = elArcOf(F, m, kind), life = Math.max(0.22, (m.ac || 0.07) + 0.14) * (o.lk ?? 1), k = o.k ?? 1, col = o.col ?? CNC.ver;
  elSector(A.at, A.rx, A.ry, A.a0, A.a1, { dir: A.dir, life, sweep: A.sw, op: o.op ?? 0.26, col: o.fill ?? CNC.verD });             // the wake: covers the hitbox
  for (const [r0, r1, c, op] of [[0.62, 0.69, col, 0.95], [0.76, 0.83, col, 0.95], [0.9, 0.97, col, 0.95], [0.97, 1, CNC.qsL, 0.85]])   // three claw marks, a quicksilver edge
    elSector(A.at, A.rx, A.ry, A.a0, A.a1, { dir: A.dir, life: life * 0.9, sweep: A.sw, op, r0, r1, col: c });
  if (fxLevel() === 0) return;
  const n = Math.round(12 * k);
  for (let i = 0; i < n; i++) {
    const t = lerp(A.a0, A.a1, rnd()), q = 0.7 + rnd() * 0.3;
    fx.spawn(V3().set(A.at.x + A.dir * Math.cos(t) * A.rx * q, Math.max(0.04, A.at.y + Math.sin(t) * A.ry * q), A.z), { v: V3().set(A.dir * (0.5 + rnd()), 0.2 + rnd() * 0.8, (rnd() - 0.5) * 0.6), col: CN_SPARK[i & 3], size: 0.035 + rnd() * 0.03, life: 0.35 + rnd() * 0.3, g: 3, drag: 2 });
  }
}
// n claws spread over the active frames (a multi-hit move), while she's still in it
function cnEach(F, m, n, fn) {
  const mv = F.mv, gap = Math.max(0.03, (m.ac || 0.1) / Math.max(1, n));
  fn(0);
  for (let i = 1; i < n; i++) later(i * gap, () => { if (F.u.alive && F.mv === mv && F.mode === 'atk') fn(i); });
}
// her hands become claws (data claws: the parts; a move's claw: 'R', 'L' or 'LR'; in her scenes both; a show's
// F.clawShow): it grows out of the glove and folds back
function clawTick(F, dt) {
  const C = F.u.d.claws, P = F.u.rig.parts, m = F.mv;
  const want = F.clawShow ?? (m && m.sc ? 'LR' : m && F.mode === 'atk' && m.claw && m.phase !== 'rc' ? m.claw : '');
  const k = F.clawK || (F.clawK = { R: 0, L: 0 });
  for (const s of ['R', 'L']) {
    const p = P[C[s]]; if (!p) continue;
    const k0 = k[s]; k[s] = clamp(k0 + (want.includes(s) ? dt * 16 : -dt * 7), 0, 1);
    if (k[s] === k0 && (k0 === 0 || k0 === 1) && p.visible === k0 > 0) continue;
    p.visible = k[s] > 0.02; if (p.visible) p.scale.setScalar(0.3 + 0.7 * easeOut(k[s]));
  }
}
// the drill: a claw straight out, quicksilver spiralling along it
function cnDrillFx(F, m, k) {
  cnClaw(F, m, 'line', { k, col: CNC.qsL, fill: 0x4a4e58 });
  if (fxLevel() === 0) return;
  const h = strikeHand(F, m), r = m.reach || 1.4, n = Math.round(14 * k);
  for (let i = 0; i < n; i++) {
    const u = i / n, a = u * 6 * Math.PI;
    fx.spawn(V3().set(F.x + F.dir * (0.3 + u * (r - 0.3)), h.y + Math.sin(a) * 0.18 * k, DUEL_Z + 0.2 + Math.cos(a) * 0.18 * k), { v: V3().set(F.dir * 2, 0, 0), col: i & 1 ? CNC.qsL : CNC.ver, size: 0.04, life: 0.22, g: 0, drag: 6 });
  }
}
// the dive: a vermilion streak behind her for as long as she falls
function cnStreakFx(F) {
  const mv = F.mv;
  const tick = n => {
    if (!F.u.alive || F.mv !== mv || n > 50) return;
    if (fxLevel() > 0) { const c = chest(F.u); for (let i = 0; i < 3; i++) fx.spawn(c.clone().add(V3().set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.2)), { v: V3().set(-F.vx * 0.15, -F.vy * 0.15, 0), col: i ? CNC.ver : CNC.qsL, size: 0.06, life: 0.3, g: 0, drag: 3 }); }
    later(1 / 60, () => tick(n + 1));
  };
  tick(0);
}
// the lance: a bar of quicksilver from her hand out over the reach (carried with her through a glide), over a pale wake
// that covers the hitbox
function cnLanceFx(F, m, k) {
  const life = Math.max(0.25, (m.ac || 0.1) + 0.1), yLo = m.yLo ?? 0.4, yHi = m.yHi ?? 2, r = m.reach || 1, yc = (yLo + yHi) / 2;
  const bar = (w, col, op, h) => {
    const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    fx.mesh(mesh, life, (mm, u) => {
      const e = easeOut(Math.min(1, u * 6)); mm.position.set(F.x - F.dir * 0.15, F.y + yc, DUEL_Z + 0.25);
      mm.scale.set(F.dir * (r + 0.15) * e, h ? (yHi - yLo) * 1.05 : w, 1); mm.material.opacity = op * (1 - u * u);
    });
  };
  bar(0, 0x6a7080, 0.16, true);                                                  // the wake: the whole hitbox
  bar(0.16 * k, CNC.ver, 0.55); bar(0.06 * k, CNC.qsL, 0.95);                      // the lance
  if (fxLevel() === 0) return;
  for (let i = 0; i < 10 * k; i++) later(i * life / (10 * k), () => { if (F.u.alive) fx.spawn(V3().set(F.x + F.dir * rnd() * r, F.y + yc + (rnd() - 0.5) * 0.2, DUEL_Z + 0.25), { v: V3().set(F.dir * 3, (rnd() - 0.5), 0), col: CN_SPARK[i & 3], size: 0.04, life: 0.25, g: 2, drag: 3 }); });
}
// quicksilver spikes up out of the floor across w round x, as tall as h
function cnSpikesAt(x, w, h, o = {}) {
  const n = Math.max(3, Math.round(w / 0.2) + 1), life = o.life ?? 0.4;
  for (let i = 0; i < n; i++) {
    const xx = x - w / 2 + w * i / (n - 1), hh = h * (0.7 + 0.3 * Math.abs(Math.sin(i * 2.1 + 0.7))), r = 0.07 + 0.04 * (i & 1);
    const g = new THREE.ConeGeometry(r, 1, 6); g.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 3 ? CNC.qs : CNC.verL, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    mesh.position.set(xx, 0, DUEL_Z + 0.1 + ((i * 7) % 3 - 1) * 0.12); mesh.rotation.z = (rnd() - 0.5) * 0.3;
    fx.mesh(mesh, life, (mm, u) => { const k = Math.min(1, u * 6); mm.scale.set(1, Math.max(0.01, hh * easeOut(k) * (u > 0.7 ? (1 - u) / 0.3 : 1)), 1); mm.material.opacity = 0.95 * (1 - u * u * u); });
  }
  if (fxLevel() === 0) return;
  for (let i = 0; i < 14; i++) fx.spawn(V3().set(x + (rnd() - 0.5) * w, rnd() * h, DUEL_Z + 0.2), { v: V3().set((rnd() - 0.5), 1.5 + rnd() * 2, 0), col: CN_SPARK[i & 3], size: 0.05, life: 0.45, g: 4, drag: 1 });
}
// Chain Reaction's and the Theorem's first strike: the web across the hitbox, threads out from her hands, circles
// turning round her
function cnWebFx(F, m) {
  const r = m.reach || 2.4, y0 = F.y + (m.yLo ?? 0.2), y1 = F.y + (m.yHi ?? 2.4), life = Math.max(0.3, (m.ac || 0.08) + 0.2);
  cnClaw(F, m, 'line', { col: CNC.qsL, fill: 0x4a4e58, k: 1.4 });
  const hs = [palmOf(F.u, 'R') || chest(F.u), palmOf(F.u, 'L') || chest(F.u)];
  for (let i = 0; i < 9; i++) {
    const h = hs[i & 1], t = (i - 4) / 4, x = F.x + F.dir * r * (0.75 + 0.25 * Math.cos(t * 1.2)), y = lerp(y0, y1, 0.5 + t * 0.48);
    cnThread(h, V3().set(x, y, DUEL_Z + 0.3), { life, w: 0.03 });
  }
  const c = chest(F.u);
  for (const [rr, sw] of [[0.9, 3], [1.3, -2]]) elSector(c, rr, rr, 0, Math.PI * 2, { life: life + 0.2, sweep: sw, op: 0.85, r0: 0.9, col: sw > 0 ? CNC.qsL : CNC.ver });
}
// Boiling Point: her composure breaks
function cnBoilFx(D, F) {
  const c = chest(F.u); eyesFlare(F.u);
  if (fxLevel() > 0) { fx.ring(c, CNC.ver, 2.6, 0.5); fx.ring(c, CNC.qsL, 1.6, 0.4); fx.burst(c, [CNC.ver, CNC.verL, CNC.qsL, 0x2a0a0a], 40, 4, 0.07, 0.6, 1); }
  flashBody('gcflash', 0.08); sfx.art(); sfx.magic(); shake(0.2);
}
Object.assign(MFX, {
  cnFlick(D, F, O, m) { if (fxLevel() > 0) fx.burst(strikeHand(F, m), [CNC.qs, CNC.ver, 0xffffff], 6, 0.9, 0.04, 0.2, 0); },
  cnClaws(D, F, O, m) { cnEach(F, m, m.hits || 2, i => cnClaw(F, m, i & 1 ? 'diag' : 'line')); sfx.whoosh(); },
  cnClawBig(D, F, O, m) { cnClaw(F, m, 'line', { k: 1.6 }); echoShow(F, m, { col: CNC.ver, x: F.x - F.dir * 0.5, pose: 'cnClawWind', t: 0.25 }); sfx.whoosh(); sfx.magic(); },
  cnClawDown(D, F, O, m) { cnClaw(F, m, 'down'); sfx.whoosh(); },
  cnClawLow(D, F, O, m) { cnClaw(F, m, 'low'); sfx.whoosh(); },
  cnClawUp(D, F, O, m) { cnEach(F, m, m.hits || 1, () => cnClaw(F, m, 'rise')); sfx.whoosh(); },
  cnDrill(D, F, O, m) { cnEach(F, m, m.hits || 3, () => cnDrillFx(F, m, 1)); sfx.whoosh(); },
  cnDrillBig(D, F, O, m) { cnEach(F, m, m.hits || 4, () => cnDrillFx(F, m, 1.5)); sfx.whoosh(); sfx.magic(); },
  cnClawAir(D, F, O, m) { cnEach(F, m, m.hits || 1, i => cnClaw(F, m, i & 1 ? 'diag' : 'line')); sfx.whoosh(); },
  cnStreak(D, F, O, m) { cnStreakFx(F); if (m.cue && fxLevel() > 0) fx.ring(chest(F.u), CNC.qsL, 1.4, 0.3); sfx.whoosh(); },
  cnOrbit(D, F, O, m) { cnEach(F, m, m.hits || 2, () => cnClaw(F, m, 'spiral', { k: 1.3 })); sfx.whoosh(); },
  cnSolve(D, F, O, m) { cnEach(F, m, m.hits || 1, i => cnClaw(F, m, i & 1 ? 'diag' : 'line', { k: 1.2 })); echoShow(F, m, { col: CNC.ver, x: F.x - F.dir * 0.6, pose: 'cnClawWind', t: 0.25 }); sfx.whoosh(); },
  cnSolveBig(D, F, O, m) { cnEach(F, m, m.hits || 1, i => cnClaw(F, m, i & 1 ? 'diag' : 'line', { k: 1.7 })); echoShow(F, m, { col: CNC.ver, x: F.x - F.dir * 0.8, pose: 'cnClawWind', t: 0.3 }); sfx.whoosh(); sfx.magic(); },
  cnClawTower(D, F, O, m) {
    cnEach(F, m, m.hits || 1, () => cnClaw(F, m, 'rise', { k: 1.6 }));
    cnSpikesAt(F.x + F.dir * (m.reach || 1.2) * 0.55, (m.reach || 1.2) * 0.8, (m.yHi || 3) * 0.6, { life: Math.max(0.35, (m.ac || 0.1) + 0.2) }); sfx.whoosh(); sfx.magic();
  },
  cnLance(D, F, O, m) { cnLanceFx(F, m, 1); sfx.whoosh(); },
  cnLanceBig(D, F, O, m) { cnLanceFx(F, m, 1.5); sfx.whoosh(); sfx.magic(); },
  cnAfter(D, F, O, m) { echoShow(F, m, { col: CNC.ver, x: F.x, pose: 'cnVanish', t: 0.4 }); cnMist(chest(F.u), 16); sfx.whoosh(); },
  cnWeb(D, F, O, m) { cnWebFx(F, m); sfx.magic(); sfx.whoosh(); },
  cnBoil(D, F, O, m) { cnBoilFx(D, F); },
});
Object.assign(IMPFX, {
  // Precipitate: quicksilver spikes up through the burst (the ball drawn is the hitbox)
  cnSpikes(D, ip) { cnSpikesAt(ip.x, ip.r * 2, ip.y + ip.r, { life: Math.max(0.3, ip.ac + 0.15) }); fx.dust(V3().set(ip.x, 0, DUEL_Z), 8, 0x6a6e78); sfx.boom(); shake(0.08); },
  // Dissolve: the homunculus comes apart into a burst of quicksilver
  cnDissolve(D, ip) {
    if (fxLevel() > 0) { const at = V3().set(ip.x, ip.y, DUEL_Z + 0.3); fx.ring(at, CNC.qsL, ip.r * 2.6, 0.3); fx.burst(at, CN_SPARK, 30, 3.4, 0.06, 0.45, 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cnThread(at, at.clone().add(V3().set(Math.cos(a) * ip.r * 1.6, Math.sin(a) * ip.r * 1.6, 0)), { life: 0.3 }); } }
    sfx.magic(); sfx.boom(); shake(0.08);
  },
});

// models: the giant claw of shadow (Q.E.D., the Theorem), an alchemical circle (flat; pitch it up to stand it), a
// formula (a turning wire solid), a red moon, glyphs
const CN_GEO = {};
function cnCircleObj() {
  if (!CN_GEO.circle) {
    const M = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    CN_GEO.circle = { rings: [[0.94, 1], [0.8, 0.84], [0.5, 0.53]].map(([a, b]) => new THREE.RingGeometry(a, b, 64)), tri: new THREE.RingGeometry(0.62, 0.66, 3), sq: new THREE.RingGeometry(0.66, 0.69, 4),
      spoke: new THREE.PlaneGeometry(0.02, 0.3), mV: M(CNC.ver, 0.85), mQ: M(CNC.qsL, 0.8) };
  }
  const G = CN_GEO.circle, root = new THREE.Group(), flat = new THREE.Group(); flat.rotation.x = -Math.PI / 2; root.add(flat);
  G.rings.forEach((g, i) => flat.add(new THREE.Mesh(g, i === 1 ? G.mQ : G.mV)));
  const t = new THREE.Mesh(G.tri, G.mQ); t.rotation.z = Math.PI / 2; flat.add(t);
  const q = new THREE.Mesh(G.sq, G.mV); q.rotation.z = Math.PI / 4; flat.add(q);
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(G.spoke, i & 1 ? G.mV : G.mQ), a = i / 12 * TAU; s.position.set(Math.cos(a) * 0.87, Math.sin(a) * 0.87, 0); s.rotation.z = a + Math.PI / 2; s.scale.y = 0.4; flat.add(s); }
  return root;
}
function cnFormulaObj() {
  if (!CN_GEO.formula) CN_GEO.formula = { a: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 0)), b: new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.55, 0)),
    mQ: new THREE.LineBasicMaterial({ color: CNC.qsL, transparent: true, opacity: 0.95, toneMapped: false }), mV: new THREE.LineBasicMaterial({ color: CNC.ver, transparent: true, opacity: 0.95, toneMapped: false }) };
  const G = CN_GEO.formula, root = new THREE.Group(); root.add(new THREE.LineSegments(G.a, G.mQ)); const b = new THREE.LineSegments(G.b, G.mV); b.rotation.set(0.6, 0.3, 0); root.add(b);
  return root;
}
function cnGridObj() {
  if (!CN_GEO.grid) {
    const pts = [];
    for (let z = -2.4; z <= 2.41; z += 0.8) pts.push(-9, 0, z, 9, 0, z);                              // on the floor
    for (let x = -9; x <= 9.01; x += 0.8) pts.push(x, 0, -2.4, x, 0, 2.4);
    for (let y = 0.8; y <= 6.41; y += 0.8) pts.push(-9, y, -2.4, 9, y, -2.4);                          // and up the back
    for (let x = -9; x <= 9.01; x += 0.8) pts.push(x, 0, -2.4, x, 6.4, -2.4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    CN_GEO.grid = { g, m: new THREE.LineBasicMaterial({ color: CNC.qs, transparent: true, opacity: 0.5, toneMapped: false }) };
  }
  return new THREE.LineSegments(CN_GEO.grid.g, CN_GEO.grid.m);
}
Object.assign(PROJ, {
  cnBigClaw: () => voxObj('cnBigClaw', g => {
    const I = 0x141218, I2 = 0x26222c, V = VX.glow(CNC.ver);
    g.ell(0, 6, 0, 9, 7, 4, (x, y) => ((x * 3 + y * 5) % 11 === 0 ? V : I));                         // the back of the hand, veined in vermilion
    for (let y = 12; y <= 22; y++) g.ell(0, y, 0, 4.5 - (y - 12) * 0.15, 1, 3, I2);                     // the wrist, up into the dark
    for (const [x0, len] of [[-7, 14], [-2.5, 17], [2.5, 17], [7, 14]]) for (let i = 0; i <= len; i++) {  // four fingers, curling in to talons
      const t = i / len, x = Math.round(x0 * (1 - 0.35 * t * t)), z = Math.round(Math.sin(t * 1.4) * 4), w = t > 0.7 ? 0 : 0.6;
      g.ell(x, -i, z, 1.2 + w, 0.8, 1.2 + w, t > 0.72 ? V : I);
    }
    for (let i = 0; i <= 10; i++) g.ell(Math.round(-9 - i * 0.8), Math.round(4 - i * 0.9), 0, 1.4, 0.8, 1.4, i > 7 ? V : I);   // the thumb
  }, 0.03),
  cnCircle: () => cnCircleObj(),
  cnFormula: () => cnFormulaObj(),
  cnGrid: () => cnGridObj(),
  cnMoon: () => {
    const g = new THREE.Group(), M = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1, blending: op < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), M(CNC.verD, 0.4)); halo.position.z = -0.02;
    g.add(halo); g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), M(0xc8281e, 1)));
    for (const [x, y, r] of [[0.3, 0.2, 0.18], [-0.35, -0.1, 0.12], [0.05, -0.45, 0.1]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 20), M(0x8a1810, 1)); c.position.set(x, y, 0.01); g.add(c); }
    return g;
  },
  cnGlyph: () => voxObj('cnGlyph', g => { const Q = VX.glow(CNC.qsL), V = VX.glow(CNC.ver); for (let a = 0; a < 24; a++) { const t = a / 24 * TAU; g.set(Math.round(Math.cos(t) * 5), Math.round(Math.sin(t) * 5), 0, Q); } for (let i = -4; i <= 4; i++) { g.set(i, -2, 0, V); g.set(Math.round(i / 2), 3 - Math.abs(i), 0, V); } g.set(0, 0, 0, Q); }, 0.03),
});

// her scenes (spec sections 30-39, ours in the detail). Distillation: she lands on them, a hand at the throat, and
// drives them into the floor. The grab: claws, then the slam. Quicksilver Bind: threads draw them onto her claw.
// Overclock Coagula: quicksilver closes round them; up, a claw, down. Overclock Distillation: up with them, two claws
// in the air, the crater. Transfusion: a circle of quicksilver opens under them and their crimson light runs into her
SCENE.cnDistill = [
  { t: 0, y: null, dx: 0, ox: 0.75, oy: -0.9, rot: 0, pose: 'cnClawDown', at: 'chest', one: true, fx: 'cnGrip', cam: { w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.16, y: 0.9, dx: 0.2, ox: 0.75, oy: -0.5, rot: -0.5, pose: 'cnClawDown', at: 'chest', one: true },
  { t: 0.32, y: 0, dx: 0.4, ox: 0.95, oy: 0, rot: -1.5, pose: 'cnPalmDown', free: true, hit: 1, fx: 'cnSlam', cam: { w: 8, y0: 1.2, yk: 1 } },
  { t: 0.6, end: true },
];
SCENE.cnDistillGrab = [
  { t: 0, y: null, dx: 0, ox: 0.7, oy: -0.8, rot: 0, pose: 'cnClawDown', at: 'chest', one: true, fx: 'cnGrip', cam: { w: 7, y0: 1.6, yk: 1 } },
  { t: 0.2, y: 0, dx: 0.1, ox: 0.75, oy: 0, rot: 0, pose: 'reachOut', at: 'chest', one: true },
  { t: 0.38, ox: 0.9, oy: 0.1, rot: 0.2, pose: 'cnClaw', free: true, hit: 0.3, fx: 'cnRip' },
  { t: 0.58, ox: 0.95, oy: 0.25, rot: -0.25, pose: 'cnClawUp', free: true, hit: 0.3, fx: 'cnRipUp', cam: { w: 7.5, y0: 1.8, yk: 1, pitch: 0.08 } },
  { t: 0.86, ox: 1.05, oy: 0, rot: -1.5, pose: 'cnClawDown', free: true, hit: 0.4, fx: 'cnSlam' },
  { t: 1.15, end: true },
];
SCENE.cnBind = [
  { t: 0, y: 0, dx: 0, ox: 1.0, oy: 0, rot: 0, pose: 'reachOut', at: 'chest', one: true, fx: 'cnThreads', cam: { w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.3, ox: 0.75, oy: 0.1, rot: 0.1, pose: 'reachOut', at: 'chest', one: true, fx: 'cnPull' },
  { t: 0.5, ox: 0.75, oy: 0.15, rot: 0.1, pose: 'cnClawWind', at: 'chest', one: true },
  { t: 0.66, ox: 0.95, oy: 0.2, rot: -0.6, pose: 'cnClaw', free: true, hit: 1, fx: 'cnBurst' },
  { t: 0.95, end: true },
];
SCENE.cnCoagula = [
  { t: 0, y: null, dx: 0, ox: 0.8, oy: 0.6, rot: 0, pose: 'cnRise', free: true, fx: 'cnCage', cam: { w: 8, y0: 2.2, yk: 1 } },
  { t: 0.25, y: 1.8, dx: 0.1, ox: 0.8, oy: 0.4, rot: -0.3, pose: 'cnClawUp', free: true, hit: 0.35, fx: 'cnRipUp' },
  { t: 0.45, y: 2.4, dx: 0.15, ox: 0.75, oy: 0.3, rot: -0.6, pose: 'reachOut', at: 'chest', one: true },
  { t: 0.62, y: 0, dx: 0.4, ox: 1.0, oy: 0, rot: -1.5, pose: 'cnClawDown', free: true, hit: 0.65, fx: 'cnSlam', cam: { w: 8.5, y0: 1.3, yk: 1 } },
  { t: 0.95, end: true },
];
SCENE.cnDistillEX = [
  { t: 0, y: null, dx: 0, ox: 0.75, oy: -0.9, rot: 0, pose: 'cnClawDown', at: 'chest', one: true, fx: 'cnGrip', cam: { w: 8, y0: 1.6, yk: 1 } },
  { t: 0.18, y: 2.6, dx: 0.3, ox: 0.8, oy: -0.3, rot: -0.4, pose: 'cnOrbit', free: true, hit: 0.25, fx: 'cnRip', cam: { w: 9, y0: 2.4, yk: 1, pitch: 0.1 } },
  { t: 0.38, y: 3.0, dx: 0.4, ox: 0.85, oy: -0.4, rot: -0.9, pose: 'cnAirClaw', free: true, hit: 0.25, fx: 'cnRipUp' },
  { t: 0.62, y: 0, dx: 0.7, ox: 1.05, oy: 0, rot: -1.5, pose: 'cnClawDown', free: true, hit: 0.5, fx: 'cnCrater', cam: { w: 9, y0: 1.3, yk: 1 } },
  { t: 1.0, end: true },
];
SCENE.cnTransfusion = [
  { t: 0, y: 0, dx: 0, ox: 0.8, oy: 0, rot: 0, pose: 'reachOut', at: 'chest', one: true, fx: 'cnGrip', cam: { w: 7, y0: 1.6, yk: 1 } },
  { t: 0.3, ox: 0.75, oy: 0.3, rot: 0.15, pose: 'cnHunger', at: 'chest', fx: 'cnCircle', cam: { w: 9, y0: 2.0, yk: 1, pitch: 0.18 } },
  ...[0.7, 1.0, 1.3].map((t, i) => ({ t, ox: 0.75, oy: 0.4 + i * 0.05, rot: 0.2 + i * 0.05, pose: 'cnHunger', at: 'chest', hit: 0.2, fx: 'cnDrain',
    cam: i === 2 ? { w: 6.5, y0: 1.9, yk: 1, dx: 0.3 } : undefined })),
  { t: 1.6, ox: 0.8, oy: 0.4, rot: 0.2, pose: 'reachOut', at: 'chest', one: true },
  { t: 1.76, ox: 1.05, oy: 0, rot: -1.5, pose: 'cnClaw', free: true, hit: 0.4, fx: 'cnFeast', cam: { w: 8, y0: 1.4, yk: 1 } },
  { t: 2.15, end: true },
];
// Total Transfusion: a wider field round them, copies of her on every side clawing through them, then the drain and
// the last claw
SCENE.cnTotal = [
  { t: 0, y: 0, dx: 0, ox: 0.8, oy: 0, rot: 0, pose: 'reachOut', at: 'chest', one: true, fx: 'cnGrip', cam: { w: 7.5, y0: 1.6, yk: 1 } },
  { t: 0.3, ox: 0.8, oy: 0.3, rot: 0.1, pose: 'cnHunger', at: 'chest', fx: 'cnField', cam: { w: 10, y0: 2.2, yk: 1, pitch: 0.2 } },
  ...[0.7, 0.88, 1.04, 1.18, 1.3, 1.4].map((t, i) => ({ t, ox: 0.8, oy: 0.4 + i * 0.05, rot: i % 2 ? -0.25 : 0.2, pose: 'cnHunger', at: 'chest', hit: 25 / 370, fx: 'cnCopyCut' })),
  { t: 1.6, ox: 0.8, oy: 0.7, rot: 0.2, pose: 'cnHunger', at: 'chest', hit: 50 / 370, fx: 'cnDrainBig', cam: { w: 6.5, y0: 2.0, yk: 1, dx: 0.3 } },
  { t: 1.95, ox: 0.85, oy: 0.6, rot: 0.1, pose: 'reachOut', at: 'chest', one: true },
  { t: 2.12, ox: 1.1, oy: 0, rot: -1.5, pose: 'cnClaw', free: true, hit: 170 / 370, fx: 'cnFeastBig', cam: { w: 9, y0: 1.4, yk: 1 } },
  { t: 2.6, end: true },
];
// Chain Reaction (remote: they stay where the web caught them; near: she stands that far in front of them). Claw after
// claw, each lighting a thread of the web; she draws it in and it all goes off at once
SCENE.cnChain = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'cnThreadOut', free: true, fx: 'cnWebHold', cam: { on: 'O', w: 9, y0: 1.6, yk: 1 } },
  { t: 0.22, near: 0.85, ox: 0, oy: 0.1, rot: 0, pose: 'cnSurge', free: true, fx: 'cnBlink' },
  ...[0.4, 0.55, 0.68, 0.8, 0.9, 0.99].map((t, i) => ({ t, near: 0.85, ox: i % 2 ? 0.08 : -0.06, oy: 0.1 + i * 0.06, rot: i % 2 ? -0.2 : 0.18,
    pose: ['cnClaw', 'cnClawUp', 'cnClawDown', 'cnClaw', 'cnClawUp', 'cnLowClaw'][i], free: true, hit: 26 / 290, fx: 'cnChainCut' })),
  { t: 1.2, near: 1.6, ox: 0, oy: 0.5, rot: -0.2, pose: 'cnThreadOut', free: true, fx: 'cnWebPull', cam: { on: 'O', w: 10, y0: 2.0, yk: 1, pitch: 0.12 } },
  { t: 1.5, near: 1.6, ox: 0.8, oy: 0.3, rot: -1.2, pose: 'cnClench', free: true, hit: 134 / 290, fx: 'cnWebBlast' },
  { t: 1.95, near: 1.6, pose: 'cnRead', free: true, cam: { w: 6.5, y0: 1.6, yk: 1 } },
  { t: 2.3, end: true },
], { remote: true });
// Q.E.D. (remote): the stage goes dark; a giant claw of shadow comes down out of it on them, wherever they are
SCENE.cnQED = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'cnHandHead', free: true, fx: 'cnQEDDark', cam: { w: 6, y0: 1.7, yk: 1, dx: 0.2 } },
  { t: 0.5, ox: 0, oy: 0.05, rot: 0, pose: 'cnRaise', free: true, fx: 'cnQEDRise', cam: { on: 'O', w: 12, y0: 3, yk: 1, pitch: 0.18 } },
  { t: 1.05, ox: 0, oy: 0, rot: -0.3, pose: 'cnRaise', free: true, fx: 'cnQEDClaw' },
  { t: 1.3, ox: 0.3, oy: 0, rot: -1.5, pose: 'cnClawDown', free: true, hit: 1, fx: 'cnQEDCrush', cam: { on: 'O', w: 10, y0: 1.4, yk: 1 } },
  { t: 1.8, pose: 'cnBow', free: true, fx: 'cnQEDEnd', cam: { w: 6, y0: 1.6, yk: 1 } },
  { t: 2.2, end: true },
], { remote: true });
// The Theorem of the Final Night (remote): a grid of quicksilver over the stage, a red moon, the four homunculi round
// them; each strikes; she flickers between them; one enormous claw
SCENE.cnTheorem = Object.assign([
  { t: 0, y: 0, dx: 0, ox: 0, oy: 0, rot: 0, pose: 'cnThreadOut', free: true, fx: 'cnThGrid', cam: { on: 'O', w: 10, y0: 2, yk: 1, pitch: 0.12 } },
  { t: 0.45, ox: 0, oy: 0.1, rot: 0, pose: 'cnConduct', free: true, fx: 'cnThMoon', cam: { on: 'O', w: 13, y0: 3, yk: 1, pitch: 0.2 } },
  { t: 0.9, ox: 0, oy: 0.15, rot: 0, pose: 'cnConduct', free: true, fx: 'cnThFour' },
  { t: 1.25, ox: -0.1, oy: 0.2, rot: 0.2, free: true, hit: 50 / 420, fx: 'cnThAlbedo', cam: { on: 'O', w: 6.5, y0: 1.6, yk: 1, dx: 0.6, pitch: 0.06 } },
  { t: 1.5, ox: 0.1, oy: 0.9, rot: -0.3, free: true, hit: 50 / 420, fx: 'cnThRubedo', cam: { on: 'O', w: 7.5, y0: 2.2, yk: 1, dx: -0.6 } },
  { t: 1.75, ox: 0.2, oy: 0.6, rot: -0.5, free: true, hit: 50 / 420, fx: 'cnThNigredo', cam: { on: 'O', w: 7, y0: 1.8, yk: 1, dx: 0.4, pitch: 0.1 } },
  { t: 2.0, ox: 0.1, oy: 0.7, rot: 0.25, free: true, hit: 50 / 420, fx: 'cnThPavo' },
  ...[2.2, 2.32, 2.44, 2.56].map((t, i) => ({ t, near: 0.8, ox: 0, oy: 0.7 + i * 0.05, rot: i % 2 ? -0.2 : 0.2, pose: i % 2 ? 'cnClawUp' : 'cnClaw', free: true, hit: 20 / 420, fx: 'cnThFlicker' })),
  { t: 2.8, near: 2.2, ox: 0, oy: 0.9, rot: -0.2, pose: 'cnRaise', free: true, fx: 'cnThWind', cam: { on: 'O', w: 12, y0: 3.2, yk: 1, pitch: 0.2 } },
  { t: 3.15, near: 2.2, ox: 0.6, oy: 0, rot: -1.5, pose: 'cnClawDown', free: true, hit: 140 / 420, fx: 'cnThClaw', cam: { on: 'O', w: 10, y0: 1.5, yk: 1 } },
  { t: 3.7, near: 2.2, pose: 'cnRead', free: true, fx: 'cnThEnd', cam: { w: 6, y0: 1.6, yk: 1 } },
  { t: 4.1, end: true },
], { remote: true });
// a scene's claw of shadow: high over them, it grows, then drops at `at` seconds and stays down
function cnClawProp(D, O, o = {}) {
  const x = O.x, at = o.at ?? 0.55, sc = o.scale ?? 4, y1 = o.y1 ?? 2.3;
  return propAdd(D, 'proj:cnBigClaw', { x, y: 9, z: -0.5, scale: 0.4, yawA: 0, life: 9, tag: 'cnClaw', upd: (p, dt) => {
    p.x = toward(p.x, O.x, dt * 6);
    if (p.t < at) { p.scale = toward(p.scale, sc, dt * 4); p.y = 9 - p.t * 2; }
    else { const k = clamp((p.t - at) / 0.22, 0, 1); p.y = lerp(9 - at * 2, y1, easeIn(k)); p.scale = sc; }
  } });
}
// a homunculus of the Theorem's: it rises out of the quicksilver (p.op), a pose of its own
function cnPhProp(D, key, k, x, z, dir) {
  const p = propAdd(D, 'phantom:' + key, { x, y: 0, z, dir, pose: key === 'phNigredo' ? 'phStand' : key === 'phPavo' ? 'phConduct' : 'phCrouch', op: 0, life: 9, tag: 'cnTh', upd: (p, dt) => { if (!p.gone) p.op = Math.min(0.75, p.op + dt * 2.5); else p.op = Math.max(0, p.op - dt * 3); } });
  p.k = k; return p;
}
const cnThPh = (D, k) => propsTagged(D, 'cnTh').find(p => p.k === k);
function cnDrainFx(F, O, n = 16) {
  if (fxLevel() === 0) return;
  const a = chest(O.u), b = chest(F.u);
  for (let i = 0; i < n; i++) later(i * 0.012, () => { const p = a.clone().add(V3().set((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.3)); fx.spawn(p, { v: b.clone().sub(p).multiplyScalar(1 / 0.35), col: i % 3 ? 0xd0102a : CNC.verL, size: 0.06, life: 0.35, g: 0, drag: 0 }); });
}
function cnCopy(F, O, i) {
  const s = i % 2 ? -1 : 1, x = O.x + s * 0.85;
  echoShow(F, {}, { col: CNC.ver, x, y: Math.max(0, O.y - 0.1), dir: -s, pose: i % 3 === 2 ? 'cnClawUp' : 'cnClaw', t: 0.22 });
  cnMarks(chest(O.u), 0.8, s > 0 ? 2.3 : -0.8);
}
// Palimpsest's scenes (spec sections 28-39; the staging is ours). Total Envelopment: the mass closes round them, a sphere
// that pulses three times and lets them go. Infinite Reconstruction: the blow is taken in and they are rebuilt inside a
// cage of geometry that turns and breaks. Archive of Souls: pages of the archive open round them and close in six beats.
// Absolute Assimilation: Palimpsest's own body becomes the mass that takes them in whole. The Endless Abyss: the stage goes
// dark, the ocean opens under them and formations of light close in. Genesis Rewritten: a small universe gathers round
// them and closes in Palimpsest's hand
SCENE.pmEnvelop = [
  { t: 0, y: 0, dx: 0, ox: 0.85, oy: 0, rot: 0, pose: 'pmEngulf', at: 'chest', fx: 'psEnvClose', cam: { w: 7, y0: 1.4, yk: 1 } },
  { t: 0.22, ox: 0.55, oy: 0.35, rot: 0.1, pose: 'pmEngulf', at: 'chest', fx: 'psEnvPulse', hit: 0.2 },
  { t: 0.44, ox: 0.55, oy: 0.4, rot: -0.1, pose: 'pmSwell', at: 'chest', fx: 'psEnvPulse', hit: 0.2 },
  { t: 0.66, ox: 0.55, oy: 0.45, rot: 0.1, pose: 'pmEngulf', at: 'chest', fx: 'psEnvPulse', hit: 0.2, cam: { w: 7.6, y0: 1.6, yk: 1 } },
  { t: 0.9, ox: 1.2, oy: 0.3, rot: -0.8, pose: 'pmSpread', free: true, fx: 'psEnvBurst', hit: 0.4 },
  { t: 1.15, end: true },
];
SCENE.psReconstruct = [
  { t: 0, y: 0, dx: 0, ox: 1.0, oy: 0, rot: 0, pose: 'psAbsorbHand', free: true, fx: 'psRecTake', cam: { w: 7.5, y0: 1.5, yk: 1 } },
  { t: 0.3, ox: 1.05, oy: 0.4, rot: 0.15, pose: 'psRecon', free: true, fx: 'psRecCage', cam: { w: 8.5, y0: 1.9, yk: 1, pitch: 0.1 } },
  { t: 0.6, ox: 1.05, oy: 0.5, rot: -0.2, pose: 'psRewrite', free: true, fx: 'psRecTurn', hit: 0.25 },
  { t: 0.85, ox: 1.05, oy: 0.55, rot: 0.2, pose: 'psRecon', free: true, fx: 'psRecTurn', hit: 0.25 },
  { t: 1.15, ox: 1.3, oy: 0, rot: -1.5, pose: 'psPalm', free: true, fx: 'psRecBreak', hit: 0.5, cam: { w: 8, y0: 1.4, yk: 1 } },
  { t: 1.45, end: true },
];
SCENE.psArchive = Object.assign([
  { t: 0, y: 0, near: 1.1, ox: 0, oy: 0, rot: 0, pose: 'psFist', free: true, fx: 'psArcOpen', cam: { on: 'O', w: 9, y0: 1.8, yk: 1 } },
  ...[0.4, 0.62, 0.84, 1.06, 1.28].map((t, i) => ({ t, ox: i % 2 ? 0.08 : -0.08, oy: 0.25 + i * 0.06, rot: i % 2 ? -0.2 : 0.2, pose: i % 2 ? 'psCastOut' : 'psCastHigh', free: true, hit: 30 / 310, fx: 'psArcBeat' })),
  { t: 1.6, ox: 0.2, oy: 0.6, rot: -0.3, pose: 'psRewrite', free: true, fx: 'psArcGather', cam: { on: 'O', w: 7.5, y0: 1.6, yk: 1, pitch: 0.08 } },
  { t: 1.9, ox: 1.3, oy: 0.5, rot: -1.4, pose: 'psPalm', free: true, hit: 160 / 310, fx: 'psArcClose' },
  { t: 2.35, end: true },
], { remote: true });
SCENE.psAbsorbAll = [
  { t: 0, y: 0, dx: 0, ox: 0.8, oy: 0, rot: 0, pose: 'pmEngulf', at: 'chest', fx: 'psAbsStart', cam: { w: 7.5, y0: 1.6, yk: 1 } },
  { t: 0.3, ox: 0.3, oy: 0.4, rot: 0.1, pose: 'pmSwell', hide: true, fx: 'psAbsMass', cam: { w: 9, y0: 2.0, yk: 1, pitch: 0.12 } },
  ...[0.7, 0.95, 1.2].map((t, i) => ({ t, ox: 0.3, oy: 0.5 + i * 0.05, rot: i % 2 ? 0.3 : -0.3, pose: 'pmSwell', hide: true, hit: 0.2, fx: 'psAbsGeo' })),
  { t: 1.5, ox: 1.3, oy: 0.2, rot: -1.5, pose: 'pmSpread', hide: false, free: true, hit: 0.4, fx: 'psAbsOut', cam: { w: 8.5, y0: 1.4, yk: 1 } },
  { t: 1.8, end: true },
];
SCENE.psAbyss = Object.assign([
  { t: 0, y: 0, near: 1.2, ox: 0, oy: 0, rot: 0, pose: 'psFist', free: true, fx: 'psAbyOpen', cam: { on: 'O', w: 8, y0: 1.5, yk: 1 } },
  { t: 0.45, ox: 0, oy: 0.6, rot: 0.2, pose: 'psCastHigh', free: true, fx: 'psAbyOcean', cam: { on: 'O', w: 12, y0: 2.6, yk: 1, pitch: 0.16 } },
  ...[0.95, 1.2, 1.45, 1.7, 1.95].map((t, i) => ({ t, ox: i % 2 ? 0.1 : -0.1, oy: 1.0 + i * 0.12, rot: i % 2 ? -0.4 : 0.35, pose: i % 2 ? 'psRewrite' : 'psCastOut', free: true, hit: 40 / 400, fx: 'psAbyForm' })),
  { t: 2.3, ox: 0.1, oy: 1.7, rot: -0.2, pose: 'psAscend', free: true, fx: 'psAbyGather', cam: { w: 5, y0: 1.6, yk: 1, dx: 0.2, pitch: 0.06 } },
  { t: 2.75, ox: 1.6, oy: 0.4, rot: -1.5, pose: 'psPalm', free: true, hit: 200 / 400, fx: 'psAbyEnd', cam: { on: 'O', w: 10, y0: 1.8, yk: 1 } },
  { t: 3.25, end: true },
], { remote: true });
SCENE.psGenesis = Object.assign([
  { t: 0, y: 0, near: 1.2, ox: 0, oy: 0, rot: 0, pose: 'psFist', free: true, fx: 'psGenOpen', cam: { on: 'O', w: 8, y0: 1.5, yk: 1 } },
  { t: 0.5, ox: 0, oy: 0.8, rot: 0.2, pose: 'psAscend', free: true, fx: 'psGenStars', cam: { on: 'O', w: 13, y0: 2.8, yk: 1, pitch: 0.18 } },
  ...[1.0, 1.25, 1.5, 1.75, 2.0].map((t, i) => ({ t, ox: i % 2 ? 0.12 : -0.12, oy: 1.0 + i * 0.1, rot: i % 2 ? -0.5 : 0.45, pose: i % 2 ? 'psCastOut' : 'psRewrite', free: true, hit: 40 / 450, fx: 'psGenStar' })),
  { t: 2.35, ox: 0.1, oy: 1.5, rot: -0.2, pose: 'psOffer', free: true, fx: 'psGenClose', cam: { w: 4.6, y0: 1.5, yk: 1, dx: 0.2, pitch: 0.06 } },
  { t: 2.9, ox: 1.7, oy: 0.4, rot: -1.5, pose: 'psPalm', free: true, hit: 250 / 450, fx: 'psGenEnd', cam: { on: 'O', w: 11, y0: 1.9, yk: 1 } },
  { t: 3.4, end: true },
], { remote: true });
const PSB = [0x2a0e52, 0x6a2ad0, 0xb48aff, 0x2ad8c8, 0xd8dce8];
const psProp = (D, k, o) => propAdd(D, 'proj:' + k, { yawA: 0, life: 9, tag: 'psSc', ...o });
Object.assign(PFX, {
  psEnvClose(D, F, O) {
    const c = chest(O.u); psProp(D, 'psSphere', { x: O.x, y: c.y, scale: 0.2, upd: (p, dt) => { p.x = O.x; p.y = chest(O.u).y; p.scale = toward(p.scale, 1.15, dt * 9); p.roll = p.t * 0.7; } });
    if (fxLevel() > 0) fx.burst(c, PSB, 20, 2.2, 0.06, 0.35, 0); sfx.grip(); sfx.magic();
  },
  psEnvPulse(D, F, O) { for (const p of propsTagged(D, 'psSc')) p.scale = 1.4; const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xb48aff, 1.8, 0.3); fx.burst(c, PSB, 12, 1.6, 0.05, 0.3, 0); } sfx.hit(true); shake(0.12); },
  psEnvBurst(D, F, O) { for (const p of propsTagged(D, 'psSc')) p.life = p.t; const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xd8dce8, 2.6, 0.4); fx.burst(c, PSB, 40, 4.4, 0.07, 0.5, 2); } sfx.boom(); shake(0.4); },
  psRecTake(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u); if (fxLevel() > 0) { fx.ring(h, 0xd8dce8, 1.2, 0.3); fx.burst(h, PSB, 18, 1.4, 0.05, 0.3, 0); } sfx.block(); sfx.magic(); },
  psRecCage(D, F, O) { const c = chest(O.u); psProp(D, 'psCage', { x: O.x, y: c.y + 0.1, scale: 0.3, upd: (p, dt) => { p.x = O.x; p.scale = toward(p.scale, 1.25, dt * 8); p.yawA = p.t * 1.4; p.pitch = p.t * 0.6; } }); if (fxLevel() > 0) fx.ring(c, 0xb48aff, 2.4, 0.4); sfx.art(); },
  psRecTurn(D, F, O) { for (const p of propsTagged(D, 'psSc')) p.scale = 1.05; const c = chest(O.u); if (fxLevel() > 0) fx.burst(c, [0xd8dce8, 0x2ad8c8, 0xb48aff], 16, 2.2, 0.05, 0.3, 0); sfx.hit(true); shake(0.14); },
  psRecBreak(D, F, O) { for (const p of propsTagged(D, 'psSc')) p.life = p.t; const c = chest(O.u); flashBody('wbflash', 0.08); if (fxLevel() > 0) { fx.ring(c, 0xd8dce8, 3, 0.45); fx.burst(c, [0xd8dce8, 0x2ad8c8, 0xb48aff, 0xffffff], 50, 5, 0.08, 0.6, 2); } sfx.boom(); sfx.hit(true); shake(0.5); },
  psArcOpen(D, F, O) {
    document.body.classList.add('housedim');
    for (let i = 0; i < 7; i++) { const a = (i / 7 - 0.5) * Math.PI * 0.9; propAdd(D, 'panel', { x: O.x + Math.sin(a) * 1.7, y: 1.3 + Math.cos(a * 2) * 0.35, z: -0.6 - Math.cos(a) * 0.9, yawA: -a * 0.6, open: 0, col: i % 2 ? 0xb48aff : 0x2ad8c8, life: 9, tag: 'psArc', upd: (p, dt) => { p.open = toward(p.open, 1, dt * 5); } }); }
    if (fxLevel() > 0) fx.ring(V3().set(O.x, 1.3, DUEL_Z), 0xb48aff, 3.4, 0.6); sfx.magic(); sfx.ui();
  },
  psArcBeat(D, F, O) { const ps = propsTagged(D, 'psArc'); const p = ps[(D.psArcN = ((D.psArcN || 0) + 1) % Math.max(1, ps.length))]; if (p) p.flash = 0.2; const c = chest(O.u); if (fxLevel() > 0) fx.burst(c, [0xb48aff, 0xd8dce8, 0x2ad8c8], 14, 2.4, 0.05, 0.3, 0); sfx.hit(true); shake(0.1); },
  psArcGather(D, F, O) { for (const p of propsTagged(D, 'psArc')) p.upd = (q, dt) => { q.x = toward(q.x, O.x, dt * 4); q.z = toward(q.z, 0, dt * 4); q.flash = 0.05; }; sfx.whoosh(); sfx.art(); },
  psArcClose(D, F, O) { document.body.classList.remove('housedim'); for (const p of propsTagged(D, 'psArc')) p.life = p.t; const c = chest(O.u); flashBody('wbflash', 0.1); if (fxLevel() > 0) { fx.ring(c, 0xb48aff, 3.2, 0.5); fx.burst(c, [0xb48aff, 0x2ad8c8, 0xd8dce8, 0xffffff], 50, 5, 0.08, 0.6, 2); } sfx.boom(); shake(0.5); },
  psAbsStart(D, F, O) { const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xb48aff, 1.6, 0.3); fx.burst(c, PSB, 18, 1.8, 0.05, 0.3, 0); } sfx.grip(); sfx.magic(); },
  psAbsMass(D, F, O) {
    // Palimpsest's body is the mass now: a great drop of their water round the two of them
    propAdd(D, 'psDroplet', { x: (F.x + O.x) / 2, y: 0.9, scale: 0.5, dir: F.dir, life: 9, tag: 'psAbs', upd: (p, dt) => { p.x = (F.x + O.x) / 2; p.scale = toward(p.scale, 5.2, dt * 6); p.open = 0.2; } });
    psProp(D, 'psCage', { x: O.x, y: 1.3, scale: 0.4, upd: (p, dt) => { p.scale = toward(p.scale, 0.9, dt * 4); p.yawA = p.t * 2; p.pitch = p.t; } });
    if (fxLevel() > 0) fx.burst(V3().set(O.x, 1, DUEL_Z), PSB, 30, 3, 0.07, 0.5, 0); sfx.art(); shake(0.2);
  },
  psAbsGeo(D, F, O) { const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xd8dce8, 1.4, 0.25); fx.burst(c, [0xd8dce8, 0x2ad8c8], 12, 1.8, 0.05, 0.3, 0); } for (const p of propsTagged(D, 'psAbs')) p.scale *= 0.94; sfx.hit(true); shake(0.12); },
  psAbsOut(D, F, O) { for (const p of propsTagged(D, 'psAbs').concat(propsTagged(D, 'psSc'))) p.life = p.t; const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xb48aff, 3, 0.45); fx.burst(c, PSB, 50, 5, 0.08, 0.6, 2); } sfx.boom(); shake(0.45); },
  psAbyOpen(D, F, O) { document.body.classList.add('housedim'); const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0x6a2ad0, 2.6, 0.5); fx.burst(c, PSB, 24, 2.6, 0.06, 0.4, 0); } sfx.art(); sfx.boom(); },
  psAbyOcean(D, F, O) {
    // the ocean: rings of water under them, rising; formations of light gather round them
    for (let i = 0; i < 3; i++) propAdd(D, 'proj:psTide', { x: O.x + (i - 1) * 1.6, y: 0.1, z: -0.3, yawA: 0, scale: 2.5, life: 9, tag: 'psSc', upd: (p, dt) => { p.y = 0.1 + Math.sin(p.t * 3 + i) * 0.15; p.roll = Math.sin(p.t * 2 + i) * 0.3; } });
    for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU, r0 = 1.6 + (i & 1) * 0.5; psProp(D, 'psForm', { x: O.x, y: 1.4, scale: 0.6 + (i & 1) * 0.3, upd: (p, dt) => { const a = a0 + p.t * 1.6; p.x = O.x + Math.cos(a) * r0; p.z = Math.sin(a) * r0 * 0.6; p.y = 1.3 + O.y + Math.sin(p.t * 2 + i) * 0.4; p.yawA = p.t * 2; } }); }
    if (fxLevel() > 0) for (const x of [-1.5, 0, 1.5]) fx.ring(V3().set(O.x + x, 0.05, DUEL_Z), 0x2ad8c8, 2.4, 0.6); sfx.magic(); sfx.steam();
  },
  psAbyForm(D, F, O) { const c = chest(O.u); for (const p of propsTagged(D, 'psSc')) if (p.v && p.v.proj) p.scale = Math.min(1.4, p.scale * 1.08); if (fxLevel() > 0) { fx.ring(c, 0xd8dce8, 1.6, 0.25); fx.burst(c, [0xd8dce8, 0xb48aff, 0x2ad8c8], 16, 2.4, 0.05, 0.3, 0); } sfx.hit(true); shake(0.14); },
  psAbyGather(D, F, O) { for (const p of propsTagged(D, 'psSc')) { const u0 = p.upd; p.upd = (q, dt) => { if (u0) u0(q, dt); q.scale = toward(q.scale, 0.2, dt * 3); }; } eyesFlareC(F.u, 0xb48aff); sfx.art(); },
  psAbyEnd(D, F, O) {
    document.body.classList.remove('housedim'); flashBody('wbflash', 0.14); for (const p of propsTagged(D, 'psSc')) p.life = p.t;
    const c = chest(O.u); if (fxLevel() > 0) { for (const [col, r] of [[0xffffff, 4], [0xb48aff, 3], [0x2ad8c8, 2]]) fx.ring(c, col, r, 0.6); fx.burst(c, PSB.concat(0xffffff), 70, 6, 0.09, 0.8, 2); }
    sfx.boom(); sfx.thud(); shake(0.8);
  },
  psGenOpen(D, F, O) { document.body.classList.add('housedim'); psProp(D, 'psSphere', { x: O.x, y: 1.3, scale: 0.2, upd: (p, dt) => { p.x = O.x; p.y = 1.2 + O.y; p.scale = toward(p.scale, 2.4, dt * 3); p.roll = p.t * 0.4; p.yawA = p.t * 0.3; } }); sfx.art(); sfx.magic(); },
  psGenStars(D, F, O) { for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU, r0 = 1.4 + (i % 3) * 0.4; psProp(D, i % 2 ? 'psForm' : 'psConv', { x: O.x, y: 1.4, scale: 0.5, upd: (p, dt) => { const a = a0 - p.t * 2.2; p.x = O.x + Math.cos(a) * r0; p.z = Math.sin(a) * r0 * 0.6; p.y = 1.2 + O.y + Math.sin(a * 2) * 0.5; } }); } if (fxLevel() > 0) fx.ring(V3().set(O.x, 1.3, DUEL_Z), 0xd8dce8, 4.2, 0.7); sfx.magic(); },
  psGenStar(D, F, O) { const c = chest(O.u); if (fxLevel() > 0) { fx.ring(c, 0xe8c878, 1.6, 0.25); fx.burst(c, [0xd8dce8, 0xe8c878, 0xb48aff], 16, 2.6, 0.05, 0.3, 0); } sfx.hit(true); shake(0.15); },
  psGenClose(D, F, O) {
    // the universe closes: everything round them shrinks into Palimpsest's open hand
    const h = () => palmOf(F.u, 'R') || chest(F.u);
    for (const p of propsTagged(D, 'psSc')) p.upd = (q, dt) => { const H0 = h(); q.x = toward(q.x, H0.x, dt * 5); q.y = toward(q.y, H0.y, dt * 5); q.z = toward(q.z, 0, dt * 5); q.scale = toward(q.scale, 0.08, dt * 4); };
    eyesFlareC(F.u, 0xe8c878); sfx.art(); sfx.whoosh();
  },
  psGenEnd(D, F, O) {
    document.body.classList.remove('housedim'); flashBody('wbflash', 0.18); for (const p of propsTagged(D, 'psSc')) p.life = p.t;
    const c = chest(O.u); if (fxLevel() > 0) { for (const [col, r] of [[0xffffff, 4.6], [0xe8c878, 3.4], [0xb48aff, 2.4], [0x2ad8c8, 1.4]]) fx.ring(c, col, r, 0.65); fx.burst(c, PSB.concat(0xffffff, 0xe8c878), 80, 6.5, 0.1, 0.9, 2); }
    sfx.boom(); sfx.thud(); shake(0.9);
  },
});
function eyesFlareC(u, col) { const h = worldOf(u, 'head'); h.y += 0.08; if (fxLevel() > 0) fx.burst(h, [col, 0xffffff], 10, 0.8, 0.04, 0.3, 0); }
Object.assign(PFX, {
  cnGrip(D, F, O) { sfx.grip(); if (fxLevel() > 0) fx.burst(palmOf(F.u, 'R') || chest(F.u), [CNC.qsL, CNC.ver], 10, 1.2, 0.04, 0.3, 0); },
  cnRip(D, F, O) { cnMarks(chest(O.u), 0.9, -0.8); sfx.hit(true); shake(0.08); },
  cnRipUp(D, F, O) { cnMarks(chest(O.u), 1.0, 1.1); sfx.hit(true); shake(0.1); },
  cnSlam(D, F, O) {
    const at = V3().set(O.x, 0.05, DUEL_Z);
    cnMarks(chest(O.u), 1.1, -1.2); fx.dust(at, 22); fx.ring(at, CNC.ver, 2.4, 0.4); fx.ring(at, CNC.qsL, 1.4, 0.3);
    sfx.thud(); sfx.boom(); shake(0.45);
  },
  cnCrater(D, F, O) {
    const at = V3().set(O.x, 0.05, DUEL_Z);
    cnMarks(chest(O.u), 1.3, -1.2); cnSpikesAt(O.x, 2.2, 1.6, { life: 0.5 }); fx.dust(at, 36); fx.ring(at, CNC.ver, 3.8, 0.55); fx.ring(at, CNC.qsL, 2.2, 0.4);
    sfx.thud(); sfx.boom(); shake(0.65);
  },
  cnThreads(D, F, O) {
    const h = palmOf(F.u, 'R') || chest(F.u), c = chest(O.u);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cnThread(h, c.clone().add(V3().set(Math.cos(a) * 0.35, Math.sin(a) * 0.5, 0)), { life: 0.65, hold: true }); }
    if (fxLevel() > 0) fx.ring(c, CNC.qsL, 1.2, 0.35); sfx.magic(); sfx.grip();
  },
  cnPull(D, F, O) { const h = palmOf(F.u, 'R') || chest(F.u), c = chest(O.u); for (let i = 0; i < 4; i++) cnThread(c.clone().add(V3().set((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.6, 0)), h, { life: 0.3 }); sfx.whoosh(); },
  cnBurst(D, F, O) { const c = chest(O.u); cnMarks(c, 1.3, -0.7); if (fxLevel() > 0) { fx.ring(c, CNC.ver, 2.2, 0.35); fx.burst(c, CN_SPARK, 26, 3.4, 0.06, 0.45, 2); } sfx.hit(true); sfx.boom(); shake(0.35); },
  cnCage(D, F, O) { cnSpikesAt(O.x, 1.6, Math.max(2.2, O.y + 1.8), { life: 0.55 }); if (fxLevel() > 0) fx.ring(V3().set(O.x, 0.05, DUEL_Z), CNC.qsL, 2, 0.4); sfx.magic(); sfx.grip(); },
  cnCircle(D, F, O) {
    propAdd(D, 'proj:cnCircle', { x: (F.x + O.x) / 2, y: 0.04, scale: 0.3, yawA: 0, life: 9, tag: 'cnTf', upd: (p, dt) => { p.scale = toward(p.scale, 1.9, dt * 5); p.roll = p.t * 0.6; } });
    if (fxLevel() > 0) fx.ring(V3().set((F.x + O.x) / 2, 0.05, DUEL_Z), CNC.qsL, 3.6, 0.5); eyesFlare(F.u); sfx.magic(); sfx.art();
  },
  cnDrain(D, F, O) { cnDrainFx(F, O, 16); if (fxLevel() > 0) fx.burst(chest(O.u), [0xd0102a, CNC.verL], 10, 1.4, 0.05, 0.3, 0); sfx.hit(); shake(0.06); },
  cnDrainBig(D, F, O) { cnDrainFx(F, O, 36); if (fxLevel() > 0) fx.ring(chest(F.u), CNC.ver, 2, 0.4); eyesFlare(F.u); sfx.magic(); sfx.hit(true); shake(0.12); },
  cnFeast(D, F, O) {
    const c = chest(O.u); cnMarks(c, 1.4, -1.0);
    if (fxLevel() > 0) { fx.ring(c, CNC.ver, 2.6, 0.4); fx.burst(c, [0xd0102a, CNC.ver, CNC.qsL, 0xffffff], 36, 4.2, 0.07, 0.5, 2); }
    sfx.hit(true); sfx.boom(); shake(0.45);
  },
  cnFeastBig(D, F, O) {
    const c = chest(O.u); cnMarks(c, 1.8, -1.0); flashBody('wbflash', 0.08);
    if (fxLevel() > 0) { for (const [col, r] of [[0xffffff, 3.6], [CNC.ver, 2.8], [CNC.qsL, 1.8]]) fx.ring(c, col, r, 0.5); fx.burst(c, [0xd0102a, CNC.ver, CNC.qsL, 0xffffff], 60, 6, 0.09, 0.7, 2); }
    sfx.hit(true); sfx.boom(); sfx.thud(); shake(0.7);
  },
  cnField(D, F, O) {
    propAdd(D, 'proj:cnCircle', { x: O.x, y: 0.04, scale: 0.3, yawA: 0, life: 9, tag: 'cnTf', upd: (p, dt) => { p.scale = toward(p.scale, 2.6, dt * 5); p.roll = p.t * 0.8; } });
    propAdd(D, 'proj:cnCircle', { x: O.x, y: 1.2, z: -0.4, scale: 0.3, yawA: 0, pitch: Math.PI / 2, life: 9, tag: 'cnTf', upd: (p, dt) => { p.scale = toward(p.scale, 1.6, dt * 4); p.roll = -p.t * 1.2; } });
    if (fxLevel() > 0) { fx.ring(V3().set(O.x, 0.05, DUEL_Z), CNC.qsL, 4.4, 0.6); fx.ring(V3().set(O.x, 0.05, DUEL_Z), CNC.ver, 3, 0.5); }
    eyesFlare(F.u); sfx.art(); sfx.magic();
  },
  cnCopyCut(D, F, O) { cnCopy(F, O, (D.cnCut = (D.cnCut || 0) + 1)); sfx.hit(true); sfx.whoosh(); shake(0.08); },
  cnWebHold(D, F, O) {
    const c = chest(O.u);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; cnThread(c, c.clone().add(V3().set(Math.cos(a) * 2.6, Math.sin(a) * 1.6, 0)), { life: 2.2, hold: true, w: 0.02 }); }
    const h = chest(F.u); for (const [rr, sw] of [[0.9, 3], [1.3, -2]]) elSector(h, rr, rr, 0, Math.PI * 2, { life: 0.6, sweep: sw, op: 0.85, r0: 0.9, col: sw > 0 ? CNC.qsL : CNC.ver });
    sfx.magic();
  },
  cnBlink(D, F, O) { echoShow(F, {}, { col: CNC.ver, x: F.x, pose: 'cnVanish', t: 0.35 }); cnMist(chest(F.u), 14); sfx.whoosh(); },
  cnChainCut(D, F, O) {
    const c = chest(O.u), a = rnd() * Math.PI, d = V3().set(Math.cos(a) * 2.4, Math.sin(a) * 1.4, 0);
    cnThread(c.clone().sub(d), c.clone().add(d), { life: 0.3, w: 0.045, col: CNC.ver });
    cnMarks(c, 0.9, (rnd() - 0.5) * 2.4); sfx.hit(true); shake(0.08);
  },
  cnWebPull(D, F, O) { const c = chest(O.u); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; cnThread(c.clone().add(V3().set(Math.cos(a) * 3, Math.sin(a) * 2, 0)), c, { life: 0.35, w: 0.03 }); } if (fxLevel() > 0) fx.ring(c, CNC.qsL, 3, 0.35); sfx.magic(); sfx.whoosh(); },
  cnWebBlast(D, F, O) {
    const c = chest(O.u); flashBody('wbflash', 0.1);
    if (fxLevel() > 0) { for (const [col, r] of [[0xffffff, 4.6], [CNC.ver, 3.4], [CNC.qsL, 2.2]]) fx.ring(c, col, r, 0.55); fx.burst(c, CN_SPARK, 80, 7, 0.1, 0.8, 2); }
    cnSpikesAt(O.x, 2.6, 2.8, { life: 0.5 }); sfx.boom(); sfx.thud(); sfx.art(); shake(0.8);
  },
  cnQEDDark(D, F, O) { document.body.classList.add('housedim'); eyesFlare(F.u); if (fxLevel() > 0) fx.ring(chest(F.u), CNC.ver, 2, 0.5); sfx.art(); },
  cnQEDRise(D, F, O) { cnClawProp(D, O, { at: 0.55, scale: 4 }); if (fxLevel() > 0) fx.ring(V3().set(O.x, 6, DUEL_Z - 0.5), CNC.ver, 3.6, 0.6); sfx.magic(); sfx.boom(); },
  cnQEDClaw(D, F, O) { sfx.whoosh(); if (fxLevel() > 0) fx.burst(V3().set(O.x, 4.4, DUEL_Z), [CNC.ver, 0x141218], 20, 3, 0.08, 0.4, 0); },
  cnQEDCrush(D, F, O) {
    const at = V3().set(O.x, 0.05, DUEL_Z), c = chest(O.u); flashBody('wbflash', 0.12);
    cnMarks(c, 2.2, -1.4, { life: 0.5 }); fx.dust(at, 40, 0x2a2228);
    if (fxLevel() > 0) { for (const [col, r] of [[0xffffff, 5], [CNC.ver, 3.8], [0x3a1a20, 2.6]]) fx.ring(at, col, r, 0.6); fx.burst(c, [CNC.ver, 0x141218, 0xffffff, CNC.verL], 70, 7, 0.1, 0.8, 4); }
    sfx.boom(); sfx.thud(); sfx.art(); shake(0.9);
  },
  cnQEDEnd(D, F, O) { document.body.classList.remove('housedim'); for (const p of propsTagged(D, 'cnClaw')) { p.upd = (p, dt) => { p.scale = toward(p.scale, 0.01, dt * 4); p.y += dt * 2; }; } setFace(F.u, 'calm', 'flat'); },
  cnThGrid(D, F, O) {
    document.body.classList.add('housedim');
    propAdd(D, 'proj:cnGrid', { x: O.x, y: 0.03, z: 0, scale: 0.05, yawA: 0, life: 9, tag: 'cnTh', upd: (p, dt) => { p.scale = toward(p.scale, 1, dt * 5); } });
    eyesFlare(F.u); setFace(F.u, 'calm', 'flat'); sfx.magic(); sfx.art();
  },
  cnThMoon(D, F, O) {
    propAdd(D, 'proj:cnMoon', { x: O.x + F.dir * 0.6, y: 2.4, z: -3.4, yawA: 0, life: 9, tag: 'cnTh', scale: 0.4, upd: (p, dt) => { p.y = toward(p.y, 5.6, dt * 3); p.scale = toward(p.scale, 2.2, dt * 2.4); } });
    if (fxLevel() > 0) fx.ring(V3().set(O.x, 4.5, DUEL_Z - 2), CNC.ver, 4, 0.8); sfx.boom();
  },
  cnThFour(D, F, O) {
    const s = F.dir;
    cnPhProp(D, 'phAlbedo', 'albedo', O.x - s * 1.1, -0.6, s); cnPhProp(D, 'phRubedo', 'rubedo', O.x + s * 1.1, 0, -s);
    cnPhProp(D, 'phNigredo', 'nigredo', O.x + s * 0.9, -0.9, -s); cnPhProp(D, 'phPavo', 'pavo', O.x - s * 2.2, -0.5, s);
    if (fxLevel() > 0) for (const dx of [-1.1, 1.1, 0.9, -2.2]) fx.ring(V3().set(O.x + s * dx, 0.05, DUEL_Z), CNC.qsL, 1.2, 0.4);
    sfx.magic(); sfx.ui();
  },
  cnThAlbedo(D, F, O) { const p = cnThPh(D, 'albedo'); if (p) { p.x = O.x - F.dir * 0.8; p.pose = 'phClawA'; later(0.1, () => { if (p.v) p.pose = 'phClawB'; }); } cnMarks(chest(O.u), 1, -0.7); cnMarks(chest(O.u), 0.8, 0.6); sfx.hit(true); shake(0.12); },
  cnThRubedo(D, F, O) { const p = cnThPh(D, 'rubedo'); if (p) { p.x = O.x + F.dir * 0.6; p.pose = 'phRushHit'; } cnMarks(chest(O.u), 1.1, 1.2); sfx.hit(true); shake(0.15); },
  cnThNigredo(D, F, O) { const p = cnThPh(D, 'nigredo'); if (p) { p.x = O.x + F.dir * 0.85; p.z = 0; p.pose = 'phSmash'; } const c = chest(O.u); cnMarks(c, 1.2, -1.3); if (fxLevel() > 0) fx.ring(c, CNC.verD, 2.2, 0.35); sfx.hit(true); sfx.thud(); shake(0.25); },
  cnThPavo(D, F, O) {
    const p = cnThPh(D, 'pavo'); if (p) p.pose = 'phCast';
    const from = p ? V3().set(p.x, 1.5, DUEL_Z) : chest(F.u), to = chest(O.u);
    for (let i = 0; i < 5; i++) cnThread(from.clone().add(V3().set(0, (i - 2) * 0.12, 0)), to.clone().add(V3().set(0, (i - 2) * 0.18, 0)), { life: 0.25, w: 0.05, col: 0x5ab8ff });
    if (fxLevel() > 0) fx.burst(to, [0x5ab8ff, 0xffffff, 0x2a90d8], 24, 3, 0.06, 0.4, 1); sfx.hit(true); shake(0.12);
  },
  cnThFlicker(D, F, O) {
    for (const p of propsTagged(D, 'cnTh')) if (p.k) p.gone = true;
    cnCopy(F, O, (D.cnCut = (D.cnCut || 0) + 1)); sfx.whoosh(); sfx.hit(true); shake(0.08);
  },
  cnThWind(D, F, O) { cnClawProp(D, O, { at: 0.12, scale: 5, y1: 2.6 }); eyesFlare(F.u); if (fxLevel() > 0) fx.ring(V3().set(O.x, 6.5, DUEL_Z - 0.5), CNC.ver, 4.4, 0.5); sfx.art(); sfx.whoosh(); },
  cnThClaw(D, F, O) {
    PFX.cnQEDCrush(D, F, O); cnSpikesAt(O.x, 3.4, 3, { life: 0.6 });
  },
  cnThEnd(D, F, O) {
    document.body.classList.remove('housedim');
    for (const p of [...propsTagged(D, 'cnTh'), ...propsTagged(D, 'cnClaw')]) p.life = Math.min(p.life, p.t + 0.4);
    cnMist(chest(F.u), 12);
  },
});
// Palimpsest's entrance and victories (spec section 4). Entrance: a pool of iridescent water; light gathers over it; it
// rises and becomes them; they settle their coat, look across, smile; a geometric frame of light opens by them and closes.
// Victories: back to the Primordial for a few bounces; a new technique studied in the hand; a small throne of water; a
// hand offered to the rival; small liquid companions round their feet; a portal, and they walk through it. The ultimates'
// own: the ocean closing behind them; a universe the size of a marble put away in a pocket
function psShowRig(F, i) { if (F.u.forms) altRig(F.u, i); }
function psPool(D, F, x, r = 0.9) { return showProp(D, F, 'proj:psSphere', { x, y: 0.02, scale: 0.05, yawA: 0, pitch: 0 }, p => { p.scale = toward(p.scale, r, 0.08); p.pitch = 0; p.y = 0.02; }); }
function psFrame(D, F, x, y) {
  return showProp(D, F, 'proj:psCage', { x, y, scale: 0.01, yawA: 0 }, p => { p.scale = toward(p.scale, 0.45, 0.12); p.yawA = p.t * 1.2; p.pitch = Math.sin(p.t) * 0.3; });
}
Object.assign(SHOW, {
  psIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x; let pool = null, fr0 = null;
    psShowRig(F, 0); u.body.visible = false;
    return showRun(D, F, 4.6, [
      [0.0, () => { pool = showProp(D, F, 'psDroplet', { x: x0, y: 0.05, scale: 0.4, dir: s }, p => { p.scale = toward(p.scale, 1.8, 0.05); p.y = 0.05; }); if (fxLevel() > 0) fx.ring(V3().set(x0, 0.05, DUEL_Z), PS.vio, 1.8, 0.6); sfx.magic(); }],
      [0.5, () => { if (fxLevel() > 0) for (let i = 0; i < 4; i++) later(i * 0.12, () => fxIn(V3().set(x0, 1.2, DUEL_Z), [PS.vio, PS.turq, PS.silver, PS.white], 16, 1.4, 0.4)); sfx.ui(); }],
      [1.2, () => { if (pool) pool.upd = p => { p.scale = toward(p.scale, 4.4, 0.12); p.y = toward(p.y, 0.9, 0.12); }; sfx.steam(); }],
      [1.7, () => { if (pool) pool.life = 0; u.body.visible = true; u.poser.set(POSE.psRise || POSE.rise, 0.01); if (fxLevel() > 0) fx.burst(chest(u), [PS.vio, PS.turq, PS.white], 30, 2.6, 0.06, 0.5, 2); sfx.art(); }],
      [2.3, () => { u.poser.set(POSE.psBowHead || POSE.collar, 0.3); setFace(u, 'half', 'flat'); }],
      [3.0, () => { rest(u, 0.3); setFace(u, 'soft', 'smile'); fr0 = psFrame(D, F, x0 + s * 0.8, 1.7); sfx.ui(); }],
      [3.9, () => { if (fr0) fr0.life = 0; if (fxLevel() > 0) fx.burst(V3().set(x0 + s * 0.8, 1.7, DUEL_Z), [PS.silver, PS.vio], 12, 1.2, 0.04, 0.4, 0); setFace(u, 'open', 'small'); }],
    ]);
  },
  psBounce(D, F) {
    const u = F.u, back = F.alt ? 1 : 0;
    psShowRig(F, 1); if (fxLevel() > 0) fx.burst(chest(u), [PS.vio, PS.turq], 20, 1.6, 0.05, 0.4, 0); sfx.steam();
    return showRun(D, F, 4.0, [
      [0.2, () => { u.poser.set(POSE.pmCompress || POSE.crouch, 0.15); }],
      ...[0.5, 1.2, 1.9].map((t, i) => [t, () => { u.poser.set(POSE.pmBounce || POSE.raise, 0.1); tween(0.55, k => { u.g.position.y = Math.sin(k * Math.PI) * (0.5 + i * 0.15); }); later(0.5, () => u.poser.set(POSE.pmCompress || POSE.crouch, 0.08)); sfx.whoosh(); }]),
      [2.7, () => { u.g.position.y = 0; rest(u, 0.3); floater(u, 'Again? ...No. Enough.', 'state st-launch', 0.2); }],
    ]).then(() => psShowRig(F, back));
  },
  psStudy(D, F) {
    const u = F.u, s = F.dir, back = F.alt ? 1 : 0; let orb = null;
    psShowRig(F, 0);
    return showRun(D, F, 4.2, [
      [0.1, () => { u.poser.set(POSE.psStudy || POSE.raise, 0.3); orb = showProp(D, F, 'proj:psRep', { x: F.x + s * 0.45, y: 1.35, scale: 0.01, yawA: 0 }, p => { p.scale = toward(p.scale, 1.2, 0.1); p.y = 1.35 + Math.sin(p.t * 2) * 0.05; p.yawA = p.t * 1.5; }); sfx.magic(); }],
      [1.0, () => { setFace(u, 'half', 'flat'); const r = F.repLast; floater(u, r ? 'So that is how it is done.' : 'Interesting...', 'state st-launch', 0.2); }],
      [2.4, () => { setFace(u, 'happy', 'smile'); if (orb) { orb.life = 0; if (fxLevel() > 0) fx.burst(V3().set(orb.x, orb.y, DUEL_Z), [PS.gold, PS.vio, PS.white], 18, 1.4, 0.05, 0.4, 0); } sfx.ui(); }],
      [3.3, () => rest(u, 0.4)],
    ]).then(() => psShowRig(F, back));
  },
  psThrone(D, F) {
    const u = F.u, s = F.dir, back = F.alt ? 1 : 0;
    psShowRig(F, 0);
    return showRun(D, F, 4.4, [
      [0.1, () => { showProp(D, F, 'proj:psSeat', { x: F.x - s * 0.12, y: 0.2, scale: 0.01, yawA: s > 0 ? Math.PI / 2 : -Math.PI / 2 }, p => { p.scale = toward(p.scale, 1, 0.1); p.y = 0.2 + Math.sin(p.t * 2) * 0.03; }); if (fxLevel() > 0) fx.ring(V3().set(F.x, 0.05, DUEL_Z), PS.vio, 1.4, 0.5); sfx.magic(); sfx.steam(); }],
      [0.7, () => { u.poser.set(POSE.psThrone || POSE.sit || POSE.crouch, 0.35); tween(0.35, k => { u.g.position.y = k * 0.18; }); }],
      [1.6, () => { setFace(u, 'half', 'smirk'); floater(u, 'Sit. We should talk.', 'state st-launch', 0.2); }],
      [3.6, () => setFace(u, 'soft', 'smile')],
    ]).then(() => { u.g.position.y = 0; psShowRig(F, back); });
  },
  psOffer(D, F) {
    const u = F.u, back = F.alt ? 1 : 0;
    psShowRig(F, 0);
    return showRun(D, F, 4.0, [
      [0.2, () => { u.poser.set(POSE.psOffer || POSE.reachOut, 0.35); setFace(u, 'soft', 'smile'); }],
      [0.9, () => { floater(u, 'Can you stand? Here.', 'state st-launch', 0.2); if (fxLevel() > 0) fx.rise(palmOf(u, 'R') || chest(u), PS.vio, 8, 0.6, 0.15); }],
      [3.0, () => rest(u, 0.4)],
    ]).then(() => psShowRig(F, back));
  },
  psCompanions(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, back = F.alt ? 1 : 0;
    psShowRig(F, 0);
    return showRun(D, F, 4.4, [
      [0.1, () => { u.poser.set(POSE.psCast || POSE.raise, 0.25); sfx.magic(); }],
      ...[0.4, 0.6, 0.8, 1.0, 1.2].map((t, i) => [t, () => {
        const dx = [-1.0, -0.55, 0.6, 1.05, 1.5][i], z = [0.5, -0.4, 0.45, -0.35, 0.2][i];
        showProp(D, F, 'psDroplet', { x: x0 + s * 0.4, y: 0.3, z: 0, scale: 0.01, dir: s }, p => { const k = Math.min(1, p.t / 0.5); p.scale = toward(p.scale, 0.45, 0.12); p.x = lerp(x0 + s * 0.4, x0 + s * dx, k); p.z = z * k; p.y = 0.25 + Math.abs(Math.sin(p.t * 5 + i)) * 0.3; p.dir = Math.sin(p.t * 2 + i) > 0 ? 1 : -1; });
        sfx.ui();
      }]),
      [1.6, () => { rest(u, 0.4); setFace(u, 'happy', 'smile'); floater(u, 'Everyone, say hello.', 'state st-launch', 0.2); }],
    ]).then(() => psShowRig(F, back));
  },
  psPortalWalk(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, back = F.alt ? 1 : 0; let pt = null;
    psShowRig(F, 0);
    return showRun(D, F, 4.2, [
      [0.1, () => { u.poser.set(POSE.psPortal || POSE.raise, 0.25); pt = showProp(D, F, 'proj:psGate', { x: x0 - s * 1.1, y: 1.0, scale: 0.01, yawA: 0 }, p => { p.scale = toward(p.scale, 1, 0.1); }); if (fxLevel() > 0) fx.ring(V3().set(x0 - s * 1.1, 1.1, DUEL_Z), PS.vio, 2, 0.5); sfx.magic(); }],
      [0.9, () => { floater(u, 'Until next time.', 'state st-launch', 0.2); setFace(u, 'soft', 'smile'); }],
      [1.5, () => { cnWalkAway(u, s, 1.2, 1.1); }],
      [2.7, () => { u.body.visible = false; if (fxLevel() > 0) fx.burst(V3().set(x0 - s * 1.1, 1.1, DUEL_Z), [PS.vio, PS.turq, PS.white], 18, 1.6, 0.05, 0.4, 0); sfx.whoosh(); }],
      [3.2, () => { if (pt) pt.upd = p => { p.scale = toward(p.scale, 0.01, 0.15); }; }],
    ]).then(() => { u.body.visible = true; u.g.position.x = F.x; psShowRig(F, back); });
  },
  psAbyssWin(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, back = F.alt ? 1 : 0;
    psShowRig(F, 0);
    return showRun(D, F, 4.2, [
      [0.0, () => { document.body.classList.add('housedim'); for (let i = 0; i < 3; i++) showProp(D, F, 'proj:psTide', { x: x0 + s * (1.2 + i * 1.3), y: 0.1, z: -0.4, scale: 2.4, yawA: 0 }, p => { p.y = 0.1 + Math.sin(p.t * 2.4 + i) * 0.12; p.scale = toward(p.scale, 0.01, p.t > 2 ? 0.05 : 0); }); sfx.steam(); }],
      [0.5, () => { u.poser.set(POSE.psBowHead || POSE.collar, 0.4); setFace(u, 'shut', 'flat'); }],
      [1.6, () => { floater(u, 'The sea keeps what it is given.', 'state st-launch', 0.2); }],
      [3.0, () => { setFace(u, 'open', 'flat'); rest(u, 0.4); document.body.classList.remove('housedim'); }],
    ]).then(() => { document.body.classList.remove('housedim'); psShowRig(F, back); });
  },
  psGenesisWin(D, F) {
    const u = F.u, s = F.dir, back = F.alt ? 1 : 0; let m = null;
    psShowRig(F, 0);
    return showRun(D, F, 4.4, [
      [0.1, () => { u.poser.set(POSE.psStudy || POSE.raise, 0.3); m = showProp(D, F, 'proj:psSphere', { x: F.x + s * 0.45, y: 1.35, scale: 0.02, yawA: 0 }, p => { p.scale = toward(p.scale, 0.12, 0.1); p.yawA = p.t; p.roll = p.t * 0.7; }); sfx.magic(); }],
      [1.2, () => { setFace(u, 'half', 'smile'); floater(u, 'A small one. I will keep it.', 'state st-launch', 0.2); }],
      [2.6, () => { if (m) m.upd = p => { p.x = toward(p.x, F.x + s * 0.05, 0.12); p.y = toward(p.y, 1.0, 0.12); p.scale = toward(p.scale, 0.01, 0.1); }; u.poser.set(POSE.psPalm || POSE.raise, 0.25); sfx.ui(); }],
      [3.4, () => { rest(u, 0.4); setFace(u, 'soft', 'smile'); }],
    ]).then(() => psShowRig(F, back));
  },
});
// her intro and victories (spec section 56; the beret is a monocle on our design). The intro: a small circle of
// quicksilver; symbols over it; she is there, reading a turning formula, and solves it; it's gone; she looks at them,
// her eyes light; one hand becomes a claw and is a hand again; she settles her monocle. Victories: the diagram that
// came out as calculated; a homunculus she looks over and dissolves; the laugh she doesn't like. Won by Transfusion: the
// crimson light round her hand fades and she closes her eyes. By Q.E.D.: the claw stays in the dark behind her, the
// symbols go out and she walks away. By the Theorem: the moon over the grid and the four homunculi, gone one by one
function cnGlyphs(D, F, x0, n, y0 = 2.2) {
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(showProp(D, F, 'proj:cnGlyph', { x: x0 + (i - (n - 1) / 2) * 0.45, y: y0 + (i & 1) * 0.35, scale: 0.01, yawA: 0 }, p => { p.scale = toward(p.scale, 0.7, 0.08); p.y = y0 + (i & 1) * 0.35 + Math.sin(p.t * 2 + i) * 0.08; p.roll = Math.sin(p.t + i) * 0.4; }));
  return ps;
}
function cnWalkAway(u, s, dur, dist) {
  const xs = u.g.position.x; u.g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  tween(dur, k => { u.g.position.x = lerp(xs, xs - s * dist, k); u.poser.set(Math.floor(k * dur * 3.2) & 1 ? POSE.treadR : POSE.treadL, 0.3); });
}
Object.assign(SHOW, {
  cnIntro(D, F) {
    const u = F.u, s = F.dir, x0 = F.x; let form = null, gl = [];
    u.body.visible = false;
    return showRun(D, F, 4.8, [
      [0.0, () => { showProp(D, F, 'proj:cnCircle', { x: x0, y: 0.03, scale: 0.1, yawA: 0 }, p => { p.scale = toward(p.scale, 0.9, 0.08); p.roll = p.t * 0.5; }); if (fxLevel() > 0) fx.ring(V3().set(x0, 0.05, DUEL_Z), CNC.ver, 1.6, 0.6); sfx.magic(); }],
      [0.45, () => { gl = cnGlyphs(D, F, x0, 5); sfx.ui(); }],
      [1.0, () => { u.body.visible = true; u.poser.set(POSE.cnRead, 0.01); form = showProp(D, F, 'proj:cnFormula', { x: x0 + s * 0.55, y: 1.75, scale: 0.01, yawA: 0 }, p => { p.scale = toward(p.scale, 0.28, 0.1); p.yawA = p.t * 1.6; p.pitch = p.t * 0.7; }); cnMist(V3().set(x0, 1.2, DUEL_Z), 24); sfx.art(); }],
      [2.1, () => { if (form) { form.life = 0; if (fxLevel() > 0) fx.burst(V3().set(x0 + s * 0.55, 1.75, DUEL_Z), CN_SPARK, 20, 1.6, 0.05, 0.4, 0); } for (const p of gl) p.life = 0; floater(u, 'Solved.', 'state st-launch', 0.2); sfx.magic(); }],
      [2.6, () => { u.poser.set(POSE.cnGuard, 0.3); eyesFlare(u); setFace(u, 'stern', 'flat'); }],
      [3.1, () => { F.clawShow = 'R'; partsShow(u.rig, ['cnClawR'], true); u.poser.set(POSE.cnClaw, 0.15); if (fxLevel() > 0) fx.burst(palmOf(u, 'R') || chest(u), [CNC.ver, CNC.qsL], 10, 1, 0.04, 0.3, 0); sfx.whoosh(); }],
      [3.6, () => { F.clawShow = ''; u.poser.set(POSE.cnHandHead, 0.25); setFace(u, 'calm', 'flat'); }],
      [4.3, () => rest(u, 0.3)],
    ]).then(() => { F.clawShow = null; });
  },
  cnNotes(D, F) {
    const u = F.u, s = F.dir, x0 = F.x; let dg = null;
    return showRun(D, F, 4.4, [
      [0.1, () => { u.poser.set(POSE.cnRead, 0.3); dg = showProp(D, F, 'proj:cnCircle', { x: x0 + s * 0.75, y: 1.6, scale: 0.05, yawA: 0, pitch: Math.PI / 2 }, p => { p.scale = toward(p.scale, 0.55, 0.1); p.roll = p.t * 0.5; }); sfx.magic(); }],
      [1.2, () => { floater(u, 'As calculated.', 'state st-launch', 0.2); setFace(u, 'calm', 'flat'); }],
      [2.4, () => { u.poser.set(POSE.cnSnap, 0.15); if (dg) dg.life = 0; if (fxLevel() > 0) fx.burst(V3().set(x0 + s * 0.75, 1.6, DUEL_Z), CN_SPARK, 20, 2, 0.05, 0.5, 0); sfx.ui(); }],
      [2.9, () => cnWalkAway(u, s, 1.4, 1.2)],
    ]);
  },
  cnSpecimen(D, F) {
    const u = F.u, s = F.dir, x0 = F.x; let ph = null;
    return showRun(D, F, 4.2, [
      [0.1, () => { ph = showProp(D, F, 'phantom:phAlbedo', { x: x0 + s * 1.0, y: 0, dir: -s, pose: 'phStand', op: 0 }, p => { p.op = Math.min(0.72, p.t * 1.5); }); if (fxLevel() > 0) fx.ring(V3().set(x0 + s, 0.05, DUEL_Z), CNC.qsL, 1.4, 0.5); sfx.magic(); }],
      [0.9, () => { u.poser.set(POSE.cnRead, 0.3); floater(u, 'Hm. Adequate.', 'state st-launch', 0.2); }],
      [2.0, () => { u.poser.set(POSE.cnCast, 0.2); }],
      [2.3, () => { if (ph) { const at = V3().set(ph.x, 1.0, DUEL_Z); ph.life = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cnThread(at, at.clone().add(V3().set(Math.cos(a) * 0.9, Math.sin(a) * 1.1, 0)), { life: 0.5 }); } cnMist(at, 24); } sfx.magic(); }],
      [3.0, () => { setFace(u, 'calm', 'smile'); rest(u, 0.4); }],
    ]);
  },
  cnHunger(D, F) {
    const u = F.u, s = F.dir;
    return showRun(D, F, 4.4, [
      [0.1, () => { u.poser.set(POSE.cnHandHead, 0.35); }],
      [0.7, () => { eyesFlare(u); setFace(u, 'open', 'smirk'); }],
      [1.1, () => { setFace(u, 'squeeze', 'open'); floater(u, 'Ha... ha ha ha ha!', 'state st-launch', 0.2); tween(1.1, k => { u.g.position.y = Math.abs(Math.sin(k * 22)) * 0.03; }); }],
      [2.4, () => { setFace(u, 'open', 'flat'); u.poser.set(POSE.cnRead, 0.4); floater(u, '...', 'state st-launch', 0.2); }],
      [3.3, () => { const r0 = u.g.rotation.y; tween(0.5, k => { u.g.rotation.y = lerp(r0, s > 0 ? -Math.PI / 2 : Math.PI / 2, k); }); }],
    ]);
  },
  cnSated(D, F) {
    const u = F.u, s = F.dir;
    return showRun(D, F, 4.2, [
      [0.1, () => { u.poser.set(POSE.cnClench, 0.35); }],
      ...[0.3, 0.6, 0.9, 1.2, 1.5].map((t, i) => [t, () => { if (fxLevel() > 0) fx.burst(palmOf(u, 'R') || chest(u), [0xd0102a, CNC.ver, CNC.verL], 12 - i * 2, 0.9, 0.05, 0.5, -0.6); }]),
      [1.9, () => { setFace(u, 'shut', 'smile'); u.poser.set(POSE.cnRead, 0.4); }],
      [2.8, () => { setFace(u, 'shut', 'flat'); floater(u, '...', 'state st-launch', 0.2); }],
      [3.6, () => rest(u, 0.4)],
    ]);
  },
  cnQEDWin(D, F) {
    const u = F.u, s = F.dir, x0 = F.x; let claw = null, gl = [];
    return showRun(D, F, 4.6, [
      [0.0, () => { document.body.classList.add('housedim'); claw = showProp(D, F, 'proj:cnBigClaw', { x: x0 + s * 1.6, y: 3.6, z: -3, scale: 3.6, yawA: 0 }, p => { p.y = 3.6 + Math.sin(p.t * 0.8) * 0.1; }); gl = cnGlyphs(D, F, x0, 6, 2.6); }],
      [0.5, () => { u.poser.set(POSE.cnSnap, 0.3); sfx.grip(); }],
      [1.6, () => { for (const p of gl) { if (fxLevel() > 0) fx.burst(V3().set(p.x, p.y, DUEL_Z), CN_SPARK, 6, 0.8, 0.04, 0.4, 0); p.life = 0; } sfx.magic(); }],
      [2.2, () => { cnWalkAway(u, s, 1.8, 1.4); if (claw) { claw.upd = p => { p.scale = toward(p.scale, 0.01, 0.03); p.y += 0.01; }; } }],
      [4.3, () => document.body.classList.remove('housedim')],
    ]).then(() => document.body.classList.remove('housedim'));
  },
  cnTheoremWin(D, F) {
    const u = F.u, s = F.dir, x0 = F.x, ps = [];
    return showRun(D, F, 4.8, [
      [0.0, () => { document.body.classList.add('housedim'); showProp(D, F, 'proj:cnMoon', { x: x0 + s * 1.2, y: 5.4, z: -3.4, scale: 2.2, yawA: 0 }, p => {}); }],
      [0.3, () => { [['phAlbedo', -1.3], ['phRubedo', 1.3], ['phNigredo', -2.1], ['phPavo', 2.1]].forEach(([k, dx], i) => ps.push(showProp(D, F, 'phantom:' + k, { x: x0 + s * dx, y: 0, z: -0.6, dir: dx > 0 ? -s : s, pose: 'phStand', op: 0 }, p => { p.op = p.gone ? Math.max(0, p.op - 0.03) : Math.min(0.72, p.t * 1.2); }))); sfx.magic(); }],
      [1.2, () => { u.poser.set(POSE.cnRead, 0.35); floater(u, 'The theorem holds.', 'state st-launch', 0.2); }],
      ...[2.2, 2.55, 2.9, 3.25].map((t, i) => [t, () => { const p = ps[i]; if (p) { p.gone = true; cnMist(V3().set(p.x, 1, DUEL_Z), 14); } sfx.ui(); }]),
      [3.7, () => { setFace(u, 'calm', 'smile'); rest(u, 0.4); }],
      [4.5, () => document.body.classList.remove('housedim')],
    ]).then(() => document.body.classList.remove('housedim'));
  },
});
/* ---------------------------------------------------------------- assists -- */
// One assist each, with no health bar. Called in, they drop onto the stage from behind you (or behind the
// rival), do their move and leave. Called mid-combo while the rival is in the state their chase answers,
// they chase it instead, as a short scene. While they stand on the stage they can be hit: knocked off,
// they come back late and the hitter gains Spirit.
function chaseOf(D, side, u, st) {
  if (!st) return null;
  const cap = u.d.chases || 1;
  if ((D.count[side][u.key] || 0) >= cap) return null;
  for (const [i, ch] of (u.d.chase || []).entries()) if (ch.on === st && !D.used[side][u.key + '#' + i]) return { ch, i };
  return null;
}
function chaseReady(D, side) {
  const st = stateOf(D.f[foe(side)]); if (!st || !D.combo[side]) return null;
  for (const s of D.slots[side]) if (s.cd <= 0 && !s.u.busy && !D.acts.some(a => a.s === s)) { const ch = chaseOf(D, side, s.u, st); if (ch) return { s, ch, st }; }
  return null;
}
function callAssist(D, side) {
  const S = D.slots[side], F = D.f[side];
  if (D.paused || D.ending) return false;
  const s = S && S[0];
  if (!s || s.cd > 0 || s.u.busy || D.acts.some(a => a.s === s)) { if (isHuman(F)) floater(F.u, s ? 'Assist not ready' : 'No assist', 'miss'); return false; }
  const st = stateOf(D.f[foe(side)]);
  if (st && D.combo[side]) { const ch = chaseOf(D, side, s.u, st); if (ch) { startChase(D, side, s, ch, st); return true; } }
  startAssist(D, side, s);
  return true;
}
function assistCd(s, t) { s.cd = s.max = t; }
function startChase(D, side, s, pick, st) {
  const F = D.f[side], O = D.f[foe(side)], u = s.u, t = O.u, ch = pick.ch;
  assistCd(s, AST.cd);
  D.used[side][u.key + '#' + pick.i] = 1; D.count[side][u.key] = (D.count[side][u.key] || 0) + 1;
  const c = comboFor(D, side, O);
  c.chain.push({ who: nameOf(u), name: ch.name, to: ch.to }); comboUI(c);
  gain(side, 4);
  runSeq(D, async () => {
    toScene(O, st);
    // they drop in just behind you, then go after the rival
    const fwd = Math.sign(O.x - F.x) || F.dir, x = clamp(F.x - fwd * 1.1, -STAGE_X, STAGE_X);
    u.moveId++; u.busy = true; u.state = null; u.g.visible = true; u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
    u.g.position.set(x, 2.6, DUEL_Z - 0.25); u.yawT = fwd > 0 ? Math.PI / 2 : -Math.PI / 2; u.g.rotation.y = u.yawT;
    u.poser.set(POSE.leap, 0.05); sfx.whoosh();
    cam.extra = [u];
    await moveG(u, V3().set(x, 0, DUEL_Z - 0.25), 0.16, 0, false); fx.dust(worldOf(u), 6);
    floater(u, 'Chase!', 'state st-' + st, 0.3);
    await MOVES[ch.move](u, [t], { ...ch, mult: ch.mult * AST.mul }, c, t);
    goHome(u);
    if (t.alive) await putState(t, ch.to, u, c);
    cam.extra = [];
  });
}
function startAssist(D, side, s) {
  const F = D.f[side], O = D.f[foe(side)], u = s.u, a = u.d.assist;
  assistCd(s, a.type === 'heal' ? AST.heal : AST.cd);
  const fwd = Math.sign(O.x - F.x) || F.dir;
  let x = a.type === 'rise' ? F.x + fwd * 0.9 : a.type === 'behind' ? O.x + fwd * 0.9 : F.x - fwd * 0.9;
  x = clamp(x, -STAGE_X, STAGE_X);
  const dir = a.type === 'behind' ? (Math.sign(O.x - x) || -fwd) : fwd;
  const m = { ...a, kind: 'assist', from: u, dmg: (a.dmg || 0) * AST.mul, stun: 0.55, push: 0.3, heavy: true, special: true, low: a.type === 'behind',
    st: 0.14, ac: a.type === 'rush' ? 0.22 : a.type === 'rise' ? 0.18 : 0.12, rc: 0.28, reach: a.reach || 1.2 };
  // in from off the top of the screen: behind you, or behind the rival for a cross-up
  const from = a.type === 'behind' ? V3().set(x + fwd * 2.2, 4.4, DUEL_Z) : V3().set(F.x - fwd * 2.8, 4.4, DUEL_Z);
  const A = { u, s, side, m, x, y: 0, dir, t: 0, phase: 'in', hit: false, from };
  D.acts.push(A);
  u.moveId++; u.busy = true; u.run = false; u.state = null; u.g.visible = true; u.g.position.copy(from);
  u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); u.flash = 0;
  u.poser.set(POSE.leap, 0.1); u.yawT = dir > 0 ? Math.PI / 2 - 0.2 : -Math.PI / 2 + 0.2; u.g.rotation.y = u.yawT;
  floatAt(V3().set(x, 2.3, DUEL_Z), a.name, 'state st-lift'); sfx.whoosh();
}
function assistStep(D, dt) {
  for (const s of ['A', 'B']) for (const sl of D.slots[s]) sl.cd = Math.max(0, sl.cd - dt);
  for (const A of D.acts.slice()) {
    const u = A.u, F = D.f[A.side], O = D.f[foe(A.side)], m = A.m; A.t += dt;
    if (A.phase === 'in') {
      const k = Math.min(1, A.t / 0.24);
      u.g.position.lerpVectors(A.from, V3().set(A.x, 0, DUEL_Z), k); u.g.position.y += 1.1 * 4 * k * (1 - k);
      if (k >= 1) { A.phase = 'st'; A.t = 0; fx.dust(V3().set(A.x, 0, DUEL_Z), 6); u.poser.set(P_(m.wind) || u.stance, 0.06); u.yawT = A.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      continue;
    }
    if (A.phase === 'st') { if (A.t >= m.st) { A.phase = 'ac'; A.t = 0; assistAct(D, A, F, O); } continue; }
    if (A.phase === 'ac') {
      if (m.type === 'rush') { A.x = clamp(A.x + A.dir * (m.lunge || 2) / m.ac * dt, -STAGE_X, STAGE_X); u.g.position.x = A.x; }
      if (m.type === 'rise') { A.y = Math.min(1.7, A.y + 9 * dt); u.g.position.y = A.y; }
      if (A.melee && !A.hit) assistHit(D, A, F, O);
      if (A.t >= m.ac) { A.phase = 'rc'; A.t = 0; }
      continue;
    }
    if (A.y > 0) { A.y = Math.max(0, A.y - 7 * dt); u.g.position.y = A.y; }
    if (A.t >= m.rc) { D.acts.splice(D.acts.indexOf(A), 1); goHome(u); }
  }
}
function assistAct(D, A, F, O) {
  const u = A.u, m = A.m;
  u.poser.set(P_(m.pose) || u.stance, 0.05, true); setFace(u, 'stern', 'shout');
  // an assist's shots and drops are marked as the assist's (asst): they don't hold back the point fighter's own
  if (m.type === 'shot') { fireOne(D, F, { ...m, ox: A.x, oy: 0, odir: A.dir, asst: true }); if (m.n > 1) for (let i = 1; i < m.n; i++) later(i * (m.gap || 0.1), () => { if (battle && battle.duel === D && D.live && !D.paused && D.acts.includes(A)) fireOne(D, F, { ...m, ox: A.x, oy: 0, odir: A.dir, asst: true }); }); }
  else if (m.type === 'drop') { dropAt(D, F, O, { ...m, asst: true }); u.poser.set(POSE.castHigh, 0.08); }
  else if (m.type === 'heal') { heal(F.u, F.u.max * m.heal); F.u.burn = null; sfx.heal(); fx.ring(worldOf(F.u), 0xffe08a, 1.3, 0.5); }
  else { A.melee = true; sfx.slash(); }
  if (m.shield) { F.u.shield += Math.round(F.u.max * m.shield); floater(F.u, 'Shield', 'shield'); }
}
function assistHit(D, A, F, O) {
  const m = A.m, r = m.reach || 1.2;
  const a = A.dir > 0 ? A.x - 0.2 : A.x - r, b = A.dir > 0 ? A.x + r : A.x + 0.2;
  if (O.x + 0.38 < a || O.x - 0.38 > b) return;
  if (O.y > A.y + (m.type === 'rise' ? 2.6 : 1.9) || O.y + hurtTop(O) < A.y + 0.1) return;
  const res = resolve(D, F, O, { ...m, ox: A.x }, A.u);
  if (res !== 'miss') A.hit = true;
}
// a rival's assist standing in a hitbox [a, b] x [y0, y1] is struck
function hitAssists(D, side, a, b, y0, y1) {
  let n = 0;
  for (const A of D.acts.slice()) {
    if (A.side === side || A.phase === 'in' || A.struck) continue;
    if (A.x + 0.38 < a || A.x - 0.38 > b || A.y > y1 || A.y + 1.9 < y0) continue;
    assistStruck(D, A, side); n++;
  }
  return n;
}
function assistStruck(D, A, by) {
  if (A.struck || D.ending) return;
  A.struck = true;
  const i = D.acts.indexOf(A); if (i >= 0) D.acts.splice(i, 1);
  const u = A.u;
  assistCd(A.s, AST.cd + AST.punish);
  gain(by, 6);
  floater(u, 'Assist hit!', 'state st-reel', 0.3); sfx.hit(true); hitstop = Math.max(hitstop, 0.08); shake(0.12);
  fx.burst(chest(u), [0xffffff, 0xffd0a0], 14, 3.4);
  u.flash = 1; setFace(u, 'squeeze', 'open'); u.poser.set(POSE.hurt, 0.05, true);
  // knocked spinning off the stage
  const id = ++u.moveId, p = u.g.position.clone(), away = Math.sign(p.x - D.f[by].x) || -D.f[by].dir;
  const to = V3().set(p.x + away * 5, 0, DUEL_Z - 0.4);
  u.busy = true;
  tween(0.6, k => { if (u.moveId !== id) return; u.g.position.lerpVectors(p, to, k); u.g.position.y = p.y + 3.2 * 4 * k * (1 - k) * 0.7 + (k > 0.5 ? (k - 0.5) * 4 : 0); u.body.rotation.x = -k * 5; })
    .then(() => { if (u.moveId === id) { u.g.visible = false; u.busy = false; u.body.rotation.set(0, 0, 0); setFace(u, 'open', 'flat'); } });
}
// an assist's exit: a leap up and off the top of the screen, back the way they came
function assistLeave(u) {
  const id = ++u.moveId, p = u.g.position.clone(), back = u.side === 'B' ? 1 : -1;
  const to = V3().set(p.x + back * 2.6, 5, p.z);
  u.busy = true; u.run = false; u.state = null; u.poser.set(POSE.leap, 0.12);
  u.yawT = back > 0 ? Math.PI / 2 : -Math.PI / 2;
  return tween(0.36, k => { if (u.moveId !== id) return; u.g.position.lerpVectors(p, to, k); u.g.position.y = p.y + (to.y - p.y) * k * k + 1.2 * 4 * k * (1 - k); })
    .then(() => { if (u.moveId === id) { u.g.visible = false; u.busy = false; u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); setFace(u, 'open', 'flat'); } });
}

/* ------------------------------------------------------------------ AI -- */
// The AI plays a character from its move data. It holds directions as a person does (back to guard, down
// for lows, D with back for Faultless Defense) and asks for moves by name (they wait in the same queue a
// press does, and the same rules decide whether they come out). Each move's role comes from its ai tags,
// or is worked out from what it does. Its tactic sets how often it guards, evades, punishes and presses in.
function aiKit(C) {
  if (C.ai) return C.ai;
  const K = { poke: [], antiair: [], launcher: [], ender: [], reversal: [], zoning: [], mixup: [], approach: [], air: [], airEnd: [], super: [], otg: [], all: [], buff: [], command: [], recall: [], setup: [] };
  for (const m of C.list) {
    if (m.type === 'buff' && m.ai && m.ai.includes('buff')) { K.buff.push(m); continue; }
    if (m.need) { K[m.need === 'command' ? 'command' : 'recall'].push(m); continue; }
    // never picked: follow-ups (their parent picks them), shields, stances, and a ritual (the Vigil: 25 s sitting still)
    if (m.only || m.kind === 'shield' || ['buff', 'counter', 'trap', 'reflect', 'brake', 'vigil', 'assim', 'ward', 'recon'].includes(m.type)) continue;   // (Palimpsest's stances, Ward and mending: their own rules)
    // set-ups (Caprice's watch, a rest, his understudy, a mark, his shows): picked by their own rules (aiSetup), never as a punish
    if (m.ai && m.ai.includes('setup')) { K.setup.push(m); continue; }
    const oh = m.onHit || {}, tags = new Set(m.ai || []);
    if (!m.ai) {
      if (m.type === 'shot') tags.add('zoning');
      if (m.invW && m.invW.strike && m.invW.strike[0] <= 1) tags.add('reversal');
      if (m.invW && m.invW.air) tags.add('antiair');
      if (oh.launch && oh.launch[1] >= 7 && m.cancel.jc) tags.add('launcher');
      if (oh.kd || oh.wb || oh.gb || oh.crumple || (oh.launch && !m.cancel.jc)) tags.add('ender');
      if (m.kind === 'throw' || m.type === 'grab' || m.oh || m.low) tags.add('mixup');
      if (['normal', 'command'].includes(m.kind) && !m.oh && m.stF <= 12) tags.add('poke');
    }
    if (m.air) (tags.has('ender') ? K.airEnd : K.air).push(m);
    else { for (const t of tags) if (K[t]) K[t].push(m); K.all.push(m); }
    if (m.kind === 'super' && !m.air) K.super.push(m);
    if (isOtg(m) && !m.air) K.otg.push(m);
  }
  return (C.ai = K);
}
// would a follow-up out of a movement special reach: a dive by where it comes down, a landing move by how close he
// comes down, a shot from a distance, the rest as usual
function folReach(F, O, x) {
  const d = (O.x - F.x) * F.dir, r = x.reach || 1;
  if (x.type === 'shot') return Math.abs(d) > 1.8;
  if (x.onLand) return (F.vy || 0) < 0 && d > -0.3 && d < r + 0.5;
  if (x.diving && x.dive) { const land = x.dive[0] * Math.max(0, F.y) / Math.abs(x.dive[1]); return Math.abs(d - land) < r * 0.8; }
  return inReach(F, O, x);
}
// can it be done now, by the rules a press would meet
function aiFits(D, F, O, m, ctx) {
  const air = airborne(F), near = isNear(F, O);
  const c = m.cmds.find(c => !!c.air === air && (!c.prox || (c.prox === 'c') === near)) || m.cmds.find(c => !!c.air === air);
  if (m.status === 'curse' && O.curse > 1) return false;                     // Typecast: not on a rival still cursed
  if (m.cost && !m.ultimate && aiSave(F, battle.tension[F.side])) return false;   // building to the ultimate
  return !!c && canDo(D, F, O, m, c, ctx, null);
}
// A CPU with a grab ultimate (Bulwark's) builds to it in about two rounds in three: it spends no Tension on anything
// else (no EX, super or Roman Cancel), and at a full bar it closes in for the grab (aiNeutral). If 8 seconds
// pass at a full bar without it, the plan is dropped for the round. Spent freely, the whole bar at grab range hardly
// ever came together. (An ultimate with a health condition, Ordeal's, isn't planned for.)
function aiSave(F, ten) {
  const A = F.ai;
  if (A.ult === undefined) { A.ult = Object.values(F.C.moves).find(m => m.ultimate && m.type === 'grab' && !m.lowHp) || null; A.save = !!A.ult && srnd() < 0.65; A.full = 0; }
  if (!A.save) return null;
  if (ten >= 100) { if (!A.full) A.full = clock; if (clock - A.full > 8) { A.save = false; return null; } } else A.full = 0;
  return A.ult;
}
// would it reach them from here (extra: metres a kara cancel adds)
function inReach(F, O, m, extra = 0) {
  const dist = Math.abs(O.x - F.x) - extra, wide = ((O.hw || HW) - HW);
  if (m.airOnly && !airborne(O)) return false;
  if (m.quake) return !airborne(O) && O.mode !== 'down' && dist < (m.quake.speed || 14) * (m.quake.life || 1.2) + (m.reach || 1.2);
  if (m.type === 'shot') return dist > 1.2 && dist < (m.speed || 15) * (m.life || 1.6) + 0.5;
  if (m.type === 'drop') return true;
  if (m.type === 'impact') return dist > 0.3;                                // a strike that lands on them wherever they are (Caprice)
  if (['recharge', 'focus', 'decoy', 'mark'].includes(m.type) || m.toAim || m.aimInst) return true;   // a set-up: the caller decides when
  if (m.type === 'reflect') return false;                                     // only against a shot (think)
  if (m.type === 'buff' || m.need) return true;                              // an install; a creature command (the caller checks the creatures)
  if (m.type === 'summon') {
    // a creature: where it goes decides where it's worth sending (under them, a set distance out, or across)
    const d = F.C.beasts && F.C.beasts[m.beast]; if (!d) return false;
    if (d.path === 'burrow' || (d.path === 'pit' && d.place != null)) return !airborne(O) && Math.abs(dist - (d.place ?? 1.3)) < 0.9;
    if (d.path === 'pit') return !airborne(O) && dist > 1.4;
    if (d.path === 'hound') return dist > 1.6;
    if (m.air) return dist > 1.2 && dist < 6;
    return dist > 1.4;
  }
  if (m.kind === 'throw' || m.type === 'grab') {
    const r = (m.type === 'grab' ? m.reach || UNI.throwRange : m.range || UNI.throwRange) + wide + ((F.hw || HW) - HW);
    if (m.grabAir) return airborne(O) && dist <= r + 0.4 && O.y - F.y < (m.rise ? 4 : 2.2) && (!HURT.includes(O.mode) || (m.comboGrab && O.mode === 'tumble'));
    return dist <= r + 0.1 && !!m.airThrow === airborne(O) && !HURT.includes(O.mode) && O.mode !== 'down';
  }
  if (m.glide && m.type === 'move') return dist > 0.9 && dist < m.glide.dx + 0.8 && !airborne(O);   // a glide: when it carries him to them
  if (m.glide && m.type !== 'move') {                                        // a strike that travels (a Streak): along its line
    const dy = O.y - F.y, gy = m.glide.dy || 0;
    return dist > 0.3 && dist < Math.abs(m.glide.dx) + (m.reach || 1) && dy <= Math.max(0, gy) + (m.yHi ?? 1.85) + 0.1 && dy + hurtTop(O) >= Math.min(0, gy) + (m.yLo ?? 0.15) - 0.1;
  }
  if (m.leap) {
    // (a leap that dives from its apex, data dive [vx, vy]: up to the top, then straight down the dive's line)
    const g = F.mvk.grav || 24, ta = m.leap.vy / g, d = m.dive ? m.leap.vx * ta + m.dive[0] * (m.leap.vy * ta / 2) / Math.abs(m.dive[1]) : m.leap.vx * 2 * m.leap.vy / g;
    return d > 0 ? Math.abs(dist - d) < 0.9 && !airborne(O) : dist < 1.8;
  }
  if (dist > (m.reach || 1.15) + 0.3 + wide + (m.lunge || 0) * 0.85 + (m.rise ? 0.3 : 0)) return false;
  const dy = O.y - F.y;
  return dy <= (m.yHi ?? 1.85) + 0.1 && dy + hurtTop(O) >= (m.yLo ?? 0.15) - 0.1;
}
function aiPick(D, F, O, list, ctx, pred) {
  const ok = list.filter(m => inReach(F, O, m) && (!pred || pred(m)) && aiFits(D, F, O, m, ctx));
  return ok.length ? ok[Math.floor(srnd() * ok.length)] : null;
}
// ask for a move (only in the context it was chosen for); a new ask replaces an old one
function aiDo(F, id, ctx, kara) { F.pend = F.pend.filter(p => p.kind !== 'do'); addPend(F, { kind: 'do', id, t: clock, ctx, kara: !!kara }); }
function aiStep(D, F, O, dts) {
  const A = F.ai, fwd = Math.sign(O.x - F.x) || F.dir;
  A.t -= dts; A.walk -= dts; A.blockT -= dts; A.downT -= dts; A.fdT -= dts;
  // guarding holds away from them (whichever side that is now), low or high
  if (A.blockT > 0) { F.hold.x = A.bx != null ? -(Math.sign(A.bx - F.x) || fwd) : -fwd; F.hold.down = !!A.low; }
  else { if (A.walk <= 0) F.hold.x = 0; if (A.downT <= 0) F.hold.down = false; }
  if (A.fdT > 0 && A.blockT > 0) { if (!held(F, 'D')) F.hold.btn.D = clock; } else delete F.hold.btn.D;
  F.hold.up = false;
  // a timed meaty (aiNeutral): it goes when the clock says, whatever it was waiting on
  if (A.oki && clock >= A.oki.at && !D.paused) {
    const o = A.oki; A.oki = null;
    if (['idle', 'walk', 'crouch'].includes(F.mode) && ['getup', 'idle', 'walk', 'crouch'].includes(O.mode)) return aiDo(F, o.id, 'neutral');
  }
  if (A.oki && !['down', 'getup'].includes(O.mode) && clock > A.oki.at + 0.2) A.oki = null;
  if (A.t > 0 || D.paused) return;
  // mid-combo, or carrying out a movement special with follow-ups (a glide, a vault): it decides at once
  const fast = F.mode === 'atk' && F.mv && (F.mv.hit || F.mv.blk || (F.mv.type === 'move' && Array.isArray(F.mv.follow)));
  A.t = fast ? 0.025 + srnd() * 0.03 : F.lv.react[0] + srnd() * F.lv.react[1];
  think(D, F, O);
}
function aiWalk(F, dx, t) { F.hold.x = dx; F.ai.walk = t; F.ai.blockT = 0; }
function aiBlock(F, t, low, x = null) { F.ai.blockT = t; F.ai.low = !!low; F.ai.walk = 0; F.ai.bx = x; }   // x: guard away from there (a projectile), not from them
function aiFD(F, t) { F.ai.fdT = t; }
function aiJump(F, dx, sup) { F.hold.x = dx; F.ai.walk = 0.45; F.ai.blockT = 0; addPend(F, { kind: 'jump', t: clock, sup }); }
function aiDash(F, dx) { addPend(F, { kind: 'dash', t: clock, dx }); }
// the CPU's eye for projectiles: of everything of theirs that hits on its own (a shot, a creature, a ground
// shockwave, a drop, or a shockwave move still winding up), the one that reaches this fighter soonest: how soon
// (seconds), where from, and how it must be answered (guarded low or high, not guarded at all, jumped, left)
function aiThreat(D, F, O) {
  const hw = 0.45 + ((F.hw || HW) - HW), y0 = F.y, y1 = F.y + hurtTop(F);
  let best = null;
  const see = (key, t, x, m, o = {}) => {
    if (!(t >= 0) || t > 1.1) return;
    if (!best || t < best.t) best = { key, t, x, low: !!(m && m.low), high: !!(m && m.oh), unblock: !!(m && m.unblock), ...o };
  };
  const toward = (x, dir) => !!dir && Math.sign(F.x - x) === Math.sign(dir);
  const uidOf = (m, o) => m && m.uid ? 'u' + m.uid : o;            // a volley from one move is one decision
  for (const p of D.projs) {
    if (p.F !== O || p.life <= 0) continue;
    const gap = Math.max(0, Math.abs(F.x - p.x) - hw - (p.kind === 'barrier' ? 0.3 : 0));
    if (gap > 0 && !toward(p.x, p.vx)) continue;
    if (p.ground) { see(uidOf(p.m, p), gap / Math.max(1, Math.abs(p.vx)), p.x, p.m, { ground: true, low: true, jump: true }); continue; }
    if (p.y < y0 - 0.6 || p.y > y1 + 0.6) continue;
    see(uidOf(p.m, p), gap / Math.max(0.5, Math.abs(p.vx)), p.x, p.m);
  }
  for (const d of D.drops) if (d.F === O && Math.abs(d.x - F.x) <= (d.m.w || 1.1) * 0.5 + hw + 0.2) see(uidOf(d.m, d), d.t, d.x, d.m, { high: true, spot: true });
  // a projectile move still winding up (a shot, a shockwave, a creature that runs or flies at them): when what it
  // sends will get here, read from the move as a player reads the wind-up
  const om = O.mode === 'atk' && O.mv, ahead = Math.abs(F.x - O.x) - hw;
  if (om && om.phase === 'st' && toward(O.x, O.dir)) {
    const left = Math.max(0, om.st - om.t);
    if (om.quake) see(uidOf(om, om), left + Math.max(0, ahead - (om.reach || 1.2)) / (om.quake.speed || 14), O.x, { unblock: true }, { ground: true, low: true, jump: true });
    else if (om.type === 'shot' && !om.proj) see(uidOf(om, om), left + Math.max(0, ahead - 0.55) / Math.max(1, om.speed || 15), O.x, om);
    else if (om.type === 'summon' && om.beast && O.C.beasts && O.C.beasts[om.beast]) {
      const d = O.C.beasts[om.beast], at = d.at || [0.6, 1.2], top = O.y + at[1] + ((d.box && d.box.y1) || 0.3), bot = O.y + at[1] + ((d.box && d.box.y0) || -0.3);
      if (['line', 'crawl', 'charge', 'hound'].includes(d.path || 'line') && !(top < y0 - 0.2 || bot > y1 + 0.2))
        see(uidOf(om, om), left + fr(d.emerge || 6) + (d.path === 'charge' ? fr(d.wait || 0) : 0) + Math.max(0, ahead - at[0]) / (d.speed || 8), O.x, d.m || {}, d.path === 'line' ? {} : { jump: true });
    }
  }
  for (const e of D.ents) {
    if (e.F !== O || !beastLive(e) || e.st === 'recover') continue;
    const d = e.def, m = d.m || {};
    if (e.hitN >= (m.hits || 1)) continue;
    const left = n => Math.max(0, fr(n) - e.t), spd = d.speed || 8, [a, b, by0, by1] = beastBox(e);
    const gap = Math.max(0, Math.max(a - F.x, F.x - b) - hw), at = (x, w) => Math.abs(F.x - x) <= w + hw + 0.15;
    let t = null; const o = {};
    switch (e.path) {
      case 'line': case 'crawl': case 'charge': {
        if (by1 < y0 - 0.2 || by0 > y1 + 0.2 || (gap > 0 && !toward(e.x, e.dir))) break;     // over, under or the other way
        // a held one waits for its button: it's a threat once it's let go (or at its limit), like a player sees it
        const wait = e.path === 'charge' ? (e.held ? left(d.hold.max) : e.st === 'wait' ? left(d.wait || 0) : fr(d.wait || 0)) : 0;
        t = (e.st === 'emerge' ? left(d.emerge || 6) : 0) + wait + gap / spd;
        if (e.path !== 'line') o.jump = true;
        break;
      }
      case 'hound': t = (e.st === 'emerge' ? left(d.emerge || 8) : 0) + gap / Math.max(spd, Math.abs(e.vx) || 0); break;
      case 'dive': {
        const dist = Math.max(0, Math.hypot(F.x - e.x, F.y + 1 - e.y) - 0.7) / spd;
        t = e.st === 'attack' ? dist : e.st === 'aim' ? left(d.aim || 5) + dist
          : e.st === 'wait' ? (e.held ? left(d.hold.max) : left(d.hover ?? 12)) + fr(d.aim || 5) + dist
          : (e.st === 'emerge' ? left(d.emerge || 6) : 0) + fr(d.climb || 20) + fr(d.hover ?? 12) + fr(d.aim || 5) + dist;
        break;
      }
      case 'burrow': {
        if (!at(e.tx ?? e.x, (d.box && d.box.w) || 0.4)) break;
        const go = Math.abs((e.tx ?? e.x) - e.x) / spd;
        t = e.st === 'attack' ? 0 : e.st === 'wait' ? left(d.delay || 60) : (e.st === 'emerge' ? left(d.emerge || 8) : 0) + go + fr(d.delay || 60);
        o.spot = true; break;
      }
      case 'pit':
        if (!at(e.x, (d.box && d.box.w) || 0.8)) break;
        t = e.st === 'attack' ? 0 : left(d.delay || 40); o.spot = true; break;
      default:
        if (e.act && (gap === 0 || toward(e.x, e.vx))) t = gap / Math.max(1, Math.abs(e.vx) || spd);
    }
    if (t != null) see(e.mv && e.mv.uid ? 'u' + e.mv.uid : 'e' + e.uid, t, e.x, m, o);
  }
  return best;
}
// a projectile on its way (aiThreat): one decision for each, more often the right one at higher difficulties,
// kept until it has passed, so the CPU doesn't walk, dash or attack into it. The answer: guard it at the right
// height, jump what runs along the floor (always, if it can't be guarded), step out from over what comes up or
// down on a spot. Returns true when it acted
function aiAnswer(D, F, O, th, fwd, air, ten) {
  const A = F.ai, P = F.P;
  if (!th || th.t > 1.1) return false;
  A.seen = A.seen || new Map();
  let ok = A.seen.get(th.key);
  if (ok === undefined) { if (A.seen.size > 24) A.seen.clear(); ok = srnd() < P.proj; A.seen.set(th.key, ok); }
  if (!ok) return false;
  if (th.t > 0.7) { if (air) return false; aiBlock(F, 0.1, th.low, th.x); return true; }   // on its way: don't dash or attack into it
  if (air) { if (!th.unblock) aiBlock(F, th.t + 0.25, false, th.x); return !th.unblock; }
  // a glide that ghosts through shots (data glide with inv.proj): through it, towards whoever sent it, timed so the
  // shot arrives while he is a shadow
  if (!th.spot && srnd() < P.evade * 1.5) {
    const g = F.C.list.find(m => m.glide && m.type === 'move' && m.invW && m.invW.proj && th.t > m.invW.proj[0] / 60 + 0.02 && th.t < m.invW.proj[1] / 60 - 0.04 && aiFits(D, F, O, m, 'neutral'));
    if (g) { aiDo(F, g.id, 'neutral'); return true; }
  }
  if (th.unblock) {
    if (th.jump || !th.spot) { if (th.t < 0.55) aiJump(F, 0); else aiBlock(F, 0.1, false, th.x); return true; }
    if (F.mvk.dash !== 'none') { aiDash(F, -(Math.sign(th.x - F.x) || fwd)); return true; }
    aiWalk(F, -(Math.sign(th.x - F.x) || fwd), th.t + 0.2); return true;
  }
  if (th.spot && th.t > 0.2 && F.mvk.dash !== 'none' && srnd() < P.evade * 1.5) { aiDash(F, -(Math.sign(th.x - F.x) || fwd)); return true; }
  if (th.jump && th.t > 0.12 && th.t < 0.5 && srnd() < P.evade) { aiJump(F, 0); return true; }
  aiBlock(F, Math.min(1.2, th.t + 0.3), th.low, th.x);
  if (ten > 50 && srnd() < 0.15) aiFD(F, th.t + 0.3);
  return true;
}
function think(D, F, O) {
  const P = F.P, dist = Math.abs(O.x - F.x), fwd = Math.sign(O.x - F.x) || F.dir, K = aiKit(F.C), air = airborne(F);
  const om = O.mode === 'atk' && O.mv ? O.mv : null, ten = battle.tension[F.side], C = F.C.moves;
  if (F.aim && F.ai.eHeld && (HURT.includes(F.mode) || F.mode === 'thrown')) { aiBtn(F, 'E', true); F.ai.eHeld = 0; }   // hit: let go of E
  if (F.mode === 'thrown') { if (F.techT > 0 && srnd() < P.tech * 0.8) addPend(F, { kind: 'do', id: '#tech', t: clock }); return; }
  if (HURT.includes(F.mode)) {
    const oc = D.combo[O.side];
    if (battle.burst[F.side] >= 100 && oc && oc.n >= 4 && srnd() < 0.22) return aiDo(F, '#burst');
    if (F.mode === 'tumble' && F.untech <= 0 && srnd() < P.tech * 0.6) return addPend(F, { kind: 'tech', t: clock });
    if (F.mode === 'down' && F.kd === 'soft' && F.mt < 0.16 && srnd() < P.tech) { aiWalk(F, srnd() < 0.5 ? -fwd : 0, 0.3); return addPend(F, { kind: 'tech', t: clock }); }
    return;
  }
  // a chase: the assist answers the state they're in
  if (chaseReady(D, F.side) && srnd() < 0.42) return addPend(F, { kind: 'assist', t: clock });
  if (F.mode === 'atk') return aiCombo(D, F, O, dist, fwd, K);
  if (F.mode === 'guard' && F.bs > 0) {
    // blockstun: keep guarding; Faultless Defense to push them out, a Shield or a Yellow Roman Cancel to escape
    const th = aiThreat(D, F, O);
    if (th && th.t < 0.5 && !th.unblock) aiBlock(F, 0.25, th.low, th.x); else aiBlock(F, 0.2, om ? !!om.low : F.ai.low, F.ai.bx);
    if (ten >= 40 && srnd() < 0.3) aiFD(F, 0.35);
    if (ten >= TENSION.rc && srnd() < 0.025 * F.lv.def && !aiSave(F, ten)) return aiDo(F, '#rc');
    if (C.shield && ten >= TENSION.shieldBs && srnd() < 0.04 * F.lv.def) return aiDo(F, 'shield', 'guard');
    return;
  }
  if (!['idle', 'walk', 'crouch', 'guard', 'air', 'dash'].includes(F.mode)) { if (F.aim && F.ai.eHeld) aiAim(D, F, O, dist, null, air, ten); return; }
  // a targeting fighter: the Spotlight first (it can't guard while it's up)
  if (F.aim && aiAim(D, F, O, dist, aiThreat(D, F, O), air, ten)) return;
  // a Shield that caught something: the counter
  if (F.shOk > 0 && C.shieldCounter && srnd() < P.punish) return aiDo(F, 'shieldCounter');
  // something coming: guard it, Shield it, beat it with an invincible move, or get away
  const incoming = om && om.phase !== 'rc' && om.kind !== 'shield' && dist < (om.reach || 1.2) + (om.lunge || 0) + 0.9;
  const refl = !air && F.C.list.find(x => x.type === 'reflect' && !x.only && aiFits(D, F, O, x, 'neutral'));
  if (refl) {
    const sh = D.projs.find(p => p.F === O && !p.ground && p.kind !== 'barrier' && p.m.kind !== 'super' && Math.sign(F.x - p.x) === Math.sign(p.vx) && Math.abs(p.vx) > 0.5);
    if (sh) {
      const tArr = (Math.abs(sh.x - F.x) - 0.7) / Math.abs(sh.vx);
      if (tArr > refl.st && tArr < refl.st + refl.ac * 0.9 && srnd() < 0.75 * F.lv.def) return aiDo(F, refl.id, 'neutral');
    }
  }
  // an absorb stance (Quench Guard): into a strike still winding up, or a shot on its way, timed so the stance is up when
  // it lands (then aiCombo's follow-up: Retaliation)
  const abs = !air && F.C.list.find(x => x.type === 'absorb' && !x.only && x.kind !== 'ex' && aiFits(D, F, O, x, 'neutral'));
  if (abs && srnd() < 0.45 * F.lv.def) {
    const th = aiThreat(D, F, O), near = om && om.phase === 'st' && dist < (om.reach || 1.2) + (om.lunge || 0) + 0.6 && absorbable(null, om, O, F);
    const tHit = near ? om.st - om.t : th && !th.unblock && !th.spot && !th.ground ? th.t : null;
    if (tHit != null && tHit > abs.st - 0.01 && tHit < abs.st + abs.ac * 0.8) return aiDo(F, abs.id, 'neutral');
  }
  // Palimpsest: a shot on its way, taken in (Projectile Assimilation) or met with the Meniscus Ward from afar; a strike
  // winding up close, taken in (Physical Assimilation), each timed so the stance is up when it lands
  if (!air && F.u.d.analysis && srnd() < 0.4 * F.lv.def) {
    const th = aiThreat(D, F, O), pa = C.assimA, pb = C.assimB;
    if (th && !th.unblock && !th.spot && !th.ground && th.t != null) {
      if (pa && th.t > pa.st - 0.01 && th.t < pa.st + pa.ac * 0.8 && aiFits(D, F, O, pa, 'neutral')) return aiDo(F, 'assimA', 'neutral');
      if (C.ward && !F.ward && dist > 2.6 && th.t > C.ward.st + 0.05 && srnd() < 0.3 && aiFits(D, F, O, C.ward, 'neutral')) return aiDo(F, 'ward', 'neutral');
    }
    if (pb && om && om.phase === 'st' && om.kind !== 'throw' && om.type !== 'grab' && om.kind !== 'super' && dist < (om.reach || 1.2) + (om.lunge || 0) + 0.6) {
      const t = om.st - om.t;
      if (t > pb.st - 0.01 && t < pb.st + pb.ac * 0.8 && aiFits(D, F, O, pb, 'neutral')) return aiDo(F, 'assimB', 'neutral');
    }
  }
  // a projectile on its way: guard it, jump it or get out of its way
  if (aiAnswer(D, F, O, aiThreat(D, F, O), fwd, air, ten)) return;
  if (incoming && !air) {
    const r = srnd();
    if (r < P.guard) { aiBlock(F, 0.4, incoming && om.low); if (ten > 50 && srnd() < 0.2) aiFD(F, 0.4); return; }
    if (r < P.guard + P.evade) {
      const rev = incoming && om.phase === 'st' && aiPick(D, F, O, K.reversal, 'neutral');
      if (rev && srnd() < 0.5) return aiDo(F, rev.id, 'neutral');
      if (C.shield && incoming && om.phase === 'st' && srnd() < 0.4) return aiDo(F, 'shield', 'neutral');
      return srnd() < 0.5 ? aiJump(F, -fwd) : aiDash(F, -fwd);
    }
  }
  // jumped at: an anti-air
  if (airborne(O) && O.mode !== 'tumble' && O.y > 0.6 && dist < 2.4 && !air && srnd() < P.punish * 0.7) {
    const aa = aiPick(D, F, O, K.antiair.concat(K.reversal), 'neutral');
    if (aa) return aiDo(F, aa.id, 'neutral');
    if (srnd() < 0.5) return aiBlock(F, 0.35, false);
  }
  // a whiffed or blocked move still recovering: punish it
  if (om && om.phase === 'rc' && !om.hit && !air && srnd() < P.punish) {
    const left = om.st + om.ac + om.rc - om.t;
    const fast = m => m.st <= left + 0.02;
    const m = (ten >= TENSION.super && srnd() < 0.3 && aiPick(D, F, O, K.super, 'neutral', fast)) || aiPick(D, F, O, K.launcher.concat(K.ender), 'neutral', fast) || aiPick(D, F, O, K.all, 'neutral', fast);
    if (m) return aiDo(F, m.id, 'neutral');
    if (dist > 1.6 && F.mvk.dash !== 'none') return aiDash(F, fwd);
  }
  // still reeling mid-combo (after a Roman Cancel, a chase or a wall bounce): keep it going
  if (D.combo[F.side] && (O.mode === 'stun' || O.mode === 'tumble') && !air && dist < 2.2 && srnd() < 0.85) {
    const m = aiPick(D, F, O, K.launcher.concat(K.ender, K.all), 'neutral', x => (NORMALS.includes(x.kind) || x.special) && (x.type !== 'grab' || x.comboGrab));
    if (m) return aiDo(F, m.id, 'neutral');
  }
  // they're on the floor: something that hits them there
  if (O.mode === 'down' && D.combo[F.side] && srnd() < 0.5) { const m = aiPick(D, F, O, K.otg, 'neutral'); if (m) return aiDo(F, m.id, 'neutral'); }
  return aiNeutral(D, F, O, dist, fwd, K);
}
// the combo: after contact, the next normal up the chain, a jump cancel after a launcher, a special or an
// Overdrive to end it. Blocked, it stops where it is safe (or spends a Roman Cancel to make it safe)
function aiCombo(D, F, O, dist, fwd, K) {
  const m = F.mv; if (!m || !m.v2 || m.sysMove) return;
  // a charging rush with a brake: stop short in front of them (and grab them from there)
  if (m.phase === 'st' && Array.isArray(m.follow) && !m.hit && !m.blk) {
    const b = m.follow.map(id => F.C.moves[id]).find(x => x && x.type === 'brake');
    if (b && dist < 2.2 && dist > 0.9 && srnd() < 0.4 && aiFits(D, F, O, b, 'cancel')) return aiDo(F, b.id, 'cancel');
  }
  // a movement special with follow-ups (a glide, a vault): one of them, once it would reach from where he is
  if (m.type === 'move' && Array.isArray(m.follow) && !m.hit && !m.blk) {
    if (m.aiGo == null) m.aiGo = srnd() < 0.7;                                     // decided once: most end in one
    const opts = m.aiGo ? m.follow.map(id => F.C.moves[id]).filter(x => x && folReach(F, O, x) && aiFits(D, F, O, x, 'cancel')) : [];
    if (opts.length) return aiDo(F, opts[Math.floor(srnd() * opts.length)].id, 'cancel');
    return;
  }
  // an absorb stance that took something: its follow-up (Retaliation) when it would reach, decided once
  if (m.type === 'absorb' && m.absorbed && Array.isArray(m.follow)) {
    if (m.aiGo == null) m.aiGo = srnd() < 0.5 + 0.4 * Math.min(1, F.lv.def || 1);
    const f = m.aiGo && m.follow.map(id => F.C.moves[id]).find(x => x && inReach(F, O, x) && aiFits(D, F, O, x, 'cancel'));
    if (f) return aiDo(F, f.id, 'cancel');
    return;
  }
  if (!(m.hit || m.blk) || m.phase === 'st') return;
  const c = D.combo[F.side], n = c ? c.n : 0, ten = battle.tension[F.side], air = airborne(F);
  if (m.hit && srnd() < F.lv.drop * 0.3) return;                                  // a dropped combo
  if (m.homing && m.hit && F.homing > 0) return aiJump(F, fwd);                 // a Dust hit: the homing jump
  if (m.blk && !m.hit) {
    const fd = frameData(m);
    if (fd.onBlock != null && fd.onBlock < -9 && ten >= TENSION.rc + 20 && srnd() < 0.12 && !aiSave(F, ten)) return aiDo(F, '#rc');
    if (srnd() < 0.55) return;
    const nx = aiPick(D, F, O, air ? K.air : K.all, 'cancel', x => NORMALS.includes(x.kind) && (STRENGTH[x.btn] || 1) > (STRENGTH[m.btn] || 1));
    if (nx) aiDo(F, nx.id, 'cancel');
    return;
  }
  if (m.cancel.jc && m.hit && m.onHit && m.onHit.launch && (air ? F.jumps > 0 : true) && srnd() < 0.85) return aiJump(F, fwd);
  const strikes = x => x.type !== 'grab' || x.comboGrab;
  if (!air && ten >= TENSION.super && n >= 4 && srnd() < 0.45) { const s = aiPick(D, F, O, K.super, 'cancel', strikes); if (s) return aiDo(F, s.id, 'cancel'); }
  // the dual-form fighter: a transform cancel (once a combo) off a move that allows it, into the other body's combo
  if (F.u.d.altForm && m.tc && m.hit && !air && F.C.moves.xform && srnd() < 0.3 && aiFits(D, F, O, F.C.moves.xform, 'cancel')) return aiDo(F, 'xform', 'cancel');
  // a follow-up of this move (a rekka)
  if (m.follow && Array.isArray(m.follow)) { const f = m.follow.map(id => F.C.moves[id]).find(x => x && aiFits(D, F, O, x, 'cancel')); if (f && srnd() < 0.85) return aiDo(F, f.id, 'cancel'); }
  const up = x => NORMALS.includes(x.kind) && x.kind !== 'dust' && (STRENGTH[x.btn] || 1) >= (STRENGTH[m.btn] || 1);
  const chain = aiPick(D, F, O, air ? K.air : K.all, 'cancel', up);
  if (chain && (n < 6 || srnd() < 0.4)) return aiDo(F, chain.id, 'cancel');
  const S = D.slots[F.side].map(s => s.u);
  const chasey = x => x.onHit && x.onHit.state && S.some(u => chaseOf(D, F.side, u, x.onHit.state));
  const sp = air ? aiPick(D, F, O, K.airEnd, 'cancel') : aiPick(D, F, O, K.ender.concat(K.launcher), 'cancel', x => x.special && strikes(x) && (srnd() < 0.5 || chasey(x))) || aiPick(D, F, O, K.all, 'cancel', x => x.special && strikes(x));
  if (sp) return aiDo(F, sp.id, 'cancel');
  if (air && m.cancel.jc && F.jumps > 0 && srnd() < 0.6) return aiJump(F, fwd);
  // nothing left to cancel into: a Red Roman Cancel keeps the combo going (think() picks it up from there)
  if (!air && m.hit && n >= 3 && (m.phase === 'rc' || m.special) && ten >= TENSION.rc + 10 && !aiSave(F, ten) && !(m.onHit && (m.onHit.kd || m.onHit.launch)) && srnd() < 0.07 * (F.lv.def || 1)) return aiDo(F, '#rc');
}
// footsies: keep the tactic's distance, poke, zone, mix up, throw, jump in
function aiNeutral(D, F, O, dist, fwd, K) {
  const P = F.P, T = F.tac, air = airborne(F), C = F.C.moves, r = srnd();
  if (air) {
    // in the air: an air normal at them (a juggle, or a jump-in), an air dash in
    if (dist < 1.8 && (O.mode === 'tumble' || F.vy < 2)) {
      const m = aiPick(D, F, O, K.air, 'neutral', x => !F.astr.get(x.id)) || aiPick(D, F, O, K.airEnd, 'neutral');
      if (m) return aiDo(F, m.id, 'neutral');
    }
    if (C.airThrow && airborne(O) && dist < 1 && srnd() < 0.3) return aiDo(F, 'airThrow', 'neutral');
    if (F.adash > 0 && dist > 2.6 && F.vy < 3 && srnd() < 0.08) return aiDash(F, fwd);
    return;
  }
  const want = T === 'keep' ? 4.2 : T === 'counter' ? 2.4 : 1.4;
  if (K.command.length && D.ents.length && D.ents.some(e => e.F === F && e.def.cmd && !e.committed && !e.go && Math.abs(e.x - O.x) < 1.1 && !airborne(O)) && srnd() < 0.7) {
    const c = aiPick(D, F, O, K.command, 'neutral'); if (c) return aiDo(F, c.id, 'neutral');
  }
  if (K.setup.length && aiSetup(D, F, O, dist, K)) return;
  if (K.buff.length && dist > 3 && srnd() < (F.u.d.resource && F.res <= 2 ? 0.35 : 0.06)) { const b = aiPick(D, F, O, K.buff, 'neutral'); if (b) return aiDo(F, b.id, 'neutral'); }
  if (dist > 3 && K.zoning.length && (T === 'keep' ? r < 0.6 : r < 0.18)) { const z = aiPick(D, F, O, K.zoning, 'neutral'); if (z) return aiDo(F, z.id, 'neutral'); }
  const grappler = (F.u.d.ai || {}).style === 'grapple';
  // building to a grab ultimate (aiSave), with the bar full: take it when they're in reach, else close in
  const ten = battle.tension[F.side], ug = aiSave(F, ten);
  if (ug && ten >= 100 && (O.mode === 'getup' || (O.mode === 'down' && O.kd === 'hard')) && dist < (ug.reach || 1.15) + 0.8) {
    // they're down: a meaty one, timed so the grab comes out the moment they're up and can be touched again
    if (!F.ai.oki) F.ai.oki = { at: clock + (O.mode === 'down' ? O.dur - O.mt + 0.32 : Math.max(0, O.inv)) - ug.st + fr(1), id: ug.id };
    return aiWalk(F, dist > (ug.reach || 1.15) - 0.15 ? fwd : 0, 0.1);
  }
  if (ug && ten >= 100 && !HURT.includes(O.mode) && O.mode !== 'getup' && O.mode !== 'down' && !airborne(O)) {
    if (inReach(F, O, ug) && aiFits(D, F, O, ug, 'neutral') && srnd() < 0.8) return aiDo(F, ug.id, 'neutral');
    if (!inReach(F, O, ug) && srnd() < 0.6) return dist > 2.2 && F.mvk.dash !== 'none' ? aiDash(F, fwd) : aiWalk(F, fwd, 0.25);
  }
  if (r < (grappler ? 0.3 : 0.14) * P.aggr && !HURT.includes(O.mode) && O.mode !== 'getup') {
    // a full bar and a grounded rival in reach: sometimes the ultimate grab (aiPick checks reach, meter and legality)
    const ult = srnd() < 0.35 * P.aggr && aiPick(D, F, O, K.mixup, 'neutral', x => x.ultimate && x.type === 'grab');
    if (ult) return aiDo(F, ult.id, 'neutral');
    const t = aiPick(D, F, O, K.mixup, 'neutral', x => (x.kind === 'throw' || x.type === 'grab') && !x.ultimate);
    if (t) return aiDo(F, t.id, 'neutral');
    // just out of reach: a kara cancel carries the grab in
    const KM = F.C.kara;
    if (KM && srnd() < 0.5) {
      const kt = KM.karaInto.map(id => C[id]).find(x => x && x.type === 'grab' && !inReach(F, O, x) && inReach(F, O, x, (KM.karaPush || 4) * x.st) && aiFits(D, F, O, x, 'neutral'));
      if (kt) return aiDo(F, kt.id, 'neutral', true);
    }
  }
  if (dist < (F.kit.reach || 1.15) + 0.6) {
    if (r < P.aggr * 0.55) { const m = aiPick(D, F, O, K.poke.concat(K.launcher), 'neutral'); if (m) return aiDo(F, m.id, 'neutral'); }
    if (r < P.aggr * 0.75) { const m = aiPick(D, F, O, K.mixup.concat(K.ender), 'neutral', x => x.kind !== 'super'); if (m) return aiDo(F, m.id, 'neutral'); }
    if (T === 'counter' && r < 0.85) return aiBlock(F, 0.3, srnd() < 0.4);
    if (F.mvk.backdash !== 'none' && srnd() < 0.25) return aiDash(F, -fwd);
    return aiWalk(F, -fwd, 0.2);
  }
  if (dist > want + 0.6) {
    if (r < 0.12 * P.aggr && dist < 4.5) return aiJump(F, fwd, srnd() < 0.2);
    if (dist > 2.6 && F.mvk.dash !== 'none' && r < 0.5) return aiDash(F, fwd);
    if (r < 0.2) { const m = aiPick(D, F, O, K.approach, 'neutral'); if (m) return aiDo(F, m.id, 'neutral'); }
    return aiWalk(F, fwd, 0.3);
  }
  if (dist < want - 0.8) { if (T === 'keep' && F.mvk.backdash !== 'none' && r < 0.5) return aiDash(F, -fwd); return aiWalk(F, -fwd, 0.25); }
  if (T === 'counter' && r < 0.5) return aiBlock(F, 0.35, srnd() < 0.35);
  return aiWalk(F, srnd() < 0.6 ? fwd : -fwd, 0.2);
}
// Caprice's Spotlight, as a player plays it: E held brings it up, let go when it has settled (a better CPU waits for
// a steadier one), one cue a press; 2E puts it down when they come close or something is coming (it can't guard),
// or when the cues or the Composure run out; a cue that lands is followed by another, or by Thunderous Applause
function aiAim(D, F, O, dist, th, air, ten) {
  const A = F.aim, AI = F.ai, P = F.P, on = ['enter', 'std', 'prec'].includes(A.st);
  const press = down => { F.hold.x = 0; AI.walk = 0; F.hold.down = down; AI.downT = down ? 0.12 : 0; pushDir(F.ih, clock, 0, down ? -1 : 0); aiBtn(F, 'E'); if (down) aiBtn(F, 'E', true); };
  if (AI.eHeld) {
    if (A.st === 'off' || A.st === 'exit') { aiBtn(F, 'E', true); AI.eHeld = 0; return false; }
    const steady = 0.08 + 0.3 * (1 - P.punish), stun = HURT.includes(O.mode) && O.mode !== 'down';
    if (A.i <= steady || stun || clock - AI.eHeld > 1.3 || (th && th.t < 0.5)) { aiBtn(F, 'E', true); AI.eHeld = 0; }
    return true;
  }
  if (F.mode !== 'idle' && F.mode !== 'walk' && F.mode !== 'crouch' && F.mode !== 'air') return false;
  // a cue landed and they're reeling: the house rises
  const C = F.C.moves, stun = (O.mode === 'stun' || O.mode === 'tumble') && D.combo[F.side];
  if (stun && C.applause && ten >= C.applause.cost && srnd() < 0.45 && aiFits(D, F, O, C.applause, 'neutral')) return aiDo(F, 'applause', 'neutral'), true;
  if (on && ((th && th.t < 0.6) || dist < 1.5 || (O.mode === 'atk' && O.mv && O.mv.phase === 'st' && dist < 2.6) || F.res <= 0 || A.comp < 10)) { if (!air) { press(true); return true; } }
  const far = dist > 2.2 || stun;
  if (F.res > 0 && A.depT <= 0 && A.comp >= (on ? 8 : 30) && A.rc <= 0 && far && !(th && th.t < 0.8) && srnd() < (on || stun ? 0.8 : 0.45)) { press(false); AI.eHeld = clock; return true; }
  return false;
}
// his set-ups, from a distance: the watch when the cues run low (all six at once with Tension to spare), a rest when
// Composure runs low, now and then a show, his understudy, a mark in their path
function aiSetup(D, F, O, dist, K) {
  const A = F.aim, C = F.C.moves, ten = battle.tension[F.side], r = srnd();
  const go = id => C[id] && aiFits(D, F, O, C[id], 'neutral') ? (aiDo(F, id, 'neutral'), true) : false;
  // the cyber-ninja: the ultimate's install from a safe distance, the other install now and then, a sit (or Overclock)
  // to bring the Dash Charge back when it's spent and there's room
  if (F.u.d.streak) {
    if ((dist < 2.6 && O.mode !== 'down') || airborne(F) || F.inst > 0) return false;           // room, or a rival on the floor
    if (ten >= 100 && r < (O.mode === 'down' ? 0.4 : 0.05)) return go('wings');                // most often on a knockdown
    if (ten >= 50 && r < 0.025) return go('transcend');
    if (F.res < 1 && (dist > 3.4 ? r < 0.05 : O.mode === 'down' && r < 0.3)) return go('meditate');   // far away, or while they're down
    if (F.res < 1 && ten >= 25 && r < 0.02) return go('overclock');
    return false;
  }
  // the cyber bruiser: Heaven's Anvil while they're down or far off (he aims it himself), Unbreakable Will when there's
  // room (most often on a knockdown), Overclock when his abilities are cooling down or his stocks are low
  if (F.u.d.oh) {
    if (airborne(F) || F.inst > 0) return false;
    if (ten >= 100 && (O.mode === 'down' || dist > 3.5) && r < (O.mode === 'down' ? 0.3 : 0.03)) return go('anvil');
    if (dist < 2.6 && O.mode !== 'down') return false;
    if (ten >= 100 && r < (O.mode === 'down' ? 0.3 : 0.03)) return go('will');
    const cooling = ['rp', 'slam', 'up'].filter(k => (F.cd[k] || 0) > 0.5).length;
    if (ten >= 25 && (cooling >= 2 || F.res <= 1) && r < 0.05) return go('overclock');
    return false;
  }
  // the living archive: Spring Tide at 100 Essence (most on a knockdown or close in); in it, the Abyssal Well at range and
  // Reality Revision close; the copy once Analysis is full (when it would reach); the familiar when nothing liquid is out,
  // and its attack once it waits; Reconstruction with health to mend and room; the Primordial close in, Humanoid far off
  if (F.u.d.analysis) {
    if (airborne(F)) return false;
    const down = O.mode === 'down', tide = !!(F.form && F.inst > 0 && F.form.kind === 'tide'), mx = F.u.d.analysis.max || 3;
    if (!tide && F.res >= 100 - 1e-9 && (down || dist < 2.8) && r < (down ? 0.4 : 0.05)) return go('tide');
    if (tide && dist > 2.6 && r < 0.05) return go('well');
    if (tide && dist < 3 && !down && r < 0.04) return go('revision');
    if ((F.ana || 0) >= mx) { const id = repId(F, O, ten >= 25 && srnd() < 0.3); if (C[id] && inReach(F, O, C[id]) && r < 0.3 && go(id)) return true; }
    const fam = famOf(D, F), liq = D.ents.some(e => e.F === F && beastLive(e) && e.def.budget);
    if (fam && fam.st === 'wait' && dist < 4 && r < 0.12) return go('famAtk');
    if (!liq && !F.alt && dist > 2 && r < (down ? 0.3 : 0.04)) return go('fam');
    if ((F.u.rec || 0) > 40 && (dist > 3.2 || down) && r < 0.08) return go('recon');
    if (!F.alt && dist < 2.2 && !down && r < 0.025) return go('xform');
    if (F.alt && dist > 3.6 && r < 0.05) return go('xform');
    return false;
  }
  // the dual-form fighter: into the Colossus once the gauge allows and they're near (most on a knockdown, more often with
  // the armour back), back to the Cantor when it runs low and they're far; Perpetual Dominion to keep the giant going (or
  // to fill the gauge); the Sanctum Wall against a shot on its way, the Mandala at mid range; Requiem close in with a full
  // bar, and in it End of All Suffering once they're in reach and it's running out (or now and then sooner)
  if (F.u.d.altForm && F.u.d.altForm.gauge) {
    if (airborne(F)) return false;
    const G = F.u.d.altForm.gauge, min = G.min ?? 40, shots = D.projs.some(p => p.F === O && p.life > 0 && !p.ground && Math.sign(F.x - p.x) === Math.sign(p.vx));
    if (F.form && F.inst > 0 && F.form.kind === 'req') return dist < 2.1 && r < (F.inst < 1.2 ? 0.6 : 0.08) && go('endAll');
    if (ten >= 100 && dist < 1.9 && O.mode !== 'down' && r < 0.04) return go('requiem');
    if (!F.alt) {
      if (F.cg >= min && F.cgLock <= 0 && (dist < 2.6 || O.mode === 'down') && r < (O.mode === 'down' ? 0.5 : F.armorOk ? 0.2 : 0.07)) return go('xform');
      if (shots && dist > 2.4 && r < 0.45) return go(dist > 3.4 ? 'barB' : 'barA');
      if (dist > 2.2 && r < 0.05) return go(dist > 3.8 ? 'mandC' : dist > 2.9 ? 'mandB' : 'mandA');
      if (ten >= 50 && F.cg < min && r < 0.012) return go('dom');
      return false;
    }
    if (F.cg < 25 && dist > 3 && r < 0.25) return go('xform');
    if (ten >= 50 && F.cg < 35 && dist < 3 && r < 0.04) return go('dom');
    if (dist > 2.2 && dist < 4 && r < 0.04) return go(dist > 3.2 ? 'cMandC' : 'cMandB');
    return false;
  }
  // the trap zoner: Sugar Rush at a full gauge (most on a knockdown or close in), Sugar High with the bar, Everybody Get
  // Down from a distance; a Remix now and then (Heavy far away, Rapid close in); a toad when there's room (where they
  // stand, or where they'll get up), the Overdrive formation with no stocks left
  if (F.u.d.excite) {
    if (airborne(F)) return false;
    const X = F.xcC, on = rushOn(F);
    if (X && !on && F.xc >= X.max - 1e-6 && (O.mode === 'down' || dist < 2.8) && r < 0.5) return go('rush');
    if (ten >= 50 && !on && (O.mode === 'down' || dist > 3) && r < 0.03) return go('high');
    if (ten >= 50 && dist > 3.2 && r < 0.02) return go('party');
    const want = dist > 4 ? 'heavy' : dist < 2.2 ? 'rapid' : null;
    if (want && F.emode !== want && r < 0.12) return go('remix');
    if (dist < 1.6 && O.mode !== 'down') return false;
    if (F.res >= 1 && r < (O.mode === 'down' ? 0.45 : 0.1)) {
      const to = Math.max(0.6, dist - (O.mode === 'down' ? 0 : 0.4)), ids = ['toadA', 'toadB', 'toadC'];
      const id = ids.reduce((b, k) => (Math.abs(C[k].place - to) < Math.abs(C[b].place - to) ? k : b), 'toadA');
      return go(id);
    }
    if (ten >= 25 && F.res === 0 && dist > 2.4 && r < 0.03) return go('toadEX');
    return false;
  }
  // the night gardener: Eternal Twilight with the bar (on a knockdown or far off), the Garden of Eternal Rest from afar;
  // a moth near them: Pulse it (Bloom on a Blighted rival); a lantern to leave a moth when there's none (most while
  // they're down), an owl at range once there is one, Moth Passage to a moth by them; a garden where they'll stand (most
  // on a knockdown), a sigil now and then
  if (F.blC) {
    if (airborne(F)) return false;
    const L = anchorsOf(D, F).filter(e => !e.busy), near = L.find(e => Math.abs(e.x - O.x) < 1.3), bl = !!(O.blight && O.blight.F === F), down = O.mode === 'down';
    if (ten >= 50 && !twiOn(F) && (down || dist > 3.2) && r < 0.03) return go('twilight');
    if (ten >= 50 && dist > 3.4 && r < 0.012) return go('rest');
    if (near && !down && r < (bl ? 0.08 : 0.04)) return go(bl || srnd() < 0.3 ? 'bloom' : 'pulse');
    if (dist < 1.8 && !down) return false;
    if (!L.length && r < (down ? 0.4 : 0.14)) return go(dist > 4 ? 'lnA' : srnd() < 0.5 ? 'lnB' : 'lnA');
    if (L.length && dist > 2.4 && r < 0.07) return go('owlA');
    if (near && dist > 2.6 && r < 0.06) return go('pass');
    // (a draw of their own: the gardens and the sigils would otherwise only come up when nothing above did)
    const r2 = srnd();
    if (r2 < (down ? 0.3 : 0.05)) {
      const to = Math.max(0.6, dist - (down ? 0 : 0.4)), ids = ['gdA', 'gdB', 'gdC'].filter(k => C[k]);
      if (ids.length) return go(ids.reduce((b, k) => (Math.abs(C[k].place - to) < Math.abs(C[b].place - to) ? k : b)));
    }
    if (dist > 2.2 && r2 > 0.96) return go(srnd() < 0.55 ? 'sigC' : 'sigE');
    return false;
  }
  // the hungry theorem: Boiling Point with a full bar (most on a knockdown); with a homunculus out, Catalyst on one that's
  // waiting now and then, Dissolve on one they're standing by; with none, a call (close in: Albedo or Rubedo beside her; at
  // range Nigredo, or one from afar; most on a knockdown), Pavo's shards from afar now and then
  if (F.u.d.claws) {
    if (airborne(F)) return false;
    const P = D.ents.filter(e => e.F === F && e.path === 'phantom' && beastLive(e)), down = O.mode === 'down';
    if (ten >= 100 && !F.form && (down || dist < 2.4) && r < (down ? 0.3 : 0.03)) return go('boil');
    if (P.length) {
      if (P.some(e => phWaiting(e) && !phStruck(e)) && r < 0.08) return go('cat');
      if (P.some(e => !phStruck(e) && e.st !== 'pend' && Math.abs(e.x - O.x) < 1.0) && r < 0.06) return go('dis');
      return false;
    }
    if (dist < 1.6 && !down) return false;
    if (ten >= 25 && dist > 3 && r < 0.03) return go('pavo');
    if (r < (down ? 0.35 : 0.07)) {
      if (dist > 3.2) return go(['hfA', 'hfB', 'hfC'][(srnd() * 3) | 0]);
      return go(dist > 2.4 ? 'hcC' : srnd() < 0.5 ? 'hcB' : 'hcA');
    }
    return false;
  }
  if (!A || dist < 3 || airborne(F)) return false;
  if (F.res <= 1 && r < 0.6) return (F.res === 0 && ten >= 50 && srnd() < 0.5 && go('windEX')) || go('wind');
  if ((A.comp < 35 || A.depT > 0) && r < 0.5) return go('between');
  if (F.res <= 3 && r < 0.1) return go('wind');                               // topping up only once half are gone
  if (ten >= 50 && !(F.inst > 0) && r < 0.04) return go(srnd() < 0.5 ? 'method' : 'stage');
  if (r < 0.03 && F.u.hp > F.u.max * 0.5) return go('understudy');
  if (r < 0.05 && !A.mark) return go('marker');
  return false;
}
// the training dummy: stands, guards everything (with Faultless Defense if asked), crouch-guards, jumps, or
// fights back; and techs, if asked
function dummyStep(D, F, O, dts) {
  const mode = settings.dummy || 'stand', fwd = Math.sign(O.x - F.x) || F.dir;
  if (mode === 'cpu') return aiStep(D, F, O, dts);
  F.hold.x = 0; F.hold.up = false; F.hold.down = false; delete F.hold.btn.D;
  const om = O.mode === 'atk' ? O.mv : null, th = threat(D, F, O) || F.bs > 0 || (om && om.throwing);
  if (mode === 'guard' || mode === 'fd') { if (th) F.hold.x = -fwd; F.hold.down = om ? !!om.low : F.lowG; if (mode === 'fd' && th) F.hold.btn.D = clock; }
  else if (mode === 'crouch') { if (th) F.hold.x = -fwd; F.hold.down = true; }
  if (mode === 'jump' && F.mode === 'idle' && srnd() < dts * 2) addPend(F, { kind: 'jump', t: clock });
  if (settings.dummyTech) {
    if (F.mode === 'tumble' && F.untech <= 0) addPend(F, { kind: 'tech', t: clock });
    if (F.mode === 'down' && F.kd === 'soft' && F.mt < 0.1) addPend(F, { kind: 'tech', t: clock });
    if (F.mode === 'thrown' && F.techT > 0 && !F.pend.some(p => p.id === '#tech')) addPend(F, { kind: 'do', id: '#tech', t: clock });
  }
}

/* --------------------------------------------------------------- input -- */
// Two players' worth of input, as directions held and buttons pressed and released (the fight reads them
// into each fighter's input history, input.js). Buttons A B C (light, medium, heavy), D (Shield / Faultless
// Defense), E (Dust), S (Assist), plus two shortcuts: Roman Cancel (A+B+C at once) and Burst (A+D).
// The keys and pad buttons are the player's to change (the Controls screen; binds.js has the defaults and
// the rules). By default player 1 has WASD, J K L = A B C, I = D, O = E, U = Assist, Space = Roman Cancel,
// H = Burst, P = pause; player 2 the arrows, then , . / = A B C, ; = D, ' = E, M = Assist, [ = RC, ] = Burst,
// or the number pad. In a one-player mode both players' keys drive player 1. Esc always pauses. The touch
// pad is always player 1; game pads go one per player in Versus.
const mkIn = () => ({ k: { L: false, R: false, U: false, D: false }, t: { x: 0, up: false, down: false }, g: { x: 0, up: false, down: false }, src: {}, q: [], later: [] });
const IN = { 1: mkIn(), 2: mkIn(), pads: [] };
const MACRO = { rc: ['A', 'B', 'C'], burst: ['A', 'D'] };
// the binding set, and the lookup from a key to { pl, act } built from it (rebuilt by rebind())
let BIND = BK.defaults(), KMAP = BK.keyMap(BIND);
const isPause = code => !!(KMAP[code] && KMAP[code].act === 'pause');
const kname = c => BK.keyName(c, BIND.names);
// <kbd> for a player's key for an action: the first one, or all of them; a dash if there is none
function kbdOf(pl, a, all) {
  const ks = BIND.key[pl][a].filter(Boolean);
  if (!ks.length) return '<kbd class="nokey">–</kbd>';
  return (all ? ks : ks.slice(0, 1)).map(c => `<kbd>${esc(kname(c))}</kbd>`).join(all ? ' ' : '');
}
const dirsKbd = pl => ['up', 'left', 'down', 'right'].map(a => kbdOf(pl, a)).join('');
const akey = pl => { const c = BIND.key[pl].S.find(Boolean); return c ? kname(c) : ''; };
// after any change to the binds: the fight's lookup and every key hint on screen
function rebind() {
  KMAP = BK.keyMap(BIND); refreshHints();
  const D = battle && battle.duel;
  if (D && D.f.A) for (const s of ['A', 'B']) { const F = D.f[s], b = $(`#duel .dp.${s === 'A' ? 'ally' : 'foe'} .as .ak`); if (b && F.pl) b.textContent = F.pl === 1 && document.body.classList.contains('touch') ? 'Assist' : akey(F.pl); }
}
// the training strip of player 1's keys
function refreshHints() {
  const el = $('#keys'); if (!el) return;
  const k = a => kbdOf(1, a), opt = (a, t) => (BIND.key[1][a].some(Boolean) ? `<span>${k(a)} ${t}</span>` : '');
  el.innerHTML = `<span>${dirsKbd(1)} move · ${k('up')} jump</span><span>${k('A')}${k('B')}${k('C')} A B C</span><span>${k('D')} D shield</span><span>${k('E')} E dust</span>${opt('S', 'assist')}${opt('rc', 'RC')}${opt('burst', 'burst')}${opt('kara', 'kara')}<span><kbd>Esc</kbd> pause</span>`;
}
const versus = () => !!(battle && battle.mode === 'vs');
// which player a key belongs to right now (0: neither)
function keyPl(code) {
  const o = KMAP[code]; if (!o || o.act === 'pause') return 0;
  return versus() ? o.pl : 1;
}
const fOf = pl => { const D = battle && battle.duel; if (!D || !D.f.A) return null; for (const s of ['A', 'B']) if (D.f[s].pl === pl) return D.f[s]; return null; };
// a player's presses count while their fighter is theirs to play in a live round
function plLive(pl) { const F = fOf(pl), D = battle && battle.duel; return !!(F && isHuman(F) && D.live && !D.ending && !pauseOn); }
const anyHuman = () => !!(battle && battle.duel && battle.duel.f.A && (isHuman(battle.duel.f.A) || isHuman(battle.duel.f.B)));
const inX = I => Math.sign(((I.k.R ? 1 : 0) - (I.k.L ? 1 : 0)) || I.t.x || I.g.x);
const inUp = I => I.k.U || I.t.up || I.g.up, inDown = I => I.k.D || I.t.down || I.g.down;
// a button is down while any source (a key, a pad button, a touch button, a shortcut) holds it: the fight
// sees one press when the first source takes it and one release when the last lets go
const btnDown = (I, b) => Object.values(I.src).some(S => S.has(b));
function inBtn(pl, src, b, on) {
  const I = IN[pl];
  if (b === 'kara') return karaKey(pl, I, src, on);
  for (const x of MACRO[b] || [b]) {
    const was = btnDown(I, x), S = I.src[src] || (I.src[src] = new Set());
    if (on) S.add(x); else S.delete(x);
    const now = btnDown(I, x);
    if (was !== now && (!now || plLive(pl))) {
      const k = I.later.find(l => l.b === x && !l.up && l.key);
      if (now && !MACRO[b] && karaOn(pl, I) && 'ABC'.includes(x)) karaSplit(I, x);
      else if (!now && k) k.rel = true;                                     // let go before the shortcut's press came out
      else I.q.push({ b: x, up: !now });
    }
  }
}
// The kara shortcut (Bulwark; his spec asks for "an optional dedicated kara shortcut through an assignable macro"):
// held, a press of A, B or C is played as B and then that button one frame later, the kara input 6B~X, after the
// target's motion (every one ends on 6). Pressed in the same frame as the button, it still counts. For a fighter with
// no kara move, or with the key unbound, nothing changes.
const karaOn = (pl, I) => btnDown(I, 'kara') && !!(fOf(pl) && fOf(pl).C.kara);
function karaSplit(I, x) { I.q.push({ b: 'B' }); I.later.push({ b: 'B', up: true, n: 1 }, { b: x, n: 1, key: true }); }
function karaKey(pl, I, src, on) {
  const S = I.src[src] || (I.src[src] = new Set()); if (on) S.add('kara'); else S.delete('kara');
  if (!on || !karaOn(pl, I)) return;
  let i = -1; for (let j = I.q.length - 1; j >= 0; j--) if (!I.q[j].up && 'ABC'.includes(I.q[j].b)) { i = j; break; }   // the button came first, this frame
  if (i >= 0) { const x = I.q[i].b; I.q.splice(i, 1); karaSplit(I, x); }
}
// the shortcut's held-back presses, a frame after the B (sampleInputs)
function karaLater(I) {
  if (!I.later.length) return;
  const go = I.later.filter(l => l.n-- <= 0); I.later = I.later.filter(l => !go.includes(l));
  for (const l of go) { I.q.push({ b: l.b, up: !!l.up }); if (l.rel) I.q.push({ b: l.b, up: true }); }
}
// for tests and scripts: a tap of a button (or a shortcut), pressed now and let go a few frames later
function inPress(pl, b, ms = 50) {
  if (!plLive(pl)) return;
  const src = 'tap' + b + clock;
  inBtn(pl, src, b, true); setTimeout(() => inBtn(pl, src, b, false), ms);
}
function clearInput() {
  for (const pl of [1, 2]) {
    const I = IN[pl]; for (const k in I.k) I.k[k] = false;
    I.src = {}; I.q.length = 0; I.later = []; I.t = { x: 0, up: false, down: false };
  }
}
function duelKeyDown(e) {
  const pl = keyPl(e.code); if (!pl || !plLive(pl)) return false;
  const act = KMAP[e.code].act, h = BK.HOLD[act], I = IN[pl];
  document.body.classList.remove('touch');
  if (h) I.k[h] = true;
  else if (!e.repeat) inBtn(pl, 'k:' + e.code, act, true);
  e.preventDefault();
  return true;
}
addEventListener('keyup', e => {
  const pl = keyPl(e.code); if (!pl) return;
  const act = KMAP[e.code].act, h = BK.HOLD[act];
  if (h) IN[pl].k[h] = false; else inBtn(pl, 'k:' + e.code, act, false);
});
// let go of everything held (the window lost focus, or the keys are about to change)
function releaseAll() { for (const pl of [1, 2]) for (const src of Object.keys(IN[pl].src)) for (const b of [...IN[pl].src[src]]) inBtn(pl, src, b, false); clearInput(); }
addEventListener('blur', releaseAll);
// the on-screen pad: a stick on the left, the buttons on the right (player 1)
function setupPad() {
  const pad = $('#pad'), stick = pad.querySelector('.stick'), knob = stick.querySelector('i'), T = () => IN[1].t;
  let sid = null;
  const move = e => {
    const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = r.width * 0.36, k = len > max ? max / len : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    T().x = Math.abs(dx) > r.width * 0.16 ? Math.sign(dx) : 0; T().up = dy < -r.height * 0.22; T().down = dy > r.height * 0.22;
  };
  const end = () => { sid = null; T().x = 0; T().up = T().down = false; knob.style.transform = ''; };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; stick.setPointerCapture(sid); document.body.classList.add('touch'); move(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); });
  stick.addEventListener('pointerup', e => { if (e.pointerId === sid) end(); });
  stick.addEventListener('pointercancel', e => { if (e.pointerId === sid) end(); });
  for (const btn of pad.querySelectorAll('[data-b]')) {
    const b = btn.dataset.b;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); btn.setPointerCapture(e.pointerId); btn.classList.add('on'); sfx.unlock(); document.body.classList.add('touch');
      inBtn(1, 't:' + b, b, true);
    });
    const up = () => { btn.classList.remove('on'); inBtn(1, 't:' + b, b, false); };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
  }
}
// game pads: stick or d-pad to move, Start to pause, the buttons as each player has them (by default X = A,
// Y = B, B = C, A = D, RB = E, LB = Assist, RT = Roman Cancel, LT = Burst). Outside a round a pad drives the
// menus (in Versus select, its own player's cursor): d-pad, A confirm, B back, X random.
const PADKEYS = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter', 1: 'Escape', 9: 'Escape', 2: 'KeyR' };
let padCap = null;   // the Controls screen waiting for a pad button: gets (button, cancelled)
function padPlayer(i, n) {
  // in Versus the first pad is player 1 and the second player 2; a lone pad goes to player 2 (player 1 has the keys)
  if (!versus() && !(screen === 'select' && sel.mode === 'vs')) return 1;
  return n === 1 ? 2 : i === 0 ? 1 : 2;
}
function pollPad() {
  const all = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : [];
  const held = { 1: { x: 0, up: false, down: false }, 2: { x: 0, up: false, down: false } };
  all.forEach((g, i) => {
    const pl = padPlayer(i, all.length);
    const on = j => !!(g.buttons[j] && (g.buttons[j].pressed || g.buttons[j].value > 0.5)), ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    const x = (on(15) || ax > 0.5 ? 1 : 0) - (on(14) || ax < -0.5 ? 1 : 0), up = on(12) || ay < -0.6, down = on(13) || ay > 0.6;
    const was = IN.pads[g.index] || [], now = [];
    for (let j = 0; j < 17; j++) now[j] = on(j);
    now[12] = up; now[13] = down; now[14] = x < 0; now[15] = x > 0;
    const src = 'p' + g.index + ':', map = BIND.pad[pl];
    if (padCap) {
      const j = BK.PAD_OK.find(n => now[n] && !was[n]), stop = now[9] && !was[9];
      if (j != null || stop) { const f = padCap; padCap = null; f(j ?? null, j == null); }
      IN.pads[g.index] = now; return;
    }
    if (plLive(pl)) {
      const h = held[pl];
      h.x = h.x || x; h.up = h.up || up; h.down = h.down || down;
      if (now[9] && !was[9]) togglePause();
      for (const [b, j] of Object.entries(map)) if (j != null && now[j] !== !!was[j]) inBtn(pl, src + j, b, now[j]);
    } else {
      for (const [b, j] of Object.entries(map)) if (j != null && was[j] && !now[j]) inBtn(pl, src + j, b, false);
      for (const [j, code] of Object.entries(PADKEYS)) if (now[j] && !was[j]) onKey({ code, key: code, repeat: false, target: document.body, preventDefault() {}, pad: true, pl });
    }
    IN.pads[g.index] = now;
  });
  for (const pl of [1, 2]) IN[pl].g = held[pl];
}

/* -------------------------------------------------------------- the round -- */
// a creature head's jaw: wide while it lunges out, shut as it bites, half open as it draws back
function biteOf(m) { return m.phase === 'st' ? 1 : m.phase === 'ac' ? (m.hit || m.blk ? 0.05 : 0.25) : 0.45; }
function syncF(F) {
  const u = F.u, v = u.vis;
  if (v && hitstop <= 0) { v.x *= CONTACT.decay; v.y *= CONTACT.decay; if (Math.abs(v.x) + Math.abs(v.y) < 0.004) u.vis = null; }
  placeVis(F);
  const sl = stretchOf(F); u.stretch = sl > 0 ? { limb: F.mv.stretch.limb || 'R', len: sl, head: F.mv.stretch.head, open: biteOf(F.mv) } : null;   // (the limb: 'L', 'R' or 'LR')
  u.swarmS = swarmOf(F);
  if (u.state) return;
  if (u.alive || F.mode !== 'down') u.yawT = F.yawHold ?? (F.dir > 0 ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28);
  // lying down while floored, tipping back while tumbling, folding while crumpling
  const lie = F.mode === 'down', tum = F.mode === 'tumble', cr = F.mode === 'crumple';
  if (F.mode === 'thrown' && F.rotT != null) {             // held in a grab's scene: tilted as the scene says
    u.body.rotation.x = F.rotT; u.body.position.y = Math.max(0, -Math.cos(F.rotT)) * 1.7 * (F.hh || 1) + Math.abs(Math.sin(F.rotT)) * 0.2;
    return;
  }
  const ty = lie ? 0.16 : 0, tx = lie ? -1.48 : tum ? -0.45 : cr ? 0.5 * Math.min(1, F.mt / Math.max(0.2, F.dur)) : F.mode === 'splat' ? 0.25 : 0;
  u.body.position.y += (ty - u.body.position.y) * 0.3; u.body.rotation.x += (tx - u.body.rotation.x) * 0.3;
}
// Burn ticks once a second, three times; it never knocks anyone out
function burnTick(u, h) {
  if (!u.burn || !u.alive) return;
  u.burn.t = (u.burn.t ?? 1) - h;
  if (u.burn.t > 0) return;
  u.burn.t = 1;
  const d = Math.min(u.hp - 1, Math.max(1, Math.round(u.burn.dmg * 0.3)));
  if (d > 0) { u.hp -= d; floater(u, 'Burn ' + d, 'dmg burn'); fx.burst(chest(u), [0xff7a2a, 0xffc04a], 8, 1.6); }
  if (--u.burn.n <= 0) u.burn = null;
}
function duelStep(dt) {
  const D = battle && battle.duel; if (!D || !D.live || D.paused) return;
  if (dt <= 0) return;
  const n = Math.max(1, Math.ceil(dt / (1 / 60) - 1e-6)), h = dt / n;
  for (let i = 0; i < n && D.live && !D.paused && hitstop <= 0; i++) {
    const A = D.f.A, B = D.f.B;
    D.simT += h;
    if (!D.ending) {
      if (!D.cine) D.time -= h;
      D.quiet += h;
      for (const s of ['A', 'B']) { battle.burst[s] = Math.min(100, battle.burst[s] + 1.6 * h); burnTick(D.f[s].u, h); if (battle.pos[s] > 0) battle.pos[s] = Math.max(0, battle.pos[s] - h); }
      if (battle.training) trainingStep(D, h);
    }
    fighterStep(D, A, B, h); if (!D.paused) fighterStep(D, B, A, h);
    if (D.paused) break;
    separate(D); projStep(D, h); beastStep(D, h); dropStep(D, h); trapStep(D, h); assistStep(D, h);
    if (D.imps.length) impStep(D, h); if (D.decoys.length) decoyStep(D, h);
    if (D.bars.length) barStep(D, h); if (D.fields.length) fieldStep(D, h);   // Exodus's Sanctum Wall and gravity fields
    if (D.blEv.length) blightStep(D, h);                                      // Elegy's Blight Bursts
    if (D.paused) break;
    syncF(A); syncF(B);
    if (D.ending) { if ((D.endT -= h) <= 0) return finishRound(D); continue; }
    if (!A.u.alive || !B.u.alive) { startKO(D); continue; }
    if (D.time <= 0 && ((A.mode !== 'atk' && B.mode !== 'atk') || D.time < -0.5)) { timeUp(D); continue; }
  }
}
// slow motion for a knockout
function slowmo(s) { slowT = Math.max(slowT, s); }
function stopAssists(D) { for (const A of D.acts) goHome(A.u); D.acts.length = 0; }
function startKO(D) {
  D.ending = 'ko'; D.endT = 2.1;
  for (const s of ['A', 'B']) {
    const F = D.f[s], u = F.u, O = D.f[foe(s)];
    endCombo(D, foe(s));
    if (u.alive) continue;
    // the last hit sends them flying, and they stay down
    u.state = null; u.anchor = null; F.mv = null; F.ctr = 0; F.gbP = false; F.reel = false;
    if (F.mode === 'tumble') { F.kd = 'hard'; F.untech = 99; F.vy = Math.max(F.vy, 2); }
    else if (F.mode !== 'down') { const away = Math.sign(F.x - O.x) || -O.dir; tumble(F, airborne(F) ? Math.max(F.vy, 2.5) : 5.2, away * 3.4, 'hard', 99); }
  }
  clearShots(D); stopAssists(D);
  const both = !D.f.A.u.alive && !D.f.B.u.alive;
  banner(both ? 'Double K.O.' : 'K.O.', '', 'duelb ko', 1700);
  slowmo(1.1); hitstop = Math.max(hitstop, 0.22); shake(0.4); sfx.boom();
}
function timeUp(D) {
  D.ending = 'time'; D.endT = 1.3;
  for (const s of ['A', 'B']) endCombo(D, s);
  clearShots(D); stopAssists(D);
  banner('Time', '', 'duelb', 1300); sfx.wall();
}
function finishRound(D) {
  if (!D.live) return;
  D.live = false;
  clearShots(D); aimClear(D);
  for (const t of D.traps) scene.remove(t.obj); D.traps.length = 0;
  stopAssists(D);
  if (D.end) D.end(D.ending);
}
function applyBuffs(D, s) { const F = D.f[s]; F.u.buf = { dmg: 1, dmgIn: 1, dr: 0, pow: 1 }; F.spd = 1; }
// a fresh round: full health, the start positions, assists back off the stage
function newRound(final) {
  const prev = battle.duel;                                     // what the last round left behind (a ritual's stones)
  document.body.classList.remove('ashen', 'ashhit', 'ashwhite');
  if (prev && prev.f) for (const F of Object.values(prev.f)) if (F && F.vst && F.vst.mesh) { for (const o of F.vst.mesh) scene.remove(o); F.vst = null; }
  if (prev && prev.f) aimClear(prev);
  if (prev && prev.f) for (const F of Object.values(prev.f)) if (F && F.met) meteorClear(F);   // a ring left on the floor
  // whatever else the last round still has on the stage goes now: what came after the round was cleared (a beaten
  // Ruckus's toad that sits with her outlives the gap between rounds, and nothing else would ever free it)
  if (prev && prev.f) { clearShots(prev); for (const t of prev.traps) scene.remove(t.obj); prev.traps.length = 0; }
  const D = { time: battle.training || !settings.timer ? Infinity : settings.timer, live: false, paused: true, ending: null, endT: 0, final, f: {}, projs: [], drops: [], traps: [], acts: [], ents: [], imps: [], decoys: [],
    bars: [], fields: [], blEv: [],
    combo: { A: null, B: null }, used: { A: {}, B: {} }, count: { A: {}, B: {} }, end: null, quiet: 0, slots: {}, simT: 0, wallG: { '-1': 0, 1: 0 },
    train: battle.training ? { log: [], lastT: clock, adv: null, last: null } : null };
  battle.duel = D;
  for (const [s, x] of [['A', -1.9], ['B', 1.9]]) {
    const u = battle.u[s], a = battle.as[s], ctrl = battle.ctrl[s];
    u.alive = true; u.hp = u.max; u.shield = 0; u.rec = 0; u.recT = 0; u.burn = null; u.daze = 0; u.state = null;
    if (u.stance0) { u.stance = u.stance0; u.stance0 = null; } u.awake = false; if (u.rig.parts.emblem) u.rig.parts.emblem.visible = false; if (u.rig.parts.chain) u.rig.parts.chain.visible = true;
    partsShow(u.rig, u.d.hideParts, false);
    resetLook(u); placeUnit(u, s, x); rest(u, 0.1);
    D.f[s] = makeF(u, ctrl, ctrl === 'cpu' || ctrl === 'dummy' ? cpuTactic(u) : 'manual', x);
    // Excitement carries into the next round, as Tension does (spec NEON_HAVOC section 10: it doesn't decay between
    // rounds); a Sugar Rush running at the end of the round ends with it, and its gauge with it, as when it runs out
    const P = prev && prev.f && prev.f[s];
    if (P && u.d.excite && P.u === u) D.f[s].xc = rushOn(P) ? 0 : P.xc || 0;
    modeLook(D.f[s]);                                                     // her devices in the starting energy mode (Ruckus)
    D.slots[s] = a ? [{ u: a, i: 0, cd: 0, max: AST.cd }] : [];
    if (a) { a.alive = true; a.side = s; a.role = 'assist'; resetLook(a); a.g.visible = false; a.state = null; }
    applyBuffs(D, s);
  }
  return D;
}
function setManual() {
  const D = battle && battle.duel;
  document.body.classList.toggle('manual', !!(D && D.f.A && Object.values(D.f).some(F => F.pl === 1 && isHuman(F))));
  document.body.classList.toggle('watch', !!(battle && battle.mode === 'watch'));
  document.body.classList.toggle('online', !!(battle && battle.mode === 'online'));
}
async function playRound(id) {
  const need = settings.rounds, final = !battle.training && need > 1 && battle.wins.A === need - 1 && battle.wins.B === need - 1;
  battle.round++;
  const D = newRound(final);
  document.body.classList.add('duel'); setManual(); syncControls();
  hudOpen(D); comboUI(null); cue(null); clearInput(); camSnap();
  if (battle.training) { D.live = true; D.paused = false; banner('Training', 'Esc: dummy settings', 'duelb', 1100); }
  else {
    if (battle.round === 1 && settings.intros !== false) { await playIntros(D); if (!battle || battle.id !== id) return null; }
    banner(final ? 'Final Round' : 'Round ' + battle.round, '', 'duelb', 1000); sfx.state('launch');
    await wait(1.05);
    if (!battle || battle.id !== id) return null;
    banner('Fight!', '', 'duelb fight', 650); sfx.art();
    clearInput(); D.live = true; D.paused = false;
  }
  const how = await new Promise(res => { D.end = res; });
  if (!battle || battle.id !== id) return null;
  for (const s of ['A', 'B']) endCombo(D, s);
  cue(null);
  const A = battle.u.A, B = battle.u.B;
  let win = null;
  if (how === 'ko') win = A.alive && !B.alive ? 'A' : B.alive && !A.alive ? 'B' : null;
  else { const a = hpOf(A), b = hpOf(B); win = Math.abs(a - b) < 1e-6 ? null : a > b ? 'A' : 'B'; }
  return { how, win, D };
}
// first to settings.rounds; a draw gives both a round, unless that would end the match for both: then
// the next is a Final Round. Nine rounds at most.
async function runMatch(id) {
  const need = settings.rounds;
  for (;;) {
    const r = await playRound(id);
    if (!r || !battle || battle.id !== id) return;
    const { how, win, D } = r;
    if (win) battle.wins[win]++;
    else if (!(battle.wins.A + 1 >= need && battle.wins.B + 1 >= need)) { battle.wins.A++; battle.wins.B++; }
    for (const s of ['A', 'B']) $('#duel').querySelectorAll(`.dp.${s === 'A' ? 'ally' : 'foe'} .pips i`).forEach((p, i) => p.classList.toggle('on', i < battle.wins[s]));
    const w = win && battle.u[win];
    for (const s of ['A', 'B']) { const F = D.f[s]; if (F.mv && F.mv.sc) sceneEnd(D, F, D.f[s === 'A' ? 'B' : 'A'], F.mv); F.mv = null; F.hold.x = 0; }
    document.body.classList.remove('ashen', 'ashhit', 'ashwhite', 'housedim', 'mono');
    for (const s of ['A', 'B']) if (s !== win && D.f[s].u.d.altForm) exDefeat(D, D.f[s]);   // the dual-form fighter beaten: the Cantor again
    for (const s of ['A', 'B']) if (s !== win && win && D.f[s].u.d.excite) rkDefeat(D, D.f[s]);   // Ruckus beaten: a toad comes to sit with her
    let show = null;
    // a round won by a finishing scene (data finWin) plays that scene's own victory (finShow), after a moment's silence
    let fin = w && D.finisher && D.finisher.side === win && w.d.finShow && w.d.finShow[D.finisher.id];
    if (w) {
      const F = D.f[win], ws = w.d.wins && w.d.wins.filter(n => SHOW[n]), wf = F && F.form && w.d.winForm && w.d.winForm[F.form.kind];
      if (!fin && wf && SHOW[wf] && w.alive) fin = wf;                        // won inside an install that has its own victory (data winForm)
      if (fin && SHOW[fin] && F && w.alive) show = SHOW[fin](D, F);
      else if (ws && ws.length && F && w.alive) show = SHOW[ws[Math.floor(srnd() * ws.length)]](D, F); else w.poser.set(POSE.victory, 0.4);
      if (!fin) setFace(w, 'happy', 'smile');
    }
    if (fin) { await wait(1.2); if (!battle || battle.id !== id) return; }
    const perfect = w && w.hp >= w.max;
    const txt = !win ? (how === 'ko' ? 'Double K.O.' : 'Draw') : `${nameOf(w)} wins`;
    banner(perfect ? 'Perfect' : txt, perfect ? txt : how === 'time' && win ? 'More health left on the clock' : '', win ? (win === 'A' ? 'ally' : 'foe') : '', 1700);
    await Promise.all([wait(2.0), show]);
    if (!battle || battle.id !== id) return;
    if (battle.wins.A >= need || battle.wins.B >= need || battle.round >= 9) return endMatch(id);
  }
}
function endMatch(id) {
  if (!battle || battle.id !== id) return;
  const W = battle.wins, win = W.A > W.B ? 'A' : W.B > W.A ? 'B' : null;
  battle.over = win || 'draw';
  document.body.classList.remove('manual'); cue(null);
  if (battle.mode === 'online' && NET && NET.onOver) NET.onOver(win, { wins: { ...battle.wins }, round: battle.round });
  showResult(win);
}

/* ============================================================= screens == */
// Title, fighter select, the versus splash, pause, results, the move list and the how-to card. Every screen
// runs on the keyboard, a pad (through onKey) and touch.
let screen = 'boot', pauseOn = false, screenKeys = null, slowT = 0, matchTok = 0;
const keyStack = [];
const pushKeys = fn => { keyStack.push(fn); return fn; };
const popKeys = fn => { const i = keyStack.lastIndexOf(fn); if (i >= 0) keyStack.splice(i, 1); };
function onKey(e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!e.pad) learnKey(e);
  const top = keyStack[keyStack.length - 1];
  if (top) { top(e); return; }
  if (battle && battle.duel && !battle.over && duelKeyDown(e)) return;
  if (battle && !battle.over && !e.repeat && (e.code === 'Escape' || isPause(e.code))) { e.preventDefault(); togglePause(); return; }
  if (screenKeys) screenKeys(e);
}
addEventListener('keydown', onKey);
// what the user's keyboard prints on a key, so the labels show their own layout's letters
function learnKey(e) {
  if (!BK.LEARNS.test(e.code) || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || typeof e.key !== 'string' || [...e.key].length !== 1) return;
  const up = e.key.toUpperCase(), n = [...up].length === 1 ? up : e.key;
  if (BIND.names[e.code] === n) return;
  BIND.names[e.code] = n; refreshHints(); save();
}
// what a key does in the menus: the arrows, Enter, Space, Esc and Backspace always; besides those, each
// player's bound directions move, A confirms, B backs out and C picks at random (on the select screen).
// A pad's menu presses arrive as arrows, Enter, Esc and R.
const MENU_FIXED = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' };
const MENU_BIND = { up: 'up', down: 'down', left: 'left', right: 'right', A: 'ok', B: 'back', C: 'rand' };
const DXY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function menuAct(e) {
  const c = e.code;
  if (MENU_FIXED[c]) return MENU_FIXED[c];
  if (!e.pad && KMAP[c]) return MENU_BIND[KMAP[c].act] || null;
  return c === 'KeyR' ? 'rand' : null;
}
// arrow keys, WASD or the d-pad move between buttons by where they sit on screen; Enter, J or A presses
function nearest(bs, cur, dx, dy) {
  const r0 = cur.getBoundingClientRect(), x0 = r0.left + r0.width / 2, y0 = r0.top + r0.height / 2;
  let best = null, bd = Infinity;
  for (const b of bs) {
    if (b === cur) continue;
    const r = b.getBoundingClientRect(), cx = r.left + r.width / 2 - x0, cy = r.top + r.height / 2 - y0;
    const along = dx ? cx * dx : cy * dy, across = dx ? Math.abs(cy) : Math.abs(cx);
    if (along <= 4) continue;
    const d = along + across * 2.2; if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function navKeys(e, root, back) {
  const a = menuAct(e);
  if (a === 'back') { if (back && !e.repeat) { e.preventDefault(); back(); } return true; }
  const bs = [...root.querySelectorAll('button:not(:disabled)')].filter(b => b.getClientRects().length);
  if (!bs.length) return false;
  const cur = bs.includes(document.activeElement) ? document.activeElement : null;
  if (a === 'ok') { if (e.repeat) return true; e.preventDefault(); (cur || bs[0]).click(); return true; }
  const [dx, dy] = DXY[a] || [0, 0];
  if (!dx && !dy) return false;
  e.preventDefault();
  const n = cur ? nearest(bs, cur, dx, dy) : bs[0];
  if (n) { n.focus({ preventScroll: false }); n.scrollIntoView({ block: 'nearest' }); }
  return true;
}
function setScreen(name) {
  screen = name;
  const b = document.body.classList;
  b.toggle('menu', name === 'title' || name === 'select' || name === 'online');
  b.toggle('scr-title', name === 'title'); b.toggle('scr-select', name === 'select'); b.toggle('scr-online', name === 'online');
  b.toggle('training', name === 'training');
  screenKeys = null;
}
// leave whatever fight is running, quietly
function quitBattle() {
  const D = battle && battle.duel;
  if (D) { clearShots(D); aimClear(D); for (const t of D.traps) scene.remove(t.obj); D.traps.length = 0; D.live = false; }
  battle = null; matchTok++; tasks.length = 0; hitstop = 0; slowT = 0; pauseOn = false; keyStack.length = 0;
  for (const id of ['#pause', '#moves', '#controls', '#vs', '#result']) $(id).classList.remove('show');
  document.body.classList.remove('cine', 'duel', 'manual', 'paused', 'watch', 'online');
  $('#duel').innerHTML = ''; $('#top').innerHTML = ''; $('#banner').className = ''; comboUI(null); cue(null);
  cam.cine = null; cam.cineO = null; cam.extra = [];
  clearInput();
  for (const u of Object.values(units)) { u.moveId++; u.busy = false; u.run = false; u.state = null; u.anchor = null; }
}
function resetLook(u) {
  if (u.forms) altRig(u, 0);                                            // the dual-form fighter starts each round in his own body
  if (u.reqVis) { u.reqVis.g.visible = false; u.reqVis.teth.visible = false; }
  u.rig.mat.transparent = false; u.rig.mat.opacity = 1; u.rig.mat.depthWrite = true; u.rig.gmat.transparent = false; u.rig.gmat.opacity = 1;
  u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
  setFace(u, 'open', 'flat'); u.flash = 0; u.rig.mat.emissive.setRGB(0, 0, 0); u.busy = false; u.run = false; u.moveId++; u.anchor = null; u.buf = null;
  aimHide(u);
}
// focus a button in an overlay that is fading in (it can't take focus until it is visible)
function focusIn(b) { if (!b) return; b.focus(); if (document.activeElement !== b) requestAnimationFrame(() => { if (b.isConnected) b.focus(); }); }
const chip = st => (st ? `<b class="chip" style="--c:${STATES[st].col}">${STATES[st].icon} ${STATES[st].short}</b>` : '<b class="chip plain">Damage</b>');

/* --------------------------------------------------------------- title -- */
// two legends face off behind the menu
function stageTitle() {
  for (const u of Object.values(units)) { u.g.visible = false; u.role = null; u.side = null; }
  if (!KEYS.length) return;                                   // an empty hall until the roster has legends
  const ks = KEYS.slice().sort(() => rnd() - 0.5), used = [];
  [[getUnit(ks[0], used), 'A', -1.3], [getUnit(ks[1] || ks[0], used), 'B', 1.3]].forEach(([u, s, x]) => { u.alive = true; u.state = null; u.role = 'point'; resetLook(u); placeUnit(u, s, x); u.poser.set(u.stance, 0); });
}
function openTitle() {
  quitBattle(); setScreen('title');
  stageTitle(); camSnap();
  const el = $('#title');
  el.innerHTML = `<div class="tl"><p class="kick">A voxel anime fighter</p><h1>Hall of Legends <span>Versus</span></h1><p class="tag">${KEYS.length ? `${KEYS.length === 1 ? 'One legend' : KEYS.length + ' legends'}. Pick a fighter and an assist; first to two rounds wins.` : 'The roster is being built: no legends yet.'}</p>
    <nav class="tm" aria-label="Main menu">
      <button type="button" data-go="cpu"><b>Versus CPU</b><span>You and an assist against the computer</span></button>
      <button type="button" data-go="vs"><b>Versus 2P</b><span>Two players: one keyboard, or a pad each</span></button>
      <button type="button" data-go="training"><b>Training</b><span>A dummy, no clock, input display and frame advantage</span></button>
      <button type="button" data-go="watch"><b>Watch</b><span>CPU against CPU</span></button>
      <button type="button" data-go="online"><b>Online</b><span>Rooms of up to six: fight your friends, watch, chat</span></button>
      <button type="button" data-go="moves"><b>Move List</b><span>Every legend’s normals, specials, Overdrives, assist and chase</span></button>
      <button type="button" data-go="how"><b>How to Play</b><span>Controls, combos, OTGs, assists and chases</span></button>
      <button type="button" data-go="keys"><b>Controls</b><span>Change your keys and pad buttons</span></button>
      <button type="button" data-go="options"><b>Options</b><span>Rounds, timer, CPU level, sound</span></button>
    </nav></div>
    <p class="tf"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> confirm</p>`;
  el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { sfx.unlock(); sfx.ui(); titleGo(b.dataset.go); });
  // the fights and the move list need at least one legend on the roster
  if (!KEYS.length) for (const b of el.querySelectorAll('[data-go="cpu"], [data-go="vs"], [data-go="training"], [data-go="watch"], [data-go="online"], [data-go="moves"]')) { b.disabled = true; b.querySelector('span').textContent = 'No legends on the roster yet'; }
  screenKeys = e => navKeys(e, el);
  el.querySelector('button:not(:disabled)').focus();
}
function titleGo(g) {
  if (!KEYS.length && g !== 'how' && g !== 'options' && g !== 'keys') return;
  if (['cpu', 'vs', 'training', 'watch'].includes(g)) openSelect(g);
  else if (g === 'online') { if (ONLINE) ONLINE.open(); }
  else if (g === 'moves') openMoves(KEYS[0]);
  else if (g === 'how') openControls();
  else if (g === 'options') openOptions();
  else if (g === 'keys') openBinds();
}

/* -------------------------------------------------------------- select -- */
// A versus-fighter select: the roster on a grid, each side's cursor and picks drawn large on its side. Each
// side picks a legend, then an assist (or none). In Versus both players pick at once, each with their own
// keys or pad; in the one-player modes player 1 picks both sides in turn.
const COLS = 5, RAND = KEYS.length, NONE = KEYS.length + 1, ROWS = Math.max(1, Math.ceil(KEYS.length / COLS));
const sel = { mode: 'cpu', p: { A: null, B: null }, hist: [], go: 0 };
const MODE_NAME = { cpu: 'Versus CPU', vs: 'Versus 2P', training: 'Training', watch: 'Watch' };
const selSide = cur => ({ cur, ph: 'pt', pt: null, as: null });
const selActive = () => (sel.mode === 'vs' ? null : sel.p.A.ph !== 'done' ? 'A' : sel.p.B.ph !== 'done' ? 'B' : null);
const selDone = () => sel.p.A.ph === 'done' && sel.p.B.ph === 'done';
const hasAssist = s => !(sel.mode === 'training' && s === 'B');
const selLive = s => sel.p[s].ph !== 'done' && (sel.mode === 'vs' || selActive() === s);
function whoOf(mode, s) {
  if (mode === 'online') return NET && NET.local === s ? 'You' : netName(s);
  if (mode === 'vs') return s === 'A' ? 'Player 1' : 'Player 2';
  if (mode === 'watch') return s === 'A' ? 'CPU 1' : 'CPU 2';
  if (mode === 'training') return s === 'A' ? 'You' : 'Dummy';
  return s === 'A' ? 'You' : 'CPU';
}
const tagOf = s => (sel.mode === 'vs' ? (s === 'A' ? '1P' : '2P') : sel.mode === 'watch' ? (s === 'A' ? 'C1' : 'C2') : sel.mode === 'training' ? (s === 'A' ? 'You' : 'Dmy') : (s === 'A' ? 'You' : 'CPU'));
function openSelect(mode, keep) {
  if (!KEYS.length) return openTitle();
  quitBattle(); setScreen('select');
  clearTimeout(sel.go);
  const prev = keep && sel.mode === mode && sel.last;
  sel.mode = mode; sel.hist = [];
  const at = k => Math.max(0, KEYS.indexOf(k));
  sel.p.A = selSide(prev ? at(prev.A.pt) : 0); sel.p.B = selSide(prev ? at(prev.B.pt) : Math.min(COLS, KEYS.length) - 1);
  for (const u of Object.values(units)) u.g.visible = false;
  screenKeys = selKeys;
  renderSelect();
}
function selHead() {
  if (sel.mode === 'vs') return ['Choose your legends', 'Each player picks a legend, then an assist. Player 1: WASD and J. Player 2: arrows and Enter.'];
  const s = selActive();
  if (!s) return [MODE_NAME[sel.mode], 'Ready'];
  const P = sel.p[s], yours = s === 'A' && sel.mode !== 'watch';
  if (P.ph === 'pt') {
    if (yours) return ['Choose your legend', 'The one you play. One health bar.'];
    return [sel.mode === 'training' ? 'Choose the dummy' : sel.mode === 'watch' ? `Choose ${whoOf('watch', s)}` : 'Choose your rival', sel.mode === 'training' ? 'Who stands across from you.' : 'Or Random for a surprise.'];
  }
  return [yours ? 'Choose your assist' : `Choose ${sel.mode === 'watch' ? whoOf('watch', s) + '’s' : 'the CPU’s'} assist`, 'They jump in on the Assist button, with no health bar. Or No assist.'];
}
function kitInfo(k, asAssist) {
  const d = ROSTER[k];
  if (asAssist) return `<div class="ki"><div class="kh">${esc(nameOf(units[k]))} as an assist</div><p><b>${esc(d.assist.name)}</b> ${esc(d.assist.desc)}</p>
    <div class="kh">Chase</div><p>${(d.chase || []).map(x => `${chip(x.on)}<i>→</i>${chip(x.to)} ${esc(x.name)}`).join('<br>')}</p></div>`;
  // (a move with no command of its own, an empowered version or a landing wave, is reached through its parent: not listed)
  const C = units[k].C, sp = C.list.filter(m => (m.kind === 'special' || m.kind === 'super' || m.type === 'grab') && !m.only && !m.noList && m.cmds.length).sort(byCmd).slice(0, 7);
  return `<div class="ki">
    <div class="ks"><span>HP <b>${d.hp}</b></span>${d.defMod && d.defMod !== 1 ? `<span>Damage taken <b>×${d.defMod}</b></span>` : ''}${d.archetype ? `<span>${esc(d.archetype)}</span>` : ''}</div>
    <ul class="kt">${traitsOf(d).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <div class="kh">Specials</div><ul class="ksp">${sp.map(m => `<li><kbd>${cmdHTML(m.cmds[0])}</kbd><b>${esc(m.name)}</b>${m.kind === 'super' ? ' <b class="chip plain">Overdrive</b>' : m.onHit && m.onHit.state ? ' ' + chip(m.onHit.state) : m.type === 'grab' ? ' <b class="chip plain">Grab</b>' : ''}</li>`).join('')}</ul></div>`;
}
// a panel that fails to draw is left out (reported on the console), never the whole screen: the select screen keeps working
function kitSafe(k, asAssist) { try { return kitInfo(k, asAssist); } catch (e) { console.error('kit info', k, e); return ''; } }
// how a character moves, in a few words
function traitsOf(d) {
  const mv = { ...MOVE_DEF, ...(d.move || {}) }, t = [];
  t.push({ run: 'Run dash', step: 'Step dash', blink: 'Teleport dash', none: 'No forward dash' }[mv.dash] || 'Dash');
  t.push(mv.bd ? 'Heavy backdash' : { hop: 'Hop backdash', flip: 'Flip backdash', blink: 'Teleport backdash', none: 'No backdash' }[mv.backdash] || 'Backdash');
  if (mv.jumps > 1) t.push(mv.jumps > 2 ? `${mv.jumps - 1} air jumps` : 'Double jump');
  t.push(mv.airdash ? (mv.airdash > 1 ? `${mv.airdash} air dashes` : 'Air dash') : 'No air dash');
  if (d.size && (d.size.h > 1.15 || d.size.w > 1.15)) t.push('Huge body');
  if (mv.guard === 'strong') t.push('Strong guard');
  if (d.resource) t.push(d.resource.name + ' gauge');
  return t;
}
// a command as arrows and buttons: 236A as ↓↘→A, [4]6C as [←]→C, j.2C as j.↓C
function cmdHTML(c) {
  if (!c) return '';
  let s = c.air ? 'j.' : c.prox === 'c' ? 'close ' : c.prox === 'f' ? 'far ' : '';
  const mo = c.motion;
  if (mo && mo.type === 'btnseq') return esc(mo.steps.map(t => (t.dir ? GLYPH[t.dir] : '') + (t.b || '')).join(' › '));
  if (mo) s += mo.type === 'charge' ? `[${GLYPH[mo.from]}]${GLYPH[mo.to]}` : mo.type === 'spin' ? (mo.turns > 1 ? '720° ' : '360° ') : mo.name.split('').map(n => GLYPH[n]).join('');
  else if (c.dir && c.dir !== 5) s += GLYPH[c.dir];
  s += c.hold ? `[${c.btns[0]}]` : c.rel ? `release ${c.btns[0]}` : c.btns.join('+');
  return esc(s);
}
const KORDER = { normal: 0, command: 1, dust: 2, throw: 3, shield: 4, special: 5, ex: 6, super: 7 };
const byCmd = (a, b) => (KORDER[a.kind] ?? 5) - (KORDER[b.kind] ?? 5) || ((a.cmds[0] || {}).motion ? 1 : 0) - ((b.cmds[0] || {}).motion ? 1 : 0) || (STRENGTH[a.btn] || 0) - (STRENGTH[b.btn] || 0);
function bigSide(s) {
  const P = sel.p[s], cls = s === 'A' ? 'ally' : 'foe';
  const hover = selLive(s) && P.cur < RAND ? KEYS[P.cur] : null;
  const main = P.ph === 'pt' ? hover : P.pt;
  // (the assist pick: a legend can't be their own assist, so the cursor resting on the one just picked previews nothing)
  const as = P.ph === 'as' ? ((hover !== P.pt && hover) || (P.cur === NONE ? 'none' : null)) : P.as || (P.ph === 'done' && hasAssist(s) ? 'none' : null);
  if (!main) return `<div class="bs ${cls} empty"><div class="bimg"><span>?</span></div><div class="bw">${esc(whoOf(sel.mode, s))}</div><div class="bn">${P.ph === 'pt' && selLive(s) && P.cur === RAND ? 'Random' : ''}</div></div>`;
  const d = ROSTER[main];
  const fig = as ? `<figure class="bas">${as === 'none' ? '<span>No assist</span>' : `<img alt="" src="${bodies[as] || portraits[as]}"><figcaption>+ ${esc(nameOf(units[as]))}</figcaption>`}</figure>` : '';
  const info = P.ph === 'as' && hover && hover !== P.pt ? kitSafe(hover, true) : kitSafe(main, false);
  return `<div class="bs ${cls}"><div class="bimg"><img alt="" src="${bodies[main] || portraits[main]}">${fig}</div><div class="bw">${esc(whoOf(sel.mode, s))}</div><div class="bn">${esc(d.name)}</div><div class="bt">${esc(d.title)} · ${esc(d.role)}</div>${info}</div>`;
}
function tile(i) {
  const cur = ['A', 'B'].filter(s => selLive(s) && sel.p[s].cur === i);
  const cls = 'sg' + cur.map(s => ' cur' + s).join('');
  if (i === RAND) return `<button type="button" class="${cls} sx" data-i="${i}" aria-label="Random"><b>?</b><span>Random</span></button>`;
  if (i === NONE) return `<button type="button" class="${cls} sx ${['A', 'B'].some(s => sel.p[s].ph === 'as') ? '' : 'off'}" data-i="${i}" aria-label="No assist"><b>–</b><span>No assist</span></button>`;
  const k = KEYS[i], tags = [];
  for (const s of ['A', 'B']) { const P = sel.p[s], c = s === 'A' ? 'ally' : 'foe'; if (P.pt === k) tags.push(`<em class="${c}">${tagOf(s)}</em>`); if (P.as === k) tags.push(`<em class="${c} a">${tagOf(s)}+</em>`); }
  return `<button type="button" class="${cls}" data-i="${i}" aria-label="${esc(ROSTER[k].name)}, ${esc(ROSTER[k].title)}"><img alt="" src="${portraits[k]}"><span>${esc(nameOf(units[k]))}</span>${tags.length ? `<div class="tg">${tags.join('')}</div>` : ''}</button>`;
}
function slotRow(s) {
  const P = sel.p[s], im = k => `<img alt="${esc(ROSTER[k].name)}" src="${portraits[k]}">`;
  return `<div class="ss ${s === 'A' ? 'ally' : 'foe'}"><span>${esc(whoOf(sel.mode, s))}</span>${P.pt ? im(P.pt) : '<i></i>'}${hasAssist(s) ? `<small>+</small>${P.as ? im(P.as) : P.ph === 'done' ? '<i class="none">–</i>' : '<i></i>'}` : ''}</div>`;
}
function renderSelect() {
  const el = $('#select'), [h, sub] = selHead(); el.dataset.mode = sel.mode;
  const hint = sel.mode === 'vs'
    ? `<b>P1</b> ${dirsKbd(1)} move · ${kbdOf(1, 'A')} pick · ${kbdOf(1, 'B')} undo &nbsp; <b>P2</b> ${dirsKbd(2)} move · ${kbdOf(2, 'A')} pick · ${kbdOf(2, 'B')} undo &nbsp; <kbd>Esc</kbd> back`
    : '<kbd>←↑↓→</kbd> move · <kbd>Enter</kbd> pick · <kbd>Esc</kbd> undo · <kbd>R</kbd> random · <kbd>M</kbd> move list';
  el.innerHTML = `<header class="sh"><button type="button" class="sback" aria-label="Back">‹</button><div><h2>${esc(h)}</h2><p>${esc(sub)}</p></div><span class="smode">${MODE_NAME[sel.mode]}</span></header>
    <div class="smain">${bigSide('A')}<div class="smid"><div class="sgrid">${KEYS.map((k, i) => tile(i)).join('')}</div><div class="sgx">${tile(RAND)}${tile(NONE)}</div>
      <div class="sslots">${slotRow('A')}${slotRow('B')}</div><p class="skeys">${hint}</p></div>${bigSide('B')}</div>`;
  const clickSide = () => (sel.mode === 'vs' ? (sel.p.A.ph !== 'done' ? 'A' : 'B') : selActive());
  el.querySelectorAll('.sg').forEach(b => {
    b.onclick = () => { sfx.unlock(); const s = clickSide(); if (!s || sel.p[s].ph === 'done') return; sel.p[s].cur = +b.dataset.i; selPick(s); };
    b.onpointerenter = e => { const s = clickSide(); if (e.pointerType === 'mouse' && s && sel.p[s].ph !== 'done' && sel.p[s].cur !== +b.dataset.i) { sel.p[s].cur = +b.dataset.i; renderSelect(); } };
  });
  el.querySelector('.sback').onclick = () => selBack(clickSide() || 'A');
  // the keyboard focus follows a one-player cursor
  const s = selActive(), ae = document.activeElement;
  if (s && (!ae || ae === document.body || el.contains(ae))) { const c = el.querySelector('.sg.cur' + s); if (c && !(ae && ae.classList.contains('sback'))) c.focus({ preventScroll: true }); }
}
const gridPos = i => (i < RAND ? [Math.floor(i / COLS), i % COLS] : i === RAND ? [ROWS, 1] : [ROWS, 3]);
const rowLen = r => Math.min(COLS, KEYS.length - r * COLS);           // the last row of legends can be short
const gridAt = (r, c) => (r < ROWS ? r * COLS + Math.min(c, rowLen(r) - 1) : c <= 2 ? RAND : NONE);
function selMove(s, dx, dy) {
  const P = sel.p[s]; if (!selLive(s)) return;
  let [r, c] = gridPos(P.cur);
  if (dy) r = (r + dy + ROWS + 1) % (ROWS + 1);
  if (dx) { if (r === ROWS) { P.cur = P.cur === RAND ? NONE : RAND; sfx.ui(); renderSelect(); return; } c = (c + dx + rowLen(r)) % rowLen(r); }
  P.cur = gridAt(r, c); sfx.ui(); renderSelect();
}
function selDeny(s) { const c = $('#select').querySelector('.sg.cur' + s); if (c) { c.classList.remove('deny'); void c.offsetWidth; c.classList.add('deny'); } }
function selPick(s, rand) {
  const P = sel.p[s]; if (!P || P.ph === 'done') return;
  let i = rand ? RAND : P.cur;
  if (i === RAND) { const pool = KEYS.map((_, j) => j).filter(j => P.ph !== 'as' || KEYS[j] !== P.pt); if (!pool.length) return selDeny(s); i = pool[Math.floor(rnd() * pool.length)]; }
  if (P.ph === 'pt') {
    if (i === NONE) return selDeny(s);
    P.pt = KEYS[i]; P.ph = hasAssist(s) ? 'as' : 'done';
  } else {
    if (i !== NONE && KEYS[i] === P.pt) return selDeny(s);
    P.as = i === NONE ? null : KEYS[i]; P.ph = 'done';
  }
  sel.hist.push(s); sfx.ui();
  // in a one-player mode the cursor carries over to the other side
  if (sel.mode !== 'vs' && s === 'A' && P.ph === 'done') sel.p.B.cur = P.cur === NONE ? sel.p.B.cur : P.cur;
  renderSelect();
  if (selDone()) { clearTimeout(sel.go); sel.go = setTimeout(() => { if (screen === 'select' && selDone()) { sel.last = { A: { ...sel.p.A }, B: { ...sel.p.B } }; startMatch({ mode: sel.mode, A: { pt: sel.p.A.pt, as: sel.p.A.as }, B: { pt: sel.p.B.pt, as: sel.p.B.as } }); } }, 520); }
}
function selUndo(s) {
  const P = sel.p[s];
  if (P.ph === 'done') { if (hasAssist(s)) { P.ph = 'as'; P.as = null; } else { P.ph = 'pt'; P.pt = null; } }
  else if (P.ph === 'as') { P.ph = 'pt'; P.pt = null; }
  else return false;
  const i = sel.hist.lastIndexOf(s); if (i >= 0) sel.hist.splice(i, 1);
  clearTimeout(sel.go);
  return true;
}
function selBack(s) {
  if (sel.mode !== 'vs') { const last = sel.hist[sel.hist.length - 1]; if (!last) return openTitle(); selUndo(last); }
  else if (!selUndo(s)) { if (sel.hist.length) return; return openTitle(); }
  sfx.ui(); renderSelect();
}
// Keys on the select screen are the menu keys (menuAct). In Versus each key moves its own player's cursor:
// a bound key goes to whoever holds it; an unbound arrow, Enter or Backspace to player 2, an unbound R or
// Space to player 1. M opens the move list.
function selKeys(e) {
  const k = e.code;
  if (k === 'KeyM' && !e.repeat) { const s = selActive() || 'A', c = sel.p[s].cur; openMoves(KEYS[c < RAND ? c : 0]); return; }
  // the focus may sit on a button outside the grid (back); Enter presses that one
  const ae = document.activeElement;
  if ((k === 'Enter' || k === 'Space') && ae && ae.tagName === 'BUTTON' && $('#select').contains(ae) && !ae.classList.contains('sg')) return;
  const a = menuAct(e); if (!a) return;
  let s;
  if (sel.mode === 'vs') {
    if (k === 'Escape' && !e.pad) { e.preventDefault(); if (!e.repeat) { const last = sel.hist[sel.hist.length - 1]; if (last) { selUndo(last); sfx.ui(); renderSelect(); } else openTitle(); } return; }
    const pl = e.pad ? e.pl : KMAP[k] ? KMAP[k].pl : k === 'KeyR' || k === 'Space' ? 1 : 2;
    s = pl === 1 ? 'A' : 'B';
  } else s = selActive() || sel.hist[sel.hist.length - 1] || 'A';
  if (DXY[a]) { e.preventDefault(); selMove(s, DXY[a][0], DXY[a][1]); return; }
  if (e.repeat) return;
  if (a === 'ok') { e.preventDefault(); selPick(s); return; }
  if (a === 'back') { e.preventDefault(); selBack(s); return; }
  if (a === 'rand') { e.preventDefault(); selPick(s, true); }
}

/* ------------------------------------------------------------ versus -- */
function vsSplash(cfg) {
  return new Promise(res => {
    const el = $('#vs');
    const side = (s, cls) => { const P = cfg[s]; return `<div class="vr ${cls}"><figure class="main"><img alt="" src="${bodies[P.pt] || portraits[P.pt]}"><figcaption>${esc(ROSTER[P.pt].name)}<span>${esc(whoOf(cfg.mode, s))}</span></figcaption></figure>${P.as ? `<figure class="sub"><img alt="" src="${bodies[P.as] || portraits[P.as]}"><figcaption>+ ${esc(nameOf(units[P.as]))}</figcaption></figure>` : ''}</div>`; };
    el.innerHTML = side('A', 'ally') + '<div class="vv">VS</div>' + side('B', 'foe');
    el.classList.add('show'); sfx.state('launch');
    let done = false;
    const fin = () => { if (done) return; done = true; el.classList.remove('show'); popKeys(k); el.onclick = null; clearTimeout(t); res(); };
    const k = pushKeys(e => { const a = menuAct(e); if (!e.repeat && (a === 'ok' || a === 'back')) { e.preventDefault(); fin(); } });
    el.onclick = fin;
    const t = setTimeout(fin, 2200);
  });
}

/* --------------------------------------------------------------- pause -- */
const DUMMY = { stand: 'Stand', guard: 'Guard all', fd: 'Faultless Defense', crouch: 'Crouch guard', jump: 'Jump', cpu: 'Fight back' };
function togglePause(on = !pauseOn) {
  if (battle && battle.mode === 'online') { if (on && NET && NET.menu) NET.menu(); return; }   // an online fight can't be paused
  if (!battle || battle.over || on === pauseOn) return;
  pauseOn = on; document.body.classList.toggle('paused', on);
  clearInput();
  if (on) { sfx.ui(); renderPause(); } else { $('#pause').classList.remove('show'); popKeys(pauseKeys); }
}
function pauseKeys(e) {
  if (!e.repeat && (e.code === 'Escape' || e.code === 'Backspace' || isPause(e.code))) { e.preventDefault(); togglePause(false); return; }
  navKeys(e, $('#pause'));
}
function renderPause() {
  const el = $('#pause'), tr = battle && battle.training, mode = battle.mode;
  el.innerHTML = `<div class="pc" role="dialog" aria-label="Paused"><h2>Paused</h2>
    <button type="button" data-p="resume">Resume</button>
    <button type="button" data-p="moves">Move list</button>
    <button type="button" data-p="keys">Controls<span>Change your keys and pad buttons</span></button>
    <button type="button" data-p="how">How to play</button>
    ${tr ? `<button type="button" data-p="dummy">Dummy: <b>${DUMMY[settings.dummy || 'stand']}</b></button>
      <button type="button" data-p="tech">Dummy techs: <b>${settings.dummyTech ? 'On' : 'Off'}</b><span>Air tech, quick rise, throw tech</span></button>
      <button type="button" data-p="tfill">Tension: <b>${settings.tensionFill !== false ? 'Refills' : 'Normal'}</b></button>
      <button type="button" data-p="thp">Your health: <b>${settings.trainHp === 'low' ? '25%' : 'Full'}</b><span>Refills to this; 25% opens low-health moves</span></button>
      <button type="button" data-p="reset">Reset positions</button>` : ''}
    ${mode === 'cpu' || tr ? `<button type="button" data-p="auto">Auto: <b>${settings.auto ? 'On' : 'Off'}</b><span>The CPU plays you</span></button>` : ''}
    ${mode === 'watch' ? `<button type="button" data-p="speed">Speed: <b>${settings.speed}×</b></button>` : ''}
    <button type="button" data-p="sound">Sound: <b>${settings.sound ? 'On' : 'Off'}</b></button>
    ${tr ? '' : '<button type="button" data-p="restart">Restart match</button>'}
    <button type="button" data-p="select">Character select</button>
    <button type="button" data-p="title" class="ghost">Quit to main menu</button></div>`;
  el.classList.add('show');
  if (!keyStack.includes(pauseKeys)) pushKeys(pauseKeys);
  el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const p = b.dataset.p; sfx.ui();
    if (p === 'resume') return togglePause(false);
    if (p === 'moves') return openMoves(battle.u.A.key);
    if (p === 'how') return openControls();
    if (p === 'keys') return openBinds();
    if (p === 'auto') { settings.auto = !settings.auto; syncControls(); save(); }
    if (p === 'speed') { settings.speed = settings.speed >= 3 ? 1 : settings.speed + 1; syncControls(); save(); }
    if (p === 'sound') { settings.sound = !settings.sound; syncControls(); save(); }
    if (p === 'dummy') { const ks = Object.keys(DUMMY); settings.dummy = ks[(ks.indexOf(settings.dummy || 'stand') + 1) % ks.length]; save(); }
    if (p === 'tech') { settings.dummyTech = !settings.dummyTech; save(); }
    if (p === 'tfill') { settings.tensionFill = settings.tensionFill === false; save(); }
    if (p === 'thp') { settings.trainHp = settings.trainHp === 'low' ? 'full' : 'low'; save(); }
    if (p === 'reset') { trainingPlace(); return togglePause(false); }
    if (p === 'restart') return startMatch(battle.cfg);
    if (p === 'select') return openSelect(battle.mode, true);
    if (p === 'title') return openTitle();
    renderPause(); const nb = $('#pause').querySelector(`[data-p="${p}"]`); if (nb) nb.focus();
  });
  focusIn(el.querySelector('button'));
}

/* ---------------------------------------------------------- move list -- */
// every move, from the character's data: its command, what it does, and its frame data
const ONHIT = { launch: 'Launch', lift: 'Lift', down: 'Knockdown', reel: 'Knockback' };
function moveTags(m, C) {
  const t = [], oh = m.onHit || {};
  if (m.ultimate) t.push(`Ultimate · ${m.cost} Tension`);
  else if (m.kind === 'super') t.push(`Overdrive · ${m.cost} Tension`);
  else if (m.kind === 'ex') t.push(`EX · ${m.cost} Tension`);
  else if (m.cost) t.push(`${m.cost} Tension`);
  if (m.res && m.res.cost) t.push(`${m.res.cost} ${(C.res || 'gauge')}`);
  if (m.stance) t.push(`In ${m.stance} stance`);
  if (m.only === 'shield') t.push('Right after a successful Shield');
  if (m.low) t.push('Low'); if (m.oh) t.push('Overhead'); if (m.unblock) t.push('Unblockable');
  if (m.kind === 'throw' || m.type === 'grab') t.push(m.type === 'grab' ? (m.grabAir ? 'Anti-air command grab' : 'Command grab · can’t be teched') : 'Throw');
  if (m.airOnly) t.push('Only hits airborne rivals');
  if (m.capture) t.push('Hit-grab');
  if (m.quake) t.push('Ground shockwave · knocks down anyone on the ground, full screen');
  if (m.type === 'reflect') t.push('Reflects projectiles');
  // the cyber bruiser's systems: an absorb stance, charge levels, Overhealth, the Tempered versions, the aimed landing
  if (m.type === 'absorb') t.push('Absorbs strikes and projectiles from the front (not throws)');
  if (m.hold && m.hold.lv && m.hold.lv.length) t.push(`Hold ${m.hold.btn}: ${m.hold.lv.map(L => L.name).filter(Boolean).join(', ')}`);
  if (m.ohGain) t.push('Overhealth on hit');
  if (m.empower && C.moves[m.empower]) t.push('With a full Temper: ' + C.moves[m.empower].name);
  if (m.type === 'meteor') t.push('Aimed landing: left and right move the ring, A / B / C drop it, E brings it back');
  if (m.proj === 'barrier') t.push(`Advancing barrier · ${(m.multi && m.multi.hits) || 1} hits · eats projectiles`);
  if (m.leap) t.push(m.leap.vx < 0 ? 'Jumps back' : 'Jumps forward');
  if (m.type === 'summon' && C.beasts && C.beasts[m.beast]) {
    const b = C.beasts[m.beast], h = b.hit || {};
    t.push('Creature' + (h.hits > 1 ? ` · ${h.hits} hits` : '') + (h.guard === 'low' ? ' · low' : h.guard === 'high' ? ' · overhead' : ''));
    if (b.hold) t.push(`Hold ${b.hold.btn}: it waits (up to ${b.hold.max}f)`);
    if (b.cmd) t.push('6E sends it');
    if (m.absorb) t.push('Takes back every creature out');
  }
  if (m.need) t.push(m.need === 'recall' ? 'Takes back what hasn’t struck: a stock back' : 'Sends what is waiting');
  if (m.inst) t.push(`Install · ${Math.round(m.inst / 60)} s`);
  if (m.scene && m.type !== 'grab') t.push('Cinematic if it hits');
  if (m.res && m.res.gain) t.push(`+${m.res.gain} ${(C.res || 'gauge')}`);
  if (m.noRC) t.push('No Roman Cancel once it connects');
  if (m.fallback) t.push('Without the Tension: ' + (C.moves[m.fallback] ? C.moves[m.fallback].name : m.fallback));
  if (m.type === 'shot') t.push(m.n > 1 ? `${m.n} projectiles` : 'Projectile');
  if (projMove(m)) t.push('One out at a time');
  if (m.hits > 1) t.push(`${m.hits} hits`);
  if (oh.launch) t.push(oh.launch[1] >= 9 ? 'Launches' : oh.launch[1] > 0 ? 'Lifts' : 'Spikes');
  if (oh.kd) t.push(oh.kd === 'hard' ? 'Hard knockdown' : 'Knockdown');
  if (oh.gb) t.push('Ground bounce'); if (oh.wb) t.push('Wall bounce'); else if (m.onWall && m.onWall.wb) t.push('Wall bounce in the corner (in a combo)'); if (oh.ws) t.push('Wall splat'); else if (m.onWall && m.onWall.ws) t.push('Wall splat in the corner (in a combo)'); if (oh.crumple) t.push('Crumple');
  if (oh.state) t.push('→ ' + ONHIT[oh.state]);
  if (isOtg(m)) t.push('OTG');
  if (m.invW) { const w = m.invW; if (w.strike) t.push(`Invincible ${w.strike[0]}–${w.strike[1]}f`); else if (w.air) t.push(`Air-invincible ${w.air[0]}–${w.air[1]}f`); if (w.throw && !w.strike) t.push('Throw-invincible'); if (w.proj) t.push('Projectile-invincible'); }
  if (m.invW && m.invW.upper) t.push(`Upper-body invincible ${m.invW.upper[0]}–${m.invW.upper[1]}f`);
  if (m.invW && m.invW.low) t.push(`Beats lows ${m.invW.low[0]}–${m.invW.low[1]}f`);
  if (m.armorW) t.push((m.armorW.hits > 1 ? `${m.armorW.hits}-hit armour` : 'Armour') + ` ${m.armorW.from}–${m.armorW.to}f` + (m.armorW.lows === false ? ' (not against lows)' : ''));
  if (m.kara) t.push(`Kara cancel: its first ${m.kara}f cancel into specials`);
  if (m.lowProfile) t.push('Low profile');
  if (m.hold) t.push('Hold to charge');
  if (m.cancel.jc) t.push('Jump cancel');
  if (m.homing) t.push('Homing jump on hit');
  if (m.rapid > 1) t.push(`Repeats ×${m.rapid}`);
  if (Array.isArray(m.follow)) t.push('Then: ' + m.follow.map(id => C.moves[id] ? `${cmdText(C.moves[id].cmds[0])} ${C.moves[id].name}` : id).join(', '));
  // Halcyon: Streaks, cooldowns, the wall, his installs and their own table, the reflect's windows
  if (m.streak) t.push('Passes through · ends facing the rival');
  if (m.cool) t.push(`Cooldown ${m.cool}f` + (m.coolFree ? ' · ignores it' : ''));
  if (m.wallOnly) t.push('From the wall');
  if (m.airAfter) { const w = { acancel: 'a Slam cancel', rj: 'a rocket jump', rise: 'a rising hit', follow: 'a launcher' }; t.push('Only in the air after ' + [].concat(m.airAfter).map(k => w[k] || k).join(' or ')); }
  if (m.airMax) t.push(m.airMax === 2 ? 'Twice a jump' : `${m.airMax} times a jump`);
  if (m.formStart) t.push(`Install · ${Math.round(m.formStart.dur / 60)} s` + (m.formStart.noProj ? ' · no projectiles' : ''));
  if (m.formEnd) t.push('Spends what is left: damage grows with the time remaining');   // the install's own moves sit under its heading
  if (m.type === 'refill') t.push('Refills the Dash Charge · halves the reflect cooldown');
  if (m.perfect) t.push(`Perfect: first ${m.perfect}f`);
  if (m.parry) t.push(m.parry === 'counter' ? 'Counters a close strike' : 'Turns aside highs and mids from the front');
  if (m.holdAc) t.push(m.stream ? `Hold to keep firing (up to ${m.stream.max} more)` : 'Hold to keep it up');
  // Exodus: transform cancels, through walls, the gauge
  if (m.tc) t.push(m.tc === 'hit' ? 'Transform cancel (22E) on hit' : 'Transform cancel (22E)');
  if (m.pierce) t.push('Goes through a wall or a decoy');
  if (m.cgCost) t.push(`Costs ${m.cgCost} gauge`);
  if (m.cancel && m.cancel.hitOnly) t.push('Cancels on hit only');
  if (m.desc) t.unshift(m.desc);
  return t;
}
const cmdText = c => cmdHTML(c).replace(/&amp;/g, '&');
function fdText(m) {
  if (m.kind === 'shield') return `${m.stF}f · ${m.acF} active · ${m.rcF} recovery`;
  // Caprice: a cue lands a set time after E is let go, whatever his body is doing; a move whose strike is an impact
  // lands its gathering time after the move's start-up
  if (m.type === 'impact') return m.only ? `lands ${m.stF}f after the release · ${m.acF} active · ${m.rcF}f before the next` : `${m.stF}f, then ${m.impSt ?? 6}f to land · ${m.impAc ?? 4} active · ${m.rcF} recovery`;
  if (m.only === 'aim') return 'At once';
  const f = frameData(m), sg = v => (v == null ? '–' : v > 0 ? '+' + v : String(v));
  return `${f.startup}f · ${f.active} active · ${f.recovery} recovery${f.onBlock != null ? ` · ${sg(f.onBlock)} on block` : ''}${f.onHit != null ? ` · ${sg(f.onHit)} on hit` : ''}`;
}
function movesHTML(k) {
  const d = ROSTER[k], C = units[k].C;
  const forms0 = {}; for (const m of C.list) if (m.formStart) forms0[m.formStart.kind] = m.formStart.name;   // an install's own table gets its own section
  const row = m => ({ in: m.cmds.map(cmdHTML).join(' / '), name: m.name, tags: moveTags(m, { ...C, res: d.resource && d.resource.name }), fd: fdText(m) });
  const tbl = ms => `<table class="mt"><tbody>${ms.filter(m => !m.noList).sort(byCmd).map(row).map(r => `<tr><th><kbd>${r.in}</kbd></th><td><b>${esc(r.name)}</b>${r.tags.length ? `<span>${r.tags.map(esc).join(' · ')}</span>` : ''}<span class="fd">${esc(r.fd)}</span></td></tr>`).join('')}</tbody></table>`;
  // an install's own move table (Halcyon's Jade Wings) gets its own section, so its moves don't mix with the normals
  const L0 = C.list, L = L0.filter(m => !m.form || m.formStart), ground = L.filter(m => ['normal', 'command'].includes(m.kind) && !m.air && !m.only && !m.need), crit = L.filter(m => m.need), air = L.filter(m => ['normal', 'command'].includes(m.kind) && m.air);
  const uni = L.filter(m => ['throw', 'dust', 'shield'].includes(m.kind) || m.only === 'shield');
  const sp = L.filter(m => (['special', 'ex'].includes(m.kind) && m.only !== 'shield') || (m.type === 'buff' && m.kind !== 'super')), su = L.filter(m => m.kind === 'super');
  // the dual-form fighter: each body's own table under its own heading, and what both share
  const AF = d.altForm, fn = d.formName || 'Base', anyF = m => m.anyForm && !m.form;
  const two = (ttl, ms) => AF ? `<h4>${esc(fn)} · ${ttl}</h4>${tbl(ms.filter(m => !m.altForm && !anyF(m)))}<h4>${esc(AF.name)} · ${ttl}</h4>${tbl(ms.filter(m => m.altForm))}` : `<h4>${ttl}</h4>${tbl(ms)}`;
  const both = AF ? L.filter(m => anyF(m) && (['special', 'ex', 'super'].includes(m.kind))) : [];
  const formSecs = Object.entries(forms0).map(([fk, nm]) => [nm, L0.filter(m => m.form === fk && !m.formStart)]).filter(([, ms]) => ms.length).map(([nm, ms]) => `<h4>${esc(nm)}</h4>${tbl(ms)}`).join('');
  // Palimpsest's copies: one a rival (their replication profile), the rival in this match marked
  const foeK = battle && battle.duel && battle.duel.f && ['A', 'B'].map(sd => battle.duel.f[sd]).find(G => G && G.u.key !== k), rivalK = foeK && foeK.u.key;
  const reps = d.analysis ? L0.filter(m => m.repOf && !m.repEx) : [];
  const repSec = reps.length ? `<h4>Replication <span>236E once Analysis is full · 236A+E the EX</span></h4><table class="mt"><tbody>${reps.map(m => `<tr${m.repOf === rivalK ? ' class="cur"' : ''}><th><kbd>${esc(m.repOf === 'any' ? 'Anyone else' : (ROSTER[m.repOf] || {}).name || m.repOf)}</kbd></th><td><b>${esc(m.name)}${m.repOf === rivalK ? ' · this rival' : ''}</b><span>${esc(m.desc || '')}</span><span class="fd">${esc(fdText(m))}</span></td></tr>`).join('')}</tbody></table>` : '';
  const tech = d.techniques && d.techniques.length ? `<h4>Techniques</h4><table class="mt"><tbody>${d.techniques.map(x => `<tr><th><kbd>${esc(x.cmd)}</kbd></th><td><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></td></tr>`).join('')}</tbody></table>` : '';
  const noFwd = ({ ...MOVE_DEF, ...(d.move || {}) }).dash === 'none';
  const info = [d.archetype, ...traitsOf(d)].filter(Boolean).map(esc).join(' · ');
  return `<div class="mh"><img alt="" src="${portraits[k]}"><div><h3>${esc(d.name)}</h3><p>${esc(d.title)} · ${info}</p>${d.strengths ? `<p class="sw"><b>Strengths</b> ${esc(d.strengths)} · <b>Weaknesses</b> ${esc(d.weaknesses || '')}</p>` : ''}</div></div>
    <div class="mcols"><section>${two('Normals', ground)}${two('Air normals', air)}</section>
    <section>${crit.length ? `<h4>Creature commands</h4>${tbl(crit)}` : ''}${two('Specials', sp)}${su.length ? two('Overdrives', su) : ''}${both.length ? `<h4>Both forms</h4>${tbl(both)}` : ''}${formSecs}${repSec}${tech}</section>
    <section>${two('Universal', uni)}
      <h4>System</h4><table class="mt"><tbody>
        ${noFwd ? `<tr><th><kbd>${GLYPH[4]}+A+B</kbd></th><td><b>Backdash</b><span>Or ${GLYPH[4]}${GLYPH[4]} · no forward dash</span></td></tr>` : `<tr><th><kbd>A+B</kbd></th><td><b>Dash</b><span>Or ${GLYPH[6]}${GLYPH[6]} / ${GLYPH[4]}${GLYPH[4]}</span></td></tr>`}
        <tr><th><kbd>A+B+C</kbd></th><td><b>Roman Cancel</b><span>50 Tension · Red on contact, Purple on whiff, Blue in neutral, Yellow in blockstun</span></td></tr>
        <tr><th><kbd>A+D</kbd></th><td><b>Psych Burst</b><span>Full Burst gauge · breaks a combo; Gold Burst in neutral fills Tension</span></td></tr>
        <tr><th><kbd>${GLYPH[4]}+D</kbd></th><td><b>Faultless Defense</b><span>Hold while guarding · no chip, more pushback, blocks anything in the air · drains Tension</span></td></tr></tbody></table>
      <h4>As an assist</h4><p><b>${esc(d.assist.name)}</b> ${esc(d.assist.desc)}</p>
      <h4>Chase <span>${d.chases > 1 ? `${d.chases} times a combo` : 'once a combo'}</span></h4><p>${(d.chase || []).map(x => `${chip(x.on)}<i>→</i>${chip(x.to)} <b>${esc(x.name)}</b>`).join('<br>')}</p></section></div>`;
}
function openMoves(k) {
  if (!KEYS.length) return;
  const el = $('#moves'), back = document.activeElement;
  let cur = KEYS.includes(k) ? k : KEYS[0];
  const draw = () => {
    el.innerHTML = `<div class="mc" role="dialog" aria-label="Move list"><div class="mtop"><h2>Move list</h2><div class="mtabs">${KEYS.map(x => `<button type="button" class="mtab ${x === cur ? 'on' : ''}" data-k="${x}" aria-label="${esc(ROSTER[x].name)}" aria-pressed="${x === cur}"><img alt="" src="${portraits[x]}"></button>`).join('')}</div><button type="button" class="mx" aria-label="Close">✕</button></div>
      <div class="mbody">${movesHTML(cur)}</div><p class="mfoot"><kbd>←</kbd><kbd>→</kbd> fighter · <kbd>Esc</kbd> close · arrows are directions when facing right (they flip when you face left) · j. = in the air · [ ] = hold · frame data at 60 fps</p></div>`;
    el.querySelectorAll('.mtab').forEach(b => b.onclick = () => { cur = b.dataset.k; sfx.ui(); draw(); el.querySelector('.mtab.on').focus(); });
    el.querySelector('.mx').onclick = close;
  };
  const close = () => { el.classList.remove('show'); popKeys(keys); sfx.ui(); if (back && back.isConnected) back.focus(); };
  const keys = pushKeys(e => {
    if (e.repeat) return;
    const a = menuAct(e), [dx, dy] = DXY[a] || [0, 0];
    if (a === 'back' || e.code === 'KeyM') { e.preventDefault(); close(); return; }
    if (dx) { e.preventDefault(); cur = KEYS[(KEYS.indexOf(cur) + dx + KEYS.length) % KEYS.length]; draw(); el.querySelector('.mtab.on').focus(); return; }
    if (dy) { e.preventDefault(); el.querySelector('.mbody').scrollBy({ top: dy * 120 }); }
  });
  draw(); el.classList.add('show'); focusIn(el.querySelector('.mtab.on'));
}

/* ----------------------------------------------------------- controls -- */
// How to Play's key tables, from the player's binds
function keyRows(pl) {
  const rows = [
    [['up', 'left', 'down', 'right'], pl === 1 ? 'Move. Up jumps (again in the air: double jump; down then up: super jump). Double-tap forward or back to dash or backdash. Hold back to guard, down-back to guard low' : 'Move, jump, guard'],
    [['A', 'B', 'C'], '<b>A</b> light · <b>B</b> medium · <b>C</b> heavy'],
    [['D'], '<b>D</b>: Shield (tap) · Faultless Defense (hold with back)'],
    [['E'], '<b>E</b>: Dust (hold to charge) · down+E sweep'],
    [['S'], 'Assist'], [['rc'], 'Roman Cancel (or A+B+C)'], [['burst'], 'Psych Burst (or A+D)'],
    [['kara'], 'Kara shortcut (Bulwark): hold it and press A, B or C after a special\'s motion for 6B~ that button. Set a key for it on the Controls screen'], [['pause'], 'Pause (<kbd>Esc</kbd> always pauses)'],
  ];
  return rows.map(([as, t]) => {
    const more = as.flatMap(a => BIND.key[pl][a].filter(Boolean).slice(1)).map(c => `<kbd>${esc(kname(c))}</kbd>`);
    return `<tr><th>${as.map(a => kbdOf(pl, a)).join('')}</th><td>${t}${more.length ? `<span>Also ${more.join(' ')}</span>` : ''}</td></tr>`;
  }).join('');
}
const padSame = () => BK.PAD_ACTS.every(a => BIND.pad[1][a] === BIND.pad[2][a]);
function padRows(pl) {
  const n = a => esc(BK.padName(BIND.pad[pl][a]) || '–');
  return `<tr><th>Stick / D-pad</th><td>Move, jump, guard</td></tr><tr><th>${n('A')} · ${n('B')} · ${n('C')}</th><td>A · B · C</td></tr><tr><th>${n('D')} · ${n('E')}</th><td>D · E</td></tr><tr><th>${n('S')}</th><td>Assist</td></tr><tr><th>${n('rc')} · ${n('burst')}</th><td>Roman Cancel · Burst</td></tr><tr><th>${n('kara')}</th><td>Kara shortcut (Bulwark)</td></tr><tr><th>Start</th><td>Pause</td></tr>`;
}
function openControls() {
  const el = $('#controls'), back = document.activeElement;
  el.innerHTML = `<div class="mc" role="dialog" aria-label="How to play"><div class="mtop"><h2>How to play</h2><button type="button" class="mbtn" data-binds>Change controls</button><button type="button" class="mx" aria-label="Close">✕</button></div><div class="mbody">
    <div class="mcols c3">
      <section><h4>Player 1 · keyboard</h4><table class="mt ctl"><tbody>${keyRows(1)}</tbody></table>
        <p>In a one-player mode player 2's keys work for you too.</p></section>
      <section><h4>Player 2 · keyboard</h4><table class="mt ctl"><tbody>${keyRows(2)}</tbody></table>
        <h4>Commands</h4><p>Moves are written in <b>numpad notation</b>, facing right: 6 is forward, 4 back, 2 down, 8 up. <b>236A</b> is down, down-forward, forward + A (↓↘→A); <b>623C</b> is →↓↘ + C; <b>[4]6C</b> is hold back, then forward + C; <b>360C</b> is a full turn + C; <b>j.</b> means in the air.</p></section>
      <section><h4>Game pad${padSame() ? '' : ' · player 1'}</h4><table class="mt ctl"><tbody>${padRows(1)}</tbody></table>
        ${padSame() ? '' : `<h4>Game pad · player 2</h4><table class="mt ctl"><tbody>${padRows(2)}</tbody></table>`}
        <p>In Versus 2P the first pad is player 1 and the second player 2; a single pad plays player 2.</p>
        <h4>Touch</h4><p>The stick on the left moves, jumps and guards; the buttons on the right are A, B, C, E, D, Assist, Roman Cancel and Burst.</p></section>
    </div>
    <div class="mcols c3">
      <section><h4>The match</h4><ul class="hw">
        <li>One fighter each, <b>one health bar</b> each. Knock them out, or have more health left when the clock runs out. First to two rounds.</li>
        <li><b>Tension</b> fills as you attack and move forward. Spend 50 on a <b>Roman Cancel</b> or an <b>Overdrive</b>, 25 on an <b>EX</b> special (A+C on a special's motion). After a <b>Wall Break</b>, Positive Bonus doubles it for a while.</li>
        <li><b>Burst</b> (A+D) breaks a combo when its gauge is full: a Psych Burst while you're being hit, a Gold Burst in neutral (fills Tension if it hits).</li></ul>
        <h4>Chains and cancels</h4><ul class="hw">
        <li>Normals <b>chain</b> on contact into any normal you haven't used yet in the string: A → B → C → Dust. Going back down a strength is a <b>Reverse Beat</b>: allowed, but the combo is prorated.</li>
        <li>Normals cancel into <b>specials</b>, specials into <b>Overdrives</b>. Launchers and some air normals <b>jump cancel</b> on hit.</li>
        <li><b>Roman Cancel</b> stops whatever you're doing: Red after contact (keep the combo going), Purple on a whiff, Blue in neutral (a slowdown field), Yellow in blockstun (escape pressure). Hold a direction to dash out of it.</li></ul></section>
      <section><h4>Juggles, walls, counters</h4><ul class="hw">
        <li>Launched rivals <b>juggle</b>: jump cancel and air-combo them. A Dust that hits launches them: press up for the <b>homing jump</b>.</li>
        <li>Some hits <b>ground bounce</b>, <b>wall bounce</b> or <b>splat</b>. Hits near a wall fill its gauge; a full wall <b>breaks</b> on the next big hit, moving the fight to the middle.</li>
        <li>Hitting someone while they start or swing an attack is a <b>counter hit</b>: more hitstun, more hitstop, more damage. Heavy ones slow time.</li>
        <li>Long combos lose damage, hitstun and float the longer they run; after 8 seconds the rival techs out.</li></ul></section>
      <section><h4>Defence</h4><ul class="hw">
        <li>Hold <b>back</b> to guard (down-back for lows). Overheads beat a low guard, lows a high one. In the air you block everything but ground normals.</li>
        <li><b>Faultless Defense</b> (back + D held): no chip damage, more pushback, blocks anything in the air, drains Tension.</li>
        <li><b>Shield</b> (tap D): catch a hit as it lands, then D again for a Shield counter. In blockstun it costs 25 Tension.</li>
        <li><b>Throws</b> (B+C up close) beat guarding. Press B+C as you're grabbed to tech. Command grabs can't be teched.</li>
        <li>Soft knockdowns: press any button as you land to quick-rise or roll. Air tech in hitstun once it lets you.</li>
        <li>Your <b>assist</b> has no health bar: call them in, or mid-combo to <b>chase</b> the state the rival is in (Launch, Lift, Knockdown, Knockback).</li></ul></section>
    </div></div></div>`;
  const close = () => { el.classList.remove('show'); popKeys(keys); sfx.ui(); if (back && back.isConnected) back.focus(); };
  const keys = pushKeys(e => {
    const a = menuAct(e), ae = document.activeElement, top = [...el.querySelectorAll('.mtop button')];
    if (e.repeat && a !== 'up' && a !== 'down') return;
    if (a === 'back') { e.preventDefault(); close(); return; }
    if (a === 'ok') { e.preventDefault(); (top.includes(ae) ? ae : el.querySelector('.mx')).click(); return; }
    if (a === 'left' || a === 'right') { e.preventDefault(); const i = top.indexOf(ae); top[(i + (a === 'right' ? 1 : -1) + top.length) % top.length].focus(); return; }
    if (a === 'up' || a === 'down') { e.preventDefault(); el.querySelector('.mbody').scrollBy({ top: (a === 'down' ? 1 : -1) * 120 }); }
  });
  el.querySelector('.mx').onclick = close;
  el.querySelector('[data-binds]').onclick = () => { close(); openBinds(openControls); };
  el.classList.add('show'); focusIn(el.querySelector('.mx'));
}
const TIMERS = [99, 60, 0];
function openOptions() {
  const el = $('#controls'), back = document.activeElement;
  const draw = () => {
    el.innerHTML = `<div class="mc small" role="dialog" aria-label="Options"><div class="mtop"><h2>Options</h2><button type="button" class="mx" aria-label="Close">✕</button></div><div class="pc flat">
      <button type="button" data-o="rounds">Rounds to win: <b>${settings.rounds}</b><span>${settings.rounds === 1 ? 'One round decides it' : `Best of ${settings.rounds * 2 - 1}`}</span></button>
      <button type="button" data-o="timer">Round timer: <b>${settings.timer || '∞'}</b><span>${settings.timer ? 'More health left when it runs out wins the round' : 'No clock'}</span></button>
      <button type="button" data-o="cpu">CPU level: <b>${CPU[settings.cpu].name}</b></button>
      <button type="button" data-o="auto">Auto: <b>${settings.auto ? 'On' : 'Off'}</b><span>The CPU plays player 1 for you</span></button>
      <button type="button" data-o="speed">Watch speed: <b>${settings.speed}×</b><span>CPU against CPU</span></button>
      <button type="button" data-o="sound">Sound: <b>${settings.sound ? 'On' : 'Off'}</b></button>
      <button type="button" data-o="intros">Intros: <b>${settings.intros !== false ? 'On' : 'Off'}</b><span>${settings.intros !== false ? 'Each fighter makes an entrance before round one' : 'Straight to the fight'}</span></button>
      <button type="button" data-o="secrets">Hidden techniques: <b>${settings.secrets ? 'On' : 'Off'}</b><span>${settings.secrets ? 'Secret rituals can be performed' : 'Off for competitive play'}</span></button>
      <button type="button" data-o="marg">Margin notes: <b>${settings.marg !== false ? 'On' : 'Off'}</b><span>${settings.marg !== false ? 'Palimpsest notes what they read, absorb and copy, under the health bar' : 'No notes'}</span></button>
      <button type="button" data-o="fx">Screen shake and flashes: <b>${{ full: 'Full', low: 'Reduced', off: 'Off' }[settings.fx]}</b></button>
      <button type="button" data-o="keys">Controls<span>Change your keys and pad buttons</span></button></div></div>`;
    el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const o = b.dataset.o; sfx.unlock();
      if (o === 'keys') { close(); openBinds(openOptions); return; }
      sfx.ui();
      if (o === 'rounds') settings.rounds = settings.rounds >= 3 ? 1 : settings.rounds + 1;
      if (o === 'timer') settings.timer = TIMERS[(TIMERS.indexOf(settings.timer) + 1) % TIMERS.length];
      if (o === 'cpu') { const ks = Object.keys(CPU); settings.cpu = ks[(ks.indexOf(settings.cpu) + 1) % ks.length]; }
      if (o === 'auto') settings.auto = !settings.auto;
      if (o === 'speed') settings.speed = settings.speed >= 3 ? 1 : settings.speed + 1;
      if (o === 'sound') settings.sound = !settings.sound;
      if (o === 'intros') settings.intros = settings.intros === false;
      if (o === 'secrets') settings.secrets = !settings.secrets;
      if (o === 'marg') settings.marg = settings.marg === false;
      if (o === 'fx') { const ks = Object.keys(FX_LV); settings.fx = ks[(ks.indexOf(settings.fx) + 1) % ks.length]; }
      syncControls(); save(); draw(); el.querySelector(`[data-o="${o}"]`).focus();
    });
    el.querySelector('.mx').onclick = close;
  };
  const close = () => { el.classList.remove('show'); popKeys(keys); sfx.ui(); if (back && back.isConnected) back.focus(); };
  const keys = pushKeys(e => navKeys(e, el, close));
  draw(); el.classList.add('show'); focusIn(el.querySelector('[data-o]'));
}

/* ------------------------------------------------------------ controls -- */
// The key binder: every action's two keys and pad button, for both players. Pick a slot, then press the
// key (or pad button) for it. A key already in use moves to the new slot, and the line at the bottom says
// where it came from. Esc cancels, Backspace or Delete clears. Every change saves at once and applies
// at once, mid-match included. `after` reopens the screen this was opened from.
function openBinds(after) {
  const el = $('#controls'), back = document.activeElement;
  let cap = null, msg = '';
  const HELP = 'Pick a slot, then press a key or pad button for it. Esc cancels, Backspace clears. Changes save as you go.';
  const who = (pl, act, s) => `player ${pl} ${BK.ACT[act].name}${s === 'pad' ? ' (pad)' : s === 1 ? ' (alt key)' : ''}`;
  const isCap = (pl, a, s) => !!cap && cap.pl === pl && cap.act === a && cap.slot === s;
  const q = (pl, a, s) => `.kb[data-pl="${pl}"][data-a="${a}"][data-s="${s}"]`;
  const slot = (pl, a, s) => {
    const v = s === 'pad' ? BIND.pad[pl][a] : BIND.key[pl][a][s], on = isCap(pl, a, s);
    const lab = v == null ? '' : s === 'pad' ? BK.padName(v) : kname(v), what = s === 'pad' ? 'pad button' : s ? 'alternate key' : 'key';
    return `<button type="button" class="kb${v == null ? ' none' : ''}${on ? ' cap' : ''}" data-pl="${pl}" data-a="${a}" data-s="${s}" aria-label="Player ${pl} ${esc(BK.ACT[a].name)} ${what}: ${on ? 'waiting for a press' : lab ? esc(lab) : 'none'}">${on ? 'Press…' : lab ? esc(lab) : '–'}</button>`;
  };
  const table = pl => {
    const miss = BK.missing(BIND, pl).map(a => BK.ACT[a].name);
    return `<section><h4>Player ${pl}</h4><table class="mt bind"><thead><tr><th scope="col">Action</th><th scope="col">Key</th><th scope="col">Alt key</th><th scope="col">Pad</th></tr></thead><tbody>
      ${BK.ACTS.map(a => `<tr><th scope="row">${esc(a.name)}${a.sub ? `<span>${esc(a.sub)}</span>` : ''}</th><td>${slot(pl, a.id, 0)}</td><td>${slot(pl, a.id, 1)}</td><td>${a.dir ? '<span class="fixed">Stick, d-pad</span>' : a.id === 'pause' ? '<span class="fixed">Start</span>' : slot(pl, a.id, 'pad')}</td></tr>`).join('')}</tbody></table>
      ${miss.length ? `<p class="bwarn">No key for ${esc(miss.join(', '))}: player ${pl} can't fight on the keyboard until ${miss.length > 1 ? 'these are' : 'it is'} set.</p>` : ''}
      <button type="button" class="brst" data-reset="${pl}">Reset player ${pl} to the defaults</button></section>`;
  };
  const draw = focus => {
    const body = el.querySelector('.mbody'), top = body && el.querySelector('.bind') ? body.scrollTop : 0;
    el.innerHTML = `<div class="mc" role="dialog" aria-label="Controls"><div class="mtop"><h2>Controls</h2><button type="button" class="mx" aria-label="Close">✕</button></div>
      <div class="mbody"><div class="mcols c2">${table(1)}${table(2)}</div>
      <p class="bnote">In Versus 2P each player has their own keys and pad layout: the first pad is player 1, the second player 2, and a single pad plays player 2. In the other modes both players' keys drive you and every pad uses player 1's layout. Esc always pauses, and the arrows, Enter and Esc always work in menus. The touch controls don't change.</p></div>
      <p class="mfoot bmsg" role="status">${esc(msg || HELP)}</p></div>`;
    el.querySelector('.mbody').scrollTop = top;
    el.querySelector('.mx').onclick = close;
    el.querySelectorAll('.kb').forEach(b => b.onclick = () => { sfx.unlock(); arm(+b.dataset.pl, b.dataset.a, b.dataset.s === 'pad' ? 'pad' : +b.dataset.s); });
    el.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => reset(+b.dataset.reset));
    const f = focus && el.querySelector(focus); if (f) f.focus();
  };
  const arm = (pl, act, s) => {
    if (isCap(pl, act, s)) return stop('Cancelled.');            // the waiting slot again: cancel
    cap = { pl, act, slot: s }; sfx.ui(); releaseAll();
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected).length : 0;
    msg = s === 'pad'
      ? `Press a pad button for ${who(pl, act, s)}. ${pads ? '' : 'No pad found yet: connect one and press a button. '}Start or Esc cancels, Backspace clears.`
      : `Press a key for ${who(pl, act, s)}. Esc cancels, Backspace clears.`;
    padCap = s === 'pad' ? (j, cancelled) => (cancelled ? stop('Cancelled.') : padTo(j)) : null;
    draw(q(pl, act, s));
  };
  const stop = m => { const c = cap; cap = null; padCap = null; msg = m; draw(c && q(c.pl, c.act, c.slot)); };
  const done = m => { const c = cap; cap = null; padCap = null; msg = m; save(); rebind(); sfx.ui(); draw(q(c.pl, c.act, c.slot)); };
  const keyTo = code => {
    const { pl, act, slot: s } = cap, r = BK.setKey(BIND, pl, act, s, code);
    if (r.error) { msg = `${kname(code) || 'That key'} can't be used: it belongs to the browser or the menus. Pick another key, or Esc to cancel.`; draw(q(pl, act, s)); return; }
    const k = code && kname(code);
    done(code == null ? `Cleared ${who(pl, act, s)}.` : r.same ? `${k} is already ${who(pl, act, s)}.`
      : r.moved ? `${k} is now ${who(pl, act, s)}; it was ${who(r.moved.pl, r.moved.act, r.moved.slot)}.` : `${k} is now ${who(pl, act, s)}.`);
  };
  const padTo = j => {
    const { pl, act } = cap, r = BK.setPad(BIND, pl, act, j), n = BK.padName(j);
    done(j == null ? `Cleared ${who(pl, act, 'pad')}.` : r.same ? `${n} is already ${who(pl, act, 'pad')}.`
      : r.moved ? `${n} is now ${who(pl, act, 'pad')}; it was ${who(pl, r.moved, 'pad')}.` : `${n} is now ${who(pl, act, 'pad')}.`);
  };
  const reset = pl => {
    cap = null; padCap = null;
    const taken = BK.resetPlayer(BIND, pl); save(); rebind(); sfx.ui();
    msg = `Player ${pl} is back to the default keys and pad buttons.` + (taken.length ? ` Taken back from player ${3 - pl}: ${taken.map(t => kname(t.code)).join(', ')}.` : '');
    draw(`[data-reset="${pl}"]`);
  };
  const close = () => { cap = null; padCap = null; el.classList.remove('show'); popKeys(keys); sfx.ui(); if (back && back.isConnected) back.focus(); if (after) after(); };
  const keys = pushKeys(e => {
    if (!cap) { navKeys(e, el, close); return; }
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') return stop('Cancelled.');
    if (e.pad) return;                                          // a pad press while waiting for a key
    if (e.code === 'Backspace' || e.code === 'Delete') return cap.slot === 'pad' ? padTo(null) : keyTo(null);
    if (cap.slot === 'pad') { msg = `Waiting for a pad button for ${who(cap.pl, cap.act, 'pad')}. Esc cancels.`; draw(q(cap.pl, cap.act, 'pad')); return; }
    keyTo(e.code);
  });
  releaseAll();
  draw(); el.classList.add('show'); focusIn(el.querySelector('.kb'));
}

/* ------------------------------------------------------- chase prompt -- */
// when your assist can chase what the rival is in, the prompt says which button calls it
function cue(r) {
  const el = $('#cue'); if (!el) return;
  const key = r ? r.s.u.id + r.st + r.side : '';
  if (el._k === key) return; el._k = key;
  if (!r) { el.classList.remove('show'); return; }
  const ch = r.ch.ch, kb = r.pl === 1 && document.body.classList.contains('touch') ? 'Assist' : akey(r.pl) || 'Assist';
  el.innerHTML = `<kbd>${esc(kb)}</kbd><img alt="" src="${portraits[r.s.u.key]}"><span><b>${esc(nameOf(r.s.u))}</b> can chase · ${esc(ch.name)} ${chip(r.st)}<i>→</i>${chip(ch.to)}</span>`;
  el.className = 'show ' + (r.side === 'A' ? 'ally' : 'foe');
}

/* ------------------------------------------------------------ training -- */
// training: back in neutral, a fighter's health refills; Tension and Burst stay full (Tension can be set to
// refill or not in the pause menu)
function trainingStep(D, h) {
  const T = D.train;
  if (T) {
    // the input display: player 1's direction and the buttons pressed, a line per change, with frame counts
    const F = D.f.A, num = numAt(F.ih, clock, F.dir);
    const btns = F.ih.ev.filter(e => !e.up && e.t > T.lastT && e.t <= clock + 1e-9).map(e => e.b).join('');
    T.lastT = clock;
    const top = T.log[0];
    if (top && top.num === num && !btns) top.n++;
    else { T.log.unshift({ num, b: btns, n: 1 }); if (T.log.length > 14) T.log.pop(); }
    // frame advantage, once both are free again after a hit or a block
    if (T.adv) {
      const A = D.f[T.adv.att], B = D.f[T.adv.def], t = T.adv.t;
      const idle = X => ['idle', 'walk', 'crouch', 'air', 'dash', 'bdash'].includes(X.mode) || (X.mode === 'guard' && X.bs <= 0);
      if (B.freeAt > t && (A.freeAt > t || idle(A))) {
        T.last = { name: T.adv.name, kind: T.adv.kind, f: Math.round((B.freeAt - Math.max(A.freeAt, t)) * 60), who: T.adv.att };
        T.adv = null;
      }
    }
  }
  for (const s of ['A', 'B']) {
    const F = D.f[s], u = F.u;
    F.calm = HURT.includes(F.mode) || F.mode === 'getup' || F.mode === 'roll' || F.bs > 0 ? 0 : (F.calm || 0) + h;
    // your health refills to full, or (training option) to a quarter, to practise what needs low health
    // (recoverable health (Palimpsest) stays recoverable: the refill stops short of it, so Reconstruction can be
    // practised, and follows it up as it fades)
    const top = (s === 'A' && settings.trainHp === 'low' ? Math.floor(u.max * 0.25) : u.max) - (u.d.recov ? Math.ceil(u.rec || 0) : 0);
    if (F.calm > 0.1 && u.hp !== top && (u.hp < top || top < u.max - (u.d.recov ? Math.ceil(u.rec || 0) : 0))) { u.hp = Math.max(1, top); u.burn = null; }
    if (settings.tensionFill !== false) battle.tension[s] = 100;
    battle.burst[s] = 100;
  }
}
function trainingPlace() {
  const D = battle && battle.duel; if (!D || !D.live) return;
  for (const [s, x] of [['A', -1.9], ['B', 1.9]]) {
    const F = D.f[s]; F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.kd = false; F.st = null; F.gs = 1; F.reel = false; F.wsp = false; F.gbP = false; F.stance = null;
    F.dir = s === 'A' ? 1 : -1; F.pend.length = 0; F.slowT = 0; F.frz = 0; F.bs = 0; F.fd = false; F.thrower = null;
    resetString(F); resetAir(F); setMode(F, 'idle'); F.u.body.position.set(0, 0, 0); F.u.body.rotation.set(0, 0, 0);
  }
  D.wallG = { '-1': 0, 1: 0 };
  for (const s of ['A', 'B']) { endCombo(D, s); for (const sl of D.slots[s]) sl.cd = 0; }
  clearShots(D); stopAssists(D); aimClear(D);
  for (const s of ['A', 'B']) { const F = D.f[s]; F.curse = 0; if (F.aim) { F.aim.req = null; F.aim.ps.length = 0; F.aim.rc = 0; } }
}

/* -------------------------------------------------------------- the match -- */
// cfg: { mode, A: { pt, as }, B: { pt, as } } with legend keys; the assist may be null
let lastCfg = null;
async function startMatch(cfg) {
  quitBattle(); setScreen(cfg.mode === 'training' ? 'training' : 'fight');
  const tok = matchTok;
  if (cfg.mode !== 'online') { lastCfg = cfg; save(); }
  for (const x of Object.values(units)) { x.g.visible = false; x.role = null; x.side = null; }
  const used = [];
  const u = { A: getUnit(cfg.A.pt, used), B: getUnit(cfg.B.pt, used) };
  const as = { A: cfg.A.as ? getUnit(cfg.A.as, used) : null, B: cfg.B.as ? getUnit(cfg.B.as, used) : null };
  for (const s of ['A', 'B']) { u[s].role = 'point'; u[s].alive = true; resetLook(u[s]); placeUnit(u[s], s, s === 'A' ? -1.9 : 1.9); rest(u[s], 0); if (as[s]) { as[s].side = s; as[s].role = 'assist'; } }
  camSnap();
  if (cfg.mode !== 'training') await vsSplash(cfg);
  if (tok !== matchTok) return;
  if (cfg.mode === 'online') netReset(cfg.seed);
  const ctrl = cfg.mode === 'online' ? { A: NET.local === 'A' ? 'p1' : 'p2', B: NET.local === 'B' ? 'p1' : 'p2' } : cfg.mode === 'vs' ? { A: 'p1', B: 'p2' } : cfg.mode === 'watch' ? { A: 'cpu', B: 'cpu' } : cfg.mode === 'training' ? { A: 'p1', B: 'dummy' } : { A: 'p1', B: 'cpu' };
  const sp = cfg.mode === 'training' ? 100 : 0;
  const id = Math.random();
  battle = { id, mode: cfg.mode, training: cfg.mode === 'training', cfg, u, as, ctrl, tension: { A: sp, B: sp }, pos: { A: 0, B: 0 }, burst: { A: 100, B: 100 }, wins: { A: 0, B: 0 }, round: 0, best: { A: 0, B: 0 }, dealt: { A: 0, B: 0 }, duel: null, over: null };
  for (const x of [u.A, u.B, as.A, as.B]) if (x) x.dmg = 0;
  if (battle.training) playRound(id); else runMatch(id);
}
function showResult(win) {
  const r = $('#result'), b = battle, W = b.wins, u = win && b.u[win];
  const me = b.mode === 'online' && NET ? NET.local : b.mode === 'cpu' ? 'A' : null;   // (an online match: your side; watching: none)
  const lose = !!me && !!win && win !== me;
  const head = !win ? 'Draw' : me ? (win === me ? 'You win' : 'You lose') : `${b.mode === 'online' ? netName(win) : whoOf(b.mode, win)} wins`;
  const ol = b.mode === 'online' && NET && NET.resultBtns ? NET.resultBtns(win) : null;   // [[label, ghost, fn]]: the room's buttons
  const stat = (v, lab) => `<div><b><span class="ally">${v.A}</span><i>·</i><span class="foe">${v.B}</span></b><span>${lab}</span></div>`;
  r.innerHTML = `<div class="card ${lose ? 'lose' : 'win'} ${win === 'B' ? 'foe' : 'ally'}">
    ${u ? `<div class="rimg"><img alt="" src="${bodies[u.key] || portraits[u.key]}"></div>` : ''}
    <div class="rtx"><div class="r1">${esc(head)}</div>
      ${u ? `<div class="rn">${esc(u.d.name)} <span>${esc(u.d.title)}</span></div><blockquote>“${esc(u.d.quote || '')}”</blockquote>` : '<div class="r2">Neither legend stands taller.</div>'}
      <div class="stats"><div><b><span class="ally">${W.A}</span><i>–</i><span class="foe">${W.B}</span></b><span>Rounds</span></div>${stat(b.best, 'Longest combo')}${stat(b.dealt, 'Damage dealt')}</div>
      <div class="rb">${ol ? ol.map(([t, g], i) => `<button type="button" data-ol="${i}"${g ? ' class="ghost"' : ''}>${esc(t)}</button>`).join('') : '<button type="button" id="again">Rematch</button><button type="button" id="toSelect" class="ghost">Character select</button><button type="button" id="toTitle" class="ghost">Main menu</button>'}</div></div></div>`;
  r.classList.add('show');
  pushKeys(e => navKeys(e, r));
  if (ol) { r.querySelectorAll('[data-ol]').forEach(x => { x.onclick = () => { sfx.ui(); ol[+x.dataset.ol][2](); }; }); focusIn(r.querySelector('[data-ol]')); return; }
  $('#again').onclick = () => { sfx.ui(); startMatch(b.cfg); };
  $('#toSelect').onclick = () => { sfx.ui(); openSelect(b.mode, true); };
  $('#toTitle').onclick = () => { sfx.ui(); openTitle(); };
  focusIn($('#again'));
}

/* ============================================================= controls == */
function syncControls() {
  const m = battle && battle.mode;
  $('#cAuto').hidden = !(m === 'cpu' || m === 'training'); $('#cSpeed').hidden = m !== 'watch';
  $('#cAuto').setAttribute('aria-pressed', settings.auto); $('#cAuto').querySelector('b').textContent = settings.auto ? 'On' : 'Off';
  $('#cSpeed').querySelector('b').textContent = settings.speed + '×'; speed = settings.speed;
  $('#cSound').setAttribute('aria-pressed', settings.sound); $('#cSound').querySelector('b').textContent = settings.sound ? 'On' : 'Off'; sfx.on = settings.sound;
  setManual();
}
$('#cAuto').onclick = () => { settings.auto = !settings.auto; syncControls(); save(); };
$('#cSpeed').onclick = () => { settings.speed = settings.speed >= 3 ? 1 : settings.speed + 1; syncControls(); save(); };
$('#cSound').onclick = () => { settings.sound = !settings.sound; sfx.unlock(); syncControls(); save(); };
$('#cMenu').onclick = () => togglePause(true);
$('#pad .pz').onclick = () => togglePause(true);
addEventListener('pointerdown', () => sfx.unlock(), { once: true });

const SAVE_KEY = 'hall-of-legends-vs';
function snapshot() { return { settings: { ...settings, ...(NET ? NET.saved : {}) }, last: lastCfg, binds: BIND }; }   // (a room's rules aren't kept)
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (e) { } }
function load(data) {
  let d = data && data.settings ? data : null;
  if (!d) try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; }
  if (!d || !d.settings) return;
  const s = d.settings;
  settings.auto = !!s.auto; settings.speed = [1, 2, 3].includes(s.speed) ? s.speed : 1; settings.sound = s.sound !== false;
  settings.dummy = DUMMY[s.dummy] ? s.dummy : 'stand'; settings.dummyTech = !!s.dummyTech; settings.tensionFill = s.tensionFill !== false; settings.trainHp = s.trainHp === 'low' ? 'low' : 'full';
  settings.rounds = [1, 2, 3].includes(s.rounds) ? s.rounds : 2; settings.timer = TIMERS.includes(s.timer) ? s.timer : 99;
  settings.cpu = CPU[s.cpu] ? s.cpu : 'normal'; settings.fx = FX_LV[s.fx] != null ? s.fx : 'full'; settings.secrets = s.secrets !== false; settings.intros = s.intros !== false; settings.marg = s.marg !== false;
  BIND = BK.sanitize(d.binds); KMAP = BK.keyMap(BIND);
}

/* ============================================================ portraits == */
function makePortraits() {
  const pr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  pr.setSize(160, 160); pr.outputColorSpace = THREE.SRGBColorSpace; pr.toneMapping = THREE.ACESFilmicToneMapping;
  const ps = new THREE.Scene(); ps.add(new THREE.HemisphereLight(0xe8e0ff, 0x6a5040, 1.5));
  const l = new THREE.DirectionalLight(0xffe0c0, 2.2); l.position.set(1.5, 2, 3); ps.add(l);
  const pc = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  for (const u of Object.values(units)) {
    const parent = u.body; parent.remove(u.rig.root); ps.add(u.rig.root); u.rig.root.position.set(0, 0, 0); u.rig.root.rotation.set(0, 0, 0);
    if (u.beast) { const h = u.rig.info.h; pc.position.set(h * 1.25, h * 0.85, h * 1.5); pc.lookAt(0, h * 0.6, 0); }
    else { const e = u.rig.info.eye; pc.position.set(0.32, e + 0.02, 0.92); pc.lookAt(0, e - 0.08, 0); setFace(u, 'open', 'smirk'); }
    pr.render(ps, pc); portraits[u.key] = pr.domElement.toDataURL('image/png');
    ps.remove(u.rig.root); parent.add(u.rig.root); setFace(u, 'open', 'flat');
  }
  // full-body renders, three-quarter on, in the legend's stance
  pr.setSize(240, 340); pc.aspect = 240 / 340; pc.fov = 26; pc.updateProjectionMatrix();
  for (const u of Object.values(units)) {
    if (u.beast) continue;
    const parent = u.body; parent.remove(u.rig.root); ps.add(u.rig.root); u.rig.root.position.set(0, 0, 0); u.rig.root.rotation.set(0, 0.55, 0);
    u.poser.set(u.stance, 0); u.poser.update(1);
    const e = u.rig.info.eye; pc.position.set(0, e * 0.62, e * 3.55); pc.lookAt(0, e * 0.52, 0); setFace(u, 'open', 'smirk');
    pr.render(ps, pc); bodies[u.key] = pr.domElement.toDataURL('image/png');
    ps.remove(u.rig.root); parent.add(u.rig.root); u.rig.root.rotation.set(0, 0, 0); setFace(u, 'open', 'flat');
  }
  pr.dispose();
}

/* ================================================================= loop == */
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  resize(); pollPad();
  if (window.__hold) { camUpdate(dt); hudUpdate(0); if (!window.__noRender) renderer.render(scene, camera); requestAnimationFrame(frame); return; }   // tests: hold the picture still
  if (NET) { if (NET.frame) NET.frame(dt); }                            // an online match: js/online.js steps it, in fixed frames
  else {
    const sp = pauseOn ? 0 : battle && battle.mode === 'watch' ? speed : 1;
    if (!pauseOn) slowT = Math.max(0, slowT - dt);
    tick(dt * sp * (slowT > 0 ? 0.35 : 1));
  }
  for (const [i, L] of torches.entries()) L.intensity = 8 + Math.sin(now * 0.013 + i * 2) * 1.2 + Math.sin(now * 0.031 + i) * 0.8;
  camUpdate(dt);
  hudUpdate(dt);
  if (!window.__noRender) renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// for tests: run the game clock without drawing
function simulate(sec, h = 1 / 60) {
  for (let t = 0; t < sec - 1e-9; t += h) {
    slowT = Math.max(0, slowT - h);
    tick(h * (slowT > 0 ? 0.35 : 1));
  }
}
// one step of game time. Inputs are read every frame (stamped with the clock, which always runs); hitstop
// freezes the fight, its scenes and the fighters' bodies, while sparks keep flying a little
function tick(gdt) {
  clock += gdt;
  sampleInputs();
  if (hitstop > 0) {
    hitstop = Math.max(0, hitstop - gdt);
    fx.update(gdt * 0.25);
    return;
  }
  duelStep(gdt);
  aimFrame(gdt);
  stepTasks(gdt);
  for (const u of Object.values(units)) unitUpdate(u, gdt);
  contactPass(); holdPass();
  fx.update(gdt);
}

/* ================================================================ online == */
// An online match (js/online.js): both fighters play from button records, a frame each, and the fight steps a fixed
// 1/60 s at a time when online.js says (never by the screen's frame rate). Everything that decides the fight then plays
// out the same on every screen in the room: the same start (the clock and the counters from zero, one seed for srnd),
// the same buttons on the same frames, and a scene's next step (scenes are async) taken before the next frame (online.js
// waits a task between frames, so every await that a frame finished has run). Looks (sparks, the camera's shake, the
// idle sway) use rnd and real time: they never feed back into the fight.
let NET = null, ONLINE = null;
const NSTEP = 1 / 60;
const netName = s => (NET && NET.names && NET.names[s]) || (s === 'A' ? 'Player 1' : 'Player 2');
function netReset(seed) {
  clock = 0; hitstop = 0; slowT = 0; blN = 0; useN = 0; entN = 0;
  tasks.length = 0; contacts.length = 0; beastContacts.length = 0;
  seedRnd(seed);
}
// a frame of one player's buttons: [the directions held (1 left, 2 right, 4 up, 8 down), the presses and releases
// in order ('A' pressed, 'a' let go; A B C D E and S, the assist; the shortcuts already split)]; [0] when idle
function netCapture() {
  const I = IN[1]; karaLater(I);
  const x = inX(I), up = !!inUp(I), down = !!inDown(I) && !up;
  const d = (x < 0 ? 1 : 0) | (x > 0 ? 2 : 0) | (up ? 4 : 0) | (down ? 8 : 0);
  let ev = '';
  while (I.q.length) { const q = I.q.shift(); if (/^[A-ES]$/.test(q.b)) ev += q.up ? q.b.toLowerCase() : q.b; }
  return ev ? [d, ev] : [d];
}
function netApply(s, x) {
  const I = NET.in[s], d = (x && x[0]) | 0, ev = (x && typeof x[1] === 'string') ? x[1] : '';
  I.k.L = !!(d & 1); I.k.R = !!(d & 2); I.k.U = !!(d & 4); I.k.D = !!(d & 8);
  I.q.length = 0; I.later = [];
  for (const c of ev) { const b = c.toUpperCase(); if (/^[A-ES]$/.test(b)) I.q.push({ b, up: c !== b }); }
}
// one fight frame with both players' buttons (online.js then waits a task before the next)
function netStep(xA, xB) {
  if (!NET) return;
  netApply('A', xA); netApply('B', xB);
  slowT = Math.max(0, slowT - NSTEP);
  tick(NSTEP * (slowT > 0 ? 0.35 : 1));
}
// the fight as a string: the match, the round, each fighter's every plain field, the projectiles and creatures;
// prec: decimals (null: exact). Two screens playing the same fight give the same string.
function netState(prec = null) {
  const b = battle, D = b && b.duel;
  if (!b || !D || !D.f.A) return 'none';
  const v = x => (typeof x === 'number' ? (prec == null || !isFinite(x) ? String(x) : x.toFixed(prec)) : typeof x === 'boolean' ? (x ? 1 : 0) : typeof x === 'string' ? x : x == null ? '' : '?');
  const plain = o => Object.keys(o).sort().filter(k => !NET_LOCAL.has(k)).filter(k => o[k] == null || typeof o[k] !== 'object' && typeof o[k] !== 'function').map(k => k + '=' + v(o[k])).join(',');
  let s = [b.round, b.wins.A, b.wins.B, b.over || '', b.tension.A, b.tension.B, b.burst.A, b.burst.B, v(clock), v(slowT), v(hitstop)].map(v).join(',') + '#' + plain(D);
  for (const k of ['A', 'B']) {
    const F = D.f[k];
    s += '|' + k + ':' + plain(F) + ';mv=' + (F.mv ? F.mv.id + '/' + v(F.mv.t) + '/' + (F.mv.phase || '') : '') + ';u=' + v(F.u.hp) + '/' + v(F.u.shield) + '/' + (F.u.alive ? 1 : 0);
  }
  for (const L of ['projs', 'drops', 'traps', 'ents', 'imps', 'decoys', 'bars', 'fields']) {
    const a = D[L] || [];
    s += '|' + L + a.length + ':' + a.map(o => [o.x, o.y, o.vx, o.vy, o.t, o.hp].map(v).join('/')).join(';');
  }
  return s;
}
// fields that are each screen's own: whose fighter it is (ctrl, pl) and what the bars show (vsHud, by real time)
const NET_LOCAL = new Set(['ctrl', 'pl', 'trail', 'hpShow', 'ohSeen', 'blHud']);
function netHash(prec = 3) { const s = netState(prec); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
// the same numbers as values, to copy one screen's fight onto another's (online.js: the resync, when two screens'
// maths ever drift apart). netRestore writes back every plain field that is still plain on this screen, and a list's
// positions where both screens have as many; what can't be copied (a move or a creature only one screen has) stays,
// and the next fingerprints say whether it worked.
const NET_LISTS = ['projs', 'drops', 'traps', 'ents', 'imps', 'decoys', 'bars', 'fields'], NET_LF = ['x', 'y', 'vx', 'vy', 't', 'hp'];
const netEnc = x => (typeof x === 'number' && !isFinite(x) ? { nf: String(x) } : x);
const netDec = x => (x && typeof x === 'object' && 'nf' in x ? Number(x.nf) : x);
function netValue() {
  const b = battle, D = b && b.duel;
  if (!b || !D || !D.f.A) return null;
  const plain = o => { const r = {}; for (const k of Object.keys(o)) if (!NET_LOCAL.has(k) && (o[k] == null || (typeof o[k] !== 'object' && typeof o[k] !== 'function'))) r[k] = netEnc(o[k]); return r; };
  const out = { b: { round: b.round, wins: { ...b.wins }, over: b.over || null, tension: { ...b.tension }, burst: { ...b.burst } }, g: [clock, slowT, hitstop, blN, useN, entN].map(netEnc), D: plain(D), F: {}, L: {} };
  for (const k of ['A', 'B']) { const F = D.f[k]; out.F[k] = { p: plain(F), mv: F.mv ? [F.mv.id, netEnc(F.mv.t)] : null, u: [F.u.hp, F.u.shield, !!F.u.alive].map(netEnc) }; }
  for (const L of NET_LISTS) out.L[L] = (D[L] || []).map(o => NET_LF.map(f => netEnc(o[f])));
  return out;
}
function netRestore(s) {
  const b = battle, D = b && b.duel;
  if (!s || !b || !D || !D.f.A) return false;
  const put = (o, p) => { for (const k of Object.keys(p || {})) if (!NET_LOCAL.has(k) && (o[k] == null || (typeof o[k] !== 'object' && typeof o[k] !== 'function'))) o[k] = netDec(p[k]); };
  const B = s.b || {};
  if (B.round != null) b.round = B.round;
  for (const k of ['A', 'B']) { if (B.wins && k in B.wins) b.wins[k] = B.wins[k]; if (B.tension && k in B.tension) b.tension[k] = B.tension[k]; if (B.burst && k in B.burst) b.burst[k] = B.burst[k]; }
  const g = (s.g || []).map(netDec);
  if (g.length === 6) [clock, slowT, hitstop, blN, useN, entN] = g;
  put(D, s.D);
  for (const k of ['A', 'B']) {
    const F = D.f[k], v = s.F && s.F[k]; if (!v) continue;
    put(F, v.p);
    if (v.mv && F.mv && F.mv.id === v.mv[0]) F.mv.t = netDec(v.mv[1]);
    if (Array.isArray(v.u)) { F.u.hp = netDec(v.u[0]); F.u.shield = netDec(v.u[1]); }
  }
  for (const L of NET_LISTS) {
    const a = D[L] || [], w = (s.L && s.L[L]) || [];
    if (a.length === w.length) a.forEach((o, i) => NET_LF.forEach((f, j) => { if (typeof o[f] === 'number') o[f] = netDec(w[i][j]); }));
  }
  return true;
}
// start an online match. o: { A: { pt, as }, B: { pt, as }, names: { A, B }, local: 'A' | 'B' | null (watching), seed,
// rules: { rounds, timer, secrets, intros } }, and online.js's hooks: frame(dt) (every screen frame), menu() (Esc),
// onOver(win, info), resultBtns(win). Resolves once the first round is set up: frame 0 is next.
async function netBegin(o) {
  netEnd(true);
  const R = o.rules || {};
  NET = { in: { A: mkIn(), B: mkIn() }, local: o.local || null, names: o.names || {}, frame: null, menu: o.menu || null, onOver: o.onOver || null, resultBtns: o.resultBtns || null,
    saved: { auto: settings.auto, rounds: settings.rounds, timer: settings.timer, secrets: settings.secrets, intros: settings.intros } };
  settings.auto = false;
  settings.rounds = [1, 2, 3].includes(R.rounds) ? R.rounds : 2;
  settings.timer = TIMERS.includes(R.timer) ? R.timer : 99;
  settings.secrets = R.secrets !== false; settings.intros = R.intros !== false;
  const N = NET;
  await startMatch({ mode: 'online', A: { pt: o.A.pt, as: o.A.as || null }, B: { pt: o.B.pt, as: o.B.as || null }, seed: o.seed >>> 0 });
  if (NET !== N || !battle || battle.mode !== 'online') return false;
  N.frame = o.frame || null;
  return true;
}
// the end of an online match (or leaving it): the player's own settings back; quiet: no screen change
function netEnd(quiet) {
  if (!NET) return;
  const S = NET.saved; NET = null;
  Object.assign(settings, S);
  if (battle && battle.mode === 'online') { quitBattle(); if (!quiet) openTitle(); }
}

/* ================================================================= boot == */
async function start(data) {
  load(data);
  const bar = $('#loadbar i');
  for (const [i, k] of KEYS.entries()) { makeUnit(k); bar.style.width = (100 * (i + 1) / KEYS.length) + '%'; await new Promise(r => setTimeout(r, 0)); }
  for (const u of Object.values(units)) addAuras(u);
  makePortraits();
  syncControls(); setupPad(); refreshHints();
  // the keyboard's own labels for its keys, where the browser shares its layout
  try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { for (const [c, k] of m) if (BK.LEARNS.test(c) && [...k].length === 1 && !BIND.names[c]) BIND.names[c] = k.toUpperCase(); refreshHints(); }).catch(() => {}); } catch (e) { }
  openTitle(); camSnap();
  $('#loading').remove();
  requestAnimationFrame(frame);
  // online play (js/online.js): the rooms, the room list and the fights over the network, on this engine
  initOnline({
    net: { begin: netBegin, end: netEnd, step: netStep, capture: netCapture, hash: netHash, value: netValue, restore: netRestore },
    KEYS, ROSTER, sfx, portrait: k => portraits[k] || '',
    openTitle, pushKeys, popKeys, navKeys, focusIn,
    lobby: () => { if (battle) quitBattle(); if (screen !== 'online') { setScreen('online'); stageTitle(); camSnap(); } else screenKeys = null; },
    setKeys: fn => { screenKeys = fn; },
    quiet: on => { sfx.on = on ? false : settings.sound; },
  }).then(o => { ONLINE = o; }, e => console.error(e));
  window.claude?.hot?.snapshot?.(() => snapshot());
  window.__ready = true;
}
window.__game = { net: { begin: netBegin, end: netEnd, step: netStep, capture: netCapture, state: netState, hash: netHash, value: netValue, restore: netRestore, get on() { return NET; } }, get online() { return ONLINE; }, units, beastPending, get battle() { return battle; }, get screen() { return screen; }, sel, settings, openTitle, openSelect, startMatch, togglePause, syncControls, IN, inPress, inBtn, KEYS, simulate, getUnit, CPU, aiDo, addPend, aiBtn, frameData, validate, get clock() { return clock; }, get hitstop() { return hitstop; },
  show: (n, sd) => SHOW[n] ? SHOW[n](battle.duel, battle.duel.f[sd]) : null,
  gap: () => { const D = battle && battle.duel; return D && D.f.A ? bodyGap(D.f.A.u, D.f.B.u) : null; }, palmOf, gripOf, bodyGap, applyStretch, BY,
  get camera() { return camera; }, get cam() { return cam; }, ents: () => (battle && battle.duel && battle.duel.ents) || [], clearBeasts: () => { const D = battle && battle.duel; if (D && D.ents) { for (const e of D.ents) beastGo(e, 'cleared'); D.ents.length = 0; } }, beastsFor, gateWhy,
  // Halcyon's systems: the wall, the install, resets (tests/browser/circuit)
  circ: { wallStart: F => wallStart(F), formEnd: F => formEnd(battle.duel, F), dashReset: (F, why) => dashReset(battle.duel, F, why), partsShow, streakLim,
    combo: F => liveCombo(battle.duel, F, battle.duel.f[foe(F.side)]), WALL_DEF, STAGE_X },
  // Crucible's systems: Overhealth, the Temper gauge, the landing ultimate (tests/browser/forge)
  forge: { ohCap, empOn: (F, why) => empOn(battle.duel, F, why), gaugeAdd: (F, n) => gaugeAdd(battle.duel, F, n), meteorClear,
    reset(F) { if (F.met) meteorClear(F); F.u.shield = 0; F.ohT = 0; F.emp = false; F.gauge = 0; F.cd = {}; F.cdMax = {}; F.empShown = null; } },
  // Exodus's systems: the two forms, the Colossus gauge, the wall and the fields, Requiem (tests/browser/exo)
  // Elegy (tests/browser/elegy): a clean slate (no moths, owls, gardens, Blight, bursts, install), and their state set
  el: { BL_DEF, twiOn, anchorsOf: F => anchorsOf(battle.duel, F), pick: (F, sel) => anchorPick(battle.duel, F, sel), add: (F, x, y, o) => anchorAdd(battle.duel, F, x, y, o || {}),
    apply: (F, O, dur) => blightApply(battle.duel, F, O, { id: 'test', blightApply: dur ? { dur } : true }, 'test'),
    twilight: F => formStart(battle.duel, F, battle.duel.f[foe(F.side)], F.C.moves.twilight),
    reset(F) {
      const D = battle.duel; if (F.form) formEnd(D, F, false, true);
      for (const e of D.ents.slice()) if (e.F === F && beastLive(e)) beastGo(e, 'cleared');
      F.inst = 0; F.instKind = null; F.form = null; F.blDash = -9; F.teleHide = false; F.u.g.visible = true; F.cd = {}; F.cdMax = {}; F.aonce.clear();
      for (const G of Object.values(D.f)) G.blight = null;
      D.blEv.length = 0; if (D.blUsed) D.blUsed.clear(); if (D.imps) { for (const ip of D.imps.filter(q => q.F === F)) impFree(ip); D.imps = D.imps.filter(q => q.F !== F); }
      if (D.train) { D.train.blLog = []; D.train.bl = null; for (const k of ['anchor', 'owl', 'owlEnd', 'tele', 'sigil', 'blDash']) D.train[k] = null; }
    } },
  // Ruckus (tests): a clean slate (no toads, Rapid mode, no Excitement, no Sugar Rush, nobody slowed), and her state set
  ruck: { rush: F => formStart(battle.duel, F, battle.duel.f[foe(F.side)], { ...F.C.moves.rush, xcNeed: 0 }), emodeSet: (F, to) => emodeSet(battle.duel, F, to, 'test'), xcAdd: (F, n) => xcAdd(battle.duel, F, n, 'test', null), xcAddC: (F, n, c) => xcAdd(battle.duel, F, n, 'test', c), strike: (e, n) => beastStruck(battle.duel, e, n, 't' + battle.duel.simT), rushOn, slowK, XC_DEF,
    traps: F => battle.duel.ents.filter(e => e.F === F && e.path === 'trap' && beastLive(e)),
    reset(F, o = {}) {
      const D = battle.duel; if (F.form) formEnd(D, F, false, true);
      for (const e of D.ents.slice()) if (e.F === F && beastLive(e)) beastGo(e, 'cleared');
      F.inst = 0; F.instKind = null; F.form = null; F.rushAge = 0; F.rushExt = 0; F.rushMvKey = null; F.trapRet = []; F.xcLast = []; F.xcAt = D.simT;
      emodeSet(D, F, o.mode || (F.u.d.modes && F.u.d.modes.start) || 'rapid', 'round');
      F.xc = o.xc ?? 0; F.res = o.res ?? ((F.u.d.resource || {}).max || 0); F.wjUsed = false; F.cd = {}; F.cdMax = {};
      for (const G of Object.values(D.f)) { G.mslT = 0; G.mslR = 0; G.mslK = 0; }
      if (D.train) for (const k of ['xc', 'mode', 'trapArm', 'trapGo', 'stockBack', 'slow', 'bounce', 'bounceWall', 'blast', 'rushMv', 'hop', 'wallKick', 'inst', 'xcCap', 'traps', 'party', 'after']) D.train[k] = null;
    },
  },
  // Cinnabar (tests/browser/alch): a clean slate (no homunculi, no Boiling Point, nothing healed), and her state set
  cn: { boil: F => formStart(battle.duel, F, battle.duel.f[foe(F.side)], F.C.moves.boil), pick: F => phantomPick(battle.duel, F),
    phs: F => battle.duel.ents.filter(e => e.F === F && e.path === 'phantom' && beastLive(e)),
    reset(F) {
      const D = battle.duel; if (F.form) formEnd(D, F, false, true);
      for (const e of D.ents.slice()) if (e.F === F && beastLive(e)) beastGo(e, 'cleared');
      F.inst = 0; F.instKind = null; F.form = null; F.healed = 0; F.cd = {}; F.cdMax = {}; F.aonce.clear(); F.pShOk = 0; F.clawShow = null;
      if (D.imps) { for (const ip of D.imps.filter(q => q.F === F)) impFree(ip); D.imps = D.imps.filter(q => q.F !== F); }
      if (D.train) for (const k of ['heal', 'landSide', 'otgPop', 'phGo', 'phKeep', 'phPush', 'relaunch', 'sClash', 'pShield', 'dissolve']) D.train[k] = null;
      document.body.classList.remove('housedim');
    } },
  // Palimpsest (tests/browser/arch): a clean slate (Humanoid, Essence and Analysis as given, nothing out, no Tide), and their
  // state set
  ps: { shift: (F, on) => altSet(battle.duel, F, on, 'manual'), tide: F => { F.res = 100; formStart(battle.duel, F, battle.duel.f[foe(F.side)], F.C.moves.tide); },
    ana: (F, n) => anaAdd(battle.duel, F, battle.duel.f[foe(F.side)], n, 'test'), ess: (F, n) => essGain(battle.duel, F, n, 'test', null),
    fam: F => famOf(battle.duel, F), repId: (F, ex) => repId(F, battle.duel.f[foe(F.side)], ex),
    reset(F, o = {}) {
      const D = battle.duel; if (F.form) formEnd(D, F, false, true);
      if (F.mv && F.mv.sc) sceneEnd(D, F, D.f[foe(F.side)], F.mv); propsClear(D); D.cine = false; F.u.body.visible = true;   // (a scene cut short by the test)
      if (F.alt) altSet(D, F, false, 'round');
      for (const e of D.ents.slice()) if (e.F === F && beastLive(e)) beastGo(e, 'cleared');
      for (const f of (D.fields || []).slice()) if (f.F === F) fieldGo(D, f, 'cleared');
      if (D.imps) { for (const ip of D.imps.filter(q => q.F === F)) impFree(ip); D.imps = D.imps.filter(q => q.F !== F); }
      F.res = o.ess ?? 25; F.ana = o.ana ?? 0; F.ward = null; F.u.rec = 0; F.u.recT = 0; F.reconN = 0; F.recon = null; F.repFree = 0;
      F.inst = 0; F.instKind = null; F.form = null; F.cd = {}; F.cdMax = {}; F.aonce.clear(); F.marg = null;
      if (D.train) for (const k of ['ess', 'ana', 'rep', 'assim', 'ward', 'recon', 'fam', 'zone', 'portal', 'tc', 'shotBreak', 'marg']) D.train[k] = null;
      document.body.classList.remove('tidedim');
    } },
  exo: { altSet: (F, on, why) => altSet(battle.duel, F, on, why || 'manual'), cgGain: (F, n) => cgGain(battle.duel, F, n, 'test'), cgFree,
    bars: () => (battle && battle.duel && battle.duel.bars) || [], fields: () => (battle && battle.duel && battle.duel.fields) || [],
    reset(F) {
      const D = battle.duel; if (F.form) formEnd(D, F, false, true);
      if (F.alt) altSet(D, F, false, 'round');
      for (const b of D.bars.slice()) barGo(D, b, 'cleared'); for (const f of D.fields.slice()) fieldGo(D, f, 'cleared');
      const G = F.u.d.altForm.gauge; F.cg = G.start ?? 50; F.cgLock = 0; F.cgOut = false; F.armorOk = true; F.cantorT = 0; F.cgNew = 0; F.armBank = 0;
      F.domT = 0; F.fld = null; F.reqOut = false; F.u.shield = 0; F.cd = {}; F.cdMax = {};
      document.body.classList.remove('housedim', 'mono');
    } },
  aim: { aimDot, aimWhy, aimEnter, aimExit, AIM_DEF, imps: () => (battle && battle.duel && battle.duel.imps) || [], decoys: () => (battle && battle.duel && battle.duel.decoys) || [],
    // a clean slate for a test: no Spotlight, no impacts, no understudy, no mark, no curse, no show
    reset() {
      const D = battle && battle.duel; if (!D) return;
      for (const ip of D.imps) impFree(ip); D.imps.length = 0; aimClear(D);
      for (const F of Object.values(D.f)) {
        F.curse = 0; F.curseMax = 0; F.inst = 0; F.instKind = null; if (F.u.echoRig) F.u.echoRig.g.visible = false;
        if (F.aim) Object.assign(F.aim, { ...aimNew({}), cfg: F.aim.cfg });
      }
      document.body.classList.remove('housedim', 'mono', 'monosoft', 'gcflash');
    } } };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
