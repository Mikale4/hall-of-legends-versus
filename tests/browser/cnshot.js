// Cinnabar's poses, claws, threads, homunculi and scenes: screenshots at chosen moments (node tests/browser/cnshot.js [url] [outdir] [names...])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('cinnabar');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'cinnabar', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind), the Colossus
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1], ['boil', -0.9, 0.9, null, 0, 2, 'boil'],
    ['5A', -0.9, 0.9, '5A', 6], ['5B', -1.0, 1.0, '5B', 8], ['5C', -1.0, 1.0, '5C', 11], ['2A', -0.9, 0.9, '2A', 6], ['2B', -1, 1, '2B', 9], ['2C', -1.2, 1.2, '2C', 12],
    ['4B', -1.0, 1.0, '4B', 10], ['6A', -0.9, 0.9, '6A', 10], ['6B', -1.2, 1.2, '6B', 13], ['3C', -1.0, 1.0, '3C', 12], ['6C', -1.0, 1.0, '6C', 16], ['4C', -1.6, 1.6, '4C', 16],
    ['dust', -1.0, 1.0, 'dust', 22], ['sweep', -1.4, 1.4, 'sweep', 13], ['slB', -1.6, 1.6, 'slB', 16], ['slEX', -1.6, 1.6, 'slEX', 10], ['coB', -1.0, 1.0, 'coB', 10], ['caE', -1.4, 1.4, 'caE', 14],
    ['lnB', -1.8, 1.8, 'lnB', 12], ['lnEX', -2.5, 2.5, 'lnEX', 16], ['pcB', -2.5, 2.5, 'pcB', 15], ['bind', -0.8, 0.8, 'bind', 9],
    ['hcA', -2.5, 2.5, 'hcA', 20], ['hcB', -2.5, 2.5, 'hcB', 24], ['hcC', -2.5, 2.5, 'hcC', 30], ['hcCw', -2.5, 2.5, 'hcC', 80], ['pavo', -2.5, 2.5, 'pavo', 30], ['opus', -2.5, 2.5, 'opus', 60],
    ['evap', -1, 1, 'evap', 8], ['tf', -0.7, 0.7, 'tf', 40], ['tf2', -0.7, 0.7, 'tf', 80], ['chain', -1.2, 1.2, 'chain', 18], ['chainS', -1.2, 1.2, 'chain', 80], ['chainE', -1.2, 1.2, 'chain', 110],
    ['ult', -1.5, 1.5, 'theorem', 24], ['ultS', -1.5, 1.5, 'theorem', 100], ['ultH', -1.5, 1.5, 'theorem', 140], ['ultE', -1.5, 1.5, 'theorem', 215],
    ['tfX', -0.7, 0.7, 'tfX', 90, 0, 'boil'], ['throw', -0.6, 0.6, 'throw', 3],
  ];
  for (const [name, xa, xb, id, n, side, awake] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, awake]) => {
      const X = window.__game.cn;
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      X.reset(A()); g.battle.tension.A = 100; if (awake === 'boil') X.boil(A());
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
