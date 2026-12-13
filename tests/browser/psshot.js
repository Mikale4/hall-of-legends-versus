// Palimpsest's two forms, poses, elements, familiar, copies and scenes: screenshots at chosen moments
// (node tests/browser/psshot.js [url] [outdir] [names...] [--zoom])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('palimpsest');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'palimpsest', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind), the Colossus
  // name, A x, B x, move id, frames to run, camera side (1 = from the front, -1 from behind, 2 straight on), 'P' the Primordial
  // Form, 'T' Spring Tide
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1], ['tide', -0.9, 0.9, null, 0, 2, 'T'],
    ['pstand', -0.9, 0.9, null, 0, 0, 'P'], ['pfront', -0.9, 0.9, null, 0, 2, 'P'], ['pback', -0.9, 0.9, null, 0, -1, 'P'], ['ptide', -0.9, 0.9, null, 0, 2, 'PT'],
    ['5A', -0.9, 0.9, '5A', 6], ['c5B', -0.9, 0.9, 'c5B', 8], ['f5B', -1.6, 1.6, 'f5B', 11], ['5C', -1.4, 1.4, '5C', 15], ['2A', -0.9, 0.9, '2A', 6], ['2B', -1, 1, '2B', 9], ['2C', -1.0, 1.0, '2C', 13],
    ['6A', -0.9, 0.9, '6A', 8], ['6B', -1.2, 1.2, '6B', 13], ['3C', -1.0, 1.0, '3C', 15], ['6C', -1.0, 1.0, '6C', 24], ['4C', -1.0, 1.0, '4C', 17], ['6E', -1.0, 1.0, '6E', 17],
    ['dust', -1.0, 1.0, 'dust', 23], ['tidal', -2, 2, 'tidal', 18], ['inferno', -2, 2, 'inferno', 24], ['light', -2.5, 2.5, 'lightning', 44], ['tempA', -0.8, 0.8, 'tempA', 8],
    ['assimB', -1, 1, 'assimB', 8], ['ward', -1, 1, 'ward', 14], ['fam', -1.5, 1.5, 'fam', 30], ['tpC', -1.5, 1.5, 'tpBehind', 22],
    ['p5A', -0.9, 0.9, 'p5A', 6, 0, 'P'], ['p5B', -1.6, 1.6, 'p5B', 11, 0, 'P'], ['p5C', -1.2, 1.2, 'p5C', 16, 0, 'P'], ['p2B', -1, 1, 'p2B', 9, 0, 'P'], ['pierce', -2, 2, 'pierce', 12, 0, 'P'],
    ['tidalBody', -2, 2, 'tidalBody', 18, 0, 'P'], ['erupt', -1, 1, 'eruption', 22, 0, 'P'], ['sprA', -0.8, 0.8, 'sprA', 8, 0, 'P'], ['envA', -0.8, 0.8, 'envA', 9, 0, 'P'], ['divA', -2, 2, 'divA', 30, 0, 'P'], ['divC', -2, 2, 'divC', 88, 0, 'P'], ['divB', -2, 2, 'divB', 24, 0, 'P'],
    ['pguard', -1, 1, 'pguard', 0, 0, 'P'], ['pwalk', -1.5, 1.5, 'walk', 14, 0, 'P'], ['walk', -1.5, 1.5, 'walk', 14], ['prun', -2.5, 2.5, 'run', 12, 0, 'P'],
    ['throw', -0.6, 0.6, 'throw', 3], ['conv', -2, 2, 'conv', 22], ['archive', -1.2, 1.2, 'archive', 16], ['abyss', -1.2, 1.2, 'abyss', 18], ['assimS', -0.8, 0.8, 'assimSuper', 10],
    // the scenes, partway through (frames after the press)
    ['envS', -0.8, 0.8, 'envA', 40, 0, 'P'], ['envS2', -0.8, 0.8, 'envA', 70, 0, 'P'], ['assimS2', -0.55, 0.55, 'assimSuper', 60], ['assimS3', -0.55, 0.55, 'assimSuper', 90],
    ['arcS', -1.2, 1.2, 'archive', 60], ['arcS2', -1.2, 1.2, 'archive', 120], ['abyS', -1.2, 1.2, 'abyss', 60], ['abyS2', -1.2, 1.2, 'abyss', 110], ['abyS3', -1.2, 1.2, 'abyss', 158],
    ['genS', -1.2, 1.2, 'genesis', 60, 0, 'TL'], ['genS2', -1.2, 1.2, 'genesis', 110, 0, 'TL'], ['genS3', -1.2, 1.2, 'genesis', 160, 0, 'TL'],
  ];
  for (const [name, xa, xb, id, n, side, awake] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, awake]) => {
      const X = window.__game.ps;
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; }
      X.reset(A(), { ess: 100, ana: 3 }); g.battle.tension.A = 100;
      if (awake && awake.includes('P')) X.shift(A(), true);
      if (awake && awake.includes('T')) X.tide(A());
      g.settings.trainHp = awake && awake.includes('L') ? 'low' : 'full';
      if (awake && awake.includes('L')) { A().u.hp = A().u.max * 0.2; g.battle.tension.A = 100; }
      step(20);
      if (id === 'walk' || id === 'run' || id === 'pguard') {
        const I = g.IN[1];
        if (id === 'pguard') { g.inBtn(1, 'TD', 'D', true); step(10); }
        else if (id === 'run') { I.k.R = true; step(1); I.k.R = false; step(1); I.k.R = true; step(n); }
        else { I.k.R = true; step(n); }
        id = null;
      }
      if (id) { g.aiDo(A(), id, 'neutral'); step(n); }
      const I = g.IN[1]; I.k.R = false; I.k.L = false;
      const cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = (x, y) => { const v = A().u.g.position.clone(); v.x = x; v.y = y; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const mid = pt((A().x + B().x) / 2, 1.1), me = pt(A().x, 1.0);
      return { cx: mid[0], cy: mid[1], ax: me[0], ay: me[1], mv: A().mv ? A().mv.id + ':' + A().mv.phase : A().mode };
    }, [xa, xb, id, n, awake]);
    await p.evaluate(() => { const g = window.__game; g.inBtn(1, 'TD', 'D', false); });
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
