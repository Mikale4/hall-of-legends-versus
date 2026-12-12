// Halcyon's look and poses: screenshots at chosen moments (node tests/browser/halshot.js [url] [outdir] [names...] [--zoom])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8811/index.html';
const out = process.argv[3] || OUTDIR('halcyon');
const only = process.argv.slice(4).filter(a => a !== '--zoom'), zoom = process.argv.includes('--zoom');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: zoom ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.startMatch({ mode: 'training', A: { pt: 'halcyon', as: null }, B: { pt: 'testbed2', as: null } }); });
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  // name, A x, B x, move id, frames to run, camera side (2 front, -1 behind), install first ('trans' | 'wings'), A's height
  const shots = [
    ['stand', -0.9, 0.9, null, 0], ['front', -0.9, 0.9, null, 0, 2], ['back', -0.9, 0.9, null, 0, -1],
    ['5A', -0.9, 0.9, '5A', 5], ['5B', -1.1, 1.1, '5B', 8], ['cC', -0.9, 0.9, 'cC', 9], ['fC', -1.4, 1.4, 'fC', 12], ['2A', -0.9, 0.9, '2A', 5], ['2B', -1, 1, '2B', 7],
    ['2C', -0.9, 0.9, '2C', 9], ['sweep', -1.4, 1.4, 'sweep', 12], ['3B', -1.6, 1.6, '3B', 12], ['dust', -1, 1, 'dust', 22], ['6A', -0.9, 0.9, '6A', 11],
    ['6B', -1.2, 1.2, '6B', 14], ['6C', -1.8, 1.8, '6C', 17], ['4B', -0.9, 0.9, '4B', 10], ['4C', -0.9, 0.9, '4C', 15], ['3C', -1.2, 1.2, '3C', 13],
    ['dart', -2.5, 2.5, 'dart', 11], ['darts', -2.5, 2.5, 'darts', 20], ['fan', -2.5, 2.5, 'fan', 12], ['lance', -2.5, 2.5, 'lance', 22],
    ['streakA', -2.0, 2.0, 'streakA', 12], ['streakB', -1.6, 1.6, 'streakB', 12], ['streakC', -2.8, 2.8, 'streakC', 16],
    ['stillWater', -2.0, 2.0, 'stillWater', 10], ['updraft', -2.0, 2.0, 'updraft', 16], ['crescent', -1.0, 1.0, 'crescent', 14], ['meditate', -2.5, 2.5, 'meditate', 16],
    ['phantomStep', -2.0, 2.0, 'phantomStep', 6], ['stars', -2.5, 2.5, 'stars', 40], ['execution', -2.2, 2.2, 'execution', 40], ['execScene', -1.6, 1.6, 'execution', 100],
    ['trans', -2.5, 2.5, null, 0, 0, 'transcend'], ['wings', -2.5, 2.5, null, 0, 0, 'wings'], ['wingsBack', -2.5, 2.5, null, 0, -1, 'wings'],
    ['w5B', -1.4, 1.4, 'w5B', 9, 0, 'wings'], ['w5C', -1.4, 1.4, 'w5C', 13, 0, 'wings'], ['w2B', -1.6, 1.6, 'w2B', 8, 0, 'wings'], ['wj2C', -1.0, 1.0, 'J:wj2C', 12, 0, 'wings'], ['jStreakC', -1.5, 1.5, 'J:jStreakC', 12], ['j2B', -1.2, 1.2, 'J:j2B', 10], ['j2C', -0.9, 0.9, 'J:j2C', 12], ['jB', -0.9, 0.9, 'J:jB', 8], ['jC', -0.9, 0.9, 'J:jC', 10], ['j6C', -0.9, 0.9, 'J:j6C', 11], ['jDarts', -2, 2, 'J:jDarts', 14],
    ['plunge', -1.6, 1.6, 'lastPlunge', 40, 0, 'wings'], ['plungeScene', -1.6, 1.6, 'lastPlunge', 110, 0, 'wings'], ['cC2', -0.5, 0.5, 'cC', 9],
    ['wall', -6.6, -4.6, 'WALL', 10], ['cling', -6.6, -4.6, 'WALL', 36],
  ];
  for (const [name, xa, xb, id, n, side, inst] of shots) {
    if (only.length && !only.includes(name)) continue;
    const r = await p.evaluate(([xa, xb, id, n, inst]) => {
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      const step = k => { for (let i = 0; i < k; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand';
      for (let k = 0; k < 900 && ['A', 'B'].some(sd => { const F = D().f[sd]; return F.mv && F.mv.sc; }); k++) step(1);   // a scene plays out first
      for (const q of D().projs) q.life = 0;
      step(30);
      if (A().form) g.circ.formEnd(A());
      for (const [F, x, dr] of [[A(), xa, 1], [B(), xb, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.inv = 0; F.cd = {}; }
      A().res = 1; g.battle.tension.A = 100;
      step(20);
      if (inst) { g.aiDo(A(), inst, 'neutral'); step(40); A().x = xa; g.battle.tension.A = 100; step(10); }
      if (id === 'WALL') { A().x = -6.6; B().x = -4.6; step(90); A().x = -g.circ.STAGE_X; A().y = 1.2; A().mode = 'air'; g.circ.wallStart(A()); g.IN[1].k.L = true; step(n); g.IN[1].k.L = false; }
      else if (id && id.startsWith('J:')) { A().y = 1.8; A().vy = 0; A().mode = 'air'; g.aiDo(A(), id.slice(2), 'neutral'); step(n); }
      else if (id) { g.aiDo(A(), id, 'neutral'); step(n); }
      const cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = (x, y) => { const v = A().u.g.position.clone(); v.x = x; v.y = y; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const mid = pt((A().x + B().x) / 2, 1.1), me = pt(A().x, 1.0 + A().y);
      return { cx: mid[0], cy: mid[1], ax: me[0], ay: me[1], mv: A().mv ? A().mv.id + ':' + A().mv.phase : A().mode, x: +A().x.toFixed(2), y: +A().y.toFixed(2), form: A().form && A().form.kind };
    }, [xa, xb, id, n, inst]);
    if (side === -1) await p.evaluate(() => { const g = window.__game, A = g.battle.duel.f.A; A.u.g.rotation.y = Math.PI; });
    if (side === 2) await p.evaluate(() => { const g = window.__game, A = g.battle.duel.f.A; A.u.g.rotation.y = 0; });
    await p.waitForTimeout(id === 'WALL' ? 900 : 300);
    Object.assign(r, await p.evaluate(() => {   // where they are now the camera has caught up
      const g = window.__game, A = g.battle.duel.f.A, B = g.battle.duel.f.B, cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = (x, y) => { const v = A.u.g.position.clone(); v.x = x; v.y = y; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const mid = pt((A.x + B.x) / 2, 1.1), me = pt(A.x, 1.0 + A.y); return { cx: mid[0], cy: mid[1], ax: me[0], ay: me[1] };
    }));
    const W = zoom ? 300 : 760, H = zoom ? 320 : 460, cx = zoom || id === 'WALL' ? r.ax : r.cx, cy = zoom || id === 'WALL' ? r.ay : r.cy;
    await p.screenshot({ path: `${out}/${name}.png`, clip: { x: Math.max(0, Math.min(1280 - W, cx - W / 2)), y: Math.max(0, Math.min(720 - H, cy - H / 2)), width: W, height: H } });
    console.log(name, JSON.stringify(r));
  }
  console.log(errs.slice(0, 8).join('\n') || 'no errors');
  await b.close();
})();
