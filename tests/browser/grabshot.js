// Screenshots of a move over time (grabs, holds, scenes): node grabshot.js fighter dummy id dist f1,f2,... [bAir] [aAir]
// Prints, per frame, the hold: hands-to-grip distance (both palms) while the victim is held. ALT=1: the dual-form
// fighter's other body (Exodus's Colossus)
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const [who, dummy, id, dist, frames, bAir, aAir] = process.argv.slice(2);
const out = OUTDIR('ct');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8811/index.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(([id, d, bAir, aAir, alt]) => {
    window.__hold = true;
    const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
    const step = n => { for (let i = 0; i < n; i++) g.simulate(1 / 60); };
    g.settings.dummy = 'stand'; g.settings.tensionFill = true; step(30);
    for (const [F, x, dr] of [[A(), -d / 2, 1], [B(), d / 2, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.u.vis = null; F.inv = 0; F.tprot = 0; }
    D().combo.A = D().combo.B = null; g.battle.tension.A = 100; step(2);
    if (alt && A().u.d.altForm) { g.exo.altSet(A(), true, 'round'); A().cg = 100; step(1); }
    if (aAir) { A().mode = 'air'; A().y = aAir; A().vy = 0; A().jumps = 0; }
    if (bAir) { B().mode = 'air'; B().y = bAir; B().vy = 1; }
    g.aiDo(A(), id, 'neutral'); window.__fr = 0;
  }, [id, +dist, bAir ? +bAir : 0, aAir ? +aAir : 0, !!process.env.ALT]);
  const shots = [];
  for (const f of frames.split(',').map(Number)) {
    const r = await p.evaluate(f => {
      const g = window.__game, D = g.battle.duel, A = D.f.A, B = D.f.B;
      while (window.__fr < f) { g.simulate(1 / 60); window.__fr++; }
      const gp = g.gripOf(B.u, 'waist'), hL = g.palmOf(A.u, 'L'), hR = g.palmOf(A.u, 'R');
      const m = A.mv;
      return { f, mv: m ? m.id + ':' + m.phase + (m.sc ? ' k' + m.sc.k + (m.sc.held ? ' held' : '') : '') : '-', B: B.mode, hold: hL && gp ? [+hL.distanceTo(gp).toFixed(2), +hR.distanceTo(gp).toFixed(2)] : null,
        fight: [+(B.x - A.x).toFixed(2), +B.y.toFixed(2)], face: [A.dir, +A.u.g.rotation.y.toFixed(2)], drawn: [+(B.u.g.position.x - A.u.g.position.x).toFixed(2), +B.u.g.position.y.toFixed(2)] };
    }, f);
    await p.waitForTimeout(450);          // the camera settles (it keeps easing while the fight is held)
    Object.assign(r, await p.evaluate(() => {
      const g = window.__game, D = g.battle.duel, cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = u => { const v = u.g.position.clone(); v.y += 1.3; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const a = pt(D.f.A.u), bb = pt(D.f.B.u); return { cx: (a[0] + bb[0]) / 2, cy: (a[1] + bb[1]) / 2 };
    }));
    const W = 560, H = 440, file = `${out}/${who}-${id}-f${f}.png`;
    await p.screenshot({ path: file, clip: { x: Math.max(0, Math.min(1280 - W, r.cx - W / 2)), y: Math.max(0, Math.min(720 - H, r.cy - H / 2)), width: W, height: H } });
    shots.push(file); console.log(JSON.stringify({ ...r, cx: undefined, cy: undefined }));
  }
  require('fs').writeFileSync(`${out}/last-shots.json`, JSON.stringify(shots));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
