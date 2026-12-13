// Screenshot moves at their impact frame, cropped around the pair.
// Usage: node ctshot.js fighter dummy id:dist[:raw][,id:dist...] [outdir] [url]
// 'raw' = the picture before the on-contact lean (else one frame after it, as the player sees it). ALT=1: a dual-form
// fighter's other body (Exodus's Colossus, Palimpsest's Primordial Form). ANA=1: Palimpsest's Analysis full and 100 Essence
// (their copies, rep_<key>, need it).
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const who = process.argv[2], dummy = process.argv[3], list = process.argv[4].split(',').map(s => s.split(':')), out = process.argv[5] || OUTDIR('ct');
const url = process.argv[6] || 'http://127.0.0.1:8811/index.html';
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  await p.evaluate(() => { window.__hold = true; });
  for (const [id, dist, raw] of list) {
    const r = await p.evaluate(([id, d, raw, ALT, ANA]) => {
      const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
      let ev = null; window.__onContact = e => { if (!ev && e.who !== 'beast') ev = e; };
      const step = n => { for (let i = 0; i < n; i++) g.simulate(1 / 60); };
      g.settings.dummy = 'stand'; g.settings.tensionFill = true; step(30);
      const m = A().u.C.moves[id];
      for (const [F, x, dr] of [[A(), -d / 2, 1], [B(), d / 2, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.u.vis = null; F.inv = 0; F.tprot = 0; }
      D().combo.A = D().combo.B = null; g.battle.tension.A = 100;
      if (A().u.d.altForm && !!A().alt !== ALT) g.exo.altSet(A(), ALT, 'round');
      if (ANA) { A().ana = 3; A().res = 100; }
      step(2);
      if (m.air) { A().mode = 'air'; A().y = 1.1; A().vy = 0; A().jumps = 0; }
      if (m.airOnly) { B().mode = 'air'; B().y = 1.6; B().vy = 2; }
      ev = null; g.aiDo(A(), id, 'neutral');
      let k = 0; while (!ev && k < 90) { step(1); k++; }
      if (!ev) return { id, miss: true };
      if (!raw) step(1);
      const cam = g.camera, c = document.querySelector('canvas').getBoundingClientRect();
      const pt = F => { const v = F.u.g.position.clone(); v.y += 1.2; v.project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
      const a = pt(A()), bb = pt(B());
      return { id, gap: +ev.gap.toFixed(3), part: ev.partA + '>' + ev.partB, after: +g.gap().gap.toFixed(3), cx: (a[0] + bb[0]) / 2, cy: (a[1] + bb[1]) / 2 };
    }, [id, +dist, raw === 'raw', !!process.env.ALT, !!process.env.ANA]);
    await p.waitForTimeout(250);
    const W = 520, H = 400;
    const clip = r.miss ? undefined : { x: Math.max(0, r.cx - W / 2), y: Math.max(0, Math.min(720 - H, r.cy - H / 2)), width: W, height: H };
    await p.screenshot({ path: `${out}/${who}-${id}-${dist}${raw ? '-raw' : ''}.png`, clip });
    console.log(JSON.stringify(r));
  }
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})();
