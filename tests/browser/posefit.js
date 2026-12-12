// Pose search: at a move's impact (before the on-contact lean), try variants of its pose on the real rig and
// report the gap each leaves (with the move's stretch fitted). Visual only: nothing about the move changes.
// Usage: node posefit.js fighter dummy moveId 'd1,d2' '{"base":"uppercut","grid":{"uArmR.0":[-80,-100],"fwd":[0,0.2]}}'
const { chromium } = require('playwright');
const [who, dummy, id, dists, spec] = process.argv.slice(2);
const url = 'http://127.0.0.1:8811/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([w, d]) => { window.__noRender = true; window.__game.startMatch({ mode: 'training', A: { pt: w, as: null }, B: { pt: d, as: null } }); }, [who, dummy]);
  await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 20000 });
  const res = await p.evaluate(async ([id, dists, spec]) => {
    const { POSE } = await import('./js/anim.js');
    const g = window.__game, D = () => g.battle.duel, A = () => D().f.A, B = () => D().f.B;
    const step = n => { for (let i = 0; i < n; i++) g.simulate(1 / 60); };
    const R = Math.PI / 180, base = POSE[spec.base];
    // the grid: every combination of overrides; keys 'joint.axis' (degrees) or 'drop'/'fwd' (metres)
    const keys = Object.keys(spec.grid); let combos = [{}];
    for (const k of keys) { const n = []; for (const c of combos) for (const v of spec.grid[k]) n.push({ ...c, [k]: v }); combos = n; }
    const make = c => { const P = {}; for (const [k, v] of Object.entries(base)) P[k] = Array.isArray(v) ? v.slice() : v;
      for (const [k, v] of Object.entries(c)) { if (k === 'drop' || k === 'fwd') { P[k] = v; continue; } const [j, ax] = k.split('.'); P[j] = P[j] ? P[j].slice() : [0, 0, 0]; P[j][+ax] = v * R; } return P; };
    const score = {};
    for (const d of dists) {
      g.settings.dummy = 'stand'; step(30);
      for (const [F, x, dr] of [[A(), -d / 2, 1], [B(), d / 2, -1]]) { F.x = x; F.y = 0; F.vx = F.vy = 0; F.mv = null; F.mode = 'idle'; F.dir = dr; F.pend = []; F.u.vis = null; F.inv = 0; F.tprot = 0; }
      D().combo.A = D().combo.B = null; g.battle.tension.A = 100; step(2);
      const m = A().u.C.moves[id];
      if (m.air) { A().mode = 'air'; A().y = 1.1; A().vy = 0; A().jumps = 0; }
      if (m.airOnly) { B().mode = 'air'; B().y = 1.6; B().vy = 2; }
      let done = false;
      window.__onContact = e => {
        if (done) return; done = true;
        const F = A(), O = B(), u = F.u, ps = u.poser, keep = { cur: JSON.parse(JSON.stringify(ps.cur)), st: u.stretch };
        const st = m.stretch, lim = st ? st.limb || 'R' : '';
        const isArm = c => /^(hand|fArm)[LR]$/.test(c.partA || '') && lim.includes(c.partA.slice(-1));
        const only = g.BY[m.by], hips = u.rig.frames.hips, r0 = ps.rest.hips;
        const at = L => { u.stretch = L > 0 ? { limb: lim, len: L } : null; g.applyStretch(u); return g.bodyGap(u, O.u, only); };
        // the hip fit, emulated: the offset in [0, max(fwd, hipsIn)] whose gap is nearest zero
        const fitH = () => { if (m.hipsIn == null) return; const mx = Math.max(ps.cur.fwd || 0, m.hipsIn); let bv = ps.cur.fwd || 0, bg = Infinity;
          for (let v = 0; v <= mx + 1e-6; v += 0.025) { ps.cur.fwd = v; hips.position.z = r0.z + v; const q = g.bodyGap(u, O.u, only).gap; const s2 = q < 0 ? -q * 1.5 : q; if (s2 < bg) { bg = s2; bv = v; } }
          ps.cur.fwd = bv; hips.position.z = r0.z + bv; };
        for (const c of [{ cur: true }, ...combos]) {
          if (c.cur) { ps.cur = JSON.parse(JSON.stringify(keep.cur)); ps.t = 1; ps.update(0); }
          else { ps.set(make(c), 0.0001); ps.finish(); }
          u.g.updateMatrixWorld(true); fitH();
          const c0 = at(st ? st.len : 0); let best = c0.gap, part = c0.partA + '>' + c0.partB;
          if (st && (st.max ?? st.len) > st.len) { const c1 = at(st.max ?? st.len); if (isArm(c1) && c1.gap < 0) best = Math.max(0, Math.min(best, 0)); else if (c1.gap < best) { best = c1.gap; part = c1.partA + '>' + c1.partB; } }
          const key = c.cur ? 'CURRENT' : JSON.stringify(c);
          (score[key] = score[key] || []).push({ d, gap: +best.toFixed(3), part, fwd: +(ps.cur.fwd || 0).toFixed(2) });
        }
        ps.cur = keep.cur; ps.t = 1; ps.update(0); u.stretch = keep.st; g.applyStretch(u);
      };
      g.aiDo(A(), id, 'neutral');
      let k = 0; while (!done && k < 90) { step(1); k++; }
      window.__onContact = null;
      if (!done) score['MISS@' + d] = [];
    }
    return score;
  }, [id, dists.split(',').map(Number), JSON.parse(spec)]);
  const rows = Object.entries(res).map(([k, v]) => ({ k, v, worst: v.length ? Math.max(...v.map(x => x.gap)) : 9, deep: v.length ? Math.min(...v.map(x => x.gap)) : 0 }));
  const cost = r => Math.max(0, r.worst) * 2 + Math.max(0, -r.deep - 0.12) + Math.max(0, -r.worst - 0.1);
  rows.sort((a, b) => (a.k === 'CURRENT' ? -1 : b.k === 'CURRENT' ? 1 : cost(a) - cost(b)));
  for (const r of rows.slice(0, 16)) console.log(r.worst.toFixed(3), r.deep.toFixed(3), r.k, r.v.map(x => `${x.d}:${x.gap}(${x.part},f${x.fwd})`).join(' '));
  console.log('combos', rows.length - 1, 'errors', errs.length ? errs : 'none');
  await b.close();
})();
