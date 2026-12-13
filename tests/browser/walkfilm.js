// Film a fighter walking: frames every N sim frames, cropped on them, plus gait numbers.
// Usage: node walkfilm.js fighter [dir: f|b|dash] [frames] [every] [out] [url]; ALT=1 films Exodus's Colossus
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const who = process.argv[2], how = process.argv[3] || 'f', total = +(process.argv[4] || 60), every = +(process.argv[5] || 4);
const out = process.argv[6] || OUTDIR('walk'), url = process.argv[7] || 'http://127.0.0.1:8811/index.html';
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w]) => { window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: 'testbed2', as: null } }); }, [who]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(([how, ALT]) => {
    window.__hold = true; const g = window.__game, D = g.battle.duel;
    g.settings.dummy = 'stand';
    for (let i = 0; i < 30; i++) g.simulate(1 / 60);
    const A = D.f.A, B = D.f.B; if (ALT && g.exo) { g.exo.altSet(A, true, 'round'); A.cg = 100; A.cgLock = 0; }   // ALT=1: Exodus's Colossus
    if (how === 'fl') { A.x = 5; B.x = -6.5; A.dir = -1; B.dir = 1; } else { A.x = how === 'b' ? 0 : -5; B.x = 6.5; A.dir = 1; B.dir = -1; }
    for (let i = 0; i < 10; i++) g.simulate(1 / 60);
  }, [how, !!process.env.ALT]);
  const key = how === 'b' || how === 'fl' ? 'KeyA' : 'KeyD';
  if (how === 'dash') { await p.keyboard.down('KeyD'); await p.evaluate(() => window.__game.simulate(1 / 60)); await p.keyboard.up('KeyD'); await p.evaluate(() => window.__game.simulate(1 / 60)); }
  await p.keyboard.down(key);
  const rows = [];
  for (let f = 0; f < total; f++) {
    const r = await p.evaluate(() => {
      const g = window.__game; g.simulate(1 / 60);
      const A = g.battle.duel.f.A, u = A.u, cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const v = u.g.position.clone(); v.y += 1.3; v.project(cam);
      return { x: +A.x.toFixed(3), mode: A.mode, vx: +A.vx.toFixed(2), gp: +(u.gp || 0).toFixed(2), gw: +(u.gw || 0).toFixed(2), gr: +(u.gr || 0).toFixed(2), leg: u.gk ? +u.gk.L.toFixed(3) : null, drop: +((u.poser.cur.drop||0)).toFixed(3), cx: c.left + (v.x + 1) / 2 * c.width, cy: c.top + (1 - v.y) / 2 * c.height };
    });
    rows.push(r);
    if (f % every === 0) {
      await p.waitForTimeout(60);
      const W = +(process.env.CW || 260), H = +(process.env.CH || 300);
      await p.screenshot({ path: `${out}/${who}-${how}-${String(f).padStart(3, '0')}.png`, clip: { x: Math.max(0, Math.min(1280 - W, r.cx - W / 2)), y: Math.max(0, Math.min(720 - H, r.cy - H / 2)), width: W, height: H } });
    }
  }
  await p.keyboard.up(key);
  const first = rows[0], last = rows[rows.length - 1];
  console.log(JSON.stringify({ who, how, frames: total, moved: +(last.x - first.x).toFixed(2), speed: +((last.x - first.x) / (total / 60)).toFixed(2), steps: +((last.gp - first.gp) / Math.PI).toFixed(2), leg: last.leg, modes: [...new Set(rows.map(r => r.mode))], gw: last.gw, gr: last.gr }));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
