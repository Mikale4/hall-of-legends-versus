// Elegy's poses, crescents, lanterns, moths, owls, sigils and gardens: screenshots at chosen moments (node tests/browser/ruckshot.js [url] [outdir] [names...])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('elegy');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'elegy', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind), the Colossus
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1], ['twi', -0.9, 0.9, null, 0, 2, 'twi'], ['twiB', -0.9, 0.9, null, 0, -1, 'twi'],
    ['5A', -0.9, 0.9, '5A', 5], ['5B', -1.1, 1.1, '5B', 8], ['cC', -0.8, 0.8, 'cC', 10], ['fC', -1.6, 1.6, 'fC', 13], ['2A', -0.9, 0.9, '2A', 6], ['2B', -1, 1, '2B', 7],
    ['2C', -0.9, 0.9, '2C', 12], ['3B', -1.3, 1.3, '3B', 11], ['6A', -0.9, 0.9, '6A', 11], ['6B', -1.2, 1.2, '6B', 14], ['6C', -1.8, 1.8, '6C', 18], ['4B', -0.9, 0.9, '4B', 10],
    ['4C', -1.6, 1.6, '4C', 20], ['3C', -1.0, 1.0, '3C', 14], ['dust', -1.0, 1.0, 'dust', 23], ['sweep', -1.4, 1.4, 'sweep', 13],
    ['lnA', -2.5, 2.5, 'lnA', 20], ['lnC', -2.5, 2.5, 'lnC', 24], ['moth', -2.5, 2.5, 'lnA', 60], ['owl', -2.5, 2.5, 'owlA', 24, 0, 'moth'], ['owlS', -2.5, 2.5, 'owlA', 30],
    ['pass', -2.5, 2.5, 'pass', 18, 0, 'moth'], ['passHi', -2.5, 2.5, 'pass', 26, 0, 'mothHi'], ['sigC', -2.5, 2.5, 'sigC', 30], ['sigE', -2.5, 2.5, 'sigE', 40], ['sigEX', -2.5, 2.5, 'sigEX', 32],
    ['thA', -0.9, 0.9, 'thA', 8], ['thB', -0.9, 0.9, 'thB', 11], ['thC', -1.2, 1.2, 'thC', 15], ['thEX', -1.2, 1.2, 'thEX', 12], ['gdB', -2.5, 2.5, 'gdB', 30], ['gdGrow', -2.5, 2.5, 'gdB', 60],
    ['ret', -0.9, 0.9, 'ret', 10], ['dance', -2, 2, 'dance', 12], ['fun', -2.5, 2.5, 'fun', 28], ['funEX', -2.5, 2.5, 'funEX', 24], ['bloom', -2.5, 2.5, 'bloom', 26, 0, 'moth'],
    ['pulse', -2.5, 2.5, 'pulse', 16, 0, 'moth'], ['waltz', -2.5, 2.5, 'waltz', 30], ['cath', -1.2, 1.2, 'cath', 16], ['rest', -2.5, 2.5, 'rest', 30], ['restT', -2.5, 2.5, 'rest', 60],
    ['blight', -1.0, 1.0, null, 0, 0, 'blight'], ['jE', -0.9, 0.9, null, 0], ['throw', -0.6, 0.6, 'throw', 3], ['ult', -2.5, 2.5, 'ult', 24], ['ultS', -2.5, 2.5, 'ult', 100], ['ultB', -2.5, 2.5, 'ult', 200], ['ultE', -2.5, 2.5, 'ult', 240],
  ];
  for (const [name, xa, xb, id, n, side, awake] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, awake]) => {
      const X = window.__game.el;
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      X.reset(A()); g.battle.tension.A = 100; if (awake === 'twi') X.twilight(A()); if (awake === 'moth' || awake === 'twi') { X.add(A(), A().x + 3, 1.2); } if (awake === 'mothHi') X.add(A(), A().x + 2.5, 2.6); if (awake === 'blight') X.apply(A(), B());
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
