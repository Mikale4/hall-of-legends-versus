// Ruckus's poses, shots and toads: screenshots at chosen moments (node tests/browser/ruckshot.js [url] [outdir] [names...])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('ruckus');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'ruckus', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind), the Colossus
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1], ['heavy', -0.9, 0.9, null, 0, 2, 'heavy'],
    ['5A', -0.9, 0.9, '5A', 5], ['5B', -1.1, 1.1, '5B', 7], ['cC', -0.8, 0.8, 'cC', 10], ['fC', -1.6, 1.6, 'fC', 13], ['2A', -0.9, 0.9, '2A', 6], ['2B', -1, 1, '2B', 7],
    ['2C', -0.9, 0.9, '2C', 11], ['3B', -1.3, 1.3, '3B', 11], ['6A', -0.9, 0.9, '6A', 11], ['6B', -1.2, 1.2, '6B', 13], ['6C', -1.8, 1.8, '6C', 19], ['4B', -0.9, 0.9, '4B', 10],
    ['4C', -1.0, 1.0, '4C', 23], ['3C', -1.0, 1.0, '3C', 13], ['dust', -1.0, 1.0, 'dust', 22], ['sweep', -1.4, 1.4, 'sweep', 13], ['remix', -1.4, 1.4, 'remix', 5],
    ['cast', -2.5, 2.5, 'cast', 12], ['castH', -2.5, 2.5, 'castH', 20, 0, 'heavy'], ['pop', -2.5, 2.5, 'popB', 22], ['pin', -3, 3, 'pinB', 30], ['pinBurst', -3, 1.2, 'pinB', 34],
    ['wire', -2.5, 2.5, 'wireA', 16], ['wireB', -1.5, 1.5, 'wireB', 13], ['toad', -2.5, 2.5, 'toadB', 30], ['toadWait', -2.5, 2.5, 'toadB', 70], ['bnc', -2.5, 2.5, 'bncB', 40],
    ['blast', -1.5, 1.5, 'blast', 9], ['come', -2.5, 2.5, 'come', 20], ['pink', -2.5, 2.5, 'pink', 14], ['party', -2.5, 2.5, 'party', 60], ['dbl', -3, 3, 'dbl', 40],
    ['throw', -0.6, 0.6, 'throw', 3], ['rush', -1.5, 1.5, 'rush', 12],
  ];
  for (const [name, xa, xb, id, n, side, awake] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, awake]) => {
      const X = window.__game.ruck;
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      X.reset(A(), { mode: awake || 'rapid', xc: 100 }); g.battle.tension.A = 100;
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
