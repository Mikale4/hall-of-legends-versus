// film a move: screenshots at chosen sim frames after it starts, composed into a sheet
// usage: node scenefilm.js fighter move dist f1,f2,... out.png [bjump]
const { chromium } = require('playwright');
const [who, id, dist, list, outPng, bj] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto('http://127.0.0.1:8811/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w]) => { window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: 'testbed2', as: null } }); }, [who]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(([id, d, bj]) => {
    window.__hold = true; const g = window.__game, D = g.battle.duel, A = D.f.A, B = D.f.B;
    g.settings.dummy = 'stand'; for (let i = 0; i < 30; i++) g.simulate(1 / 60);
    A.x = -d / 2; B.x = d / 2; A.dir = 1; B.dir = -1; A.res = 6; g.battle.tension.A = 100;
    for (let i = 0; i < 4; i++) g.simulate(1 / 60);
    if (bj) { B.mode = 'air'; B.y = 0.05; B.vy = 7; for (let i = 0; i < 8; i++) g.simulate(1 / 60); }
    g.aiDo(A, id, 'neutral'); window.__fn = 0;
  }, [id, +dist, !!bj]);
  const shots = [], fs = list.split(',').map(Number);
  for (const f of fs) {
    const info = await p.evaluate((f) => { const g = window.__game; while (window.__fn < f) { g.simulate(1 / 60); window.__fn++; } const D = g.battle.duel; return { cine: D.cine, props: (D.props || []).length, A: D.f.A.mode + (D.f.A.mv ? ':' + D.f.A.mv.phase : ''), hp: D.f.B.u.hp }; }, f);
    await p.waitForTimeout(350);
    const path = outPng.replace('.png', '-' + f + '.png'); await p.screenshot({ path }); shots.push(path);
    console.log(f, JSON.stringify(info));
  }
  require('fs').writeFileSync(outPng + '.json', JSON.stringify(shots));
  console.log(errs.slice(0, 5).join('\n') || 'no errors');
  await b.close();
})();
