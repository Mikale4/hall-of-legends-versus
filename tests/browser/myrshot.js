// Myriad's look and creatures: screenshots at chosen moments
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('myr');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'myriad', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  const shots = [
    ['stand', -0.8, 0.8, null, 0, 0],
    ['crow', -2.5, 2.5, 'crow', 24, 0], ['raven', -2.0, 2.0, 'raven', 40, 0], ['murder', -2.5, 2.5, 'murder', 40, 0],
    ['serpent', -2.5, 2.5, 'serpent', 36, 0], ['stag', -2.8, 2.8, 'stag', 36, 0], ['hound', -3, 3, 'hound', 50, 0],
    ['viper', -0.8, 0.8, 'viper', 96, 0], ['pit', -2, 2, 'pit', 76, 0], ['flock', -2.5, 2.5, 'crowEX', 40, 0], ['hunt', -2.5, 2.5, 'huntEX', 30, 0],
    ['nest', -1.2, 1.2, 'nestEX', 56, 0],
    ['shark', -0.8, 0.8, 'shark', 10, 1], ['croc', -1.4, 1.4, 'croc', 16, 0], ['deep', -0.8, 0.8, 'deep', 16, 1], ['consume', -0.6, 0.6, 'consume', 30, 0],
  ];
  for (const [name, xa, xb, id, n, bj] of shots) {
    const r = await p.evaluate(([xa, xb, id, n, bj]) => {
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; g.clearBeasts(); step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      A().res = 6; g.battle.tension.A = 100; step(2);
      if (bj) { B().mode = 'air'; B().y = 0.05; B().vy = 7; step(8); }
      if (id) { g.aiDo(A(), id, 'neutral'); step(n); }
      const cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = (x, y) => { const v = A().u.g.position.clone(); v.x = x; v.y = y; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const e = g.ents()[0], mid = e ? pt((A().x + e.x) / 2, 1.0) : pt((A().x + B().x) / 2, 1.1);
      return { cx: mid[0], cy: mid[1], ents: g.ents().map(e => e.k + ':' + e.st).join(','), mv: A().mv ? A().mv.id + ':' + A().mv.phase : A().mode };
    }, [xa, xb, id, n, bj]);
    await p.waitForTimeout(300);
    const W = 760, H = 460;
    await p.screenshot({ path: `${out}/${name}.png`, clip: { x: Math.max(0, Math.min(1280 - W, r.cx - W / 2)), y: Math.max(0, Math.min(720 - H, r.cy - H / 2)), width: W, height: H } });
    console.log(name, JSON.stringify(r));
  }
  console.log(errs.slice(0, 8).join('\n') || 'no errors');
  await b.close();
})();
