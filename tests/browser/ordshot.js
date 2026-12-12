// Ordeal's look and poses: screenshots at chosen moments (node tests/browser/ordshot.js [url] [outdir] [names...])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('ordeal');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'ordeal', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind), awakened
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1], ['awake', -0.9, 0.9, null, 0, 1, 1], ['emblem', -0.9, 0.9, null, 0, -1, 1],
    ['5A', -0.9, 0.9, '5A', 5], ['5C', -1, 1, '5C', 12], ['2E', -1, 1, '2E', 10], ['6B', -1, 1, '6B', 22],
    ['orbA', -2.5, 2.5, 'orbA', 18], ['summitC', -0.8, 0.8, 'summitC', 8], ['cycB', -1.4, 1.4, 'cycB', 16],
    ['kilnB', -1.0, 1.0, 'kilnB', 18], ['vaultB', -2.6, 2.6, 'vaultB', 20], ['driftA', -2.6, 2.6, 'driftA', 6],
    // the contact fits: Summit Fist at range, the long low kick's step-in, the awakened supers
    ['summitAfar', -0.7, 0.7, 'summitA', 9], ['3Bfar', -0.95, 0.95, '3B', 9], ['pyreHand', -1.5, 1.5, 'pyreHand', 41, 1, 1], ['pillar', -1.0, 1.0, 'pillar', 40, 1, 1],
  ];
  for (const [name, xa, xb, id, n, side, awake] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, awake]) => {
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      A().res = 6; g.battle.tension.A = 100;
      const u = A().u; if (awake && !A().awake) { A().awake = true; u.awake = true; u.stance0 = u.stance; u.stance = 'asceticAwake'; if (u.rig.parts.emblem) u.rig.parts.emblem.visible = true; }
      if (!awake && A().awake) { A().awake = false; u.awake = false; u.stance = u.stance0 || u.stance; u.stance0 = null; if (u.rig.parts.emblem) u.rig.parts.emblem.visible = false; }
      step(20);
      if (id) { g.aiDo(A(), id, 'neutral'); step(n); }
      const cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = (x, y) => { const v = A().u.g.position.clone(); v.x = x; v.y = y; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const mid = pt((A().x + B().x) / 2, 1.1), me = pt(A().x, 1.0);
      return { cx: mid[0], cy: mid[1], ax: me[0], ay: me[1], mv: A().mv ? A().mv.id + ':' + A().mv.phase : A().mode };
    }, [xa, xb, id, n, awake]);
    if (side === -1) await p.evaluate(() => { const g = window.__game, A = g.battle.duel.f.A; A.u.g.rotation.y = Math.PI; });
    if (side === 2) await p.evaluate(() => { const g = window.__game, A = g.battle.duel.f.A; A.u.g.rotation.y = 0; });
    await p.waitForTimeout(300);
    const W = zoom ? 300 : 760, H = zoom ? 320 : 460, cx = zoom ? r.ax : r.cx, cy = zoom ? r.ay : r.cy;
    await p.screenshot({ path: `${out}/${name}.png`, clip: { x: Math.max(0, Math.min(1280 - W, cx - W / 2)), y: Math.max(0, Math.min(720 - H, cy - H / 2)), width: W, height: H } });
    console.log(name, JSON.stringify(r));
  }
  console.log(errs.slice(0, 8).join('\n') || 'no errors');
  await b.close();
})();
